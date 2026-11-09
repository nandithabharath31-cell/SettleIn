# seed.py: fills an empty database with the team's data and demo accounts.
# Runs by itself when the server starts and there are no users yet.
# To wipe and refill: from Backend/, run   python -m app.seed --reset
#
# Data comes from the team's CSV files in docs/database/data/:
#   places.csv, plan_tasks.csv, tips.csv (team tips, start unverified), sample_questions.csv
# plus a few extras below (metro + bus stop pins, senior tips, faculty class tips).
#
# Demo logins (pre-verified, no code needed):
#   Fresher Priya    PES1UG26CS999          demo1234
#   Senior Anjali    PES1UG24CS101          senior1234   (Rahul, Meera, Kiran: same password)
#   Faculty Anitha   anitharao@pes.edu      faculty1234  (mystery feature, D-30)

import csv
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from sqlalchemy import func, select

from .db import (
    Base, BuddyRequest, ClassTip, Message, Place, PlanTask, Room, RoomMessage, SampleQuestion,
    SessionLocal, Tip, TipReaction, User, Vote, create_tables, engine,
)
from .pes import parse_srn
from .security import hash_password

DATA_DIR = Path(__file__).resolve().parents[2] / "docs" / "database" / "data"

# (name, SRN, password, stay, home state, languages)
STUDENTS = [
    ("Priya", "PES1UG26CS999", "demo1234", "hostel", "Kerala", "Malayalam, English"),
    ("Karthik", "PES1UG26EC201", "demo1234", "pg", "Tamil Nadu", "Tamil, English"),
    ("Anjali", "PES1UG24CS101", "senior1234", "hostel", "Kerala", "Malayalam, English, Hindi"),
    ("Rahul", "PES1UG23CS045", "senior1234", "pg", "Karnataka", "Kannada, English"),
    ("Meera", "PES1UG25EC012", "senior1234", "hostel", "Kerala", "Malayalam, English"),
    ("Kiran", "PES1UG24ME077", "senior1234", "pg", "Tamil Nadu", "Tamil, English"),
    # More freshers, so "Freshers like you" (batchmates, D-34) has people to meet
    ("Aditi", "PES1UG26AM310", "demo1234", "hostel", "Kerala", "Malayalam, English"),
    ("Sneha", "PES1UG26EC105", "demo1234", "pg", "Kerala", "Malayalam, English, Hindi"),
    ("Rohan", "PES1UG26CS222", "demo1234", "hostel", "Karnataka", "Kannada, English"),
]

# (name, email, password, department, subjects) - sample staff, not real people
FACULTY = [
    ("Dr. Anitha Rao", "anitharao@pes.edu", "faculty1234", "Mechanical Engineering", "Engineering Mechanics"),
    ("Prof. Suresh Kumar", "suresh.kumar@pes.edu", "faculty1234", "Mathematics", "Engineering Mathematics I"),
]

# Extra pins the plan needs (approximate locations).
EXTRA_PLACES = [
    ("Banashankari Metro Station", "Transport", 12.915459, 77.573598, "5 am – 11 pm", "Green Line. Nearest metro to campus; take an auto or bus."),
    ("Campus bus stop (outside Gate 3)", "Transport", 12.936420, 77.535300, "", "BMTC buses towards Banashankari TTMC."),
]

# Plan task -> map pin (where the task's "where to go" text isn't an exact place name).
TASK_PLACES = {
    "Locate the nearby pharmacy": "Life Care Medicals 15",
    "Buy room essentials & stationery": "Nagneshi Stationary and Xerox",
    "Get a Metro Smart Card / set up the Namma Metro app": "Banashankari Metro Station",
    "Map out local bus routes & stops": "Campus bus stop (outside Gate 3)",
    "Find affordable local food spots": "Taaza Thindi",
    "Walk to your classes & locate lecture halls": "PES University Main Gate",
}

