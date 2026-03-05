# Project Details — AI-Powered Personal Finance Tracker

## 1. Overview
- Full-stack MERN application that helps users track income, expenses, budgets, and premium AI-driven insights.
- Backend delivers secure REST APIs, automation jobs, OCR receipt processing, CSV import/export, and subscription-aware AI endpoints.
- Frontend React dashboard visualizes analytics, manages transactions, and exposes premium workflows with polished UX.

## 2. Repository Structure
- `client/`: React + TypeScript SPA with Tailwind styling, React Query for data fetching, and reusable UI primitives.
- `server/`: Express API with modular controllers (`auth`, `transactions`, `analytics`, `ai`, `csv`) and supporting services (OpenAI, OCR, CSV).
- `testsprite_tests/`: Auto-generated scenario specs for Testsprite-driven QA.
- Top-level docs: `README.md` (setup + features), `IMPLEMENTATION_SUMMARY.md` (latest backend milestones), `CREDENTIALS_DOCUMENTATION.md` (provider configuration), and this `PROJECT_DETAILS.md` for quick orientation.

## 3. Feature Highlights
- **Authentication & Security**: JWT auth, encrypted passwords, secure profile management, hardened middleware (rate limiting, helmet, mongo sanitize, hpp, xss-clean).
- **Financial Management**: CRUD transactions, tagging, notes, filters, pagination, CSV import/export, recurring entries, monthly reports.
- **Analytics**: Dashboards with income vs expense trends, category breakdowns, summaries using MongoDB aggregations and Chart.js/Recharts visualizations.
- **AI Capabilities**: OpenAI-powered categorization, LangChain chatbot, OCR receipt scanning (Tesseract.js + Google Vision fallback), AI insights endpoints, bulk categorization.
- **Automation & Notifications**: Node Cron for recurring jobs, Nodemailer PDF reports, Stripe webhooks for subscription lifecycle.
- **Premium Experience**: Free vs paid plans, trial handling, feature gating in middleware/routes and client-side UI cues.

## 4. Tech Stack Snapshot
- **Backend**: Node.js, Express, MongoDB/Mongoose, Stripe, Cloudinary, Nodemailer, OpenAI, LangChain, Tesseract.js, Google Vision, pdf-lib, Winston logging.
- **Frontend**: React 19 + TypeScript, React Router 7, React Query 5, React Hook Form + Yup, Tailwind CSS (with forms/typography plugins), Recharts, Framer Motion, Axios, React Hot Toast.
- **Tooling & Testing**: Jest + Supertest on the server; React Testing Library suite (`App.test.tsx`, `setupTests.ts`) on the client; Testsprite scenarios for end-to-end workflows.

## 5. Backend Architecture (`server/`)
- **Entry Point**: `server.js` wires config, middleware (CORS, helmet, rate limiting, sanitizers), Mongo connection (`config/database.js`), and route registration.
- **Controllers**:
  - `controllers/auth.js`, `controllers/users.js`: registration, login, password flows, profile updates.
  - `controllers/transactions.js`: core CRUD + filtering, pagination, CSV triggers.
  - `controllers/analytics.js`: summary, expense breakdown, trend analysis.
  - `controllers/webhooks.js`: Stripe subscription lifecycle hooks.
  - `server/controllers/ai.js`, `server/controllers/csv.js`: AI endpoints (categorize, chat, receipt, insights, bulk) and CSV import/export flow.
- **Services**: `server/services/openaiService.js`, `ocrService.js`, `csvService.js` encapsulate vendors and business logic with graceful fallbacks.
- **Middleware**: `auth.js` (JWT guard + role/premium checks), `upload.js` (multer + Cloudinary), `error.js` (central handler).
- **Models**: `models/User.js` (profile, billing, preferences), `models/Transaction.js` (amount, category, metadata, AI confidence, file refs).
- **Security**: Rate limiting for AI endpoints, file validation, environment-driven secrets, sanitized inputs, Winston logging.

