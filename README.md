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
│   ├── tests/                         # 49 automated pytest cases (Roles 1, 2 & 4)
│   ├── seed.py                        # Core accounts, catalog items, vault devices & cert
│   ├── seed_role2.py                  # Pre-owned listings, trust profiles & squad bundle demo
│   └── seed_admin_bi_demo.py          # Standalone Admin BI demo orders, returns & search gaps
└── frontend/
    └── src/modules/                   # auth, vault, gamepad, security, storefront, checkout, admin_bi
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
| **Lotfi** | Role 3 — Cart, Checkout Flow, Order Timeline, Coupons & PDF Invoice | Pending completion |
| **Hazem** | Role 4 — Admin BI Charts, Low-Stock Alerts, Orders/Returns & Search Gaps | Done (22 tests passing) |

---

## Documentation Index

| Document | Purpose |
|---|---|
| [`docs/MARKET_STUDY_AND_FEATURE_ANALYSIS.md`](docs/MARKET_STUDY_AND_FEATURE_ANALYSIS.md) | Market research, competitive gap analysis, EGP catalog/data analysis & MoSCoW feature selection |
| [`docs/ERD.md`](docs/ERD.md) | Complete Entity Relationship Diagram & SQLAlchemy domain ownership |
| [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) | Unified REST API contract (Role 1 & Role 2 live endpoints + Role 3 & Role 4 reserved specs) |
| [`docs/ROLE2_STOREFRONT.md`](docs/ROLE2_STOREFRONT.md) | Role 2 Storefront, 3D Showcase, Squad Bundles & Trade-In specification |
| [`docs/MEMBER4_SECURITY_AND_QA_REPORT.md`](docs/MEMBER4_SECURITY_AND_QA_REPORT.md) | Security architecture, 18 Role 1 QA test cases & live demo runbook |
| [`docs/PROJECT_BOARD_AND_ISSUES.md`](docs/PROJECT_BOARD_AND_ISSUES.md) | Sprint backlog, completed milestones, pending Role 3/4 tickets & known notes |
| [`docs/GRAPH_SWAP_DESIGN.md`](docs/GRAPH_SWAP_DESIGN.md) | Phase 3 R&D specification for multi-way disc exchange (`2 <= k <= 4` cycles) |
