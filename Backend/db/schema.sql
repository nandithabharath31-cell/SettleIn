-- ⚠️ OLD DRAFT, DO NOT RUN: will be replaced in step 0.7 with the new design
-- from docs/DATABASE.md (students with user_id, places, tips, tip_votes, official_faqs...).
--
-- schema.sql: the database design for SettleIn (Supabase / PostgreSQL).
-- It creates every table the backend uses. Run it once in the Supabase
-- dashboard: SQL Editor → New query → paste this whole file → Run.
-- Safe to run again: it skips tables that already exist.
-- Sample data goes in a separate file, seed.sql (step 2.1).
--
-- Tables:
--   tips               senior tips (Senior Tips page, Ask SettleIn)
--   tip_confirmations  "this tip is correct" votes from other seniors
--   buddies            seniors + freshers, for Hometown Buddy
--   buddy_requests     "Say hi" requests between two buddies
--   messages           chat messages inside an accepted request
-- View:
--   tips_with_status   every tip + its confirmation count + verified yes/no
--
-- There is no login in our demo, so people are identified by name or by
-- their row in the buddies table.


-- ============================================================
-- SENIOR TIPS
-- ============================================================

-- One row per tip. Columns match the "Tips" tab of our team's Google Sheet.
create table if not exists tips (
  -- id: a unique number for each row that the database fills in by itself
  -- (1, 2, 3...). "primary key" means no two rows can share it.
  id          bigint generated always as identity primary key,
  title       text not null,          -- short heading, e.g. "Cheapest printing"
  tip         text not null,          -- the tip itself
  category    text not null,          -- Food, Print, SIM, Transport, Hostel, Health...
  senior_name text not null,          -- first name of the senior who shared it
  senior_year int check (senior_year between 2 and 5),
  branch      text,                   -- e.g. CSE, ECE
  created_at  timestamptz not null default now()   -- filled in automatically
);

-- One row each time a senior confirms a tip is correct.
-- A tip with 3 or more confirmations counts as "verified" (see the view below),
-- and only verified tips are used by Ask SettleIn.
create table if not exists tip_confirmations (
  id           bigint generated always as identity primary key,
  -- "references tips(id)" is a foreign key: tip_id must be the id of a real tip.
  -- "on delete cascade" means: if that tip is deleted, its confirmations go too.
  tip_id       bigint not null references tips(id) on delete cascade,
  confirmed_by text not null,         -- name of the senior confirming
  created_at   timestamptz not null default now(),
  -- The same person can't confirm the same tip twice.
  unique (tip_id, confirmed_by)
);


-- ============================================================
-- HOMETOWN BUDDY
-- ============================================================

-- One row per person. Columns match the "Buddies" tab of the Google Sheet.
-- No phone numbers or contact details are ever stored: people talk only
-- through in-app messages.
create table if not exists buddies (
  id          bigint generated always as identity primary key,
  name        text not null,
  type        text not null check (type in ('senior', 'fresher')),
  year        int check (year between 1 and 5),
  branch      text,
  home_state  text not null,          -- e.g. Kerala; used to match people
  language    text,                   -- e.g. Malayalam
  short_intro text,                   -- one friendly line about themselves
  created_at  timestamptz not null default now()
);

-- A "Say hi" from one buddy to another. Chat opens once it's accepted.
create table if not exists buddy_requests (
  id            bigint generated always as identity primary key,
  from_buddy_id bigint not null references buddies(id) on delete cascade,
  to_buddy_id   bigint not null references buddies(id) on delete cascade,
  status        text not null default 'pending'
                check (status in ('pending', 'accepted', 'declined')),
  created_at    timestamptz not null default now(),
  unique (from_buddy_id, to_buddy_id),       -- only one request per pair
  check (from_buddy_id <> to_buddy_id)       -- can't send a request to yourself
);

-- One row per chat message. Each message belongs to one buddy request
-- (the "conversation") and is sent by one of its two buddies.
create table if not exists messages (
  id              bigint generated always as identity primary key,
  request_id      bigint not null references buddy_requests(id) on delete cascade,
  sender_buddy_id bigint not null references buddies(id) on delete cascade,
  body            text not null check (char_length(body) between 1 and 1000),
  created_at      timestamptz not null default now()
);


-- ============================================================
-- VIEW: tips with their verified status
-- ============================================================

-- A view is a saved query that works like a read-only table.
-- Instead of storing "verified" (which could go out of date), we count the
-- confirmations whenever someone asks. The backend reads tips from here.
-- security_invoker = on: the view follows the same access rules as the
-- tables underneath it (see "Security" below).
create or replace view tips_with_status
with (security_invoker = on) as
select
  t.*,
  count(c.id)      as confirmations,
  count(c.id) >= 3 as verified
from tips t
left join tip_confirmations c on c.tip_id = t.id   -- left join: keep tips with 0 confirmations
group by t.id;


-- ============================================================
-- SECURITY
-- ============================================================

-- Row Level Security (RLS) blocks access with the public "publishable" key.
-- We turn it on and add no rules, so nobody can read or change data that way.
-- Our FastAPI backend uses the secret key, which is allowed through,
-- so all data has to go through our backend.
alter table tips              enable row level security;
alter table tip_confirmations enable row level security;
alter table buddies           enable row level security;
alter table buddy_requests    enable row level security;
alter table messages          enable row level security;

-- Make sure the backend's role (service_role, used by the secret key) is
-- allowed to use these tables and the view.
grant select, insert, update, delete on
  tips, tip_confirmations, buddies, buddy_requests, messages
  to service_role;
grant select on tips_with_status to service_role;
