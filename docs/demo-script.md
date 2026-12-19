# CloudWise — 2 to 3 Minute Demo Script

Target duration: **2 min 30 sec – 2 min 55 sec** (unlisted YouTube or Google Drive link with view access).

## 0:00 – 0:25 · Problem & Deployment Overview
- Open the live deployed Vercel URL.
- Say: *"Hi, I'm [Your Name] (Roll No: [Your Roll No]), presenting CloudWise for Problem 2 of Cloud Hackathon 2026. It helps startups decide between IaaS, PaaS, SaaS, and on-premise using the fictional ABES Cloud rate card."*
- Briefly flash `/health` in a second tab showing `{ roll_no, problem: 2, commit }` matching GitHub.

## 0:25 – 0:55 · Workload Configuration & Recommendation
- Show the default **College ERP** workload (450 users, 250 GB storage, 180 GB egress, data on campus enabled).
- Point to the deterministic verdict strip (**PaaS · Hybrid Cloud**) and explain the matched rules (`S3` & `D1`).
- Toggle **OS-level control required** ON → click **Evaluate Workload** → show it immediately switches to **IaaS** (`S1`).
- Show the **Food Delivery** template to show spiky lunch/dinner peaks; switch to **How We Decide** for 10 seconds to show every rule, formula, and the rate card synced from `backend/config/cloudwise.config.js`.

## 0:55 – 1:35 · Cost Comparison & Bonus Features
- Walk through the **Monthly Cost Comparison** table (Compute, Storage, Transfer, Total separated for all 5 options).
- Click **Inspect Small / Medium / Large** to highlight ceiling rounding / bin-packing differences.
- Highlight the **Mixed IaaS (Bonus)** card showing how Reserved base + On-Demand bursts beats pure On-Demand or pure Reserved on spiky workloads.
- Scroll to the **On-Premise vs Cloud Break-Even Chart (Bonus)** explaining upfront CapEx vs recurring monthly cloud cost.

## 1:35 – 2:05 · 24-Hour Elasticity Simulator
- Show the **Needed Instances** vs **Actual Provisioned (1h delay)** vs **Fixed Peak** chart.
- Point out **Over-provisioning waste %**, **Money saved by scaling**, and highlight the red dots on the **SLA Breach Hours** ledger caused by the 1-hour scale-up delay.
- Switch instance size toggle (e.g. `Small` vs `PaaS`) to show live recalculated metrics.

## 2:05 – 2:45 · Saved Scenario, Shareable URL, Side-by-Side Compare & PDF Export
- Click **Save Scenario** → enter `"Food Delivery Peak"` → save to **Neon PostgreSQL**.
- Show redirect to `/scenario/:id` and click **Copy Share Link** (mention data survives restarts).
- Click **Export PDF** and briefly open the downloaded report.
- Open **Compare** (`/compare`), select two saved scenarios, and show the side-by-side delta matrix.
- Wrap up with one sentence: *"Zero paid plans used—Vercel, Render, and Neon free tiers only. Thank you!"*
