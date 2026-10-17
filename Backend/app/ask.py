# ask.py: Ask SettleIn, the AI chat (RAG = Retrieval-Augmented Generation).
# 1. Emergency words  -> "Open the Emergency Card" (never an AI answer).
# 2. Retrieve: score every VERIFIED, recent senior tip (and every faculty class tip)
#    against the question with keywords + a synonym list (xerox -> print, chemist -> health...).
# 3. Nothing scores high enough -> "No verified tip yet" (Gemini is NOT called) and the
#    question is saved in unanswered_questions so seniors/faculty can add a tip for it.
# 4. Top 3 sources -> Gemini Flash with a strict "use ONLY these sources" instruction.
# 5. No Gemini key, or Gemini fails -> quote the best source directly (Ask never breaks).

import os
import re

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .db import ClassTip, Place, Tip, UnansweredQuestion, User, get_db
from .helpers import author_label, is_fresh
from .security import current_user

router = APIRouter(prefix="/api")

EMERGENCY_WORDS = [
    "ragging", "ragged", "harass", "assault", "emergency", "ambulance", "suicide", "kill myself",
    "unsafe", "fire", "police", "accident", "bleeding", "molest", "threat", "danger", "stalk",
]

# Question words -> tip category. Lets "xerox" find Print tips and "chemist" find Health tips.
CATEGORY_WORDS = {
    "Print": ["print", "xerox", "photocopy", "photocopied", "copy", "stationery", "stationary", "binding", "calculator", "pen"],
    "Food": ["food", "eat", "mess", "lunch", "dinner", "breakfast", "meal", "meals", "dosa", "idli", "canteen", "hungry", "snack", "tiffin", "restaurant", "cheap"],
    "Transport": ["metro", "bus", "bmtc", "auto", "station", "travel", "railway", "cab", "uber", "ola", "commute", "route"],
    "Health": ["fever", "doctor", "clinic", "pharmacy", "medicine", "medical", "chemist", "hospital", "sick", "ill", "paracetamol", "cold", "cough"],
    "SIM": ["sim", "jio", "airtel", "vodafone", "vi", "network", "signal", "recharge"],
    "Banking": ["upi", "bank", "atm", "cash", "gpay", "phonepe", "paytm", "money", "account"],
    "Hostel": ["hostel", "water", "warden", "wifi", "wi-fi", "internet", "room", "curfew", "electricity"],
    "College": ["id", "card", "library", "portal", "erp", "admin", "office", "gjbc", "fee", "fees", "lift"],
    "Laundry": ["laundry", "wash", "clothes", "washing", "iron", "dhobi"],
    "Academics": ["class", "classes", "textbook", "textbooks", "book", "books", "notebook", "notebooks", "teacher", "professor",
                  "faculty", "sir", "maam", "mam", "lecture", "assignment", "assignments", "exam", "exams", "test",
                  "attendance", "tutorial", "subject", "mechanics", "maths", "math", "mathematics", "physics",
                  "chemistry", "lab", "labs", "syllabus", "marks"],
}

STOP_WORDS = set("""a an the is are am was were be been i me my we our you your it its to of in on at for from by
with and or but if so do does did can could should would will what where when which who whom how why
there here this that these those near nearby any some get got go going find best good please tell
know need want about have has had just very much more most""".split())


def words(text: str) -> set[str]:
    """Lower-case words without punctuation or stop words, with a light plural trim."""
    found = set()
    for w in re.findall(r"[a-z0-9\-]+", text.lower()):
        if w in STOP_WORDS or len(w) < 2:
            continue
        found.add(w)
        if len(w) > 4 and w.endswith("s"):
            found.add(w[:-1])          # "prints" -> "print"
    return found


def question_categories(q_words: set[str]) -> set[str]:
    """Which categories the question is about, from CATEGORY_WORDS."""
    return {cat for cat, keys in CATEGORY_WORDS.items() if q_words & set(keys)}


class AskIn(BaseModel):
    question: str = Field(min_length=2, max_length=500)


def gemini_answer(question: str, sources: list[dict]) -> str | None:
    """Asks Gemini to answer ONLY from the numbered sources. Returns its text,
    'NO_ANSWER', or None if there's no key or every model fails."""
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        return None
    listing = "\n".join(f"[{s['n']}] ({s['label']}) {s['title']}: {s['body']}" for s in sources)
    prompt = (
        "You are SettleIn, helping a first-year student at PES University, Bengaluru.\n"
        "Answer the student's question using ONLY the verified sources below.\n"
        "- Use only facts, places, times and prices that appear in the sources.\n"
        "- Cite the sources you used like [1] or [2].\n"
        "- 1 to 3 short sentences, simple friendly English.\n"
        "- If the sources do not answer the question, reply exactly: NO_ANSWER\n\n"
        f"Verified sources:\n{listing}\n\nStudent question: {question}"
    )
    models = [m.strip() for m in os.getenv("GEMINI_MODEL", "gemini-2.5-flash,gemini-2.0-flash,gemini-flash-latest").split(",")]
    for model in models:
        try:
            r = httpx.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                params={"key": key},
                json={"contents": [{"parts": [{"text": prompt}]}],
                      "generationConfig": {"temperature": 0.2, "maxOutputTokens": 300}},
                timeout=20,
            )
            if r.status_code != 200:
                continue   # retired (404) or busy (429/503) model: try the next one
            parts = r.json()["candidates"][0]["content"]["parts"]
            return "".join(p.get("text", "") for p in parts).strip()
        except Exception:
            continue
    return None


