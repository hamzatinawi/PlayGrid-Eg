# PlayGrid EG (v2) — Role 2: Storefront & Discovery Notes

**Owner:** Muhammed (`Muhammedziyad2317`)  
**Target Milestone:** Wednesday, December 2, 2026  
**Status:** Merged into `dev` (`27/27 pytest` passing, `vite build` clean)

---

## 1. Feature Branches & Scope

| Branch | Scope |
|---|---|
| `feat/muhammed-storefront` | Bilingual Arabic + English search, condition/platform/PEGI/price filters, sorting, search-gap logging, 2-item comparison, wishlist, verified reviews, and live Serial Vault / Gamepad Lab trust badges |
| `feat/muhammed-3d-viewer` | Offline Three.js 360° viewer + API showcase presets |
| `feat/muhammed-squad-bundles` | Squad Split-Cost Bundle builder (`/squad-bundles`), `8% / 12% / 15%` discounts, shareable invite links (`/squad-bundles/:shareCode`), and slot claiming |
| `feat/muhammed-trade-in` | Instant Trade-In EGP calculator (`/trade-in` + embedded on Product Detail), Gamepad Lab cert bonus/deduction, stolen-serial guard |
| `feat/muhammed-photorealistic-3d` + `fix/role2-ui-and-3d` | Framed `object-contain` catalog cards with external badge headers, single-line Navbar, true multi-part Three.js 3D models (`ps5_console`, `ps4_console`, `dualsense`, `headset`, `game_case`) using `OrbitControls` + `ResizeObserver`, `Real Angles` photo gallery, and category-specific inspection hotspots |

---

## 2. REST API Endpoints

### Catalog, Compare, Wishlist & Reviews
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/products` | Public | Filter by `search` (Arabic & English), `category`, `platform`, `condition`, `pegi`, `genre`, `min_price`, `max_price`, `in_stock`, `sort`, `page`, `limit`. Logs zero-result queries to `search_gaps`. |
| `GET` | `/api/products/facets` | Public | Distinct categories, platforms, PEGI ratings, conditions, genres, and min/max EGP bounds. |
| `GET` | `/api/products/compare?left_id=&right_id=` | Public | Side-by-side specification and Serial Vault / Gamepad Lab comparison for 2 products. |
| `GET` | `/api/products/{product_id}` | Public | Product details enriched with `vault_badge`, `gamepad_badge`, and review stats. |
| `GET` | `/api/products/{product_id}/reviews` | Public | List product reviews ordered newest first. |
| `POST` | `/api/products/{product_id}/reviews` | JWT | Submit review (`verified_purchase = True` when backed by an `orders` record). |
| `GET` | `/api/wishlist` | JWT | List authenticated user's wishlist items. |
| `POST` | `/api/wishlist/{product_id}` | JWT | Save product to wishlist. |
| `DELETE` | `/api/wishlist/{product_id}` | JWT | Remove product from wishlist. |

### Interactive 3D Showcase (`GET /api/products/{product_id}/3d-showcase`)
Returns `model_preset`, `model_variant`, `accent_hex`, `inspection_angles` (Front & Rear studio photos where applicable), `camera_presets`, and 4 category-specific hotspots:
- **Games (`game_case`):** `Disc Surface & Blu-ray Integrity`, `Region & Language Compatibility`, `Digital Patch / DLC Readiness`, `Box & Cover Condition`
- **Consoles (`ps5_console` / `ps4_console`):** `Thermal Cooling & Fan Acoustics`, `Rear I/O Ports (HDMI 2.1 / LAN / Power)`, `SSD Expansion & Storage Health`, `Outer Chassis & Seal Grade`
- **Controllers (`dualsense`):** `Hall-Effect / Analog Stick Drift Telemetry`, `Adaptive Triggers (L2/R2) Resistance`, `Battery Cycle & USB-C Port`, `Shell & Grip Condition`
- **Headsets (`headset`):** `3D Tempest Audio Drivers`, `Dual Noise-Cancelling Mics`, `Battery & Wireless Dongle`, `Headband & Ear Cushions`

### Squad Split-Cost Bundles & Trade-In Calculator
- `GET /api/squad-bundles`, `POST /api/squad-bundles/preview`, `POST /api/squad-bundles`, `GET /api/squad-bundles/{share_code}`, `POST /api/squad-bundles/{share_code}/slots/{slot_number}/claim`
- `GET /api/trade-in/catalog`, `POST /api/trade-in/estimate`, `GET /api/trade-in/quotes/{quote_code}`

---

## 3. Database Tables Added

- `product_trust_profiles` (`backend/app/models/storefront.py`)
- `squad_bundles` & `squad_bundle_slots` (`backend/app/models/squad_bundles.py`)
- `trade_in_quotes` (`backend/app/models/trade_in.py`)

---

## 4. Pricing & Valuation Formulas

- **Squad Bundles:** 2 players → `8% off`, 3 players → `12% off`, 4 players → `15% off` (Slot #1 absorbs any `0.01 EGP` rounding remainder).
- **Trade-In:** `Base Value × Condition Multiplier (1.00 MINT / 0.85 GOOD / 0.68 FAIR) × Gamepad Cert Multiplier (1.15 Grade A / 1.08 Grade B / 1.00 Grade C or none / 0.70 Grade FAIL)`. Any certificate linked to a `FLAGGED_STOLEN` serial in the Vault is blocked with `400 Bad Request`.
