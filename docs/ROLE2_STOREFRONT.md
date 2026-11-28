# PlayGrid EG (v2) — Role 2: Storefront & Discovery Engineering Specification

**Owner:** Muhammed (Role 2 — Storefront & Discovery)  
**Target Milestone:** Wednesday, December 2, 2026  
**Integration Branch:** `feat/muhammed-role2-complete` → PR into `dev`

---

## 1. Logical Feature Branch Architecture

All Role 2 work was developed across four modular feature branches prefixed with `feat/muhammed-`, preserving strict zero-collision isolation from Role 1 (`auth`, `audit`, `vault`, `gamepad`) and hooking only into designated extension slots (`backend/app/main.py`, `frontend/src/App.jsx`, `frontend/src/components/Navbar.jsx`, and Role 2's `products` / `storefront` modules):

| Branch | Base | Scope |
|---|---|---|
| `feat/muhammed-storefront` | `dev` | Bilingual Arabic + English multi-keyword catalog search, condition/platform/PEGI/price filters, sorting, search-gap logging, 2-item comparison, wishlist, verified reviews, and live Serial Vault / Gamepad Lab trust badges |
| `feat/muhammed-3d-viewer` | `feat/muhammed-storefront` | Offline procedural Three.js 360° showcase (`dualsense`, `ps5_console`, `ps4_console`, `headset`, `game_case`), studio rim lighting, orbit/zoom/angle presets, and 4 clickable inspection hotspots |
| `feat/muhammed-squad-bundles` | `dev` | Squad Split-Cost Bundle builder (`/squad-bundles`), tiered discounts (`8% / 12% / 15%`), shareable invite links (`/squad-bundles/:shareCode`), and live slot claim tracking |
| `feat/muhammed-trade-in` | `dev` | Instant Trade-In EGP calculator (`/trade-in` + embedded on Product Detail), Gamepad Lab certificate telemetry bonus/deduction, stolen-serial guard, and checkout credit persistence |
| `feat/muhammed-role2-complete` | `dev` | Integration branch merging all 4 branches via `--no-ff`, idempotent Role 2 seeding, 8 automated `pytest` cases (`test_role2_storefront.py`), and Role 2 documentation |

---

## 2. REST API Endpoints

### Storefront Catalog, Compare, Wishlist & Reviews
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/products` | Public | Filter by `search` (Arabic & English), `category`, `platform`, `condition` (`NEW` \| `VERIFIED_PRE_OWNED`), `pegi`, `genre`, `min_price`, `max_price`, `in_stock`, `sort`, `page`, `limit`. Logs zero-result queries to `search_gaps`. |
| `GET` | `/api/products/facets` | Public | Distinct categories, platforms, PEGI ratings, conditions, genres, and min/max EGP bounds. |
| `GET` | `/api/products/compare?left_id=&right_id=` | Public | Side-by-side specification and Serial Vault / Gamepad Lab comparison for 2 products. |
| `GET` | `/api/products/{product_id}` | Public | Product details enriched with `vault_badge`, `gamepad_badge`, and review stats. |
| `GET` | `/api/products/{product_id}/reviews` | Public | List product reviews ordered newest first. |
| `POST` | `/api/products/{product_id}/reviews` | JWT | Submit review; automatically sets `verified_purchase = True` when backed by an `orders` record. |
| `GET` | `/api/wishlist` | JWT | List authenticated user's saved wishlist items. |
| `POST` | `/api/wishlist/{product_id}` | JWT | Save product to wishlist (idempotent). |
| `DELETE` | `/api/wishlist/{product_id}` | JWT | Remove product from wishlist. |

### Interactive 3D Product Showcase
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/products/{product_id}/3d-showcase` | Public | Returns `model_preset`, `accent_hex`, `camera_presets`, and 4 live-backed hotspots (`Adaptive Triggers`, `Hall-Effect Stick Telemetry`, `Thermal Cooling`, `Chassis Grade`). |

### Squad Split-Cost Bundles
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/squad-bundles` | Public | List recent active Squad Bundles. |
| `POST` | `/api/squad-bundles/preview` | Public | Stateless calculation of tiered discount and exact per-player EGP share. |
| `POST` | `/api/squad-bundles` | Optional JWT | Persist a shareable Squad Bundle (`PG-SQD-XXXXXX`) with 1 host-claimed slot and `N-1` open slots. |
| `GET` | `/api/squad-bundles/{share_code}` | Public | Fetch shared Squad Bundle details and live slot claim status. |
| `POST` | `/api/squad-bundles/{share_code}/slots/{slot_number}/claim` | Optional JWT | Claim an open friend slot; marks bundle `READY` when all seats are claimed. |

### Instant Trade-In Valuation Calculator
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/trade-in/catalog` | Public | Supported consoles, controllers, and game discs with base EGP values and multiplier tables. |
| `POST` | `/api/trade-in/estimate` | Optional JWT | Compute & persist `TradeInQuote` (`PG-TRD-XXXXXX`), optionally pulling a Gamepad Lab certificate and blocking stolen serials. |
| `GET` | `/api/trade-in/quotes/{quote_code}` | Public | Retrieve a saved Trade-In valuation quote. |

---

## 3. Database Tables (Zero-Collision Schema)

Role 2 reuses existing `products`, `wishlists`, `reviews`, and `search_gaps` in `backend/app/models/commerce.py` without altering existing columns, and adds isolated domain tables:

- **`product_trust_profiles`** (`backend/app/models/storefront.py`):
  - `id`, `product_id` (UK FK → `products.id`), `condition` (`NEW` | `VERIFIED_PRE_OWNED`), `condition_grade`, `linked_serial_number`, `linked_cert_code`, `arabic_keywords`, `warranty_months`, `inspection_summary`, `created_at`.
- **`squad_bundles`** (`backend/app/models/squad_bundles.py`):
  - `id`, `share_code` (UK), `title`, `host_user_id` (FK → `users.id`), `host_name`, `squad_size`, `discount_pct`, `subtotal_egp`, `discount_egp`, `total_egp`, `per_player_egp`, `items_json`, `status` (`OPEN` | `READY`), `created_at`.
- **`squad_bundle_slots`** (`backend/app/models/squad_bundles.py`):
  - `id`, `bundle_id` (FK → `squad_bundles.id`), `slot_number`, `claimed_by_user_id`, `claimer_name`, `share_egp`, `status` (`OPEN` | `CLAIMED`), `claimed_at`.
- **`trade_in_quotes`** (`backend/app/models/trade_in.py`):
  - `id`, `quote_code` (UK), `user_id`, `target_product_id`, `device_category`, `device_model`, `condition_grade`, `cert_code`, `cert_health_grade`, `cert_max_drift_pct`, `base_value_egp`, `condition_multiplier`, `cert_bonus_multiplier`, `trade_in_value_egp`, `target_price_egp`, `net_payable_egp`, `status`, `created_at`.

---

## 4. Pricing & Valuation Formulas

### Squad Split-Cost Formula
Given bundle line items subtotal $S = \sum_i (\text{price}_i \times \text{qty}_i)$ and squad size $N \in \{2, 3, 4\}$:

$$\text{Discount\%}(N) = \begin{cases} 8\% & N = 2 \\ 12\% & N = 3 \\ 15\% & N = 4 \end{cases}$$

$$\text{Discount}_{\text{EGP}} = \text{round}(S \times \frac{\text{Discount\%}}{100}, 2), \quad \text{Total}_{\text{EGP}} = \text{round}(S - \text{Discount}_{\text{EGP}}, 2)$$

$$\text{PerPlayer}_{\text{EGP}} = \text{round}\left(\frac{\text{Total}_{\text{EGP}}}{N}, 2\right)$$

Any 0.01 EGP rounding remainder is absorbed by Slot #1 so $\sum_{k=1}^{N} \text{slot\_share}_k = \text{Total}_{\text{EGP}}$ exactly.

### Trade-In Valuation Formula
Given device base value $B$, condition grade multiplier $M_{\text{cond}} \in \{1.00\text{ (MINT)},\ 0.85\text{ (GOOD)},\ 0.68\text{ (FAIR)}\}$, and optional Gamepad Lab certificate multiplier $M_{\text{cert}}$:

$$M_{\text{cert}} = \begin{cases} 1.15 & \text{Grade A (+15\% bonus)} \\ 1.08 & \text{Grade B (+8\% bonus)} \\ 1.00 & \text{Grade C / No certificate} \\ 0.70 & \text{Grade FAIL (-30\% repair deduction)} \end{cases}$$

$$\text{TradeInCredit}_{\text{EGP}} = \text{round}(B \times M_{\text{cond}} \times M_{\text{cert}}, 2)$$

$$\text{NetPayable}_{\text{EGP}} = \max(0.0,\ \text{round}(\text{NewItemPrice}_{\text{EGP}} - \text{TradeInCredit}_{\text{EGP}}, 2))$$

> **Anti-Theft Guard:** If the supplied `GamepadCertificate` is linked to a `ConsoleVaultDevice` whose status is `FLAGGED_STOLEN`, valuation is rejected with `400 Bad Request`.

---

## 5. Wednesday, December 2, 2026 Milestone Checklist

- [x] Branch isolation (`feat/muhammed-storefront`, `feat/muhammed-3d-viewer`, `feat/muhammed-squad-bundles`, `feat/muhammed-trade-in`) merged cleanly into `feat/muhammed-role2-complete`
- [x] Zero modifications to Role 1 files (`auth`, `audit`, `vault`, `gamepad`, existing tests)
- [x] Bilingual Arabic + English search, filters, compare, wishlist, verified reviews & live trust badges
- [x] 100% offline Three.js 360° viewer + 4 clickable inspection hotspots
- [x] Squad Split-Cost Bundle builder (`/squad-bundles`) with shareable links & slot claiming
- [x] Instant Trade-In Calculator (`/trade-in` + embedded on Product Detail) integrated with Gamepad Lab certificates
- [x] Idempotent Role 2 seed runner (`backend/seed_role2.py` + `app/services/role2_seed.py`)
- [x] Automated `pytest` suite (`backend/tests/test_role2_storefront.py`) + existing 18 QA tests passing
- [x] Vite production bundle (`frontend/npm run build`) compiles cleanly with zero hardcoded localhost API URLs
- [ ] Push branches & open PR from `feat/muhammed-role2-complete` into `dev` before Wed Dec 2, 2026
