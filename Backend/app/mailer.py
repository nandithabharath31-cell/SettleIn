# mailer.py: sends the 6-digit codes by email (or prints them in demo mode).
#
# The SENDER is a separate team mailbox, never a PES account (team rule; a
# @pes.edu sender is refused). Codes are delivered to the student's
# @stu.pes.edu or the staff member's @pes.edu inbox (both are Outlook).
#
# Three ways to send, picked from Backend/.env:
#   1. Outlook with Microsoft sign-in (OAuth2, recommended for Outlook.com):
#        SMTP_USER=settlein.mosaic@outlook.com
#        MS_CLIENT_ID=<app id from Azure>   MS_REFRESH_TOKEN=<written by: python -m app.outlook_setup>
#   2. Password / app password (Gmail, or Outlook if Microsoft still allows it):
#        SMTP_USER=...  SMTP_PASS=...
#   3. Nothing set -> DEMO MODE: the code is printed in the backend terminal.

import base64
import os
import smtplib
import time
from email.message import EmailMessage

import httpx

CODE_MINUTES = 10
MS_TOKEN_URL = "https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token"
MS_SCOPE = "https://outlook.office.com/SMTP.Send offline_access"
_access_token = {"value": None, "expires": 0.0}   # remembered between emails (about 1 hour)


def sender() -> str:
    return os.getenv("SMTP_USER", "").strip()


def uses_oauth() -> bool:
    """True when Outlook OAuth (Microsoft sign-in) is set up."""
    return bool(os.getenv("MS_CLIENT_ID", "").strip() and os.getenv("MS_REFRESH_TOKEN", "").strip())


def demo_mode() -> bool:
    """True when no way of sending is set up: codes are printed in the console instead."""
    return not (sender() and (os.getenv("SMTP_PASS") or uses_oauth()))


def mode_name() -> str:
    """'demo', 'outlook-oauth' or 'smtp' (shown by /api/health)."""
    if demo_mode():
        return "demo"
    return "outlook-oauth" if uses_oauth() else "smtp"


def smtp_server() -> tuple[str, int]:
    """Which mail server to use, from SMTP_USER (or SMTP_HOST/SMTP_PORT if set).
      - Outlook.com / Hotmail / Live, or OAuth -> smtp-mail.outlook.com:587 (STARTTLS)
      - anything else (e.g. team Gmail)         -> smtp.gmail.com:465
    Raises ValueError for a PES account: we never put a real PES password in our app."""
    user = sender().lower()
    if user.endswith("pes.edu"):
        raise ValueError(
            "SMTP_USER is a PES account. Don't use a real PES password: create a separate team "
            "mailbox (Outlook.com or Gmail) for sending codes."
        )
    microsoft = uses_oauth() or user.endswith(("@outlook.com", "@hotmail.com", "@live.com", "@outlook.in"))
    host = os.getenv("SMTP_HOST") or ("smtp-mail.outlook.com" if microsoft else "smtp.gmail.com")
    port = int(os.getenv("SMTP_PORT") or (587 if microsoft else 465))
    return host, port


def outlook_access_token() -> str:
    """Swaps the saved refresh token for a short-lived access token (OAuth2).
    The refresh token comes from a one-time Microsoft sign-in (python -m app.outlook_setup)."""
    if _access_token["value"] and time.time() < _access_token["expires"] - 60:
        return _access_token["value"]
    tenant = os.getenv("MS_TENANT", "consumers")   # "consumers" = personal Outlook.com accounts
    r = httpx.post(
        MS_TOKEN_URL.format(tenant=tenant),
        data={
            "client_id": os.getenv("MS_CLIENT_ID", "").strip(),
            "grant_type": "refresh_token",
            "refresh_token": os.getenv("MS_REFRESH_TOKEN", "").strip(),
            "scope": MS_SCOPE,
        },
        timeout=20,
    )
    data = r.json()
    if r.status_code != 200:
        raise RuntimeError(f"Microsoft sign-in failed: {data.get('error')}: {data.get('error_description', '')[:160]}")
    _access_token["value"] = data["access_token"]
    _access_token["expires"] = time.time() + int(data.get("expires_in", 3600))
    return _access_token["value"]


def build_message(email: str, name: str, code: str, purpose: str) -> EmailMessage:
    """The code email. purpose: 'signup' (prove your email) or 'login' (log in)."""
    action = "log in to" if purpose == "login" else "finish signing up for"
    msg = EmailMessage()
    msg["Subject"] = f"{code} is your SettleIn {'login' if purpose == 'login' else 'verification'} code"
    msg["From"] = f"SettleIn <{sender()}>"
    msg["To"] = email
    msg.set_content(
        f"Hi {name},\n\n"
        f"Use this code to {action} SettleIn:\n\n    {code}\n\n"
        f"It works once and expires in {CODE_MINUTES} minutes.\n"
        "If you didn't ask for it, ignore this email: nobody can log in without the code.\n"
        "We will never ask for your PES password.\n\n— Team MOSAIC, SettleIn"
    )
    return msg


def deliver(email: str, name: str, code: str, purpose: str = "signup") -> None:
    """Emails the code, or prints it in demo mode. Raises an error if the mail server
    refuses (the caller turns that into a friendly message)."""
    if demo_mode():
        print(f"\n===== SettleIn DEMO MODE: {purpose} code for {email} is {code} =====\n", flush=True)
        return
    msg = build_message(email, name, code, purpose)
    host, port = smtp_server()
    if port == 465:
        smtp = smtplib.SMTP_SSL(host, port, timeout=20)       # Gmail: encrypted from the start
    else:
        smtp = smtplib.SMTP(host, port, timeout=20)           # Outlook: connect, then STARTTLS
        smtp.ehlo()
        smtp.starttls()
        smtp.ehlo()
    with smtp:
        if uses_oauth():
            # XOAUTH2: log in with the Microsoft access token instead of a password.
            auth = f"user={sender()}\x01auth=Bearer {outlook_access_token()}\x01\x01"
            code_, reply = smtp.docmd("AUTH", "XOAUTH2 " + base64.b64encode(auth.encode()).decode())
            if code_ != 235:
                raise smtplib.SMTPAuthenticationError(code_, reply)
        else:
            smtp.login(sender(), os.getenv("SMTP_PASS"))
        smtp.send_message(msg)


def explain_error(err: Exception) -> str:
    """Turns a mail-server error into a plain-English reason (for logs and test_email)."""
    text = str(err)
    if isinstance(err, (ValueError, RuntimeError)):
        return text
    if "basic authentication is disabled" in text.lower() or "5.7.139" in text:
        return ("Microsoft refused the password login (basic authentication is switched off). "
                "Use Microsoft sign-in instead: python -m app.outlook_setup (see docs/appdocs/S7-otp-login.md).")
    if "5.7.3" in text or "535" in text:
        return "Wrong email, password or token. Check SMTP_USER, then SMTP_PASS or rerun python -m app.outlook_setup."
    if "5.7.60" in text or "SendAsDenied" in text:
        return "Microsoft refused to send as this address: SMTP_USER must be the account that signed in."
    if "550" in text and ("spam" in text.lower() or "5.7.520" in text):
        return "Outlook blocked the email as possible spam (common for brand-new accounts). Send a few normal emails from it first, or verify the account."
    if isinstance(err, (TimeoutError, OSError)):
        return "Couldn't reach the mail server (internet or firewall problem)."
    return text
