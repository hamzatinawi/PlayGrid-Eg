# PlayGrid EG (v2) — Gaming E-Commerce & Hardware Verification Ecosystem

[![PlayGrid EG CI](https://github.com/hamzatinawi/PlayGrid-Eg/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hamzatinawi/PlayGrid-Eg/actions/workflows/ci.yml)
[![Branch Strategy](https://img.shields.io/badge/branching-main%20%2B%20dev%20%2B%20feat%2F*-06b6d4)](#)

**PlayGrid EG (v2)** is a modular, production-grade **Senior Computer Science Graduation Project** built with **React 18 (Vite + Tailwind CSS)**, **FastAPI**, and **SQLAlchemy (SQLite)**. Beyond gaming commerce, PlayGrid EG introduces Egypt's first **SHA-256 Anti-Theft Console Serial Vault** and **Web Gamepad API Hardware Diagnostics Lab** with QR-verifiable certificates.

---

## Architecture & Team Modularity

```text
Playgrid_eg/
├── docs/
│   ├── ERD.md                              # Unified system ERD
│   ├── API_CONTRACT.md                     # REST contract grouped by team role
│   ├── GRAPH_SWAP_DESIGN.md                # Multi-Way Graph Swap algorithmic spec
│   ├── PROJECT_BOARD_AND_ISSUES.md         # Company-grade Sprint Backlog & Known Issues
│   └── MEMBER4_SECURITY_AND_QA_REPORT.md   # Security architecture, 18 QA tests & demo script
├── backend/
│   ├── app/
│   │   ├── core/       (config, bcrypt+JWT security, RBAC guards, audit logger)
│   │   ├── models/     (domain-isolated: user, vault, gamepad, commerce, advanced)
│   │   ├── schemas/    (Pydantic v2 schemas)
│   │   ├── services/   (SHA-256 hash_chain, otp_service, gamepad_service)
│   │   └── routers/    (auth, audit, vault, gamepad, products preview)
│   ├── tests/          (18 automated pytest QA cases: TC-01..TC-18)
│   └── seed.py         (idempotent demo accounts, 24 EGP items, 4 vault consoles, cert)
└── frontend/
    └── src/modules/    (home, auth, vault, gamepad, security, storefront, checkout, admin_bi)
```

---

## Windows PowerShell Quick Start

### 1. Start the Backend API (`http://127.0.0.1:8000`)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python seed.py
uvicorn app.main:app --reload --port 8000
```
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`
- Run Automated QA Suite (`18/18`):
  ```powershell
  .\venv\Scripts\python.exe -m pytest -v
  ```

### 2. Start the Frontend App (`http://localhost:5173`)
```powershell
cd frontend
npm install
npm run dev
```

---

## Seeded Demo Credentials

| Role | Email | Password | Primary Demo Use |
|---|---|---|---|
| **Super Admin** | `admin@playgrid.eg` | `Admin@123` | Security Center (`/admin/security`), Hash-Chain Tamper Lab & Audit CSV |
| **Inventory Manager** | `inventory@playgrid.eg` | `Inv@123` | Catalog & RBAC isolation check (blocked from Super Admin integrity tools) |
| **Customer (Seller)** | `ahmed@playgrid.eg` | `Gamer@123` | Owns `PS5-EG-2025-88412` & `DS5-EG-2025-77301` (`PG-CERT-DEMO01`) |
| **Customer (Buyer)** | `omar@playgrid.eg` | `Gamer@123` | Target recipient for 6-digit OTP Console Ownership Transfer |
| **Customer** | `youssef@playgrid.eg` | `Gamer@123` | Registered owner of stolen `PS5-EG-2024-99104` |

### Featured Demo Serials & Certificates
- **Stolen Alert Console:** `PS5-EG-2024-99104` (Public check at `/vault/check`)
- **Clean PS5 Slim (Ready for OTP Transfer):** `PS5-EG-2025-88412`
- **DualSense Edge + Linked Gamepad Cert:** `DS5-EG-2025-77301` / `PG-CERT-DEMO01` (`/verify-cert/PG-CERT-DEMO01`)

---

## Team Module Roadmap
- **Role 1 — Integration, Security & Hardware (Completed):** GitHub repo, ERD & API contract, bcrypt/JWT auth, RBAC, Audit Trail + CSV export, PR integration, Serial Vault SHA-256 Hash-Chain + OTP transfers, Live Gamepad Diagnostics Lab (Web Gamepad API + QR), Graph Swap Design Spec (post-Wednesday implementation).
- **Role 2 — Storefront & Discovery (In Progress):** Catalog layout, instant search & advanced filters (price, platform, PEGI rating, genre), 2-product side-by-side compare, Wishlist & Verified Reviews (`modules/storefront/`).
- **Role 3 — Checkout & Orders (Contracted):** Shopping cart, multi-payment methods (COD + InstaPay & Vodafone Cash simulation), Promo Coupons (`PLAY10`, `CAIRO250`), step-by-step Order Timeline & auto PDF Invoice with QR Code (`modules/checkout/`).
- **Role 4 — Admin BI & Analytics (Contracted):** BI sales/revenue charts, critical low-stock alerts, orders & returns management + CSV export, recommendations engine integration & missing-games Search-Gap Radar (`modules/admin_bi/`).
