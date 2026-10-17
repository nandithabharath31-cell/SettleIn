# The "app" package: all the backend code that main.py uses.
# Loading Backend/.env here, first, means every module below can read its
# settings (DATABASE_URL, JWT_SECRET, SMTP_USER, GEMINI_API_KEY) with os.getenv.
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
