# main.py: the SettleIn backend (FastAPI app).
# The React frontend will send requests here, and this server answers them.
# Later it will also talk to Supabase (our database) and Gemini (our AI),
# so that secret keys never reach the browser.
#
# Run it from the Backend folder with:
#   uvicorn main:app --reload --port 8000
# Then open http://localhost:8000/docs to see and try every route.

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Create the app. The title and description show up on the /docs page.
app = FastAPI(
    title="SettleIn API",
    description="Backend for SettleIn by Team MOSAIC: senior tips, Ask SettleIn and Hometown Buddy.",
)

# CORS: browsers block a page on one address (our React app on port 5173)
# from reading answers from another address (this API on port 8000),
# unless the API says that address is allowed. This list is that permission.
# 5174 is included because Vite moves to 5174 when 5173 is already in use.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


# GET /  (the "home" route)
# A quick check that the server is running.
# Takes: nothing.  Returns: a small JSON message.
# @app.get("/") tells FastAPI: "when someone visits /, run this function".
@app.get("/")
def read_root():
    # Returning a Python dict: FastAPI turns it into JSON automatically.
    return {"message": "Hello from the SettleIn backend!", "status": "ok"}


# GET /health
# Used by the frontend to check that the backend is reachable
# (shown as "Backend online" in the top bar).
# Takes: nothing.  Returns: {"status": "ok"}.
@app.get("/health")
def health():
    return {"status": "ok"}
