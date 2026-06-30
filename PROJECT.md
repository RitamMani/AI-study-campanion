# PROJECT: AI-Powered Productivity & Active Recall Companion

## 1. Problem Statement
Many students and professionals struggle to organize their workloads, prioritize study topics, and manage revision schedules efficiently. Common pain points include:
- **Cramming & Missing Deadlines:** Lack of early deadline alerts leads to late-night study marathons.
- **Passive Learning:** Simply rereading notes creates an illusion of competence without actual recall mastery.
- **Inability to Focus:** Without paced intervals, fatigue sets in quickly.
- **Siloed Notes & Tasks:** Task planners, timers, flashcards, and notebooks are scattered across separate systems.

## 2. Solution Overview
The **AI Productivity Companion** is a unified, intelligent study suite designed to proactively guide learning. It aggregates task schedules, study notes, Pomodoro focus history, and interactive flashcards into a single ecosystem. It utilizes the **Gemini 3.5 Flash** model to actively audit task risk, recommend optimized schedules, synthesize high-quality study flashcards, and extract interactive guides from raw textbook notes.

---

## 3. High-Level System Architecture & Flowchart

```
                 +---------------------------------------------+
                 |             React Web Client                |
                 |  (Dashboard, Planner, Deck, Timer, Notes)   |
                 +----------------------+----------------------+
                                        |
                 +----------------------v----------------------+
                 |               Express API                   |
                 |         (Middleware Routing Server)         |
                 +----------------------+----------------------+
                                        |
                 +----------------------v----------------------+
                 |          Google Gemini 3.5 Flash            |
                 |      (Prompt Engineering & JSON Schema)     |
                 +---------------------------------------------+
```

### Study Workflow & AI Interactivity

```
[Raw Notes Input]
       │
       ▼
 [Express Server] ──(Notepad Summarization)──► [Gemini 3.5 Flash]
       │                                              │
       ▼                                              ▼
[Dynamic Study Guide]                         [Key Vocab & Checklist]
       │
       ▼ (Direct AI Conversion)
[Recall Flashcard Deck] ◄──(Active Recall Quiz)──► [Got It! / Review Status]
```

### Proactive Prioritization Loop

```
 [User Tasks & Deadlines]
           │
           ▼ (Trigger Workload Audit)
     [Express API]
           │
           ▼ (Provide Time & Deadline Context)
   [Gemini 3.5 Flash]
           │
           ▼ (Proactive Recommendations)
 ┌──────────────────────────────────────────────┐
 │ • Critical Deadline Alerts & Warning Alerts   │
 │ • Chronological Priority Adjustments         │
 │ • Recommended Study Order Flow & tips        │
 └──────────────────────────────────────────────┘
```

---

## 4. Key Features
- **Proactive AI Workload Auditor:** Evaluates task deadlines, remaining days, and estimated efforts to alert users about high-risk items and suggest optimized study orders.
- **Interactive Flashcards with Active Recall:** Supports custom manual deck creation or **instant AI synthesis** of flashcards based on textbook topics. Features a flippable 3D study card deck and dynamic tracking of 'mastered' status.
- **Interactive Study Notepad:** Includes auto-saving study notes integrated with a one-click AI Coach. It extracts structured summaries, key terminology tables, and custom-tailored checklist drills.
- **Pomodoro Studio:** Implements fully customizable work, short break, and long break intervals paired with Web Audio oscillators for focus indicators and success alerts. Includes dynamic daily targets and streak progress.
- **Interactive AI Coach Chat:** Allows users to query their workload, ask for customized scheduling tips, or structure dynamic revisions on the fly.

---

## 5. Technologies Used
- **Frontend Framework:** React 18+ (TSX, functional hooks, states)
- **Styling Utility:** Tailwind CSS
- **Interactivity & Transitions:** Motion (`motion/react`)
- **Graphics & Icons:** Lucide React
- **Backend Routing:** Node.js, Express, dotenv

---

## 6. Google Technologies Utilized
- **AI Core:** `@google/genai` TypeScript SDK
- **AI Model Selection:** `models/gemini-3.5-flash` for high-speed, cost-effective structured metadata generation.
- **Structured JSON Schema Constraints:** Implemented strict typing schemas (`Type.OBJECT`, `Type.ARRAY`) for all model outputs to guarantee reliable JSON parsing without hallucinations.
