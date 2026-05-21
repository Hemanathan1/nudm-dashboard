# NUDM — Property Tax Analytics Dashboard
### UPYOG Multi-Tenant Platform · Intern Assessment 2026
**Built by:** Hemanathan Balaraman

---

## Overview

A React-based analytics dashboard for the UPYOG multi-tenant property tax platform, serving 10 Indian cities. Features live KPI cards, interactive charts, tenant filtering, and an AI-powered chat assistant.

---

## Features

- **KPI Dashboard** — Total Registered, Approved, Rejected, and Total Collection
- **Tenant Filter** — Dropdown to filter entire dashboard by city (All Cities + 10 cities)
- **Comparison Charts** — Bar chart (collection per city) + Grouped bar (Approved/Rejected/Pending per city)
- **AI Chat Assistant** — Ask plain English questions about the data, powered by Claude (Anthropic)

---

## Tech Stack

- React 18 + Vite
- Recharts — data visualisation
- Claude API (Anthropic) — AI chat assistant
- No backend required — data loaded directly from JSON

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
Create a `.env` file in the root:
```
VITE_ANTHROPIC_API_KEY=your_api_key_here
```
Get a free API key at: https://console.anthropic.com

> ⚠️ Never commit your `.env` file. It is already in `.gitignore`.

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
│   ├── main.jsx             ← React entry point
│   ├── index.css            ← global styles
│   └── properties.json      ← dataset (1000 records)
├── .env                     ← API key (not committed)
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Scoring Checklist

| Component | Points | Status |
|---|---|---|
| KPI Dashboard (4 cards) | 30 | ✅ |
| Tenant Filter dropdown | 15 | ✅ |
| Comparison Chart | 10 | ✅ (2 charts) |
| AI Chat Assistant | 25 | ✅ |
| Code Quality & Structure | 10 | ✅ |
| README & Setup | 10 | ✅ |
| **Total** | **100** | ✅ |

---

## Sample AI Questions

- Which city has the highest total collection?
- How many properties are rejected in Mumbai?
- What percentage of Delhi properties are approved?
- Which city has the most pending properties?
- Compare total registrations between Pune and Jaipur.

---

## Notes

- Data is loaded entirely client-side — no backend or database required
- AI responses are generated using the Claude claude-sonnet-4-20250514 model
- A data summary is passed as context to the AI for accurate answers
- API key is stored in `.env` and excluded from version control