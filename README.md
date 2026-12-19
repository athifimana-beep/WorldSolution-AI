# World Solution AI

**One World. Millions of Problems. Smarter Solutions.**  
*Mission: Intelligence for a Better World.*

World Solution AI is a responsive, full-stack, multi-agent global problem-solving intelligence platform built for student innovation and AI competitions. It coordinates a Central Autonomous Orchestrator and ten specialized AI agents powered by Google's Gemini API (`@google/genai` Interactions API) to transform real-world challenges into structured root-cause graphs, diverse solution concepts, scenario estimates, pilot roadmaps, and human-reviewed dossiers.

> "Technology should not merely explain the world's problems. It should help humanity discover and validate better ways to solve them."

---

## Architecture Overview

- **Frontend (`src/`)**: React 19, TypeScript, Tailwind CSS v4, Recharts, `d3-geo` + `topojson-client` + `world-atlas` (offline vector world map), and `jsPDF` (client-side PDF dossier export).
- **Backend (`server.ts` & `server/`)**: Express server handling validation (`zod`), rate limiting, atomic file-based database persistence (`data/world-solution-db.json`), Server-Sent Events (SSE) streaming, and server-side `@google/genai` orchestration.
- **Persistence**: Because cloud Firebase setup was declined, all problems, ten-agent runs, selected solutions, community feedback, and moderation flags persist durably on the server in `data/world-solution-db.json` using atomic temp-file writes and strict path confinement.
- **Security**: `GEMINI_API_KEY` stays strictly server-side (`process.env.GEMINI_API_KEY`), never sent to the browser. All inputs are validated and sanitized with `zod`, AI and write endpoints use sliding-window rate limiting, and security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`) are applied.

---

## Autonomous Ten-Agent Orchestration

1. **Central Orchestrator (Planning & Function Calling)**: Calls `delegate_agent_tasks` to classify complexity, assign concrete tailored sub-tasks to all ten agents, and enforce high-impact human safety escalations.
2. **Phase 1 — Discovery, Evidence & Root Causes** (run concurrently):
   - **Agent 01 — Global Discovery Agent**: Classification, community vulnerability, and related systems.
   - **Agent 02 — Evidence Research Agent**: Uses Gemini `google_search` grounding to surface real web citations (`url_citation` annotations) and explicitly separate verified sources from assumptions.
   - **Agent 03 — Root Cause Intelligence Agent**: Builds a structured causal node-edge diagram separating symptoms from structural root causes.
3. **Phase 2 — Innovation & Scientific Validation**:
   - **Agent 04 — Innovation Generation Agent**: Generates 3 distinct pathways (Low-Cost / Community, Hybrid / Socio-Technical, Advanced / Technical).
   - **Agent 05 — Scientific Validation Agent**: Reviews plausibility, limitations, unsupported assumptions, and recommended field experiments.
4. **Phase 3 — Simulation, Resources, Planning & Impact**:
   - **Agent 06 — Solution Simulation Agent**: Compares Baseline, Proposed, and Alternative scenarios (all figures clearly labelled as estimates).
   - **Agent 07 — Resource Intelligence Agent**: Materials, cost ranges, partner archetypes, and local alternatives.
   - **Agent 08 — Implementation Planning Agent**: Phased pilot rollout roadmap and milestones.
   - **Agent 09 — Global Impact Intelligence Agent**: Social/environmental/economic/resilience KPIs separating targets from measured outcomes.
5. **Phase 4 — Ethics, Trust & Safety**:
   - **Agent 10 — Ethics, Trust & Safety Agent**: Audits safety, equity, privacy, dual-use risks, and enforces mandatory human verification gates.
6. **Final Synthesis**: Detects cross-agent trade-offs/conflicts and generates a unified executive synthesis for human review.

---

## Setup & Environment Variables

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (in AI Studio, set secrets via **Settings > Secrets**; locally, copy `.env.example` to `.env`):
   ```env
   GEMINI_API_KEY="YOUR_SERVER_SIDE_GEMINI_KEY"
   ```
3. Run development server (Express + Vite middleware on port `3000`):
   ```bash
   npm run dev
   ```
4. Build production bundle and run:
   ```bash
   npm run build
   npm start
   ```

---

## Demonstration Mode & Data Integrity

Three complete global challenge dossiers are pre-seeded for judges and evaluation:
1. **Seasonal Drinking Water Scarcity and Borehole Reliability in Rural Villages** (Kenya)
2. **Post-Harvest Perishable Produce Spoilage in Smallholder Farming Clusters** (India)
3. **Last-Mile Cyclone & Tidal Flood Early Warning for Remote Coastal Communities** (Bangladesh)

Every demonstration record and demo-mode run displays:  
**`DEMONSTRATION DATA — NOT LIVE AI GENERATED.`**

- No live global statistics are fabricated; dashboard KPIs are computed directly from stored records.
- Proposed or simulated solutions are **never** counted as verified real-world outcomes.
- When live Gemini credentials are unavailable or rate-limited, the server reports an honest error rather than silently returning fake AI output.

---

## Responsible AI Limitations

- The platform is an advisory research and innovation tool; it does **not** make autonomous medical, legal, financial, engineering, or emergency-response decisions.
- All simulated charts and KPI targets represent modeled estimates only and require physical baseline measurement and human expert review before implementation.
- Users are instructed never to submit sensitive personal data, addresses, or private health records.

---

## Verification & Testing Checklist

1. **Type check & build**:
   ```bash
   npm run lint
   npm run build
   ```
2. **Problem Submission & Live Orchestration**: Open *Problem Discovery*, load a preset or type a challenge, click **ANALYZE THIS PROBLEM** (with `GEMINI_API_KEY` set) to observe live SSE updates and Google Search citations in *AI Command Center*.
3. **Demonstration Mode**: Click **Preview in Demo Mode** to verify the clearly labelled deterministic 10-agent walkthrough works offline without a live API key.
4. **Error Recovery**: Test **Re-run** / **Retry Agent** buttons on individual agents inside *AI Command Center*.
5. **Interactive Map & Filtering**: Open *Global Problem Map* and filter by category and origin (`All`, `User-Submitted`, `Demonstration`).
6. **Innovation Lab & Simulator**: Select a solution concept in *Innovation Lab* (persisted to backend), then adjust the sensitivity sliders in *Simulation Center*.
7. **PDF Reports**: Export both a single-challenge dossier PDF (*AI Command Center* / *Judge Mode*) and the portfolio summary PDF (*Impact Intelligence*).
8. **Community Portal & Moderation**: Post an anonymous note, flag a record for review, and resolve it inside the *Human Moderation Queue*.
9. **Responsiveness**: Verify sidebar navigation on desktop and slide-out drawer navigation on mobile viewports.
