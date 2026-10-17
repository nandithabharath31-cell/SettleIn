-- =====================================================================
-- Run in a NEW snippet AFTER importing all four CSV files.
-- =====================================================================

-- 1. Link each plan task to its map pin (only where where_to_go is an exact place name)
update plan_tasks t set place_id = p.id
from places p where t.where_to_go = p.name;

-- 2. Link each tip to its map pin using place_name
update tips t set place_id = p.id
from places p where t.place_name = p.name;

-- 3. Verify ONLY tips that really came from PES seniors.
--    Change a tip's source to 'senior' in the CSV (or the Table Editor) if a real senior wrote it.
update tips set status = 'verified', last_verified = now()
where source = 'senior';

-- 4. Checks: run and read the results
select count(*) as places from places;
select count(*) as plan_tasks from plan_tasks;
select category, status, count(*) from tips group by category, status order by category;
select title from tips where place_name is not null and place_id is null;  -- should be empty
