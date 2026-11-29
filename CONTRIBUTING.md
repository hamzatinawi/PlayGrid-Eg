# Contributing to PlayGrid EG (v2)

Welcome to the **PlayGrid EG (v2)** engineering codebase! This repository is structured so **all 4 team members** can build, test, and merge independently with **zero merge conflicts**.

---

## 1. Repository & Branching Workflow

**Golden Rules:**
1. **NEVER push directly to `main`.** `main` is strictly for verified, demo-ready releases.
2. **Always branch off `dev`** using descriptive feature branches:
   - `feat/storefront-catalog` (Role 2 — Storefront & Discovery)
   - `feat/checkout-orders-pdf` (Role 3 — Checkout & Orders)
   - `feat/admin-bi-analytics` (Role 4 — Admin BI & Analytics)
   - `feat/graph-swap-engine` (Role 1 — Post-Wednesday Sprint)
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
| Layer | Role 1 (Integration, Security & Hardware — Done) | Role 2 (Storefront & Discovery) | Role 3 (Checkout & Orders) | Role 4 (Admin BI & Analytics) |
|---|---|---|---|---|
| **Models** | `user.py`, `vault.py`, `gamepad.py` | `commerce.py` (`Product`, `Wishlist`, `Review`) | `commerce.py` (`CartItem`, `Coupon`, `Order`, `OrderItem`, `OrderStatusEvent`) | `commerce.py` (`ReturnRequest`, `SearchGap`, `RecommendationLog`) |
| **Schemas** | `auth.py`, `audit.py`, `vault.py`, `gamepad.py` | `product.py` (expand), `review.py` | `cart.py`, `order.py`, `coupon.py` | `analytics.py`, `returns.py`, `recommendations.py` |
| **Services** | `hash_chain.py`, `otp_service.py`, `gamepad_service.py` | `catalog_service.py` | `checkout_service.py`, `pdf_invoice.py` | `bi_service.py`, `recommendation_service.py` |
| **Routers** | `auth.py`, `audit.py`, `vault.py`, `gamepad.py` | `products.py` (expand), `wishlist.py` | `cart.py`, `orders.py`, `coupons.py` | `admin_bi.py`, `returns.py`, `recommendations.py` |
| **Wiring** | Register new router in `backend/app/main.py` at the marked `# === TEAMMATE ROUTERS ===` section |

### Frontend (`frontend/src/`)
| Domain | Folder | Route Prefix |
|---|---|---|
| **Auth & RBAC (Role 1)** | `modules/auth/` | `/login`, `/register` |
| **Serial Vault (Role 1)** | `modules/vault/` | `/vault/check`, `/vault/my-devices` |
| **Gamepad Lab (Role 1)** | `modules/gamepad/` | `/gamepad-lab`, `/verify-cert/:certCode` |
| **Security & Audit (Role 1)** | `modules/security/` | `/admin/security` |
| **Role 2 (Storefront & Discovery)** | `modules/storefront/` | `/store` (filters, 2-item compare, wishlist, reviews) |
| **Role 3 (Checkout & Orders)** | `modules/checkout/` | `/checkout` (cart, COD/InstaPay/Vodafone Cash, timeline, QR PDF) |
| **Role 4 (Admin BI & Analytics)** | `modules/admin_bi/` | `/admin/bi` (BI charts, low-stock, returns, CSV, recommendations, radar) |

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
