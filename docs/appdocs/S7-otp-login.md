# Step S7: Log in with a 6-digit code sent through Outlook

**Date/time:** 2026-10-18
**Owner:** Nanditha (with Claude Code); Avani for the Outlook setup
**Status:** Done in the app (works now in demo mode). Real emails need the one-time Outlook setup below.

## Goal
Students and PES staff log in with their PES email only: type `<SRN>@stu.pes.edu` or `name@pes.edu`, get a unique 6-digit code in their Outlook inbox, type it in, and they're in. No PES password is ever asked for or stored (team rule).

## How it works
```
Login page: "Email me a code"
   │  POST /api/auth/login-code {email}
   ▼
Backend: email is <SRN>@stu.pes.edu or name@pes.edu? account exists?
   │  new random 6-digit code (secrets module), only its HMAC hash saved, 10 min, 5 tries
   ▼
Sent FROM the team Outlook.com mailbox (Microsoft sign-in, OAuth2)  →  TO the student's PES Outlook inbox
   │  student types the code
   ▼
POST /api/auth/verify {login: email, code}  →  code checked, used up  →  login token (JWT)
```
- **No account yet?** A student email opens Register with the SRN filled in; a staff email opens Faculty sign-up with the email filled in.
- **Unverified account?** The same code also activates it.
- **Password login stays** as "Use password" (needed for the demo accounts).
- **Security fix:** `/api/auth/verify` used to give a token to an already-verified account *without checking the code*. It now always checks the code.

## Files created / changed
| File | Change | Why |
|------|--------|-----|
| `Backend/app/mailer.py` | New (mail code moved out of `security.py`) | Sends codes: Outlook OAuth2 (XOAUTH2), password SMTP, or demo mode; refuses a PES sender |
| `Backend/app/outlook_setup.py` | New | One-time Microsoft sign-in (device code flow); saves `MS_REFRESH_TOKEN` in `.env` |
| `Backend/app/auth_routes.py` | `POST /api/auth/login-code`; verify always checks the code | Code login + security fix |
| `Backend/app/security.py` | `send_code(..., purpose)` | "login" vs "signup" email wording |
| `Backend/app/test_email.py`, `main.py` | Use `mailer`; `/api/health` shows `email: demo / smtp / outlook-oauth` | Testing |
| `Frontend/src/pages/Login.jsx` | "Email me a code" (default) / "Use password" | New login screen |
| `Frontend/src/pages/Verify.jsx`, `Register.jsx`, `RegisterFaculty.jsx`, `App.jsx`, `api.js`, `Auth.css` | Login-code wiring, pre-filled sign-up | |

## New concepts explained
- **OTP (one-time password):** a code that works once and expires. Ours: 6 random digits from Python's `secrets` (unpredictable), stored only as a keyed hash.
- **OAuth2 / "Sign in with Microsoft":** instead of giving our app the mailbox password, you sign in to Microsoft once and approve "SettleIn may send email as this mailbox". Microsoft gives us a **refresh token** (kept in `.env`) that can be swapped for short-lived access tokens. Microsoft has switched off plain-password sending for Outlook.com, so this is the way that works.
- **Device code flow:** the setup script shows a short code; you enter it at microsoft.com/link in any browser and sign in there. The script never sees the password.

## Set up real Outlook emails (one time, about 15 minutes)
You need a **team** Outlook.com mailbox, e.g. `settlein.mosaic@outlook.com` (free at outlook.com, its own new password). Never a PES account: the backend refuses `@pes.edu` senders.

**A. Register a small "app" with Microsoft (gives us MS_CLIENT_ID)**
1. Go to https://portal.azure.com and sign in **as the team mailbox**. No paid subscription is needed for this.
2. Search **App registrations** → **New registration**.
   - Name: `SettleIn Mailer`
   - Supported account types: **Personal Microsoft accounts only**
   - Redirect URI: leave empty → **Register**.
3. Copy the **Application (client) ID** shown on the overview page.
4. Left menu **Authentication** → scroll to **Advanced settings** → **Allow public client flows: Yes** → **Save**.

**B. Put it in `Backend/.env`** (never in `.env.example`, chat or GitHub):
```
SMTP_USER=settlein.mosaic@outlook.com
MS_CLIENT_ID=<the Application (client) ID>
```

**C. Sign in once** (from `Backend/`, venv active):
```
python -m app.outlook_setup
```
It prints a link (microsoft.com/link) and a short code. Open the link, type the code, sign in **as the team mailbox**, click **Accept**. It saves `MS_REFRESH_TOKEN` into `Backend/.env` (never printed).

**D. Test, then restart**
```
python -m app.test_email pes1ug26cs000@stu.pes.edu
```
"Sent!" → check that PES Outlook inbox (and **Junk** the first time). Restart the backend; `/api/health` now shows `"email": "outlook-oauth"`.

### If it fails
| Message | Fix |
|---------|-----|
| `AADSTS700038 ... not a valid application identifier` | `MS_CLIENT_ID` copied wrong |
| `AADSTS7000218` / "public client" | Step A4: Allow public client flows = Yes |
| `unauthorized_client` / account type | Step A2: choose **Personal Microsoft accounts only** |
| `535 5.7.139` / "SmtpClientAuthentication is disabled" | In Outlook.com: Settings → Mail → Forwarding and IMAP → turn on POP/IMAP access, wait a few minutes, retry |
| `550 5.7.520` / spam | Brand-new mailboxes are limited: send a few normal emails from it first |
| Azure won't let you register an app | Use the Gmail fallback in [S1-S2-login.md](S1-S2-login.md) (codes still land in PES Outlook) |

Until this is done the app runs in **demo mode**: codes appear in the backend terminal and everything else works the same.

## How to run and test (demo mode)
1. Backend + frontend running. Login page → **Email me a code** → `pes1ug26cs999@stu.pes.edu` → **Email me a 6-digit code**.
2. Backend terminal: `SettleIn DEMO MODE: login code for pes1ug26cs999@stu.pes.edu is 123456` → type it → Home as Priya.
3. Try `anitharao@pes.edu` (faculty), a new SRN email (opens Register with the SRN filled in), and `x@gmail.com` (refused).

Tests: 24 code-login checks (incl. the Outlook XOAUTH2 path with Microsoft faked), 18 login checks, 57 feature checks and 11 browser checks pass.

## What judges might ask
- **Why codes instead of passwords?** Nothing to forget or leak, and each login proves the person still owns the PES inbox.
- **Can someone log in as another student?** Only with the code from that student's PES inbox; codes are random, expire in 10 minutes, allow 5 tries and work once.
- **Do you store PES passwords?** Never. We don't ask for them; the sending mailbox is a separate team account using Microsoft sign-in.
