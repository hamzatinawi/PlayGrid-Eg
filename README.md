# PlayGrid EG — Gaming Commerce & Hardware Diagnostics Ecosystem

[![PlayGrid EG CI](https://github.com/hamzatinawi/PlayGrid-Eg/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hamzatinawi/PlayGrid-Eg/actions/workflows/ci.yml)

**PlayGrid EG** is our **Nile University Senior Graduation Project (GP1 Final Release)** — a mobile-first gaming e-commerce, cryptographic anti-theft Serial Vault, and live hardware diagnostics platform built for the Egyptian market using **React (Vite + Tailwind CSS)**, **FastAPI**, and **SQLAlchemy (SQLite locally / PostgreSQL in cloud production)**.

- **Course Instructor:** Dr. Ahmed El Nokrashy
- **Course Coordinator:** Dr. Noha Gamal El-din

---

## Team & Role Attribution

| Team Member | Student ID | GitHub | Role & Ownership |
|---|---|---|---|
| **Hamza Ahmed Ismael** | `231002474` | [@hamzatinawi](https://github.com/hamzatinawi) | **Role 1 — Team Lead:** Auth/RBAC, Audit Logs, SHA-256 Serial Vault, Pro Hardware Lab & Cloud Integration |
| **Mohammed Ziyad Alshhada** | `231002617` | [@Muhammedziyad2317](https://github.com/Muhammedziyad2317) | **Role 2 — Storefront & Deals:** Bilingual Catalog, HD Inspection Studio, Squad Split Bundles & Instant Trade-In |
| **Lotfe Eissah Albarbari** | `231001631` | [@lotfe1eissah](https://github.com/lotfe1eissah) | **Role 3 — Commerce & Orders:** Persistent Cart, Multi-Payment Checkout (COD / InstaPay / Vodafone Cash), 4-Stage Tracking & PDF/QR Invoices |
| **Hazem Gamal Muhammed** | `231001607` | [@hazemgamaal](https://github.com/hazemgamaal) | **Role 4 — Admin BI & Analytics:** Executive Revenue Charts, Inventory & Pricing Editor, Low-Stock Alerts, Trade-In Queue & Search-Gap Radar |

---

## Key Features (Final Release)

- **Mobile-First PlayStation Store & Amazon-Style UX (`EN` / `العربية RTL`):** Zero horizontal overflow across mobile and desktop, 2-row centered header with instant product/serial autocomplete, sticky 5-tab mobile bottom bar (`Home`, `Store`, `Pro Tools`, `My Vault`, `Account`), 4-step Onboarding Guide, and instant 1-tap English/Arabic RTL switching.
- **Pro Gamepad & Hardware Diagnostic Lab (`/gamepad-lab`):** Real-time 36-sector Dual Analog Stick Circularity & Error Rate heatmap, resting stick drift calibration, 60-frame L2/R2 trigger linearity oscilloscope, haptic pulse bench, polling rate & ms latency benchmark, and **1-Click Verified Hardware Certificate** saved directly to **My Vault** with an instant **+15% Boosted Trade-In Value**.
- **SHA-256 Anti-Theft Serial Vault (`/vault/check` & `/vault/my-devices`):** Tamper-evident hash-chained hardware passports, public theft & warranty lookup, maintenance logs, and 6-digit OTP ownership transfers.
- **Smart AI Shopping Copilot & Rig/Setup Builder:** Context-aware mobile bottom-sheet / desktop drawer recommending EGP loadouts & Squad Bundles tailored to budget, play style, and owned gear with **One-Tap Add Bundle to Cart**.
- **End-to-End Customer & Admin Flows:** 40-SKU Egyptian catalog, Squad Split Bundles (up to 15% off), Trade-In credit applied directly at Checkout & PDF Invoices, 4-stage visual Order Tracking (`Confirmed` → `Diagnostic Verified` → `Out for Delivery` → `Delivered`), Wishlist Price-Drop Alerts, and a unified **Admin Command Center** (`/admin/bi`) with BI charts, live Inventory & Pricing editor, Trade-In Approval Queue, and immutable RBAC Audit Logs.
- **24/7 Single-Origin Cloud Deployment:** FastAPI serves both `/api/*` and the compiled React SPA (`frontend/dist`) under one HTTPS domain with Postgres (`DATABASE_URL`) auto-migration and idempotent demo seeding. See [`DEPLOY.md`](DEPLOY.md).

---

## Project Layout

```text
Playgrid_eg/
├── Dockerfile                         # Multi-stage production image (Vite build + FastAPI single origin)
├── render.yaml                        # Render.com Blueprint (Web Service + Managed PostgreSQL)
├── railway.json                       # Railway deployment config
├── vercel.json                        # Optional Vercel SPA rewrite config
├── DEPLOY.md                          # 3-minute 24/7 cloud deployment guide
├── docs/                              # ERD, API contract, QA report & project specs
├── backend/
│   ├── app/
│   │   ├── core/                      # 12-factor config, bcrypt + JWT, RBAC guards, audit logger
│   │   ├── models/                    # Domain SQLAlchemy models
│   │   ├── schemas/                   # Pydantic v2 schemas
│   │   ├── services/                  # Hash chain, OTP, gamepad grading, trade-in, checkout & BI
│   │   └── routers/                   # FastAPI routers mounted under /api + SPA fallback
│   ├── tests/                         # 56 automated pytest cases (0 warnings)
│   ├── seed.py                        # Idempotent full-ecosystem demo seeder
│   ├── seed_role2.py                  # Standalone Role 2 storefront seeder
│   └── seed_admin_bi_demo.py          # Standalone Admin BI analytics seeder
└── frontend/
    └── src/
        ├── components/                # Navbar, MobileBottomNav, HubSubNav, OnboardingModal, StoreAssistant, Footer
        ├── context/                   # AuthContext, CartContext, SettingsContext (EN/AR RTL), ToastContext
        ├── i18n/                      # Complete EN + AR (RTL) dictionary
        └── modules/                   # home, storefront, gamepad, vault, checkout, account, support, admin_bi, security, settings
```

---

## Quick Start (Unified Production Mode Locally)

```powershell
# 1. Build frontend production bundle
cd frontend
npm ci
npm run build

# 2. Start unified FastAPI server (serves both /api/* and React SPA on http://localhost:8000)
cd ..\backend
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
.\venv\Scripts\uvicorn app.main:app --host 0.0.0.0 --port 8000
```

- **App URL:** `http://localhost:8000`
- **API Docs (Swagger):** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/api/health`
- **Automated Backend Tests (`56/56`):**
  ```powershell
  cd backend
  .\venv\Scripts\python.exe -m pytest -v
  ```

---

## 1-Click Demo Quick-Login & Featured Serials

On `/login` (or the mobile **Account** tab), evaluators can sign in with **1 tap**:

| Persona | Email | Password | Highlights |
|---|---|---|---|
| **Demo Customer** | `player@playgrid.eg` | `Player@123` | Pre-seeded Vault PS5 & DualSense, Grade-A Certificate, 2 Wishlist Price-Drop Alerts & live 4-stage Order |
| **Super Admin** | `admin@playgrid.eg` | `Admin@123` | Unified Admin Command Center (`/admin/bi`), BI Charts, Pricing Editor, Trade-In Queue, Tamper Lab & Audit Logs |
| **Inventory Manager** | `inventory@playgrid.eg` | `Inv@123` | Role-scoped inventory & order management (`403` on Super Admin security tools) |

- **Stolen Alert Console:** `PS5-EG-2024-99104` (`/vault/check`)
- **Clean Player PS5 Slim:** `PS5-EG-2026-50110`
- **Certified DualSense + Vault Link:** `DS5-EG-2026-50111` / `PG-CERT-PLAYER1`

---

## 24/7 Cloud Deployment

Follow [`DEPLOY.md`](DEPLOY.md) to deploy in **3 minutes** on **Render.com** (Blueprint using `render.yaml`) or **Railway** (`railway.json`) for a permanent public HTTPS URL with automatic PostgreSQL schema initialization and demo seeding.
