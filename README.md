# PlayGrid EG (v2) — Gaming E-Commerce & Hardware Verification Ecosystem

**PlayGrid EG (v2)** is a modular, production-grade **Senior Computer Science Graduation Project** built with **React 18 (Vite + Tailwind CSS)**, **FastAPI**, and **SQLAlchemy (SQLite)**. Beyond gaming commerce, PlayGrid EG introduces Egypt's first **SHA-256 Anti-Theft Console Serial Vault** and **Web Gamepad API Hardware Diagnostics Lab** with QR-verifiable certificates.

---

## Architecture & Team Modularity

```text
Playgrid_eg/
├── docs/
│   ├── ERD.md                              # Unified 16-table system ERD
│   ├── API_CONTRACT.md                     # REST contract grouped by team member
│   ├── GRAPH_SWAP_DESIGN.md                # Multi-Way Graph Swap algorithmic spec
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
- **Member 4 (Completed):** Auth, bcrypt/JWT, Granular RBAC, Enterprise Audit Trail + CSV Export, Serial Vault SHA-256 Hash-Chain Ledger, OTP Transfers, Tamper Simulator, Live Gamepad Diagnostics Lab & QR Verification, Graph Swap Spec.
- **Member 1 (In Progress):** Expanded Storefront Filters, Spec Compare Matrix, Wishlists & Verified Reviews (`modules/storefront/`).
- **Member 2 (Contracted):** Cart, Coupon Validation (`PLAY10`, `CAIRO250`), Checkout & Branded PDF Invoices (`modules/checkout/`).
- **Member 3 (Contracted):** Executive BI KPIs, Revenue Charts & Search-Gap Intelligence (`modules/admin_bi/`).
