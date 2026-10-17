-- =====================================================================
-- Demo seniors for the hackathon build (no login).
-- 1. Supabase -> Authentication -> Users -> Add user, three times
--    (any email + password, tick "Auto confirm user").
-- 2. Copy each user's ID into the lines below, then run this snippet.
-- =====================================================================

insert into profiles (id, full_name, role, branch) values
  ('PASTE-USER-ID-1', 'Rahul (demo senior)',  'senior', 'CSE'),
  ('PASTE-USER-ID-2', 'Anjali (demo senior)', 'senior', 'ECE'),
  ('PASTE-USER-ID-3', 'Kiran (demo senior)',  'senior', 'ME');
