# PlayGrid EG (v2) — Engineering Roadmap, Sprint Backlog & Known Issues

This document tracks the **company-style Agile/Scrum engineering board** for PlayGrid EG (v2): completed milestones, active teammate tickets ready to pick up on `dev`, post-Wednesday R&D work, and documented technical issues/risks.

---

## 1. Completed Milestones — Role 1 & Role 2 (`✅ Merged to dev`)

| Ticket | Owner | Deliverable | Status |
|---|---|---|---|
| **PG-101** | Role 1 (Hamza) | Modular repo architecture, `.gitignore`, `CONTRIBUTING.md`, `ERD.md`, `API_CONTRACT.md` | ✅ Merged to `main` & `dev` |
| **PG-102** | Role 1 (Hamza) | Direct `bcrypt` + `PyJWT` auth, granular RBAC (`super_admin`, `inventory_manager`, `customer`), Enterprise Audit Trail + CSV export | ✅ Verified (`TC-01`..`TC-06`) |
| **PG-103** | Role 1 (Hamza) | Anti-Theft Console Serial Vault, deterministic global `SHA-256` hash-chain, 6-digit OTP transfers, live raw-SQL Tamper & Restore Lab | ✅ Verified (`TC-07`..`TC-15`) |
| **PG-104** | Role 1 (Hamza) | Live Gamepad Hardware Diagnostics Lab (`Web Gamepad API`, DualSense SVG, 3s stick drift radar, Simulation Mode, Grade A–FAIL, QR certificates linked to Vault) | ✅ Verified (`TC-16`..`TC-18`) |
| **PG-106** | Role 1 (Hamza) | Single-URL public sharing (`Vite` `/api` proxy, `allowedHosts: true`, dynamic CORS, QR `window.location.origin`), GitHub Actions CI & templates | ✅ Active on `dev` |
| **PG-201..204** | Role 2 (Muhammed) | Bilingual Arabic/English catalog search, facets, 2-product compare, persistent wishlist, verified reviews, and live Serial Vault / Gamepad Lab trust badges | ✅ Merged to `dev` (9 Role 2 tests passing) |
| **PG-205..207** | Role 2 (Muhammed) | True category-aware Three.js 3D showcase (`OrbitControls` + `ResizeObserver` + Real Angles + dynamic hotspots), Squad Split-Cost Bundles (`8%/12%/15%`), Instant Trade-In EGP Calculator, and framed UI / single-line Navbar fixes | ✅ Merged to `dev` (`27/27` pytest + `vite build` clean) |
| **PG-401..405** | Role 4 (Hazem) | Admin BI Dashboard (`/admin/bi`), GMV/Order KPIs & charts, Low-Stock Alerts, Orders & Returns management + CSV export, Arabic/English Recommendation Engine, and Search-Gap Radar | ✅ Merged to `dev` (`22` Role 4 tests passing) |

---

## 2. Active Teammate Backlog — Role 3 (Pending Completion)

Teammates should pull `dev`, create a branch matching the ticket, and open a PR into `dev` using `.github/PULL_REQUEST_TEMPLATE.md`. Role 3 remains open until **Lotfi** completes his implementation.

### Role 3 — Checkout & Orders (`feat/checkout-orders-pdf`)
- **`PG-301` Persistent Shopping Cart:** Implement `GET/POST/PATCH/DELETE /api/cart` backed by `cart_items` + slide-over cart drawer with live EGP totals.
- **`PG-302` Promo Coupons & Multi-Payment Checkout:** Implement `POST /api/coupons/validate` (`PLAY10`, `CAIRO250`) and atomic `POST /api/orders` supporting **COD**, **InstaPay simulation**, and **Vodafone Cash simulation** (saving `payment_reference` and decrementing `stock_qty`).
- **`PG-303` Step-by-Step Order Timeline:** Record `PLACED -> CONFIRMED -> PACKED -> SHIPPED -> DELIVERED` in `order_status_history` and render a live visual timeline in `/orders`.
- **`PG-304` Auto PDF Invoice with QR Code:** Implement `GET /api/orders/{id}/invoice.pdf` generating a branded EGP receipt with an embedded order verification QR code.

### Role 4 — Admin BI & Analytics (`feat/admin-bi-analytics`)
- **`PG-401` Executive BI Sales & Revenue Charts:** Implement `GET /api/admin/bi/overview` & `/revenue-series` (GMV in EGP, order counts, platform breakdown charts) guarded by `require_roles("super_admin", "inventory_manager")`.
- **`PG-402` Critical Low-Stock Alerts:** Implement `GET /api/admin/bi/low-stock` flagging products below configurable stock threshold (`<= 5` units).
- **`PG-403` Orders & Returns Management + CSV Export:** Implement `GET/PATCH /api/admin/orders` and `/api/admin/returns` (backed by `return_requests`) + `GET /api/admin/orders/export.csv`.
- **`PG-404` Recommendations Engine Integration:** Build content/budget-based recommender (`POST /api/recommendations`) logging queries into `recommendation_logs`.
- **`PG-405` Missing-Games Search-Gap Radar:** Surface top zero-result searches from `search_gaps` in the BI dashboard so admins know what games Egyptian gamers want stocked next.

---

## 3. Sprint 3 — Post-Wednesday R&D (`Role 1`)

- **`PG-105` Multi-Way Graph Game Swap Engine:** Implement bounded DFS elementary cycle detection ($2 \le k \le 4$) and distributed confirmation state machine on top of `swap_listings` & `swap_cycles` per [GRAPH_SWAP_DESIGN.md](GRAPH_SWAP_DESIGN.md).

---

## 4. Known Issues, Limitations & Engineering Notes

| ID | Severity | Description & Mitigation |
|---|---|---|
| **ISSUE-01** | Medium | **SQLite Schema Evolution in Dev:** `SQLAlchemy.create_all()` creates new tables automatically but does not `ALTER` existing SQLite tables when new columns are added (e.g., `orders.payment_reference`). **Workaround now:** Delete `backend/playgrid_v2.db` and re-run `python seed.py` after pulling schema updates. **Planned Fix:** Introduce Alembic migrations before PostgreSQL production deployment. |
| **ISSUE-02** | Low | **Simulated OTP & Egyptian Payment Gateways:** Ownership transfer OTPs (`demo_otp`) and InstaPay/Vodafone Cash flows run in deterministic demo mode with stdout/toast feedback rather than paid SMS/Paymob APIs. Production adapter interfaces are isolated in `services/otp_service.py` so real providers plug in cleanly. |
| **ISSUE-03** | Low | **Browser Gamepad Permissions:** Physical controllers require a button press after page load to wake `navigator.getGamepads()` per W3C browser privacy rules. Built-in **Simulation Mode** guarantees 100% live demo reliability on any machine. |
| **ISSUE-04** | Info | **Tunnel / Single-URL Demo Mode:** `frontend/vite.config.js` sets `allowedHosts: true` and proxies `/api` to `127.0.0.1:8000` for VS Code Port Forwarding / Cloudflare Tunnels. For production deployment, replace with a hardened Nginx reverse proxy and explicit domain `CORS_ORIGINS`. |
