# CloudWise

## 1. Project Overview

- **Project Name:** CloudWise
- **Student Name:** Utkarsh Keshari *(confirm/update before submission)*
- **University Roll Number:** `2500320101265` *(confirm/update before submission)*
- **Problem Chosen:** Problem 2 — CloudWise (Cloud Hackathon 2026, Fundamental Cloud Computing — 25VA302)
- **Summary (15 words):** Deterministic cloud service-model advisor, cost comparator, and 24-hour elasticity simulator using ABES Cloud pricing.

---

## 2. System Parameters and Configuration File

All system parameters and fictional ABES Cloud rate card values live in **one single source-of-truth file**:

> **`backend/config/cloudwise.config.js`**

| Parameter | Value | Meaning |
|---|---|---|
| Target utilisation | `0.7` (`70%`) | Maximum rated capacity used per instance before scaling out |
| Minimum instances | `1` | Floor enforced at every hour, even at `0 req/s` |
| Scale-up delay | `1 hour` | Newly launched instances serve traffic only from the next hour |
| Billing month | `30 days` (`720 hours`) | Uniform monthly projection for all 5 cost options |
| On-premise amortisation | `36 months` | Straight-line depreciation for ₹2,40,000 hardware CapEx |

**Core Formula:**

```text
instancesNeeded(h) = max(1, ceil(rps(h) / (instanceCapacity * 0.70)))
activeInstances(h) = max(1, min(required(h), required(h - 1)))   // h >= 1, 1h boot delay
```

The backend exposes `GET /api/config` so the frontend displays the exact same parameters, rate card, templates, and decision rules with zero duplication.

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](docs/architecture-diagram.svg)

*(PNG export also available at `docs/architecture-diagram.png` for form upload.)*

| Layer | Technology | Where It Runs | Service Model | Why Chosen |
|---|---|---|---|---|
| **Frontend (UI)** | React 18, Vite, Tailwind CSS, Recharts, jsPDF | Vercel Hobby | **PaaS** | Zero-config Git deployments, global CDN, SPA routing via `frontend/vercel.json`, free tier with no card. |
| **Backend (API)** | Node.js, Express, `pg` | Vercel Services (`backend/src/index.js`) or Render Free (`backend/src/server.js`) | **PaaS** | Stateless REST API hosting the deterministic calculation engine, input validation, and `/health` endpoint. |
| **Database** | PostgreSQL 16 (JSONB + relational summary columns) | Neon Free | **PaaS** (Serverless DB) | Managed serverless Postgres that scales to zero when idle and persists scenarios across restarts. |
| **Object Storage** | Not needed | — | — | Scenario payloads fit cleanly in PostgreSQL JSONB; PDF reports generate client-side with `jsPDF`. |
| **Source Control & CI/CD** | Git & GitHub | GitHub (Public Repo) | **SaaS** | Version history, commit verification via `/health`, and automatic deploys to Vercel and Render. |

**Stateless Design:** Nothing important is stored in backend memory or on Render's ephemeral disk. Every saved scenario is recomputed on the server from validated inputs and written to Neon PostgreSQL using parameterized SQL (`$1, $2, ...`).

---

## 4. Cloud Services and Service Models

CloudWise directly demonstrates Unit 1–3 concepts:
- **On-Demand Self-Service & Measured Service:** Workloads are evaluated per hour over a 30-day (720-hour) cycle with compute, storage (`₹2/GB-mo`), and data transfer out (`₹5/GB`) metered separately.
- **Elasticity vs Fixed Peak Provisioning:** Compares hour-by-hour scaling against provisioning for the peak hour, quantifying over-provisioning waste %, monthly savings, and SLA breach hours introduced by a 1-hour scale-up delay.
- **IaaS vs PaaS vs SaaS:** Rule engine (`S1`–`S5`, documented on `/how-we-decide`) recommends exactly one service model based on OS control, traffic volatility, baseline throughput, and cost parity.
- **Public vs Private vs Hybrid vs Community:** Rule engine (`D1`–`D4`) recommends exactly one deployment model based on on-campus residency, burst ratio, and optional shared consortium workload flags.

**Bonus Features Implemented:**
1. **On-Premise vs Cloud Break-Even Chart** (48-month cumulative cost curve comparing upfront CapEx + power/upkeep against cheapest cloud and on-demand IaaS).
2. **Mixed Plan Optimizer** (automatically finds the cheapest combination of reserved base-load VMs + on-demand burst VMs across Small, Medium, and Large sizes).
3. **PDF Scenario Report Export** (downloadable report generated in the browser via `jsPDF` + `jspdf-autotable`).

---

## 5. Proof of Zero Cost

| Service | Plan | Free Tier Allowance | Card Entered? |
|---|---|---|---|
| Vercel | Hobby (Personal, non-commercial) | ~100 GB bandwidth, 100k function calls/mo | **No** |
| Render | Free Web Service | 750 instance-hours/mo (sleeps after 15 min idle) | **No** |
| Neon | Free Serverless Postgres | 1 GB storage, 100 compute-hours/mo, scales to zero | **No** |
| GitHub | Free Public Repository | Unlimited public repos & commit history | **No** |

> **Confirmation:** No credit card or debit card was entered on any platform, and no paid or pay-as-you-go plan or trial was started. All ABES Cloud prices shown inside the app are fictional and simulated.

---

## 6. Scaling to 800 Users

If all **800 students** open and use CloudWise simultaneously:

