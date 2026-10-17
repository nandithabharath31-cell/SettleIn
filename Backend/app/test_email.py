# test_email.py: checks that real email sending works, before the demo.
# The SENDER is a separate team mailbox (Outlook.com or Gmail), never a PES account;
# the codes are delivered to the student's PES Outlook inbox.
# It sends one test code email using SMTP_USER / SMTP_PASS from Backend/.env
# (the team mailbox, e.g. settlein.mosaic@outlook.com or a team Gmail).
#
# Run from the Backend folder (with .venv active):
#   python -m app.test_email pes1ug26cs000@stu.pes.edu
# Expected: "Sent! Check the inbox (and Junk) of ..." and the email arrives.

import os
import sys

from .mailer import deliver, demo_mode, explain_error, mode_name, smtp_server


def main():
    """Sends a test email to the address given on the command line."""
    if len(sys.argv) < 2:
        print("Usage: python -m app.test_email <email address>")
        return
    if demo_mode():
        print("SMTP_USER and SMTP_PASS are empty in Backend/.env, so emails are NOT sent (demo mode).")
        print("Set up the TEAM mailbox (never a PES account): Outlook -> python -m app.outlook_setup, or Gmail -> SMTP_PASS. Then run this again.")
        return
    address = sys.argv[1]
    try:
        host, port = smtp_server()
        print(f"Sending from {os.getenv('SMTP_USER')} through {host}:{port} ({mode_name()}) ...")
        deliver(address, "SettleIn team", "123456", "login")
    except Exception as err:  # show any SMTP problem in plain words
        print(f"Sending failed: {explain_error(err)}")
        print(f"(Server said: {err})")
        return
    print(f"Sent! Check the inbox (and Junk) of {address}. The test code is 123456.")


if __name__ == "__main__":
    main()
