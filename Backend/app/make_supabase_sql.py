# make_supabase_sql.py: writes Backend/db/supabase_schema.sql from the tables in db.py,
# so the Supabase SQL can never drift from the Python tables.
# Run from Backend/:   python -m app.make_supabase_sql
#
# You usually don't need the SQL file: with DATABASE_URL set, the backend creates
# these tables in Supabase by itself on first start and fills them from seed.py.
# The file is for pasting into Supabase -> SQL Editor if you prefer to create them by hand.

from pathlib import Path

from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import CreateIndex, CreateTable

from .db import Base

OUT = Path(__file__).resolve().parent.parent / "db" / "supabase_schema.sql"

HEADER = """-- supabase_schema.sql: SettleIn tables for Supabase (PostgreSQL).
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

"""


def main() -> None:
    """Writes the CREATE TABLE statements (PostgreSQL flavour) plus RLS lines."""
    parts = [HEADER]
    for table in Base.metadata.sorted_tables:   # parents before children
        parts.append(str(CreateTable(table).compile(dialect=postgresql.dialect())).strip() + ";\n")
        for index in table.indexes:
            parts.append(str(CreateIndex(index).compile(dialect=postgresql.dialect())).strip() + ";\n")
    parts.append("\n-- Lock every table to the backend only (no policies = no access for public keys)\n")
    for table in Base.metadata.sorted_tables:
        parts.append(f"alter table {table.name} enable row level security;\n")
    parts.append("\n-- Speed up the searches the app runs most\n")
    parts.append("create index if not exists tips_status_idx on tips (status, category, last_verified);\n")
    parts.append("create index if not exists messages_chat_idx on messages (request_id, id);\n")
    parts.append("create index if not exists buddy_senior_idx on buddy_requests (senior_id, status);\n")
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text("\n".join(parts), encoding="utf-8")
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()
