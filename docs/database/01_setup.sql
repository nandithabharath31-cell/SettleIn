-- =====================================================================
-- SettleIn database: paste this whole file into Supabase SQL Editor
-- (New query) and click Run ONCE on a fresh project.
--
-- BEFORE RUNNING: replace yourcollege.edu (in section 2) with your
-- college's real email domain.
--
-- Section 0 deletes any half-created SettleIn tables first, so this
-- file is safe to run on a partly set-up project. It also deletes any
-- data already in them.
-- =====================================================================



-- ---------------------------------------------------------------------
-- 0. CLEAN START (removes any half-created SettleIn objects)
-- ---------------------------------------------------------------------

drop view if exists active_tips;

drop table if exists messages, buddy_requests, reports, votes, tips,
  plan_tasks, places, unanswered_questions, sample_questions,
  question_logs, profiles cascade;

drop function if exists public.is_college_email, public.is_senior,
  public.check_vote, public.handle_vote, public.reset_edited_tip,
  public.handle_report, public.check_buddy_request cascade;

-- ---------------------------------------------------------------------
-- 1. TABLES (order matters: a table can only reference one that exists)
-- ---------------------------------------------------------------------

create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  srn         text unique,
  full_name   text,
  role        text not null check (role in ('fresher', 'senior')),
  home_state  text,
  languages   text[] default '{}',
  branch      text,
  stay        text check (stay in ('hostel', 'pg')),
  created_at  timestamptz default now()
);

create table places (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  category    text,
  lat         float8,
  lng         float8,
  timings     text,
  description text,
  created_at  timestamptz default now()
);

create table plan_tasks (
  id             uuid primary key default gen_random_uuid(),
  day            int not null check (day between 1 and 7),
  day_title      text,
  task_order     int not null,
  task           text not null,
  category       text,
  applies_to     text not null default 'all' check (applies_to in ('all', 'hostel', 'pg')),
  where_to_go    text,                                   -- place name, from the sheet
  place_id       uuid references places(id) on delete set null,  -- filled in section 8
  what_to_carry  text,
  senior_tip     text
);

create table tips (
  id             uuid primary key default gen_random_uuid(),
  author_id      uuid references profiles(id) on delete set null,  -- null = imported from Google Form
  place_id       uuid references places(id) on delete set null,
  place_name     text,                                   -- from the CSV, used to fill place_id
  title          text,
  category       text not null,
  body           text not null
                 check (char_length(body) between 5 and 200)
                 check (body !~* '(https?://|www\.)')      -- no links
                 check (body !~ '[0-9]{10}'),              -- no phone numbers
  status         text not null default 'unverified'
                 check (status in ('unverified', 'verified', 'hidden')),
  last_verified  timestamptz,
  source         text default 'senior' check (source in ('senior', 'team', 'reddit')),
  created_at     timestamptz default now()
);

create table votes (
  tip_id      uuid references tips(id) on delete cascade,
  voter_id    uuid references profiles(id) on delete cascade,
  value       text not null check (value in ('true', 'not_true', 'outdated')),
  created_at  timestamptz default now(),
  primary key (tip_id, voter_id)            -- one vote per senior per tip
);

create table reports (
  id                uuid primary key default gen_random_uuid(),
  reporter_id       uuid not null references profiles(id) on delete cascade,
  tip_id            uuid references tips(id) on delete cascade,
  reported_user_id  uuid references profiles(id) on delete cascade,
  reason            text,
  created_at        timestamptz default now(),
  check (tip_id is not null or reported_user_id is not null),
  unique (reporter_id, tip_id)               -- one report per person per tip
);

create table buddy_requests (
  id          uuid primary key default gen_random_uuid(),
  fresher_id  uuid not null references profiles(id) on delete cascade,
  senior_id   uuid not null references profiles(id) on delete cascade,
  status      text not null default 'pending'
              check (status in ('pending', 'accepted', 'declined', 'closed')),
  created_at  timestamptz default now(),
  unique (fresher_id, senior_id)
);

create table messages (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references buddy_requests(id) on delete cascade,
  sender_id   uuid not null references profiles(id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 1000),
  sent_at     timestamptz default now()
);

create table unanswered_questions (           -- the knowledge gap loop
  id          uuid primary key default gen_random_uuid(),
  question    text not null,
  category    text,
  asked_by    uuid references profiles(id) on delete set null,
  created_at  timestamptz default now()
);

create table sample_questions (               -- "Try asking..." chips + test list
  id        uuid primary key default gen_random_uuid(),
  question  text not null,
  category  text
);

