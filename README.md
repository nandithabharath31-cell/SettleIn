<div align="center">

# 📍 SettleIn

### Find your way. Find your people. Feel at home.

**The AI companion for your first week at PES University, Bengaluru: built on what seniors actually know.**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-Flash-8E75B2?logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)
![All rights reserved](https://img.shields.io/badge/License-All%20rights%20reserved-f4a73b)

*Team MOSAIC · Department of Computer Applications, PES University · Mystara 2.0 (Open Innovation)*

<img src="docs/screenshots/landing.jpg" alt="SettleIn landing page" width="860">

</div>

---

## 💭 The problem

> **Meet Priya.** Day 1 at PES, fresh from Kerala. New SIM? Cheap lunch? Which metro? Her hostel has no water: who does she tell?
> She asks five WhatsApp groups and gets five different answers.

Freshers arrive with **no local knowledge**, and the help they find is **scattered, generic and unverified**. Google Maps doesn't know which xerox shop is open till 10 pm. ChatGPT confidently guesses. The first week goes into solving basics instead of settling in.

## ✨ The idea

**One companion, three pillars**: every answer comes from people who've been there, checked by other seniors.

| | Pillar | What you get |
|---|---|---|
| 🧭 | **Settle**: *find your way* | **First 7 Days**, a personal day-by-day plan (hostel, PG or day scholar) · **Student Map** of places seniors actually use |
| 💡 | **Solve**: *fix everyday problems* | **Ask SettleIn**, an AI that answers *only* from verified tips · **Emergency Card**, official numbers, one tap, no login |
| 💛 | **Belong**: *find your people* | **Senior Tips** verified by 3 seniors · **Hometown Buddy**: mentors, batchmates and a room for your home state |
| 👩‍🏫 | **Faculty** *(mystery feature)* | **Class Tips** from PES faculty: which textbook, keep a separate notebook, how to prepare |

## 📸 A look inside

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.jpg" alt="Fresher home"><br><b>Home:</b> today's task, where to go, what to carry, a senior's tip</td>
    <td width="50%"><img src="docs/screenshots/ask.jpg" alt="Ask SettleIn"><br><b>Ask SettleIn:</b> answers cite the verified tip and show the place on the map</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/map.jpg" alt="Student Map"><br><b>Student Map:</b> timings, walking time, senior tips, directions</td>
    <td><img src="docs/screenshots/tips.jpg" alt="Senior Tips"><br><b>Senior Tips:</b> verified by 3 seniors, rated 👍 / 👎 by everyone</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/room.jpg" alt="Hometown room"><br><b>Hometown room:</b> freshers and seniors from your state</td>
    <td><img src="docs/screenshots/faculty.jpg" alt="Class Tips"><br><b>Class Tips:</b> straight from PES faculty</td>
  </tr>
</table>

<details>
<summary><b>More screens</b>: First 7 Days · Hometown Buddy · Emergency Card</summary>
<br>
<img src="docs/screenshots/plan.jpg" alt="First 7 Days" width="49%"> <img src="docs/screenshots/buddy.jpg" alt="Hometown Buddy" width="49%">
<img src="docs/screenshots/emergency.jpg" alt="Emergency Card" width="49%">
</details>

## 🛡️ Why you can trust it

- **Never guesses.** Ask SettleIn uses only tips that **3 other seniors** confirmed. No matching tip? It says *"No verified tip yet"* and passes the question to seniors.
- **Only real PES people.** Sign-up needs your **PES email** (`<SRN>@stu.pes.edu`, or `name@pes.edu` for faculty) and a **6-digit code** sent to it. Fresher or senior is read from the SRN, so nobody can pretend.
- **Your PES password is never asked for.** You create a separate SettleIn password, stored only as a bcrypt hash.
- **Safe by design.** Chats stay in the app; phone numbers, links and UPI IDs are blocked; you accept before anyone can message you; report & block everywhere.
- **Emergency numbers are official only.** They're never AI-generated, and they work without logging in.
- **The right people see the right things.** Senior Tips are student-to-student, so faculty see class tips instead.

## 👥 Made for everyone on campus

| You are a… | SettleIn gives you |
|---|---|
| 🎒 **Fresher** | Your 7-day plan, the map, Ask SettleIn, senior mentors, batchmates and your hometown room |
| 🎓 **Senior** | A Contribute tab to post and verify tips, freshers to guide, and questions nobody has answered yet |
| 🚌 **Day scholar** | A plan for commuters (bus/metro, free periods, lunch, late labs) and travel buddies from your area |
| 👩‍🏫 **Faculty** | A place to tell students how to take your class, plus their academic questions |

## ⚙️ How it works

```mermaid
flowchart LR
  U["🧑‍🎓 Student / 👩‍🏫 Faculty<br/>React app"] -->|"login token"| API["⚡ FastAPI backend"]
  API --> DB[("🗄️ Supabase<br/>PostgreSQL")]
  API --> AI["✨ Gemini Flash"]
  API --> MAIL["✉️ Email<br/>6-digit codes"]
```

**Ask SettleIn in one line:** find the verified tips that match your question → give *only those* to Gemini → answer with citations `[1]`. If Gemini is down, it quotes the tip itself, so it never breaks.

| Layer | Built with |
|---|---|
| Frontend | React 19 + Vite, plain CSS · React Leaflet + OpenStreetMap |
| Backend | Python, FastAPI, SQLAlchemy · bcrypt + JWT login, email codes |
| Data | Supabase PostgreSQL (row-level security on), or a local SQLite file for offline demos |
| AI | Google Gemini Flash-Lite (retrieval-augmented, grounded answers) |
| Hosting | Vercel (frontend + backend) |

## 🚀 Run it in 2 minutes

```bash
git clone https://github.com/nandithabharath31-cell/SettleIn.git
cd SettleIn
```

**Backend** (Python 3.10+)
```bash
cd Backend
python -m venv .venv && .venv\Scripts\activate     # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env                               # macOS/Linux: cp .env.example .env
uvicorn main:app --reload --port 8000                # API docs: http://localhost:8000/docs
```

**Frontend** (Node 20+), in a second terminal
```bash
cd Frontend
npm install
npm run dev                                          # open the Local: link it prints
```

**Try it straight away**: demo accounts are ready, no code needed:

| Who | Log in with | Password |
|---|---|---|
| 🎒 Priya, fresher from Kerala | `PES1UG26CS999` | `demo1234` |
| 🎓 Anjali, senior, 3rd year | `PES1UG24CS101` | `senior1234` |
| 👩‍🏫 Dr. Anitha Rao, faculty | `anitharao@pes.edu` | `faculty1234` |

<details>
<summary><b>Optional settings</b>: Supabase, real email codes, Gemini (all in <code>Backend/.env</code>)</summary>

With nothing set, SettleIn runs **fully offline**: a local database with demo data, and sign-up codes printed in the backend terminal.

| Setting | What it turns on | Guide |
|---|---|---|
| `DATABASE_URL` | Supabase instead of the local file (tables are created and filled automatically) | [S3-S6-full-app.md](docs/appdocs/S3-S6-full-app.md) |
| `SMTP_USER`, `SMTP_PASS` | Real 6-digit codes to PES Outlook inboxes (from a team Gmail, never a PES account) | [S1-S2-login.md](docs/appdocs/S1-S2-login.md) · test: `python -m app.test_email <PES email>` |
| `GEMINI_API_KEY` | Gemini-written answers (otherwise the best verified tip is quoted) | test: `python -m app.test_gemini` |
| `JWT_SECRET` | Signs login tokens (use a long random value) | |

**Port 8000 busy?** Run the backend on `--port 8001` and put `VITE_API_URL=http://localhost:8001` in `Frontend/.env.local`.
</details>

<details>
<summary><b>Deploy on Vercel</b></summary>

Two Vercel projects from this repo:
- **Backend**: root `Backend` (built by `Backend/vercel.json`); env vars `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `SMTP_USER`, `SMTP_PASS`, `ALLOWED_ORIGINS`
- **Frontend**: root `Frontend`, preset Vite; env var `VITE_API_URL` = the backend's address

Step by step: [S8-deploy-vercel.md](docs/appdocs/S8-deploy-vercel.md)
</details>

## 📚 Learn more

| | |
|---|---|
| 🎬 [Demo script](docs/DEMO.md) | The 3-minute walkthrough for judges |
| 🎨 [Prototype](docs/PROTOTYPE.md) | The Figma design every screen follows |
| 📄 [Project explanation (PDF)](docs/SettleIn_Project_Explanation.pdf) | Features, RAG, security, in depth |
| 🧠 [Decisions](docs/DECISIONS.md) | Every design choice and why we made it |
| 🗺️ [Build plan & log](docs/PLAN.md) | How it was built, step by step |
| 📘 [Step guides](docs/appdocs/) | One explainer per build step |

## 🤝 Team MOSAIC

| | Name | Role |
|---|---|---|
| ⭐ | **B Nanditha** | Team lead · Backend · Project design |
| 🗺️ | **Chag Dhaarmi Nimishkumar** | Maps & data · Project design |
| ⚙️ | **Anushka Anand** | Backend |
| 🎨 | **Avani Anand Patil** | Frontend |
| ✨ | **Samaira Rawat** | AI · Database |

<div align="center">
<br>

**Every fresher deserves a friend on day one. 💛**

<sub>Places and tips in this build are sample data for the Mystara 2.0 demo. Map data © OpenStreetMap contributors.<br>© 2026 Team MOSAIC. All rights reserved: no copying or reuse without permission (see <a href="LICENSE">LICENSE</a>).</sub>

</div>
