# FloodShield AI – Flood Disaster Alert Simulation

> **SIMULATION MODE – NOT FOR REAL EMERGENCY USE**  
> This is an academic minor-project demonstration. It does **not** send real WhatsApp messages, issue real emergency warnings, scrape protected websites, or provide operationally verified flood predictions.


[![Live Demo](https://img.shields.io/badge/Live_Demo-floodalertsystem.vercel.app-06B6D4?style=flat-square&logo=vercel&logoColor=white)](https://floodalertsystem.vercel.app)

> **Live Demo:** [https://floodalertsystem.vercel.app](https://floodalertsystem.vercel.app) *(Academic simulation mode — no real emergency alerts sent.)*

## Architecture
```mermaid
flowchart LR
    CSV["CSV / Demo Feed<br/>(PapaParse)"] --> Prep["7-Stage Data Prep<br/>& Flood Filter"]
    Prep --> Risk["Transparent Rule-Based<br/>Risk Score (0–100)"]
    Risk --> LLM["Groq LLM Alert Route<br/>(Rule-Based Fallback)"]
    LLM --> UI["Next.js Dashboard +<br/>Leaflet Map + EN/HI/MR Preview"]
```

---

## Overview

**FloodShield AI** demonstrates an end-to-end AI-powered flood monitoring and disaster alert workflow:

1. **Data Ingestion & CSV Mapping** – Upload Kaggle or custom disaster CSV files (or test with the built-in mixed sample CSV `public/sample-kaggle-flood-dataset.csv`), auto-map or manually remap columns to an 18-field schema, and filter strictly for flood-related events while logging excluded records (earthquakes, wildfires, droughts, duplicates, incomplete rows).
2. **Simulated Source Monitoring** – Demonstrates how NDMA, CWC, IMD, SDMA, and news feeds enter the pipeline using predefined demonstration items (no live web scraping).
3. **Flood Normalization & Transparent Risk Scoring** – Normalizes events, flags missing rainfall or river-level measurements without inventing values, and computes a configurable `0–100` simulated risk score with factor-level breakdown.
4. **AI Agent Workspace & Alert Generator** – Visualizes the 7-stage agent pipeline and generates grounded precautionary alerts using **Groq LLM** (via server-side API route `/api/generate-alert`) or an automatic **Rule-Based Demo Fallback** when no `GROQ_API_KEY` is configured. Supports English, Hindi, and Marathi previews.
5. **WhatsApp Simulator & History** – Realistic mobile WhatsApp chat simulation for free public alerts to affected-area users (no real phone numbers), simulated delivery statuses (`Queued`, `Sent (Simulated)`, `Delivered (Simulated)`, `Failed (Simulated)`), and LocalStorage persistence.
6. **Future n8n & WhatsApp Business API Ready** – Modular abstractions (`lib/integrations/n8n.ts`, `lib/integrations/whatsapp.ts`) ready for future automation without breaking standalone local demos.

---

## Tech Stack

- **Framework:** Next.js (App Router) + TypeScript
- **Styling & Icons:** Tailwind CSS + Lucide React
- **Charts:** Recharts
- **Map:** Leaflet + OpenStreetMap tiles (with automatic offline coordinate grid fallback)
- **CSV Parsing:** PapaParse
- **AI Provider:** Groq API (server-side) + deterministic rule-based fallback
- **Persistence:** Browser `localStorage`

---

## Setup & Running Locally

### 1. Install dependencies

```bash
npm install
```

### 2. Optional environment variables

Copy `.env.example` to `.env.local` if you want to test live Groq LLM generation:

```bash
cp .env.example .env.local
```

Set `GROQ_API_KEY` and optionally `GROQ_MODEL` (defaults to `llama-3.3-70b-versatile`).  
If `GROQ_API_KEY` is omitted, the application automatically runs in **Rule-Based Demo Fallback** mode.

### 3. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Production build

```bash
npm run build
npm start
```

---

## Project Structure

- `app/` – Next.js App Router pages (`/dashboard`, `/events`, `/data-sources`, `/dataset`, `/agent`, `/alerts`, `/whatsapp`, `/history`, `/settings`) and API routes (`/api/generate-alert`, `/api/process-events`, `/api/integrations`)
- `components/` – Reusable UI shell, Overview dashboard, Leaflet map, Recharts visualizations, and `SimulationProvider`
- `lib/ai/` – Modular AI provider (`groq.ts`, `fallback.ts`, `provider.ts`)
- `lib/data/` – CSV parser, flood-specific filter, deduplicator, normalizer, and 18 synthetic demo records (`sample-data.ts`)
- `lib/risk/` – Transparent rule-based risk scoring engine
- `lib/integrations/` – Planned n8n & WhatsApp Business API abstractions
- `lib/storage/` – LocalStorage persistence helpers
- `types/` – TypeScript domain definitions

---

## Author

**Yogesh Kshirsagar** — B.Tech CSE (AI/ML) '29, MIT Academy of Engineering, Pune  
[GitHub](https://github.com/YogeshKshirsagar-2512) · [LinkedIn](https://www.linkedin.com/in/yogesh-kshirsagar-5a612a3b1)