-- Speed up the searches the app runs most
create index tips_search_idx     on tips (category, status, last_verified);
create index messages_chat_idx   on messages (request_id, sent_at);
create index buddy_senior_idx    on buddy_requests (senior_id, status);


-- ---------------------------------------------------------------------
-- 2. HELPER FUNCTIONS (used by the security rules below)
-- ---------------------------------------------------------------------

-- Is the logged-in person using a college account?
create or replace function public.is_college_email()
returns boolean language sql stable as $$
  select coalesce(auth.jwt() ->> 'email', '') ilike '%@yourcollege.edu';
$$;

-- Is the logged-in person a senior?
create or replace function public.is_senior()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'senior');
$$;


-- ---------------------------------------------------------------------
-- 3. AUTOMATIC RULES (triggers)
--    These run inside the database, so they apply even to FastAPI
--    using the service key.
-- ---------------------------------------------------------------------

-- 3a. Only seniors can vote, and never on their own tip
create or replace function public.check_vote()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select role from profiles where id = new.voter_id) is distinct from 'senior' then
    raise exception 'Only seniors can verify tips';
  end if;
  if exists (select 1 from tips where id = new.tip_id and author_id = new.voter_id) then
    raise exception 'You cannot vote on your own tip';
  end if;
  return new;
end $$;

create trigger before_vote
before insert or update on votes
for each row execute function public.check_vote();

-- 3b. After each vote: 3 "true" = verified, 3 "not true/outdated" = hidden
create or replace function public.handle_vote()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  t      uuid := coalesce(new.tip_id, old.tip_id);
  yes    int;
  bad    int;
  fresh  boolean := false;
begin
  if tg_op in ('INSERT', 'UPDATE') then
    fresh := (new.value = 'true');
  end if;

  select count(*) filter (where value = 'true'),
         count(*) filter (where value in ('not_true', 'outdated'))
    into yes, bad
    from votes where tip_id = t;

  if bad >= 3 then
    update tips set status = 'hidden' where id = t;
  elsif yes >= 3 then
    update tips
       set status = 'verified',
           last_verified = case when fresh then now() else coalesce(last_verified, now()) end
     where id = t and status <> 'hidden';
  end if;
  return null;
end $$;

create trigger after_vote
after insert or update or delete on votes
for each row execute function public.handle_vote();

-- 3c. Editing a tip's text wipes its votes, so it must be verified again
create or replace function public.reset_edited_tip()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from votes where tip_id = new.id;
  update tips set status = 'unverified', last_verified = null where id = new.id;
  return null;
end $$;

create trigger after_tip_edit
after update of body on tips
for each row when (old.body is distinct from new.body)
execute function public.reset_edited_tip();

-- 3d. 3 reports on a tip hide it until your team reviews it
create or replace function public.handle_report()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.tip_id is not null
     and (select count(*) from reports where tip_id = new.tip_id) >= 3 then
    update tips set status = 'hidden' where id = new.tip_id;
  end if;
  return null;
end $$;

create trigger after_report
after insert on reports
for each row execute function public.handle_report();

-- 3e. Hometown Buddy safety rules
create or replace function public.check_buddy_request()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    -- only a fresher can send a request, and only to a senior
    if (select role from profiles where id = new.fresher_id) is distinct from 'fresher' then
      raise exception 'Only freshers can send buddy requests';
    end if;
    if (select role from profiles where id = new.senior_id) is distinct from 'senior' then
      raise exception 'Buddy requests can only go to seniors';
    end if;
    new.status := 'pending';
  end if;

  if tg_op = 'UPDATE' and new.status in ('accepted', 'declined')
     and old.status is distinct from new.status
     and auth.uid() is not null and auth.uid() <> new.senior_id then
    raise exception 'Only the senior can accept or decline';
  end if;

  -- each senior can have at most 3 freshers
  if new.status = 'accepted' and (tg_op = 'INSERT' or old.status <> 'accepted') then
    if (select count(*) from buddy_requests
         where senior_id = new.senior_id and status = 'accepted') >= 3 then
      raise exception 'This senior already has 3 freshers';
    end if;
  end if;
  return new;
end $$;

create trigger before_buddy_request
before insert or update on buddy_requests
for each row execute function public.check_buddy_request();


-- ---------------------------------------------------------------------
-- 4. VIEW: tips the AI is allowed to use (verified + confirmed in 90 days)
-- ---------------------------------------------------------------------

create view active_tips with (security_invoker = true) as
  select * from tips
  where status = 'verified'
    and last_verified >= now() - interval '90 days';


