// api.js: every call from the frontend to our FastAPI backend lives here.
// Pages import these functions instead of calling fetch() themselves, so
// if the backend address or a route changes, we fix it in one place.
// The frontend only ever talks to our backend, never to Supabase or Gemini.

// Where the backend runs. Normally http://localhost:8000; it can be changed
// without editing code by setting VITE_API_URL (e.g. in Frontend/.env.local).
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

// The login token is kept in the browser's localStorage, so the student
// stays logged in after closing the tab (until they log out).
const TOKEN_KEY = "settlein_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}

// ApiError: an error that also remembers the HTTP status and the backend's
// "detail" (e.g. 403 with { code: "not_verified" }), so pages can react to it.
export class ApiError extends Error {
  constructor(message, status, detail) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

// apiFetch: sends one request to the backend and returns the JSON answer.
// Takes: path like "/api/me", and optional method + body (a JS object).
// Adds the login token as "Authorization: Bearer <token>" when we have one.
// Throws an ApiError with a readable message if the backend says no.
async function apiFetch(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  // fetch() sends the request; await waits for the answer to arrive.
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the SettleIn server. Is the backend running?", 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // FastAPI puts the reason in "detail": a sentence, an object, or (for a
    // missing field, status 422) a list of problems.
    const detail = data.detail;
    let message = "Something went wrong";
    if (typeof detail === "string") message = detail;
    else if (Array.isArray(detail)) message = `Please check: ${detail.map((d) => d.loc?.at(-1)).join(", ")}`;
    else if (detail?.code === "not_verified") message = "Enter the code we sent to your PES email";
    throw new ApiError(message, response.status, detail);
  }
  return data;
}

// checkBackend: is the backend (and its database) running? Returns { status: "ok", ... }.
export function checkBackend() {
  return apiFetch("/api/health");
}

// ---------- accounts (sprint step S2) ----------

// register: creates an account (inactive until the code is entered).
// Takes: { name, srn, password, stay, home_state, languages, buddy_opt_in }.
// Returns: { email, demo_mode }.
export function register(form) {
  return apiFetch("/api/auth/register", { method: "POST", body: form });
}

// registerFaculty: PES staff sign-up with their official name@pes.edu email (D-30).
// Takes: { name, email, password, department, subjects }. Returns: { email, demo_mode }.
export function registerFaculty(form) {
  return apiFetch("/api/auth/register-faculty", { method: "POST", body: form });
}

// verifyCode: checks the 6-digit code. "loginValue" is the SRN (students) or
// the email (faculty). Returns { token, user } and saves the token.
export async function verifyCode(loginValue, code) {
  const data = await apiFetch("/api/auth/verify", {
    method: "POST",
    body: { login: loginValue, code },
  });
  saveToken(data.token);
  return data;
}

// resendCode: asks for a new code (allowed once every 60 seconds).
export function resendCode(loginValue) {
  return apiFetch("/api/auth/resend", { method: "POST", body: { login: loginValue } });
}

// requestLoginCode: "log in with a code". Emails a unique 6-digit code to a PES
// email (<SRN>@stu.pes.edu or name@pes.edu). Then call verifyCode(email, code).
// Returns { email, demo_mode }. No account yet -> ApiError with detail.code "no_account".
export function requestLoginCode(email) {
  return apiFetch("/api/auth/login-code", { method: "POST", body: { email } });
}

// login: SRN or PES email + password. Returns { token, user } and saves the token.
export async function login(loginValue, password) {
  const data = await apiFetch("/api/auth/login", {
    method: "POST",
    body: { login: loginValue, password },
  });
  saveToken(data.token);
  return data;
}

// updateMe: "Edit my details". Returns the updated profile.
export function updateMe(profile) {
  return apiFetch("/api/me", { method: "PUT", body: profile });
}

// getMe: the logged-in student's profile (needs a saved token).
export function getMe() {
  return apiFetch("/api/me");
}

// ---------- features ----------
// Each function below is one backend route. They all need login (the token
// is added by apiFetch) and return the backend's JSON answer.

export const getHome = () => apiFetch("/api/home");
export const getPlaces = () => apiFetch("/api/places");
export const getPlan = () => apiFetch("/api/plan");
export const toggleTask = (taskId) => apiFetch(`/api/plan/${taskId}/toggle`, { method: "POST" });
export const getSampleQuestions = () => apiFetch("/api/sample-questions");
export const ask = (question) => apiFetch("/api/ask", { method: "POST", body: { question } });

// Senior Tips
export const getTips = (category = "", sort = "top") =>
  apiFetch(`/api/tips?category=${encodeURIComponent(category)}&sort=${sort}`);
// reactTip: 👍 ("up") or 👎 ("down") a verified tip; the same again undoes it. Returns the updated tip.
export const reactTip = (id, value) =>
  apiFetch(`/api/tips/${id}/react`, { method: "POST", body: { value } });
export const getTipsToVerify = () => apiFetch("/api/tips/to-verify");
export const getMyTips = () => apiFetch("/api/tips/mine");
export const addTip = (tip) => apiFetch("/api/tips", { method: "POST", body: tip });
export const editTip = (id, tip) => apiFetch(`/api/tips/${id}`, { method: "PUT", body: tip });
export const voteTip = (id, value) =>
  apiFetch(`/api/tips/${id}/vote`, { method: "POST", body: { value } });
export const reportTip = (id, reason = "") =>
  apiFetch(`/api/tips/${id}/report`, { method: "POST", body: { reason } });
export const getUnanswered = () => apiFetch("/api/unanswered");

// Class tips from PES faculty (mystery feature)
export const getClassTips = (subject = "") =>
  apiFetch(`/api/class-tips?subject=${encodeURIComponent(subject)}`);
export const addClassTip = (tip) => apiFetch("/api/class-tips", { method: "POST", body: tip });
export const deleteClassTip = (id) => apiFetch(`/api/class-tips/${id}`, { method: "DELETE" });

// Hometown Buddy + chat
export const getBuddies = () => apiFetch("/api/buddies");
// sayHi: to a senior (mentor) or another fresher (batchmate, D-34).
export const sayHi = (toId) =>
  apiFetch("/api/buddies/request", { method: "POST", body: { to_id: toId } });
export const respondRequest = (id, action) =>
  apiFetch(`/api/buddies/${id}/respond`, { method: "POST", body: { action } });
export const reportBuddy = (id, reason = "") =>
  apiFetch(`/api/buddies/${id}/report`, { method: "POST", body: { reason } });
export const getChats = () => apiFetch("/api/chats");
export const getMessages = (requestId, after = 0) =>
  apiFetch(`/api/chats/${requestId}/messages?after=${after}`);
// Hometown room (one group chat per home state, D-34)
export const getRoom = (after = 0) => apiFetch(`/api/rooms/mine?after=${after}`);
export const postRoomMessage = (body) => apiFetch("/api/rooms/mine/messages", { method: "POST", body: { body } });
export const reportRoomMessage = (id) => apiFetch(`/api/rooms/messages/${id}/report`, { method: "POST" });
export const sendMessage = (requestId, body) =>
  apiFetch(`/api/chats/${requestId}/messages`, { method: "POST", body: { body } });
