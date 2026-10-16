// api.js: every call from the frontend to our FastAPI backend lives here.
// Pages import these functions instead of calling fetch() themselves, so
// if the backend address or a route changes, we fix it in one place.
// The frontend only ever talks to our backend, never to Supabase or Gemini.

// Where the backend runs. (When we deploy in step 4.3, this changes.)
const API_URL = "http://localhost:8000";

// checkBackend: asks the backend's GET /health route if it's running.
// Takes: nothing.  Returns: the JSON answer, e.g. { status: "ok" }.
// Throws an error if the backend is off or answers with an error.
export async function checkBackend() {
  // fetch() sends a request over the network. It takes time, so it returns a
  // "promise"; await pauses this function until the answer arrives.
  // (await only works inside a function marked async.)
  const response = await fetch(`${API_URL}/health`);

  // response.ok is true for success codes (200–299).
  if (!response.ok) {
    throw new Error(`Backend answered with status ${response.status}`);
  }

  // The body arrives as text; .json() turns it into a JavaScript object.
  return response.json();
}
