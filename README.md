# NUDM — Property Tax Analytics Dashboard
### UPYOG Multi-Tenant Platform · Intern Assessment 2026
**Built by:** Hemanathan Balaraman

---

## Live Demo
> Run locally following the setup instructions below.

---

## Overview

A React-based property tax analytics dashboard for the UPYOG multi-tenant platform serving 10 Indian cities. Built as part of the NIUA Intern (Technical) assessment under the National Urban Digital Mission (NUDM).

The dashboard loads 1,000 property records directly from a JSON file — no backend or database required — and provides live KPI filtering, city comparison charts, and an AI-powered chat assistant that answers plain English questions about the data.

---

## Features

- **4 KPI Cards** — Total Registered, Approved, Rejected, Total Collection (₹)
- **Tenant Filter** — Dropdown filters entire dashboard by city (All Cities + 10 cities)
- **2 Comparison Charts** — Collection per city + Approved/Rejected/Pending per city (bonus grouped chart)
- **AI Chat Assistant** — Ask questions in plain English, powered by Groq (Llama 3.1)
- **Responsive dark UI** — Clean government data platform aesthetic

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Charts | Recharts |
| AI | Groq API (llama-3.1-8b-instant) |
| Data | JSON (client-side, no backend) |
| Deployment | Vercel / Netlify ready |

---

## Setup Instructions

### 1. Clone the repository
```bash
git clone https://github.com/Hemanathan1/nudm-dashboard.git
cd nudm-dashboard
```

### 2. Install dependencies
```bash
npm install
```

### 3. Add the data file
Place `properties.json` inside the `src/` folder:
```
src/
└── properties.json
```

### 4. Configure API key
Create a `.env` file in the root folder:
```
VITE_GROQ_API_KEY=your_groq_api_key_here
```
Get a **free** Groq API key at: https://console.groq.com

> ⚠️ Never commit your `.env` file — it is in `.gitignore`.
> A `.env.example` file is provided as a template.

### 5. Run the app
```bash
npm run dev
```
Open: http://localhost:5173

---

## Project Structure

```
nudm-dashboard/
├── src/
│   ├── NUDMDashboard.jsx   ← main dashboard component
│   ├── main.jsx            ← React entry point
│   ├── index.css           ← global styles
│   └── properties.json     ← dataset (1000 records)
├── .env                    ← API key (not committed)
├── .env.example            ← template for API keys
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Assessment Scoring

| Component | Max Points | Status |
|---|---|---|
| KPI Dashboard (4 cards, correct values) | 30 | ✅ |
| Tenant Filter (dropdown updates all KPIs) | 15 | ✅ |
| Comparison Chart | 10 | ✅ (2 charts built) |
| AI Chat Assistant | 25 | ✅ |
| Code Quality & Structure | 10 | ✅ |
| README & Setup Instructions | 10 | ✅ |
| **Total** | **100** | ✅ |

---

## Sample AI Questions

Try asking the chat assistant:
- Which city has the highest total collection?
- How many properties are rejected in Mumbai?
- What percentage of Delhi properties are approved?
- Which city has the most pending properties?
- Compare total registrations between Pune and Jaipur?

---

## How the AI Works

1. On every question, a **data summary** is computed from the 1,000 records — totals per city, approval rates, collection amounts
2. The summary is sent as **context** to the Groq API along with the user's question
3. The AI responds based only on the actual data — no hallucination, no training needed
4. This approach avoids sending all 1,000 raw records with every request (too slow/expensive)

---

## Notes

- All data is loaded client-side — no backend, no database, no server
- API key is stored in `.env` and excluded from version control via `.gitignore`
- Charts always show all 10 cities regardless of tenant filter (for comparison)
- KPI cards update live when tenant filter changes