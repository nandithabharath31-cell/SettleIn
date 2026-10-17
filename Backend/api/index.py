# api/index.py: the entry point Vercel uses to run our FastAPI backend.
# Vercel runs Python files in the api/ folder as serverless functions.
# vercel.json sends EVERY request (/api/health, /api/tips, /docs...) here,
# and FastAPI's normal routing takes over. Locally we still use:
#   uvicorn main:app --reload --port 8000

import sys
from pathlib import Path

# Make Backend/ importable (main.py and the app/ package live one folder up).
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from main import app  # noqa: E402,F401  (Vercel looks for a variable named "app")