-- ---------------------------------------------------------------------
-- 5. TURN ON ROW-LEVEL SECURITY FOR EVERY TABLE
-- ---------------------------------------------------------------------

alter table profiles             enable row level security;
alter table places               enable row level security;
alter table plan_tasks           enable row level security;
alter table tips                 enable row level security;
alter table votes                enable row level security;
alter table reports              enable row level security;
alter table buddy_requests       enable row level security;
alter table messages             enable row level security;
alter table unanswered_questions enable row level security;
alter table sample_questions     enable row level security;

-- Logged-out visitors get nothing
revoke all on all tables in schema public from anon;

-- Hide SRNs from other users, and stop people changing their role or SRN.
-- NOTE: in React, select profile columns by name, not select("*").
revoke select, update on profiles from authenticated;
grant select (id, full_name, role, home_state, languages, branch, stay, created_at)
  on profiles to authenticated;
grant update (full_name, home_state, languages, branch, stay)
  on profiles to authenticated;

-- In buddy requests, people can only change the status
revoke update on buddy_requests from authenticated;
grant update (status) on buddy_requests to authenticated;


-- ---------------------------------------------------------------------
-- 6. SECURITY POLICIES (who can read and write what)
-- ---------------------------------------------------------------------

-- PROFILES
create policy "college users can see profiles" on profiles
  for select to authenticated using (public.is_college_email());
create policy "create your own profile" on profiles
  for insert to authenticated
  with check (id = auth.uid() and public.is_college_email());
create policy "edit your own profile" on profiles
  for update to authenticated using (id = auth.uid());

-- PLACES and PLAN TASKS (read-only; your team loads them in the dashboard)
create policy "college users can see places" on places
  for select to authenticated using (public.is_college_email());
create policy "college users can see plan tasks" on plan_tasks
  for select to authenticated using (public.is_college_email());

-- TIPS
-- everyone sees verified tips; seniors also see unverified ones (to vote);
-- authors always see their own
create policy "see tips" on tips
  for select to authenticated using (
    public.is_college_email() and (
      status = 'verified'
      or (status = 'unverified' and public.is_senior())
      or author_id = auth.uid()
    )
  );
create policy "seniors post tips" on tips
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_senior() and status = 'unverified');
create policy "authors edit their tips" on tips
  for update to authenticated using (author_id = auth.uid());

-- VOTES
create policy "see your own votes" on votes
  for select to authenticated using (voter_id = auth.uid());
create policy "seniors vote" on votes
  for insert to authenticated
  with check (voter_id = auth.uid() and public.is_senior());
create policy "change your vote" on votes
  for update to authenticated using (voter_id = auth.uid());

-- REPORTS
create policy "file a report" on reports
  for insert to authenticated with check (reporter_id = auth.uid());
create policy "see your own reports" on reports
  for select to authenticated using (reporter_id = auth.uid());

-- BUDDY REQUESTS (the trigger in 3e enforces the safety rules)
create policy "see your buddy requests" on buddy_requests
  for select to authenticated using (auth.uid() in (fresher_id, senior_id));
create policy "freshers send requests" on buddy_requests
  for insert to authenticated with check (fresher_id = auth.uid());
create policy "participants update status" on buddy_requests
  for update to authenticated using (auth.uid() in (fresher_id, senior_id));

-- MESSAGES (only inside an accepted request you are part of)
create policy "read your chats" on messages
  for select to authenticated using (
    exists (select 1 from buddy_requests r
            where r.id = request_id and r.status = 'accepted'
              and auth.uid() in (r.fresher_id, r.senior_id))
  );
create policy "send in your chats" on messages
  for insert to authenticated with check (
    sender_id = auth.uid() and
    exists (select 1 from buddy_requests r
            where r.id = request_id and r.status = 'accepted'
              and auth.uid() in (r.fresher_id, r.senior_id))
  );

-- UNANSWERED QUESTIONS (FastAPI writes them; seniors read them)
create policy "seniors see unanswered questions" on unanswered_questions
  for select to authenticated using (public.is_senior());


-- SAMPLE QUESTIONS
create policy "college users see sample questions" on sample_questions
  for select to authenticated using (public.is_college_email());


-- ---------------------------------------------------------------------
-- 7. REALTIME for buddy chat (respects the message policies above)
-- ---------------------------------------------------------------------

alter publication supabase_realtime add table messages;


-- Done! Next: import the CSVs (places -> plan_tasks -> tips -> sample_questions),
-- then run 02_after_import.sql in a NEW snippet.
