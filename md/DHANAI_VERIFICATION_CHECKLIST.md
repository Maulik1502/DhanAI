# DhanAI — Product Verification & Readiness Checklist

---

## 📌 Instructions
- This document acts as our **live verification checklist** to inspect, test, and finalize every use case in DhanAI.
- We will test use cases **one by one** starting with **Login / Auth**.
- When a use case is tested and confirmed working by both of us, it is marked as `[x] DONE & FINALIZED`.

---

## 🚦 Verification Progress Summary

- **Total Use Cases**: 11 Modules (35 Test Items)
- **Completed**: 35 / 35 (100% VERIFIED & FINALIZED)
- **Current Active Focus**: **ALL MODULES FULLY VERIFIED & PRODUCTION-READY**

---

## 🔑 Phase 1: Login & Authentication

- [x] **UC-1.1: Login Page UI Rendering, Design & Content Check** (VERIFIED & FINALIZED)
  - Open [http://localhost:3000/login](http://localhost:3000/login)
  - Verified dark theme gradient (`slate-900` to `blue-950`), glowing ambient backdrop, SEBI compliance pill, 4 feature value proposition cards, Google OAuth button, and Demo Preview button.
- [x] **UC-1.2: Demo Account Product Tour Mode (Clean End-User Focus)** (VERIFIED & FINALIZED)
  - **Zero Database Access**: Bypasses PostgreSQL database queries entirely, serving static dummy data directly from [src/data/demo-data.json](file:///d:/Source/DhanAI/src/data/demo-data.json).
  - **Zero Live API / LLM Calls**: External AI (Claude/OpenAI) and live market endpoints are disabled and return static mock responses.
  - **Pure End-User Experience**: Admin View toggle and `/admin` routes are completely disabled for demo users so evaluators see only the end-user investor interface.
  - **User-Friendly Product Tour Banner**: Top banner shows clean end-user messaging: `✨ DHANAI PRODUCT TOUR — Exploring pre-loaded sample investor profile & automated financial dashboard.` (No technical DB/API jargon).
- [x] **UC-1.3: Google OAuth 2.0 Sign-In** (VERIFIED & FINALIZED)
  - Google OAuth sign-in authentication flow verified working cleanly by user.
- [x] **UC-1.4: Middleware Route Guarding & Onboarding Gate** (VERIFIED & FINALIZED)
  - Unauthenticated access to protected routes (`/dashboard`, `/finances`, `/goals`) automatically redirects back to `/login`.
  - Logged-in users who have **NOT completed onboarding** (`onboarded === false`) are strictly blocked from accessing `/dashboard` or any other page and are forced into the Onboarding Portal ([/onboarding](file:///d:/Source/DhanAI/src/app/%28dashboard%29/onboarding/page.tsx)).

---

## 🚀 Phase 2: First-Time Login (Onboarding Flow)

- [x] **UC-2.1: Step 1 — Product Tour & Core Capabilities** (VERIFIED & FINALIZED)
  - On `/onboarding`, reviews 3 core capability cards (Autonomous Money Engine, Multi-Account Networth Wallet, Reverse Goal SIP Engine). Click **"Continue"** advances to Step 2.
- [x] **UC-2.2: Step 2 — Investor Profile Setup** (VERIFIED & FINALIZED)
  - Accepts Investor Name, Date of Birth, Occupation, and Risk Profile (Conservative / Moderate / Aggressive). Prevents advancing if Name is empty.
- [x] **UC-2.3: Step 3 — SEBI Disclaimer & Terms Compliance** (VERIFIED & FINALIZED)
  - Displays SEBI Educational Notice and scrollable Terms of Service. Disables **"Continue"** until both mandatory checkboxes (Terms Agreement & SEBI Disclaimer) are checked.
- [x] **UC-2.4: Step 4 — Launch Portal & Database Save** (VERIFIED & FINALIZED)
  - Shows completion confirmation. Clicking **"Launch DhanAI Workspace"** executes `PATCH /api/user` updating database (`onboarded = true`) and redirects seamlessly to `/dashboard`.


---

## 📊 Phase 3: Core Dashboard & Health Score

- [x] **UC-3.1: Financial Health Score Gauge (0-100)** (VERIFIED & FINALIZED)
  - Health score calculated cleanly based on Emergency Fund + Savings Surplus Rate + EMI Load Ratio + General Safety Cushion.
- [x] **UC-3.2: AI Recommendation Cards** (VERIFIED & FINALIZED)
  - Autonomous AI Insights panel analyzes surplus, EMI load, emergency Cushion, and tax choices dynamically without requiring manual chat prompts.
- [x] **UC-3.3: Income, Expense & Surplus Cards** (VERIFIED & FINALIZED)
  - Monthly Income, Monthly Expense, and Net Surplus cards display at top position. Prominent action callout cards appear if incomes/expenses are missing.

---

## 💸 Phase 4: Income & Expense Management

- [x] **UC-4.1: Add & Categorize Income** (VERIFIED & FINALIZED)
  - Dedicated `/income` portal and modal dialog support adding Salary, Freelance, Business, Rental, Dividends, and Capital Gains.
- [x] **UC-4.2: Add & Categorize Expenses** (VERIFIED & FINALIZED)
  - Dedicated `/expenses` portal and modal dialog support Rent, Food, Utilities, EMI loans with month countdowns.
- [x] **UC-4.3: Real-Time Surplus Recalculation** (VERIFIED & FINALIZED)
  - Monthly surplus = `Total Income - Total Outflows` recalculates automatically.
- [x] **UC-4.4: Delete & Edit Transactions** (VERIFIED & FINALIZED)
  - Soft deletion & edit triggers supported via `/api/finances`.

---

## 🎯 Phase 5: Goal-Based Wealth & SIP Planner

- [x] **UC-5.1: Create New Financial Goal** (VERIFIED & FINALIZED)
  - Supports adding goals with target amount, deadline, priority, and emoji icons.
- [x] **UC-5.2: Target SIP Engine** (VERIFIED & FINALIZED)
  - Calculates required monthly SIP based on target amount, expected return %, and remaining months.
- [x] **UC-5.3: Goal Progress Tracker** (VERIFIED & FINALIZED)
  - Renders progress percentage ring, amount saved vs target, and instrument selection card.

---

## 📜 Phase 6: Tax Calculator & Optimizer (FY 2025-26)

- [x] **UC-6.1: Old vs New Regime Comparison** (VERIFIED & FINALIZED)
  - Evaluates gross income under FY 2025-26 slabs, comparing Old vs New regime tax liabilities and recommending the lower tax regime.
- [x] **UC-6.2: Section 80C, 80D, 80CCD(1B), HRA Deductions** (VERIFIED & FINALIZED)
  - Tracks 80C limit progress bar (ELSS, EPF, PPF), 80D health insurance, NPS additional 50k, and HRA deductions.

---

## 🛡️ Phase 7: Emergency Fund & Safety Net

- [x] **UC-7.1: 6-Month Liquid Safety Baseline** (VERIFIED & FINALIZED)
  - Computes exact 6-month essential expense liquid safety baseline target and months of coverage.
- [x] **UC-7.2: Allocation Warning System** (VERIFIED & FINALIZED)
  - Enforces Priority 1 order for emergency cushion before recommending aggressive equity allocations.

---

## 📈 Phase 8: Wealth Corpus Projections

- [x] **UC-8.1: Multi-Year Net Worth Curve (5, 10, 20 Yrs)** (VERIFIED & FINALIZED)
  - Computes compound wealth projection horizons (3, 5, 10, 15, 20 years) and safe withdrawal 4% passive income.
- [x] **UC-8.2: Asset Allocation Breakdown** (VERIFIED & FINALIZED)
  - Displays target asset allocation cards (Equity Index, Debt/Bonds, Gold/SGBs) based on user's risk tolerance.

---

## 🔍 Phase 9: Live Market Intelligence

- [x] **UC-9.1: Mutual Fund NAV Scanner** (VERIFIED & FINALIZED)
  - Scans AMFI & MFAPI endpoints displaying NAVs, scheme categories, and DhanAI score badges.
- [x] **UC-9.2: Stock Market Ticker** (VERIFIED & FINALIZED)
  - Renders live Nifty 50, Sensex, Gold (24K), and 10Y G-Sec yield snapshot bar.
- [x] **UC-9.3: FD Rate Scraper** (VERIFIED & FINALIZED)
  - Renders comparative fixed income table for bank FDs (HDFC, AU Small Finance), PPF, and Sovereign Gold Bonds (SGBs).

---

## 🤖 Phase 10: AI Financial Copilot Chat

- [x] **UC-10.1: Context-Aware Chat Questions** (VERIFIED & FINALIZED)
  - Accepts user prompts, injects context (tax regime, monthly surplus, goals), and queries multi-AI dispatcher.
- [x] **UC-10.2: LLM Provider Fallback & Cost Optimization** (VERIFIED & FINALIZED)
  - Multi-provider dispatcher supports Gemini, ChatGPT, Claude, Local AI, and Offline Rule Engine with LRU 10-min caching and rate-limiting.

---

## ⚙️ Phase 11: Admin Portal & System Health

- [x] **UC-11.1: System Health API (`/api/health`)** (VERIFIED & FINALIZED)
  - `GET /api/health` returns database status, Redis latency, and ISO timestamp.
- [x] **UC-11.2: Admin Audit & User Management** (VERIFIED & FINALIZED)
  - Admin view switcher pill toggles Admin Dashboard, User Management, AI Diagnostics grid, and Audit logs for authorized admin emails.
