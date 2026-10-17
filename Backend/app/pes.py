# pes.py: reads a PES SRN (Student Registration Number) like PES1UG26CS000.
#   PES | 1 (campus: 1 = RR, 2 = EC) | UG (level) | 26 (intake year 2026) | CS (branch) | 117 (roll)
# The role (fresher or senior) comes ONLY from the intake year, so nobody can
# choose to be a senior. The same rules are copied in Frontend/src/pes.js
# to show badges while typing; this file is the one that really decides.

import os
import re

SRN_PATTERN = re.compile(r"^PES([12])(UG|PG)(\d{2})([A-Z]{2})(\d{3})$")
EMAIL_DOMAIN = "stu.pes.edu"
FRESHER_INTAKE_YEAR = int(os.getenv("FRESHER_INTAKE_YEAR", "2026"))

# Branch code in the SRN -> branch shown in the app. Add a programme = add one line.
BRANCH_CODES = {
    "CS": "CSE (Core)",
    "AM": "CSE (AI & ML)",
    "EC": "ECE",
    "EE": "EEE",
    "ME": "Mechanical",
    "BT": "Biotechnology",
}


def parse_srn(srn: str) -> dict:
    """Checks an SRN and works out who the student is.
    Takes: the SRN as typed (any case, spaces allowed around it).
    Returns: {srn, email, campus, intake_year, branch, role, year_of_study}.
    Raises ValueError with a friendly message if the SRN isn't valid."""
    srn = srn.strip().upper()
    match = SRN_PATTERN.match(srn)
    if not match:
        raise ValueError("SRN should look like PES1UG26CS000")

    campus_digit, _level, yy, branch_code, _roll = match.groups()
    if branch_code not in BRANCH_CODES:
        raise ValueError("Branch code not recognised — contact support")

    intake_year = 2000 + int(yy)
    year_of_study = FRESHER_INTAKE_YEAR - intake_year + 1
    if year_of_study < 1:
        raise ValueError("This SRN's intake year hasn't started yet")
    if year_of_study > 4:
        raise ValueError("SettleIn is for current students (1st to 4th year)")

    return {
        "srn": srn,
        "email": f"{srn}@{EMAIL_DOMAIN}".lower(),
        "campus": "RR" if campus_digit == "1" else "EC",
        "intake_year": intake_year,
        "branch": BRANCH_CODES[branch_code],
        "role": "fresher" if year_of_study == 1 else "senior",
        "year_of_study": year_of_study,
    }


# Faculty (mystery feature, D-30): official staff email = their name without
# spaces + @pes.edu, e.g. anitharao@pes.edu or anitha.rao@pes.edu.
# Students use @stu.pes.edu, a different domain, so they can't sign up as faculty.
FACULTY_EMAIL = re.compile(r"^[a-z]+(\.[a-z]+)*@pes\.edu$")


def parse_faculty_email(email: str) -> str:
    """Checks a faculty email. Returns it in lower case, or raises ValueError."""
    email = email.strip().lower()
    if email.endswith("@stu.pes.edu"):
        raise ValueError("That's a student email. Students sign up with their SRN")
    if not FACULTY_EMAIL.match(email):
        raise ValueError("Use your official PES staff email, like anitharao@pes.edu")
    return email


def check_password_rule(password: str) -> None:
    """Raises ValueError unless the password has 8+ characters with a letter and a number."""
    if len(password) < 8:
        raise ValueError("Password needs at least 8 characters")
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise ValueError("Password needs at least one letter and one number")
