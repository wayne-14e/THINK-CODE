# THINK//CODE Academy

A warm, peer-supported coding practice hub for beginners and early-career developers building real algorithmic problem-solving skills and technical interview readiness.

- **Live Demo:** [think-code.dev](https://think-code.dev)
- **Telegram Community:** [@think_code](https://t.me/think_code)

---

## What THINK//CODE Is All About

THINK//CODE is designed as a welcoming starting point for learners (generally age 14+) who want stronger coding fundamentals and structured preparation before or alongside platforms like LeetCode and Codeforces.

### Core Philosophy: Think First, Then Run Code

- **Deliberate practice over shortcuts:** Learners start with concise conceptual lessons and **"Think Before You Run"** trace checks before writing code, encouraging reasoning rather than trial-and-error or one-shot code generation.
- **Human-to-human mentoring:** Each coding problem includes a focused **per-problem mentor Q&A**, while broader community discussion, daily coding quizzes, and workshop polls happen in Telegram ([@think_code](https://t.me/think_code)) and Discord.
- **Peer-first, not a corporate course center:** Warm, technically confident guidance with no ads.
- **Desktop-first coding workspace:** Prioritizes a focused editor and problem-solving flow while maintaining responsive navigation.

---

## Features

### 1. Curated Syllabus & Tracks
Four seeded learning tracks, each with three Markdown theory modules linked directly to coding challenges:
- **Algorithmic Thinking**
- **Python Internals & Memory**
- **JavaScript Under the Hood**
- **Competitive Programming Basics**

### 2. Coding Workspace & Challenges
- **12 seeded coding problems** with difficulty levels, examples, test cases, XP values, daily challenge designation, and *Think Before You Run* trace prompts.
- **Monaco Editor** supporting **Python**, **JavaScript**, and **C++**.
- **Skeleton starters** with pseudocode guidance rather than pre-filled answers.
- **In-browser & remote execution:** Python and JavaScript include isolated browser-worker fallbacks; C++ execution uses a configured Piston endpoint.
- **Editorials & Mentor Q&A:** Problem descriptions, trace explanations, editorials, and focused per-problem Q&A.

### 3. Progress, Profiles & Leaderboards
- **Google & GitHub Sign-In** via Firebase Authentication.
- **Member Profiles:** Single platform username, optional GitHub/Telegram contact handles, up to 5 tech-stack items, up to 5 profile tags, badges, solved counts by difficulty, and completed tracks.
- **Progress Tracking & Rankings:** Module completion, trace-passed and solved states, streaks, submission history, and **weekly / all-time leaderboards** (weekly XP resets on ISO week boundaries while all-time XP is preserved). Selecting any member on the leaderboard opens their public profile modal.

### 4. Workshops & Community
- **Upcoming Workshops:** View topic, date/time (typically Sundays around 19:00 UTC+5 / Uzbekistan time, or adjusted via community Telegram polls), agenda, RSVP/cancel RSVP, and external join link.
- **Topic Feedback:** Members can signal whether an upcoming topic works for them—if not, they are asked to suggest an alternative topic.
- **Past Session Archive:** Access replays, slides, code, notebooks, and related materials from previous workshops.

### 5. Bilingual UI & Admin Tools
- **English / Russian UI Toggle:** Switch interface chrome and primary screens between English (default) and Russian.
- **Admin Content Tools:** Passcode-based admin elevation for creating/editing problems and workshops (with agendas, replays, and materials), managing existing workshop sessions to edit or permanently delete them, syncing starter curriculum, revealing admin-only working solutions, and manually awarding XP or badges from a predefined catalog.

---

## Tech Stack

- **Frontend:** [Next.js](https://nextjs.org/) (App Router), React 19, TypeScript, Tailwind CSS v4, Motion
- **Auth & Database:** Firebase Authentication (Google & GitHub) & Cloud Firestore
- **Code Editor:** Monaco Editor (`@monaco-editor/react`)
- **Code Execution:** Server-side Piston v2 proxy (`PISTON_API_URL`) with isolated browser-worker fallbacks for Python and JavaScript

---

## Getting Started (Local Development)

### Prerequisites
- Node.js (v20+ recommended)
- A Firebase project configured for Authentication (Google/GitHub providers) and Cloud Firestore

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in the values relevant to your setup:
   ```bash
   cp .env.example .env.local
   ```
   Key variables in `.env.example`:
   - `PISTON_API_URL` / `PISTON_API_KEY` — Optional Piston v2 endpoint for code execution (required for C++; Python and JavaScript fall back to local browser workers when unset).
   - `ADMIN_PASSCODE` — Passcode entered on the Profile page to unlock Admin Composer access.
   - `NEXT_PUBLIC_TELEGRAM_URL` / `NEXT_PUBLIC_DISCORD_URL` / `NEXT_PUBLIC_FEEDBACK_FORM_URL` — Public community and feedback links (hidden in the UI when unset).

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production application
- `npm run start` — Start the built application
- `npm run lint` — Run ESLint
- `npm run clean` — Clean Next.js build artifacts

---

## Project Documentation

- [`PRD.md`](./PRD.md) — Product requirements, implemented scope vs. planned roadmap, and open decisions
- [`DESIGN.md`](./DESIGN.md) — Visual system, typography, color tokens, and interaction guidelines
- [`AGENTS.md`](./AGENTS.md) — Repository guidelines for contributors and AI agents
