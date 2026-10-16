# main.py: the SettleIn backend (FastAPI app).
# The React frontend will send requests here, and this server answers them.
# Later it will also talk to Supabase (our database) and Gemini (our AI),
# so that secret keys never reach the browser.
#
# Run it from the Backend folder with:
#   uvicorn main:app --reload --port 8000
# Then open http://localhost:8000/docs to see and try every route.

from fastapi import FastAPI

# Create the app. The title and description show up on the /docs page.
app = FastAPI(
    title="SettleIn API",
    description="Backend for SettleIn by Team MOSAIC: senior tips, Ask SettleIn and Hometown Buddy.",
)


# GET /  (the "home" route)
# A quick check that the server is running.
# Takes: nothing.  Returns: a small JSON message.
# @app.get("/") tells FastAPI: "when someone visits /, run this function".
@app.get("/")
def read_root():
    # Returning a Python dict: FastAPI turns it into JSON automatically.
    return {"message": "Hello from the SettleIn backend!", "status": "ok"}
