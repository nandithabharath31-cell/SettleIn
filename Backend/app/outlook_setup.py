# outlook_setup.py: one-time Microsoft sign-in so SettleIn can send codes from the
# TEAM Outlook.com mailbox (never a PES account) without storing its password.
#
# Before running: Backend/.env has
#   SMTP_USER=<team mailbox>@outlook.com
#   MS_CLIENT_ID=<Application (client) ID of your Azure app registration>
# Run from Backend/ (venv active):   python -m app.outlook_setup
# It shows a short code; open the link, sign in AS THE TEAM MAILBOX, allow access.
# The resulting refresh token is written into Backend/.env as MS_REFRESH_TOKEN
# (it is never printed). Then test with: python -m app.test_email <your PES email>
#
# How it works ("device code flow", OAuth2): Microsoft gives this script a code,
# you approve it in the browser, and Microsoft gives the script a token that
# lets it send email as that mailbox - and nothing else (scope SMTP.Send).

import os
import time
from pathlib import Path

import httpx

from .mailer import MS_SCOPE

ENV_FILE = Path(__file__).resolve().parent.parent / ".env"
BASE = "https://login.microsoftonline.com/{tenant}/oauth2/v2.0"


def save_to_env(key: str, value: str) -> None:
    """Sets KEY=value in Backend/.env (replaces the line if it exists, else adds it)."""
    lines = ENV_FILE.read_text(encoding="utf-8").splitlines() if ENV_FILE.exists() else []
    for i, line in enumerate(lines):
        if line.startswith(f"{key}="):
            lines[i] = f"{key}={value}"
            break
    else:
        lines.append(f"{key}={value}")
    ENV_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    """Runs the device code sign-in and stores the refresh token."""
    client_id = os.getenv("MS_CLIENT_ID", "").strip()
    sender = os.getenv("SMTP_USER", "").strip()
    tenant = os.getenv("MS_TENANT", "consumers")
    if not client_id or not sender:
        print("Put these in Backend/.env first, then run again:")
        print("  SMTP_USER=<team mailbox>@outlook.com")
        print("  MS_CLIENT_ID=<Application (client) ID from portal.azure.com>")
        print("Steps: docs/appdocs/S7-otp-login.md")
        return
    if sender.lower().endswith("pes.edu"):
        print("SMTP_USER must be the TEAM mailbox, never a PES account.")
        return

    r = httpx.post(f"{BASE.format(tenant=tenant)}/devicecode", data={"client_id": client_id, "scope": MS_SCOPE}, timeout=20)
    start = r.json()
    if r.status_code != 200:
        print("Microsoft refused:", start.get("error"), "-", start.get("error_description", "")[:300])
        print("Check MS_CLIENT_ID, that the app allows personal Microsoft accounts, and 'Allow public client flows' = Yes.")
        return

    print("\n1. Open:", start["verification_uri"])
    print("2. Enter this code:", start["user_code"])
    print(f"3. Sign in as {sender} and click Accept.\n")
    print("Waiting for you to finish in the browser...")

    interval = int(start.get("interval", 5))
    deadline = time.time() + int(start.get("expires_in", 900))
    while time.time() < deadline:
        time.sleep(interval)
        t = httpx.post(
            f"{BASE.format(tenant=tenant)}/token",
            data={"grant_type": "urn:ietf:params:oauth:grant-type:device_code", "client_id": client_id,
                  "device_code": start["device_code"]},
            timeout=20,
        )
        data = t.json()
        if t.status_code == 200:
            save_to_env("MS_REFRESH_TOKEN", data["refresh_token"])
            print("\nSigned in. MS_REFRESH_TOKEN saved in Backend/.env (not shown).")
            print("Next: python -m app.test_email <your PES email>   then restart the backend.")
            return
        error = data.get("error")
        if error == "authorization_pending":
            continue
        if error == "slow_down":
            interval += 5
            continue
        print("Sign-in stopped:", error, "-", data.get("error_description", "")[:300])
        return
    print("Took too long. Run python -m app.outlook_setup again.")


if __name__ == "__main__":
    main()
