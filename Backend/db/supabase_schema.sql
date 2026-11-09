-- supabase_schema.sql: SettleIn tables for Supabase (PostgreSQL).
-- GENERATED from Backend/app/db.py by: python -m app.make_supabase_sql  (don't edit by hand)
--
-- Paste into Supabase -> SQL Editor -> New query -> Run, on an empty project.
-- (Or skip this: put DATABASE_URL in Backend/.env and the backend creates the
--  tables itself on first start, then fills them with the data from
--  docs/database/data/*.csv and the demo accounts.)
--
-- Login is done by our FastAPI backend (D-26), not Supabase Auth, so:
--   - users holds bcrypt password hashes (never real passwords)
--   - Row Level Security is ON with NO policies: Supabase's public keys can't read
--     or write anything; only the backend's database connection can (A-7).
-- Design source: docs/database/01_setup.sql, adapted for our backend + faculty (D-29, D-30).


CREATE TABLE places (
	id SERIAL NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	category VARCHAR(20) NOT NULL, 
	lat FLOAT NOT NULL, 
	lng FLOAT NOT NULL, 
	timings VARCHAR(80) NOT NULL, 
	description TEXT NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

CREATE TABLE rooms (
	id SERIAL NOT NULL, 
	state VARCHAR(40) NOT NULL, 
	name VARCHAR(80) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (state)
);

CREATE TABLE sample_questions (
	id SERIAL NOT NULL, 
	question TEXT NOT NULL, 
	category VARCHAR(30) NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE users (
	id SERIAL NOT NULL, 
	srn VARCHAR(20), 
	email VARCHAR(80) NOT NULL, 
	name VARCHAR(80) NOT NULL, 
	password_hash VARCHAR(100) NOT NULL, 
	role VARCHAR(10) NOT NULL, 
	year_of_study INTEGER, 
	branch VARCHAR(40) NOT NULL, 
	campus VARCHAR(10) NOT NULL, 
	stay VARCHAR(10) NOT NULL, 
	commute_area VARCHAR(60) NOT NULL, 
	home_state VARCHAR(40) NOT NULL, 
	languages VARCHAR(120) NOT NULL, 
	buddy_opt_in BOOLEAN NOT NULL, 
	department VARCHAR(80) NOT NULL, 
	subjects VARCHAR(200) NOT NULL, 
	is_verified BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (srn), 
	UNIQUE (email)
);

CREATE TABLE buddy_requests (
	id SERIAL NOT NULL, 
	fresher_id INTEGER NOT NULL, 
	senior_id INTEGER NOT NULL, 
	kind VARCHAR(10) NOT NULL, 
	status VARCHAR(10) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (fresher_id, senior_id), 
	FOREIGN KEY(fresher_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(senior_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE class_tips (
	id SERIAL NOT NULL, 
	author_id INTEGER NOT NULL, 
	subject VARCHAR(100) NOT NULL, 
	category VARCHAR(30) NOT NULL, 
	body TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(author_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE email_otps (
	user_id INTEGER NOT NULL, 
	code_hash VARCHAR(64) NOT NULL, 
	expires_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	attempts INTEGER NOT NULL, 
	last_sent_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE plan_tasks (
	id SERIAL NOT NULL, 
	day INTEGER NOT NULL, 
	day_title VARCHAR(60) NOT NULL, 
	task_order INTEGER NOT NULL, 
	task VARCHAR(200) NOT NULL, 
	category VARCHAR(30) NOT NULL, 
	applies_to VARCHAR(10) NOT NULL, 
	where_to_go VARCHAR(200) NOT NULL, 
	place_id INTEGER, 
	what_to_carry VARCHAR(200) NOT NULL, 
	senior_tip TEXT NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(place_id) REFERENCES places (id) ON DELETE SET NULL
);

CREATE TABLE room_messages (
	id SERIAL NOT NULL, 
	room_id INTEGER NOT NULL, 
	sender_id INTEGER NOT NULL, 
	body TEXT NOT NULL, 
	hidden BOOLEAN NOT NULL, 
	sent_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(room_id) REFERENCES rooms (id) ON DELETE CASCADE, 
	FOREIGN KEY(sender_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE tips (
	id SERIAL NOT NULL, 
	author_id INTEGER, 
	place_id INTEGER, 
	place_name VARCHAR(100) NOT NULL, 
	title VARCHAR(120) NOT NULL, 
	category VARCHAR(30) NOT NULL, 
	body TEXT NOT NULL, 
	status VARCHAR(12) NOT NULL, 
	last_verified TIMESTAMP WITH TIME ZONE, 
	source VARCHAR(10) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(author_id) REFERENCES users (id) ON DELETE SET NULL, 
	FOREIGN KEY(place_id) REFERENCES places (id) ON DELETE SET NULL
);

CREATE TABLE unanswered_questions (
	id SERIAL NOT NULL, 
	question TEXT NOT NULL, 
	category VARCHAR(30) NOT NULL, 
	asked_by INTEGER, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(asked_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE messages (
	id SERIAL NOT NULL, 
	request_id INTEGER NOT NULL, 
	sender_id INTEGER NOT NULL, 
	body TEXT NOT NULL, 
	sent_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(request_id) REFERENCES buddy_requests (id) ON DELETE CASCADE, 
	FOREIGN KEY(sender_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE plan_progress (
	user_id INTEGER NOT NULL, 
	task_id INTEGER NOT NULL, 
	PRIMARY KEY (user_id, task_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(task_id) REFERENCES plan_tasks (id) ON DELETE CASCADE
);

CREATE TABLE reports (
	id SERIAL NOT NULL, 
	reporter_id INTEGER NOT NULL, 
	tip_id INTEGER, 
	reported_user_id INTEGER, 
	reason VARCHAR(200) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (reporter_id, tip_id), 
	FOREIGN KEY(reporter_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(tip_id) REFERENCES tips (id) ON DELETE CASCADE, 
	FOREIGN KEY(reported_user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE room_message_reports (
	message_id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (message_id, user_id), 
	FOREIGN KEY(message_id) REFERENCES room_messages (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE tip_reactions (
	tip_id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	value INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (tip_id, user_id), 
	FOREIGN KEY(tip_id) REFERENCES tips (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE votes (
	tip_id INTEGER NOT NULL, 
	voter_id INTEGER NOT NULL, 
	value VARCHAR(10) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (tip_id, voter_id), 
	FOREIGN KEY(tip_id) REFERENCES tips (id) ON DELETE CASCADE, 
	FOREIGN KEY(voter_id) REFERENCES users (id) ON DELETE CASCADE
);


-- Lock every table to the backend only (no policies = no access for public keys)

alter table places enable row level security;

alter table rooms enable row level security;

alter table sample_questions enable row level security;

alter table users enable row level security;

alter table buddy_requests enable row level security;

alter table class_tips enable row level security;

alter table email_otps enable row level security;

alter table plan_tasks enable row level security;

alter table room_messages enable row level security;

alter table tips enable row level security;

alter table unanswered_questions enable row level security;

alter table messages enable row level security;

alter table plan_progress enable row level security;

alter table reports enable row level security;

alter table room_message_reports enable row level security;

alter table tip_reactions enable row level security;

alter table votes enable row level security;


-- Speed up the searches the app runs most

create index if not exists tips_status_idx on tips (status, category, last_verified);

create index if not exists messages_chat_idx on messages (request_id, id);

create index if not exists buddy_senior_idx on buddy_requests (senior_id, status);