# Day-scholar tasks (D-35): for students who live at home or with family and travel in.
# SAMPLE content written for the demo: the team should check and edit it.
# (day, day_title, order, task, category, where to go, place name, what to carry, senior tip)
DAY_SCHOLAR_TASKS = [
    (1, "Arrive & settle", 4, "Plan your daily commute", "Transport", "Banashankari Metro / campus bus stop",
     "Banashankari Metro Station", "Student ID, UPI or a metro card",
     "Try the route once before the first day, so the first morning isn't stressful."),
    (2, "Campus Basics", 4, "Find a place to spend free periods", "College", "Library near GJBC", "",
     "Laptop, charger and a water bottle",
     "Day scholars don't have a room to go back to; the library is the quietest place to wait between classes."),
    (3, "Food & Essentials", 4, "Sort out lunch on campus", "Food", "PES Food Court", "PES Food Court",
     "UPI or some cash", "Bring lunch from home on busy days; the food court gets crowded around noon."),
    (5, "Academics", 4, "Plan safe travel for late labs", "Safety", "SettleIn Emergency Card", "",
     "Phone with emergency contacts saved",
     "If a lab runs late, tell someone at home and travel back with a classmate."),
]


def ensure_day_scholar_tasks(db) -> None:
    """Adds the day-scholar plan tasks if this database doesn't have them yet
    (new databases and older ones, e.g. our Supabase). Safe to run every start."""
    if db.scalar(select(func.count()).select_from(PlanTask).where(PlanTask.applies_to == "day")):
        return
    places = {p.name: p.id for p in db.scalars(select(Place))}
    for day, title, order, task, cat, where, place, carry, tip in DAY_SCHOLAR_TASKS:
        db.add(PlanTask(day=day, day_title=title, task_order=order, task=task, category=cat, applies_to="day",
                        where_to_go=where, place_id=places.get(place), what_to_carry=carry, senior_tip=tip))
    db.commit()
    print("Added day-scholar plan tasks (sample, D-35).", flush=True)


# Senior tips (author, title, body max 200 chars, category, place name or "", voters)
# 3 "true" votes from other seniors = Verified.
SENIOR_TIPS = [
    ("Anjali", "Closest xerox to the gate", "Nagneshi is the nearest xerox and stationery shop. WhatsApp your PDF before you walk over so it's ready, and carry change for small amounts.", "Print", "Nagneshi Stationary and Xerox", ["Rahul", "Meera", "Kiran"]),
    ("Rahul", "Binding and bulk prints", "For spiral binding or big print jobs before submissions, Sri Vinayaka Book Binders is a 3-minute walk and open till 9 pm.", "Print", "Sri Vinayaka Book Binders & Xerox", ["Anjali", "Meera", "Kiran"]),
    ("Meera", "Proper South Indian lunch", "Nammura Oota does full South Indian meals, but only 12:30 to 3:30 pm. Go right after your morning classes.", "Food", "Nammura Oota", ["Anjali", "Rahul", "Kiran"]),
    ("Kiran", "Late dinner option", "Wok On Roll is open till 11 pm, good when the mess is closed or you skipped dinner during labs.", "Food", "Wok On Roll", ["Anjali", "Rahul", "Meera"]),
    ("Anjali", "Breakfast before class", "Taaza Thindi opens at 7 am: quick idli or dosa before an early class. It also reopens at 4 pm.", "Food", "Taaza Thindi", ["Rahul", "Meera", "Kiran"]),
    ("Meera", "Medicines at night", "Life Care Medicals is open till midnight. Keep paracetamol and ORS in your room for freshers' fever.", "Health", "Life Care Medicals 15", ["Anjali", "Rahul", "Kiran"]),
    ("Rahul", "Bigger pharmacy", "MedPlus on Girinagar 80 Feet Road has most medicines in stock and is open 7 am to 11 pm.", "Health", "MedPlus Girinagar 80 Feet Road", ["Anjali", "Meera", "Kiran"]),
    ("Anjali", "Metro to the city", "Banashankari is the nearest metro (Green Line). Take an auto or bus there, and buy a smart card on day one.", "Transport", "Banashankari Metro Station", ["Rahul", "Meera", "Kiran"]),
    ("Kiran", "Bus from campus", "BMTC buses stop outside Gate 3. Always ask the conductor if the bus goes via your stop; the tracking app is often late.", "Transport", "Campus bus stop (outside Gate 3)", ["Anjali", "Rahul", "Meera"]),
    ("Meera", "Which SIM works", "Jio has the best signal inside the hostel. Carry Aadhaar and one photo to the mobile shop near the park.", "SIM", "", ["Anjali", "Rahul", "Kiran"]),
    ("Rahul", "No water in the hostel", "Tell the warden first, then write it in the hostel complaint register so it's on record. Keep a filled bottle as backup.", "Hostel", "", ["Anjali", "Meera", "Kiran"]),
    ("Kiran", "Slow hostel Wi-Fi", "Hostel Wi-Fi is slowest from 9 to 11 pm. Download lecture videos in the library or early morning.", "Hostel", "", ["Anjali", "Rahul", "Meera"]),
    ("Anjali", "Lost ID card", "Report a lost ID card at the admin office in GJBC with your fee receipt; you need the ID for the library and exams.", "College", "", ["Rahul", "Meera", "Kiran"]),
    ("Meera", "UPI without a local bank", "Your home-state bank account works fine with GPay or PhonePe. Keep some cash for autos and small shops.", "Banking", "", ["Anjali", "Rahul", "Kiran"]),
    ("Rahul", "Laundry routine", "Use a labelled bucket at the terrace laundry and never drop heavy blankets there; wash them at a laundromat instead.", "Laundry", "", ["Anjali", "Meera", "Kiran"]),
    # Waiting for verification (for the Help verify demo): 2 votes, needs 1 more.
    ("Kiran", "Food court timing", "The PES Food Court is least crowded before 12:15; after that the queue takes 20 minutes.", "Food", "PES Food Court", ["Rahul", "Meera"]),
]