# POST /api/ask
# Takes: {question}.  Returns: {mode, answer, sources, map_place, follow_ups, engine}
#   mode: "answer", "no_answer" or "emergency"
@router.post("/ask")
def ask(data: AskIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    question = data.question.strip()
    lower = question.lower()

    if any(w in lower for w in EMERGENCY_WORDS):
        return {
            "mode": "emergency",
            "answer": "This sounds urgent. Please use the Emergency Card: official numbers only, one tap to call. "
                      "For ragging, call the Anti-Ragging Helpline 1800-180-5522.",
            "sources": [], "map_place": None, "follow_ups": [], "engine": "rules",
        }

    q_words = words(question)
    q_cats = question_categories(q_words)
    if not q_words:
        raise HTTPException(400, "Please type a question")

    # Retrieval: every trusted document gets a score.
    docs = []
    for tip in db.scalars(select(Tip).where(Tip.status == "verified")).all():
        if not is_fresh(tip):
            continue          # verified more than 90 days ago: "May be outdated", AI skips it
        text_words = words(f"{tip.title} {tip.body} {tip.category} {tip.place_name}")
        score = (3 if tip.category in q_cats else 0) + len(q_words & text_words)
        author = db.get(User, tip.author_id) if tip.author_id else None
        docs.append({"score": score, "type": "senior", "id": tip.id, "title": tip.title, "body": tip.body,
                     "label": "Verified senior tip", "author": author_label(author),
                     "verified_by": 3, "place_id": tip.place_id, "category": tip.category})
    for ct in db.scalars(select(ClassTip)).all():
        text_words = words(f"{ct.subject} {ct.category} {ct.body}")
        overlap = len(q_words & text_words)
        score = ((2 if "Academics" in q_cats else 0) + overlap * 2) if overlap else 0
        author = db.get(User, ct.author_id)
        docs.append({"score": score, "type": "faculty", "id": ct.id, "title": f"{ct.subject} · {ct.category}",
                     "body": ct.body, "label": "PES faculty class tip", "author": author_label(author),
                     "verified_by": None, "place_id": None, "category": "Academics"})

    docs.sort(key=lambda d: d["score"], reverse=True)
    best = [d for d in docs if d["score"] >= 3][:3]

    if not best:
        db.add(UnansweredQuestion(question=question, category=", ".join(sorted(q_cats)), asked_by=user.id))
        db.commit()
        return {
            "mode": "no_answer",
            "answer": "No verified tip yet for this one. I won't guess. I've passed your question to our seniors "
                      "and faculty so someone can add a tip. Meanwhile, try your Hometown Buddy.",
            "sources": [], "map_place": None, "follow_ups": [], "engine": "rules",
        }

    sources = [{**d, "n": i + 1} for i, d in enumerate(best)]
    reply = gemini_answer(question, sources)
    engine = "gemini"
    if reply is None or not reply:
        # No AI available: quote the best verified source word for word.
        engine = "keyword"
        top = sources[0]
        intro = "Your faculty says" if top["type"] == "faculty" else "Verified seniors say"
        reply = f"{intro}: {top['body']} [1]"
    elif "NO_ANSWER" in reply:
        db.add(UnansweredQuestion(question=question, category=", ".join(sorted(q_cats)), asked_by=user.id))
        db.commit()
        return {"mode": "no_answer",
                "answer": "No verified tip answers this exactly yet. I've passed it to our seniors and faculty.",
                "sources": [], "map_place": None, "follow_ups": [], "engine": "gemini"}

    # Keep only the sources the answer actually cites (or the first one if none are cited).
    cited = {int(n) for n in re.findall(r"\[(\d)\]", reply)}
    used = [s for s in sources if s["n"] in cited] or sources[:1]
    place_id = next((s["place_id"] for s in used if s["place_id"]), None)
    place = db.get(Place, place_id) if place_id else None
    follow_ups = ["Show on map"] if place else []
    category = used[0]["category"]
    follow_ups += [q for q in {
        "Print": ["Open on Sunday?", "Colour print price?"],
        "Food": ["Something open late?", "Cheapest meals?"],
        "Health": ["Open at night?", "Nearest clinic?"],
        "Transport": ["Nearest metro?", "Bus from campus?"],
        "Academics": ["Which textbook to buy?", "Attendance rules?"],
    }.get(category, [])]
    return {
        "mode": "answer",
        "answer": reply,
        "sources": [{"n": s["n"], "type": s["type"], "label": s["label"], "title": s["title"], "body": s["body"],
                     "author": s["author"], "verified_by": s["verified_by"]} for s in used],
        "map_place": {"id": place.id, "name": place.name} if place else None,
        "follow_ups": follow_ups,
        "engine": engine,
    }
