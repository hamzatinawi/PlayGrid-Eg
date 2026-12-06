# PlayGrid EG (v2)

[![PlayGrid EG CI](https://github.com/hamzatinawi/PlayGrid-Eg/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hamzatinawi/PlayGrid-Eg/actions/workflows/ci.yml)

**PlayGrid EG (v2)** is our Senior CS Graduation Project: a gaming storefront and hardware verification platform built for the Egyptian market using **React (Vite + Tailwind CSS)**, **FastAPI**, and **SQLAlchemy (SQLite)**.

---

## Project Layout

```text
Playgrid_eg/
├── docs/                              # ERD, API contract, Role specs, Demo & QA docs
├── backend/
│   ├── app/
│   │   ├── core/                      # Config, bcrypt + JWT, RBAC guards, audit logger
│   │   ├── models/                    # Domain-isolated SQLAlchemy models
│   │   ├── schemas/                   # Pydantic v2 schemas
│   │   ├── services/                  # Hash chain, OTP, gamepad grading, Role 2 & Role 4 services
│   │   └── routers/                   # FastAPI routers mounted under /api
│   ├── tests/                         # 52 automated pytest cases (Roles 1–4)
│   ├── seed.py                        # Core accounts, catalog items, vault devices & cert
│   ├── seed_role2.py                  # Pre-owned listings, trust profiles & squad bundle demo
│   └── seed_admin_bi_demo.py          # Standalone Admin BI demo orders, returns & search gaps
└── frontend/
    └── src/
        ├── components/                # Navbar, Footer, StoreAssistant (guided concierge), ProtectedRoute
        ├── context/                   # AuthContext, CartContext, SettingsContext (6 languages), ToastContext
        ├── i18n/                      # Multilingual dictionary (EN, AR, TR, FR, DE, ES)
        └── modules/                   # auth, vault, gamepad, security, storefront, checkout, admin_bi, settings
```

---

## Local Setup (Windows PowerShell)

### 1. Backend (`http://127.0.0.1:8000`)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python seed.py
python seed_role2.py
python seed_admin_bi_demo.py
uvicorn app.main:app --reload --port 8000
```
- Swagger docs: `http://127.0.0.1:8000/docs`
- Run all tests:
  ```powershell
  .\venv\Scripts\python.exe -m pytest -v
  ```

### 2. Frontend (`http://localhost:5173`)
```powershell
cd frontend
npm install
npm run dev
```

### 3. Sharing Over One Public URL (VS Code / Tunnel)
Vite runs with `host: true`, `allowedHosts: true`, and proxies all `/api` requests to `http://127.0.0.1:8000`.
1. Keep both local servers running (`8000` and `5173`).
2. In VS Code **Ports**, forward port `5173` and set Visibility to **Public** (or run `cloudflared tunnel --url http://localhost:5173`).
3. Serial Vault and Gamepad Certificate QR codes automatically use `window.location.origin`, so scanning from a phone opens the public URL directly.

---

## Demo Accounts & Featured Serials

| Role | Email | Password | What It Shows |
|---|---|---|---|
| **Super Admin** | `admin@playgrid.eg` | `Admin@123` | Security Center (`/admin/security`), SQL tamper demo & audit CSV |
| **Inventory Manager** | `inventory@playgrid.eg` | `Inv@123` | Role isolation check (`403` on Super Admin integrity tools) |
| **Customer (Seller)** | `ahmed@playgrid.eg` | `Gamer@123` | Owns `PS5-EG-2025-88412` & `DS5-EG-2025-77301` (`PG-CERT-DEMO01`) |
| **Customer (Buyer)** | `omar@playgrid.eg` | `Gamer@123` | Recipient for 6-digit OTP console transfer |
| **Customer** | `youssef@playgrid.eg` | `Gamer@123` | Owner of stolen PS5 `PS5-EG-2024-99104` |

- **Stolen Alert Console:** `PS5-EG-2024-99104` (`/vault/check`)
- **Clean PS5 Slim (OTP Transfer Demo):** `PS5-EG-2025-88412`
- **Certified DualSense + Vault Link:** `DS5-EG-2025-77301` / `PG-CERT-DEMO01` (`/verify-cert/PG-CERT-DEMO01`)
- **0% Drift Pre-Owned Cosmic Red:** `DS5-EG-2025-00010` / `PG-CERT-ZERO01`

---

## Team Role Division

| Member | Role | Status on `dev` |
|---|---|---|
| **Hamza** | Role 1 — Lead, Auth/RBAC, Audit Logs, Serial Vault & Gamepad Lab | Done (18 tests passing) |
| **Muhammed** | Role 2 — Storefront Catalog, True 3D Viewer, Squad Bundles & Trade-In | Done (9 tests passing) |
| **Lotfi** | Role 3 — Cart, Checkout Flow, Order Timeline, Coupons & PDF/QR Invoice | Done (3 tests passing) |
| **Hazem** | Role 4 — Admin BI Charts, Low-Stock Alerts, Orders/Returns & Search Gaps | Done (22 tests passing) |

---

## Recent Integration & Feature Milestones (Roles 1–4 Complete)

All four team modules are now integrated on `dev` and `main` (**`52/52` pytest passing**, **Vite production build clean**):

### Lotfi — Role 3 (`Cart, Checkout, Order Timeline & PDF/QR Invoices`)
- **Persistent Cart & Stock Validation (`backend/app/routers/cart.py`, `CartContext.jsx`):** Authenticated cart CRUD (`/api/cart` + `/api/cart/items` aliases) synchronized with live Navbar badges and Storefront `+ Cart` actions.
- **Promo Coupons & Multi-Payment Checkout (`coupons.py`, `orders.py`, `CheckoutPage.jsx`):** Coupon validation (`PLAY10`, `CAIRO250`) and transactional checkout supporting **COD**, **InstaPay**, and **Vodafone Cash** with atomic `stock_qty` deduction and audit logging.
- **Order Tracking & PDF/QR Invoices (`invoice_service.py`, `MyOrdersPage.jsx`, `OrderDetailPage.jsx`):** Customer order history (`/orders`), live step-by-step timeline (`PLACED -> CONFIRMED -> PACKED -> SHIPPED -> DELIVERED`), and downloadable branded PDF receipts with embedded QR codes (`/api/orders/{id}/invoice.pdf`).

### Hazem — Role 4 (`Admin BI & Analytics`)
- **Admin BI Dashboard (`/admin/bi`):** 6-tab analytics and operations console (`Overview`, `Stock`, `Orders`, `Returns`, `Radar`, `Recommendations`) built with Recharts and protected by `super_admin` / `inventory_manager` RBAC guards.
- **BI & Operations APIs (`backend/app/routers/admin_bi.py`, `admin_bi_service.py`):** GMV & zero-filled daily revenue series, low-stock severity alerts, order filtering/status timeline updates, CSV export, return approval/refund workflow, and Search-Gap Radar (`search_gaps`).
- **Bilingual Recommendation Engine & Customer Widget (`POST /api/recommendations`, `RecommendationWidget.jsx`):** Parses EGP budgets, platforms (`PS5`/`PS4`), and genres in English and Egyptian Arabic, logs telemetry, feeds zero-result searches into the Search-Gap Radar, and provides a drop-in storefront widget.
- **Demo Seeder & QA Suite:** Standalone `backend/seed_admin_bi_demo.py` (`--reset` / `--clear`) and 21 core Role 4 pytest cases in `backend/tests/test_admin_bi.py`.

### Hamza — Lead Integration, Security Hardening, Customer UX & Localization
- **Role 4 Integration & CSV Security Hardening:** Merged `feat/admin-bi-analytics` into `dev`, removed the legacy BI placeholder page, updated CI/API docs, and added CSV formula-injection neutralization (`_csv_cell`) with automated test coverage (`49/49` tests passing).
- **Customer-First Navigation & Landing Experience:** Reorganized `Navbar` into clear shopper menus (`Storefront`, `Deals & Trade-In`, `Verify & Safety`, `Checkout` with live cart badge) while keeping `Admin` tools (`Admin BI`, `Security Center`) visible only to staff roles; added a unified site `Footer` and redesigned `HomePage` with guarantee pillars, live featured products, a 4-step customer guide, and direct `RecommendationWidget` placement on both `/` and `/store`.
- **Interactive Store Specialist (`StoreAssistant.jsx`):** Added a floating, context-aware store assistant that explains the user's current page, runs step-by-step guided tours across routes (`Buy a Game`, `Buy Used Safely`, `Protect & Certify Gear`), and queries live recommendations in-chat.
- **6-Language Localization & Settings (`/settings`):** Added `SettingsContext`, `translations.js`, a navbar language switcher (`EN`, `AR` with RTL support, `TR`, `FR`, `DE`, `ES`), automatic Store Assistant language syncing, and a `/settings` page for language, preferred platform, reduced motion, and local cart/trade-in controls.

---

## Next Phase Roadmap (Upcoming)

Planned priorities for the next release after core feature completion:

1. **Always-On Cloud Deployment (No Localhost / Laptop Dependency):**
   - Deploy the FastAPI backend with managed PostgreSQL + Alembic migrations and host the React frontend on an always-online CDN/cloud platform (e.g., Render / Railway / Fly.io + Cloudflare Pages / Vercel) so anyone can open a permanent live URL 24/7 without keeping a laptop or tunnel running.
2. **Mobile-First Experience & Customer Simplicity:**
   - Optimize every screen for mobile phones with thumb-friendly bottom navigation, streamlined card density, simplified onboarding, and fewer taps from landing to checkout/verification (plus optional PWA home-screen installability) so mobile visitors can browse and act effortlessly.
3. **Phase 3 R&D — Multi-Way Graph Game Swap (`PG-105`):**
   - Implement bounded DFS elementary cycle discovery ($2 \le k \le 4$) and distributed confirmation state machine on top of `swap_listings` & `swap_cycles`.

---

## Documentation Index

| Document | Purpose |
|---|---|
| [`docs/MARKET_STUDY_AND_FEATURE_ANALYSIS.md`](docs/MARKET_STUDY_AND_FEATURE_ANALYSIS.md) | Market research, competitive gap analysis, EGP catalog/data analysis & MoSCoW feature selection |
| [`docs/ERD.md`](docs/ERD.md) | Complete Entity Relationship Diagram & SQLAlchemy domain ownership |
| [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) | Unified REST API contract across Roles 1–4 |
| [`docs/ROLE2_STOREFRONT.md`](docs/ROLE2_STOREFRONT.md) | Role 2 Storefront, 3D Showcase, Squad Bundles & Trade-In specification |
| [`docs/MEMBER4_SECURITY_AND_QA_REPORT.md`](docs/MEMBER4_SECURITY_AND_QA_REPORT.md) | Security architecture, 18 Role 1 QA test cases & live demo runbook |
| [`docs/PROJECT_BOARD_AND_ISSUES.md`](docs/PROJECT_BOARD_AND_ISSUES.md) | Sprint backlog, completed milestones, pending Role 3/4 tickets & known notes |
| [`docs/GRAPH_SWAP_DESIGN.md`](docs/GRAPH_SWAP_DESIGN.md) | Phase 3 R&D specification for multi-way disc exchange (`2 <= k <= 4` cycles) |