## 6. Frontend Architecture (`client/`)
- **Entry**: `src/index.tsx` bootstraps React with router + Auth context + React Query provider.
- **Routing**: `App.tsx` defines protected routes for dashboard pages (`pages/Dashboard.tsx`, `Transactions.tsx`, `Analytics.tsx`, `AIFeatures.tsx`, `Profile.tsx`, `Settings.tsx`, auth screens).
- **State & Data**: `contexts/AuthContext.tsx` handles token persistence and user session; `hooks/useApi.ts` centralizes Axios with interceptors; `@tanstack/react-query` caches server data per endpoint.
- **UI System**: `components/ui/` provides Button, Card, Input, Modal, Select, Spinner; `components/layout/` organizes Sidebar/Header/Layout shell with responsive Tailwind styling.
- **UX Enhancements**: React Hook Form + Yup validation, react-hot-toast notifications, date pickers, drag-and-drop receipt uploads, framer-motion transitions.
- **Google OAuth**: `GOOGLE_OAUTH_SETUP.md` plus `hooks/useGoogleAuth.ts` describe optional Google login integration.

## 7. Data Flow & Integrations
- Authenticated client requests include JWT → backend validates via `middleware/auth.js` → controller executes business logic → Mongoose persists data → responses cached via React Query.
- File uploads (receipts, avatars) go through `upload.js`, stored in Cloudinary, then processed (OCR → AI service → transaction creation).
- Stripe handles subscription checkout; `routes/subscriptions.js` + `controllers/webhooks.js` update user premium flags and limit access to AI endpoints.
- Automation tasks (cron) generate monthly reports, trigger emails via Nodemailer, and refresh recurring transactions.

## 8. Configuration & Environment
- **Server `.env` essentials**: `PORT`, `MONGODB_URI`, `JWT_SECRET`, Cloudinary keys, Stripe keys, `OPENAI_API_KEY`, SMTP creds.
- **Client `.env` essentials**: `REACT_APP_API_URL`, `REACT_APP_STRIPE_PUBLISHABLE_KEY`.
- Reference `.env.example` files in both `client/` and `server/` plus `CREDENTIALS_DOCUMENTATION.md` for provider-by-provider setup notes.

## 9. Setup & Scripts
1. Install dependencies:
   - `cd server && npm install`
   - `cd client && npm install`
2. Run development servers:
   - API: `npm run dev` inside `server/`
   - UI: `npm start` inside `client/` (served at `http://localhost:3000`, proxying API calls to `http://localhost:5000/api` via env var)
3. Production build:
   - Frontend: `npm run build` (outputs to `client/build/`)
   - Backend: `npm start` (ensure env vars and Mongo/Redis services are available)
4. Tests:
   - Server: `npm test` or `npm run test:watch`
   - Client: `npm test`

## 10. API Surface (Selected)
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
- **Transactions**: `GET/POST /api/transactions`, `PUT/DELETE /api/transactions/:id`, CSV import/export endpoints.
- **Analytics**: `GET /api/analytics/summary`, `/expenses`, `/trends`.
- **AI**: `POST /api/ai/categorize`, `/scan-receipt`, `/create-from-receipt`, `/chat`, `/bulk-categorize`, `GET /api/ai/insights`.
- **Subscriptions**: `POST /api/subscriptions/checkout`, Stripe webhook receiver at `/api/webhooks/stripe`.

## 11. Testing & Quality
- Jest + Supertest cover core controllers/services, especially auth and transactions.
- React Testing Library ensures UI components mount and interact correctly (`App.test.tsx`, `setupTests.ts`).
- Testsprite artifacts (`testsprite_tests/`) document flows for automated scenario execution.
- Linting/formatting via React Scripts defaults, Tailwind/PostCSS config, and TypeScript compile checks.

## 12. Roadmap & Next Steps
- Complete automation jobs for recurring transactions/report PDFs (Node Cron orchestration).
- Finish Stripe subscription UX polish (plan switchers, invoices) and hardening of webhook retries.
- Expand frontend dashboards for AI insights, CSV import wizard, notification center.
- Production readiness: logging aggregation, metrics, containerization, and secrets management.

## 13. Reference Docs
- `README.md`: high-level overview, quickstart, API cheatsheet.
- `IMPLEMENTATION_SUMMARY.md`: session-by-session backend progress report.
- `CREDENTIALS_DOCUMENTATION.md`: OAuth, SMTP, Stripe, Cloudinary, and AI provider setup.
- `GOOGLE_OAUTH_SETUP.md` & `PROJECT_STATUS.md` (client) for OAuth and UI roadmap.