1. **What stays healthy:** The **Vercel frontend** serves static assets from a global CDN edge cache and handles 800 concurrent visitors easily. `POST /api/estimate` is pure CPU arithmetic (~1 ms per call) with zero database I/O.
2. **What fails first:**
   - **Render Free backend** runs on a single small container (0.1 CPU, 512 MB RAM) and sleeps after 15 minutes idle (first cold start takes ~30–60 s). A sudden burst of 800 simultaneous `POST /api/scenarios` requests can queue event-loop work or hit memory/connection limits.
   - **Neon Free database** connection limit & cold start (~1–3 s wake from scale-to-zero) can become the bottleneck if all 800 users write simultaneously through our `pg.Pool` (`max: 10`).
3. **How elasticity handles it:**
   - **Frontend:** Edge CDN auto-scaling (already elastic on Vercel).
   - **Backend:** Horizontal auto-scaling (multiple stateless Express replicas behind a load balancer) or serverless API routes that scale out automatically per request, with health checks and rate limiting.
   - **Database:** Connection pooling (PgBouncer / Neon pooled endpoint), read replicas for `GET /api/scenarios` and `/scenario/:id`, and short-lived caching (`Cache-Control` / Redis) for read-heavy scenario pages and `/api/config`.

---

## 7. Local Setup

### Prerequisites
- Node.js 20+ (`node -v`)
- npm 10+
- A free Neon PostgreSQL connection string *(optional for `POST /api/estimate`; required for saving/comparing scenarios)*

### Steps

```bash
# 1. Clone the repository
git clone <YOUR_PUBLIC_GITHUB_REPO_URL>
cd cloudwise

# 2. Install backend and frontend dependencies
npm --prefix backend install
npm --prefix frontend install

# 3. Configure environment variables
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Fill DATABASE_URL and STUDENT_ROLL_NO inside backend/.env

# 4. Run calculation engine unit tests
npm test

# 5. Start backend (http://localhost:4000)
npm run dev:backend

# 6. In a second terminal, start frontend (http://localhost:5173)
npm run dev:frontend
```

---

## 8. Environment Variables

Listed from `.env.example` (names only — no real secrets committed):

### Backend (`backend/.env`)
- `PORT` — Express HTTP port (default `4000`)
- `NODE_ENV` — `development` or `production`
- `DATABASE_URL` — Neon PostgreSQL connection string (`postgresql://...`)
- `FRONTEND_URL` — Allowed CORS origin(s), comma-separated (e.g. Vercel URL)
- `STUDENT_ROLL_NO` — Returned in `GET /health`
- `GIT_COMMIT` — Optional commit SHA override (Render sets `RENDER_GIT_COMMIT` automatically)

### Frontend (`frontend/.env`)
- `VITE_API_BASE_URL` — Leave empty/unset when using root `vercel.json` multi-service same-origin routing (or in local dev with Vite proxy); set to your Render URL only if hosting backend separately.

---

## 9. API Endpoints

| Method | Endpoint | Purpose | Status Codes |
|---|---|---|---|
| `GET` | `/health` | Mandatory deployment health check returning `{ roll_no, problem, commit, status, database }` | `200` |
| `GET` | `/api/config` | Returns system parameters, ABES Cloud rate card, traffic templates & decision rules | `200` |
| `POST` | `/api/estimate` | Validates workload JSON and returns full recommendation, cost breakdown, mixed plan, break-even & 24h elasticity simulation | `200`, `400` |
| `GET` | `/api/scenarios` | Lists saved scenarios from Neon PostgreSQL (newest first) | `200`, `503` |
| `POST` | `/api/scenarios` | Validates inputs, recomputes server-side, generates shareable ID & saves to PostgreSQL | `201`, `400`, `503` |
| `GET` | `/api/scenarios/:id` | Retrieves a single saved scenario by ID | `200`, `400`, `404`, `503` |
| `DELETE` | `/api/scenarios/:id` | Deletes a saved scenario by ID | `200`, `400`, `404`, `503` |

### Example Request (`POST /api/estimate`)

```json
{
  "users": 450,
  "hourlyRps": [
    12, 8, 6, 5, 6, 15,
    40, 85, 160, 260, 310, 340,
    210, 195, 290, 320, 240, 165,
    120, 95, 70, 48, 30, 18
  ],
  "storageGb": 250,
  "dataOutGb": 180,
  "osControlRequired": false,
  "dataOnCampus": true,
  "sharedCommunity": false
}
```

### Example Response (`GET /health`)

```json
{
  "roll_no": "2500320101265",
  "problem": 2,
  "commit": "a1b2c3d",
  "status": "ok",
  "database": "connected"
}
```

---

## 10. Important Deployment Links

- **Live App (Vercel):** `<ADD_VERCEL_URL_AFTER_DEPLOY>`
- **Backend `/health`:** `<ADD_VERCEL_OR_RENDER_URL_AFTER_DEPLOY>/health`
- **Public GitHub Repository:** https://github.com/utkarsh1906-keshari/Cloud-Wise
- **Demo Video (2–3 min):** `<ADD_UNLISTED_YOUTUBE_OR_DRIVE_URL>`

---

## 11. AI Tools Used and Their Purpose

- **Antigravity (AI coding assistant):** Used for scaffolding project structure, reviewing calculation edge cases, generating unit test suites, drafting the SVG architecture diagram, and reviewing UI/UX consistency. Every calculation formula, rule, database query, and deployment setting has been reviewed and tested so I can explain and modify any file during the viva.

---

## 12. Individual Work Declaration

I declare that this CloudWise project is my own individual work completed for **Cloud Hackathon 2026 (Fundamental Cloud Computing — 25VA302)**, committed from my personal GitHub account, and that I understand and can explain every file, formula, database table, and deployment choice as well as make a live change during the viva.