# Mystery feature: faculty class tips (author email, subject, category, body). Sample content.
CLASS_TIPS = [
    ("anitharao@pes.edu", "Engineering Mechanics", "Textbooks", "Bring the prescribed Engineering Mechanics textbook to every class. We solve problems straight from its exercises."),
    ("anitharao@pes.edu", "Engineering Mechanics", "Notebooks", "Keep a separate notebook only for Mechanics problems. I check it before each unit test."),
    ("anitharao@pes.edu", "Engineering Mechanics", "Exams", "Always draw the free-body diagram first. Half the marks in each problem are for the diagram."),
    ("suresh.kumar@pes.edu", "Engineering Mathematics I", "Assignments", "Attempt the tutorial sheet before the tutorial hour; we only discuss doubts, not full solutions."),
    ("suresh.kumar@pes.edu", "Engineering Mathematics I", "Attendance", "Tutorial attendance counts towards the 85% requirement, same as lectures."),
]


def read_csv(name: str) -> list[dict]:
    """Reads one CSV from docs/database/data as a list of dicts (column name -> value)."""
    with open(DATA_DIR / name, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def seed(db) -> None:
    """Adds the team data and demo accounts. Expects an empty database."""
    people = {}
    for name, srn, password, stay, state, langs in STUDENTS:
        info = parse_srn(srn)
        user = User(
            srn=info["srn"], email=info["email"], name=name,
            password_hash=hash_password(password), role=info["role"],
            year_of_study=info["year_of_study"], branch=info["branch"], campus=info["campus"],
            stay=stay, home_state=state, languages=langs, buddy_opt_in=True, is_verified=True,
        )
        db.add(user)
        people[name] = user
    for name, email, password, dept, subjects in FACULTY:
        user = User(
            srn=None, email=email, name=name, password_hash=hash_password(password),
            role="faculty", year_of_study=None, department=dept, subjects=subjects,
            buddy_opt_in=False, is_verified=True,
        )
        db.add(user)
        people[email] = user

    places = {}
    for row in read_csv("places.csv"):
        place = Place(
            name=row["name"], category=row["category"], lat=float(row["lat"]), lng=float(row["lng"]),
            timings=row["timings"], description=row["description"],
        )
        db.add(place)
        places[place.name] = place
    for name, cat, lat, lng, timings, desc in EXTRA_PLACES:
        place = Place(name=name, category=cat, lat=lat, lng=lng, timings=timings, description=desc)
        db.add(place)
        places[name] = place
    db.flush()  # gives every new row its id, so other rows can point to them

    for row in read_csv("plan_tasks.csv"):
        place = places.get(row["where_to_go"]) or places.get(TASK_PLACES.get(row["task"], ""))
        db.add(PlanTask(
            day=int(row["day"]), day_title=row["day_title"], task_order=int(row["task_order"]),
            task=row["task"], category=row["category"], applies_to=row["applies_to"],
            where_to_go=row["where_to_go"], place_id=place.id if place else None,
            what_to_carry=row["what_to_carry"], senior_tip=row["senior_tip"],
        ))

    for row in read_csv("sample_questions.csv"):
        db.add(SampleQuestion(question=row["question"], category=row["category"]))

    # Team tips from tips.csv: as in 02_after_import.sql, only senior-written tips start
    # verified, so these wait in "Help verify" for 3 seniors.
    for row in read_csv("tips.csv"):
        place = places.get(row["place_name"])
        db.add(Tip(
            author_id=None, title=row["title"], body=row["body"], category=row["category"],
            place_name=row["place_name"], place_id=place.id if place else None,
            source=row["source"] or "team", status="unverified",
        ))

    stamp = datetime.now(timezone.utc) - timedelta(days=2)
    for author, title, body, cat, place_name, voters in SENIOR_TIPS:
        place = places.get(place_name)
        verified = len(voters) >= 3
        tip = Tip(
            author_id=people[author].id, title=title, body=body, category=cat,
            place_name=place_name, place_id=place.id if place else None, source="senior",
            status="verified" if verified else "unverified",
            last_verified=stamp if verified else None,
        )
        db.add(tip)
        db.flush()
        for voter in voters:
            db.add(Vote(tip_id=tip.id, voter_id=people[voter].id, value="true"))
        if verified:
            # Sample 👍/👎 ratings (D-32): a few students found it helpful, now and then one didn't.
            raters = [n for n in ("Priya", "Karthik", "Anjali", "Rahul", "Meera", "Kiran") if n != author]
            n = len(tip.body) % 4 + 2                     # 2 to 5 ratings, varied per tip
            for i, name in enumerate(raters[:n]):
                value = -1 if (i == n - 1 and len(tip.title) % 3 == 0) else 1
                db.add(TipReaction(tip_id=tip.id, user_id=people[name].id, value=value))

    for email, subject, cat, body in CLASS_TIPS:
        db.add(ClassTip(author_id=people[email].id, subject=subject, category=cat, body=body))

    # Hometown Buddy demo: Priya (Kerala) is already Anjali's buddy with a short chat;
    # Karthik has a pending request to Anjali so the senior can accept it live.
    accepted = BuddyRequest(fresher_id=people["Priya"].id, senior_id=people["Anjali"].id, status="accepted")
    db.add(accepted)
    db.add(BuddyRequest(fresher_id=people["Karthik"].id, senior_id=people["Anjali"].id, status="pending"))
    # Batchmates (D-34): Aditi (also from Kerala) said hi to Priya, waiting for her answer.
    db.add(BuddyRequest(fresher_id=people["Aditi"].id, senior_id=people["Priya"].id, status="pending", kind="peer"))
    # Hometown room for Kerala with a few friendly messages.
    room = Room(state="Kerala", name="Kerala room")
    db.add(room)
    db.flush()
    for i, (who, text) in enumerate([
        ("Anjali", "Welcome to the Kerala room! Ask anything about settling in, seniors here are happy to help."),
        ("Aditi", "Hi all, I'm in the girls' hostel, first year AI & ML. Anyone else from Kochi?"),
        ("Meera", "Tip: the first weekend is a good time to set up your metro card and UPI before classes get busy."),
    ]):
        db.add(RoomMessage(room_id=room.id, sender_id=people[who].id, body=text, sent_at=stamp + timedelta(minutes=10 * i)))
    db.flush()
    db.add(Message(request_id=accepted.id, sender_id=people["Priya"].id, body="Hi chechi! I just reached the hostel. Where do I get a SIM?", sent_at=stamp))
    db.add(Message(request_id=accepted.id, sender_id=people["Anjali"].id, body="Welcome Priya! Jio works best here. Carry Aadhaar and a photo to the shop near the park.", sent_at=stamp + timedelta(minutes=5)))
    db.commit()


def seed_if_empty() -> None:
    """Creates the tables, then seeds them only if there are no users yet."""
    create_tables()
    with SessionLocal() as db:
        if db.scalar(select(func.count()).select_from(User)) == 0:
            seed(db)
            print("Seeded data from docs/database/data + demo accounts (Priya, Anjali, Anitha).", flush=True)
        ensure_day_scholar_tasks(db)


if __name__ == "__main__":
    if "--reset" in sys.argv:
        Base.metadata.drop_all(engine)
        print("Deleted all tables.")
    seed_if_empty()
