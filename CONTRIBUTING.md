# Contributing to PlayGrid EG (v2)

Welcome to the **PlayGrid EG (v2)** engineering codebase! This repository is structured so **all 4 team members** can build, test, and merge independently with **zero merge conflicts**.

---

## 1. Repository & Branching Workflow

**Golden Rules:**
1. **NEVER push directly to `main`.** `main` is strictly for verified, demo-ready releases.
2. **Always branch off `dev`** using descriptive feature branches:
   - `feat/storefront-catalog` (Member 1)
   - `feat/checkout-orders-pdf` (Member 2)
   - `feat/admin-bi-analytics` (Member 3)
   - `feat/graph-swap-engine` (Member 4 — Sprint 2)
3. **Open a Pull Request into `dev`** once your backend tests and `npm run build` pass cleanly.

### Quick Start for Teammates (Windows PowerShell)

```powershell
# 1. Clone and checkout dev
git clone https://github.com/hamzatinawi/PlayGrid-Eg.git
cd PlayGrid-Eg
git checkout dev
git pull origin dev
git checkout -b feat/your-module-name

# 2. Backend Setup (one-time)
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python seed.py
uvicorn app.main:app --reload --port 8000

# 3. Frontend Setup (new terminal)
cd frontend
npm install
npm run dev
```

---

## 2. Module Ownership Map (Zero-Collision Architecture)

### Backend (`backend/app/`)
| Layer | Member 4 (Done) | Member 1 (Storefront) | Member 2 (Checkout) | Member 3 (Admin BI) |
|---|---|---|---|---|
| **Models** | `user.py`, `vault.py`, `gamepad.py` | `commerce.py` (`Product`, `Wishlist`, `Review`) | `commerce.py` (`Coupon`, `Order`, `OrderItem`) | Reads `commerce.py` & `user.py` |
| **Schemas** | `auth.py`, `audit.py`, `vault.py`, `gamepad.py` | `product.py` (expand), `review.py` | `order.py`, `coupon.py` | `analytics.py` |
| **Services** | `hash_chain.py`, `otp_service.py`, `gamepad_service.py` | `catalog_service.py` | `checkout_service.py`, `pdf_invoice.py` | `bi_service.py` |
| **Routers** | `auth.py`, `audit.py`, `vault.py`, `gamepad.py` | `products.py` (expand), `wishlist.py` | `orders.py`, `coupons.py` | `admin_bi.py` |
| **Wiring** | Register new router in `backend/app/main.py` at the marked `# === TEAMMATE ROUTERS ===` section |

### Frontend (`frontend/src/`)
| Domain | Folder | Route Prefix |
|---|---|---|
| **Auth & RBAC** | `modules/auth/` | `/login`, `/register` |
| **Serial Vault** | `modules/vault/` | `/vault/check`, `/vault/my-devices` |
| **Gamepad Lab** | `modules/gamepad/` | `/gamepad-lab`, `/verify-cert/:certCode` |
| **Security & Audit** | `modules/security/` | `/admin/security` |
| **Member 1** | `modules/storefront/` | `/store` (and `/store/:id`, `/compare`, `/wishlist`) |
| **Member 2** | `modules/checkout/` | `/checkout` (and `/orders`) |
| **Member 3** | `modules/admin_bi/` | `/admin/bi` |

---

## 3. Shared Core Utilities Available to Every Teammate

1. **Authentication & Role Guards (`backend/app/core/rbac.py`):**
   ```python
   from app.core.rbac import get_current_user, require_roles
   # Example:
   @router.post("/admin/coupons")
   def create_coupon(user = Depends(require_roles("super_admin", "inventory_manager"))):
       ...
   ```
2. **Audit Logging (`backend/app/core/audit.py`):**
   ```python
   from app.core.audit import log_audit_event
   log_audit_event(db, actor_id=user.id, actor_email=user.email, actor_role=user.role,
                   action="ORDER_PLACED", entity_type="order", entity_id=str(order.id))
   ```
3. **Frontend Axios Client & Toast Notifications:**
   - Import `api` from `src/api/client.js` (JWT token is attached automatically).
   - Import `useToast()` from `src/context/ToastContext.jsx` for sleek notifications.

---

## 4. Verification Checklist Before Opening a PR

- [ ] `pytest` passes 100% inside `backend/` (`.\venv\Scripts\python.exe -m pytest -v`)
- [ ] `npm run build` succeeds with zero errors inside `frontend/`
- [ ] New endpoints are documented in `docs/API_CONTRACT.md`
- [ ] Sensitive mutations call `log_audit_event(...)`
