# PlayGrid EG (v2) — Unified REST API Contract

**Base URL (Local Dev):** `http://127.0.0.1:8000/api`  
**Auth Header:** `Authorization: Bearer <jwt_token>`  
**Content-Type:** `application/json`

---

## Ownership Legend
- **Role 1 — Integration, Security & Hardware [Implemented on `dev`]**: GitHub/ERD/Contract, Auth, RBAC, Audit Trail, Serial Vault & Hash-Chain + OTP, Live Gamepad Diagnostics Lab (Web Gamepad API + QR), Graph Swap Design Spec
- **Role 2 — Storefront & Discovery [Implemented on `dev`]**: Bilingual Catalog & Advanced Filtering (Price, Platform, PEGI Rating, Genre, Condition), 2-Product Side-by-Side Compare, Wishlist, Verified Reviews, True 3D Showcase & Hotspots, Squad Split-Cost Bundles, Instant Trade-In Calculator
- **Role 3 — Checkout & Orders [Implemented on `dev` — PR #17]**: Persistent Cart, Multi-Payment (COD, InstaPay & Vodafone Cash simulation), Promo Coupons, Step-by-Step Order Timeline, Auto PDF Invoice with QR Code
- **Role 4 — Admin BI & Analytics [Implemented on `dev`]**: BI Revenue/Sales Charts, Critical Low-Stock Alerts, Orders & Returns Management + CSV Export, Recommendations Engine Integration, Missing-Games Search-Gap Radar

---

## 1. System Health & Catalog Preview

| Method | Path | Role | Status | Description |
|---|---|---|---|---|
| `GET` | `/api/health` | Public | Implemented | Returns DB status and cryptographic vault chain summary |
| `GET` | `/api/products` | Public | Implemented (Role 2) | Bilingual Arabic/English catalog search with filters, facets, pagination (`X-Total-Count`), and live trust badges |
| `GET` | `/api/products/{id}` | Public | Implemented (Role 2) | Fetch single product details enriched with Vault/Gamepad badges and reviews summary |

---

## 2. Authentication & RBAC — Role 1 [Implemented]

### `POST /api/auth/register`
- **Role:** Public
- **Request:**
  ```json
  {
    "full_name": "Karim Hassan",
    "email": "karim@playgrid.eg",
    "password": "StrongPassword@123",
    "phone": "+201001234567",
    "city": "Cairo",
    "shipping_address": "Maadi, Cairo, Egypt"
  }
  ```
- **Responses:**
  - `201 Created`: `{ "access_token": "...", "token_type": "bearer", "user": { "id": 6, "full_name": "...", "email": "...", "role": "customer" } }`
  - `409 Conflict`: Email already registered.

### `POST /api/auth/login`
- **Role:** Public
- **Request:** `{ "email": "ahmed@playgrid.eg", "password": "Gamer@123" }`
- **Responses:**
  - `200 OK`: `{ "access_token": "...", "token_type": "bearer", "user": { ... } }`
  - `401 Unauthorized`: Invalid credentials (automatically logged to `audit_logs` as `USER_LOGIN_FAILED`).

### `GET /api/auth/me`
- **Role:** Authenticated (`super_admin`, `inventory_manager`, `customer`)
- **Responses:** `200 OK` user profile; `401 Unauthorized` if missing/invalid JWT.

### `GET /api/auth/users`
- **Role:** `super_admin` only
- **Responses:** `200 OK` list of registered users (excluding password hashes); `403 Forbidden` otherwise.

---

## 3. Enterprise Audit Trail — Role 1 [Implemented]

### `GET /api/audit-logs`
- **Role:** `super_admin` only
- **Query Params:** `action`, `entity_type`, `search`, `limit` (default 50), `offset` (default 0)
- **Responses:** `200 OK` `{ "total": 18, "items": [...], "stats": { "failed_logins": 1, "tamper_alerts": 0, "total_events": 18 } }`

### `GET /api/audit-logs/export`
- **Role:** `super_admin` only
- **Responses:** `200 OK` (`text/csv`, `Content-Disposition: attachment; filename=playgrid_audit_logs.csv`)

---

## 4. Console Serial Vault & Anti-Theft Hash Chain — Role 1 [Implemented]

### `POST /api/vault/register`
- **Role:** Authenticated
- **Request:**
  ```json
  {
    "serial_number": "PS5-EG-2025-10293",
    "device_type": "PS5",
    "model_name": "PlayStation 5 Slim Disc 1TB",
    "purchase_date": "2025-02-14",
    "warranty_expiry": "2026-02-14"
  }
  ```
- **Responses:** `201 Created` device + initial `REGISTERED` hash block; `409 Conflict` if serial exists.

### `GET /api/vault/public/check/{serial_number}`
- **Role:** Public (No Auth)
- **Responses:**
  - `200 OK`:
    ```json
    {
      "found": true,
      "serial_number": "PS5-EG-2024-99104",
      "device_type": "PS5",
      "model_name": "PlayStation 5 Digital Edition",
      "status": "FLAGGED_STOLEN",
      "owner_masked": "yo***@playgrid.eg",
      "warranty_expiry": "2025-11-01",
      "warranty_active": false,
      "chain_verified": true,
      "incident_notes": "Reported stolen from Nasr City gaming lounge.",
      "police_report_ref": "EG-NC-2025-4410",
      "linked_certificates": [],
      "events": [ ... ]
    }
    ```

### `GET /api/vault/my-devices`
- **Role:** Authenticated
- **Responses:** `200 OK` list of user's owned devices + latest hash blocks + active transfer OTP requests.

### `POST /api/vault/{serial_number}/maintenance`
- **Role:** Device Owner or `super_admin`
- **Request:** `{ "service_type": "Thermal Paste & Dust Cleaning", "technician_notes": "Liquid metal inspected, temps nominal", "cost_egp": 650 }`
- **Responses:** `201 Created` appended `MAINTENANCE_LOG` hash block.

### `POST /api/vault/{serial_number}/report-stolen`
- **Role:** Device Owner or `super_admin`
- **Request:** `{ "incident_notes": "Console stolen during transit", "police_report_ref": "EG-2025-9012" }`
- **Responses:** `200 OK` updates status to `FLAGGED_STOLEN` and appends `REPORTED_STOLEN` hash block.

### `POST /api/vault/{serial_number}/recover`
- **Role:** Device Owner or `super_admin`
- **Request:** `{ "resolution_notes": "Recovered by authorities" }`
- **Responses:** `200 OK` restores status to `CLEAN` and appends `RECOVERED` hash block.

### `POST /api/vault/{serial_number}/transfer/initiate`
- **Role:** Device Owner (Blocked with `400` if `FLAGGED_STOLEN`)
- **Request:** `{ "buyer_email": "omar@playgrid.eg" }`
- **Responses:** `200 OK` `{ "transfer_id": 1, "serial_number": "...", "buyer_email": "omar@playgrid.eg", "expires_at": "...", "demo_otp": "482910" }`

### `POST /api/vault/{serial_number}/transfer/confirm`
- **Role:** Device Owner or Target Buyer
- **Request:** `{ "otp_code": "482910" }`
- **Responses:** `200 OK` transfers `owner_id` atomically and appends `OWNERSHIP_TRANSFERRED` block; `400 Bad Request` on wrong/expired/used OTP.

### `GET /api/vault/admin/verify-integrity`
- **Role:** `super_admin` only
- **Responses:** `200 OK` full ledger audit (`is_valid`, `total_events_checked`, `valid_events_count`, `broken_count`, `tampered_events`, `blocks`).

### `POST /api/vault/admin/demo-tamper`
- **Role:** `super_admin` only
- **Request (optional):** `{ "event_id": null }`
- **Responses:** `200 OK` simulates raw SQL payload tampering without rehashing so the integrity verifier catches it live.

### `POST /api/vault/admin/demo-restore`
- **Role:** `super_admin` only
- **Responses:** `200 OK` restores tampered blocks from backup snapshot back to valid hash state.

---

## 5. Live Gamepad Hardware Diagnostics Lab — Role 1 [Implemented]

### `POST /api/gamepad/certificates`
- **Role:** Authenticated
- **Request:**
  ```json
  {
    "controller_name": "DualSense Wireless Controller",
    "connection_type": "USB / Web Gamepad API",
    "left_drift_pct": 1.4,
    "right_drift_pct": 1.8,
    "l2_max_pressure": 100.0,
    "r2_max_pressure": 100.0,
    "buttons_tested_count": 16,
    "total_buttons_count": 16,
    "polling_rate_hz": 120.0,
    "is_simulated": false,
    "linked_serial_number": "DS5-EG-2025-77301",
    "telemetry_json": {}
  }
  ```
- **Responses:** `201 Created` certificate object with `cert_code` (`PG-CERT-XXXXXX`), computed `health_grade`, `health_score`, `verification_hash`. If `linked_serial_number` belongs to issuer, appends `GAMEPAD_LINKED` block to the Serial Vault.

### `GET /api/gamepad/certificates/{cert_code}`
- **Role:** Public (No Auth)
- **Responses:** `200 OK` full public certificate & verification metadata; `404 Not Found` if unknown.

### `GET /api/gamepad/my-certificates`
- **Role:** Authenticated
- **Responses:** `200 OK` list of certificates issued by current user.

---

## 6. Storefront, 3D Showcase, Squad Bundles & Trade-In — Role 2 [Implemented on `dev`]

### Catalog, Compare, Wishlist & Reviews
- `GET /api/products` — Bilingual Arabic/English multi-keyword search, `condition`, `min_price`/`max_price`, `platform`, `pegi`, `genre`, `in_stock`, `sort`, pagination, `X-Total-Count` header, live Serial Vault / Gamepad Lab trust badges, and `search_gaps` logging
- `GET /api/products/facets` — Distinct categories, platforms, PEGI ratings, conditions, genres, and EGP bounds
- `GET /api/products/compare?left_id=1&right_id=2` — 2-product side-by-side specification & provenance comparison
- `GET /api/products/{product_id}` — Enriched product details
- `GET /api/products/{product_id}/3d-showcase` — Three.js category-aware preset (`ps5_console`, `ps4_console`, `dualsense`, `headset`, `game_case`), camera presets, `inspection_angles` (Real Angles gallery), and 4 category-specific 3D hotspots
- `POST /api/wishlist/{product_id}` / `GET /api/wishlist` / `DELETE /api/wishlist/{product_id}` — Authenticated user wishlist management
- `POST /api/products/{product_id}/reviews` / `GET /api/products/{product_id}/reviews` — Product reviews with `verified_purchase` detection

### Squad Split-Cost Bundles & Instant Trade-In
- `GET /api/squad-bundles` / `POST /api/squad-bundles/preview` / `POST /api/squad-bundles` / `GET /api/squad-bundles/{share_code}` / `POST /api/squad-bundles/{share_code}/slots/{slot_number}/claim` — Group split-cost bundles (`8%` / `12%` / `15%` discounts for 2 / 3 / 4 players)
- `GET /api/trade-in/catalog` / `POST /api/trade-in/estimate` / `GET /api/trade-in/quotes/{quote_code}` — Instant EGP trade-in calculator integrated with Gamepad Lab grading (`+15%` Grade A, `+8%` Grade B, `-30%` Grade FAIL) and stolen-serial guard

---

## 7. Role 3 & Role 4 Modules (`Live — Verified`)

### Role 3 — Cart, Coupons, Checkout, Order Timeline & PDF/QR Invoices (`Live — PR #17`)
- `GET /api/cart`, `POST /api/cart` (alias `/api/cart/items`), `PATCH /api/cart/{item_id}` (alias `/api/cart/items/{item_id}`), `DELETE /api/cart/{item_id}` (alias `/api/cart/items/{item_id}`), `DELETE /api/cart`
- `POST /api/coupons/validate` (`{ "code": "PLAY10", "subtotal_egp": 2650 }`)
- `POST /api/orders` (transactional stock deduction + COD / InstaPay / Vodafone Cash simulation + initial `PLACED` timeline event + audit log)
- `GET /api/orders/my` & `GET /api/orders/{order_id}/timeline` (chronological `OrderStatusEvent` timeline)
- `GET /api/orders/{order_id}/invoice.pdf` (auto-generated EGP PDF invoice with embedded QR code)

### Role 4 — Admin BI & Analytics (`Live — Verified`)
- `GET /api/admin/bi/overview` & `GET /api/admin/bi/revenue-series` (GMV EGP, sales charts, conversion KPIs)
- `GET /api/admin/bi/low-stock` (critical low-stock inventory alerts)
- `GET / PATCH /api/admin/orders` & `/api/admin/returns` + `GET /api/admin/orders/export.csv` (orders, returns management & CSV export)
- `POST /api/recommendations` (linked content/AI game recommendation engine) & `GET /api/admin/bi/recommendation-logs` (recommendation telemetry)
- `GET /api/admin/bi/search-gaps` (missing games demand radar from `search_gaps` table)
