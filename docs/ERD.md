# PlayGrid EG (v2) — Unified Entity Relationship Diagram (ERD)

> **Scope:** Full 24-feature Senior Graduation Project Data Model  
> **Database Engine:** SQLAlchemy 2.x (SQLite for local/dev, PostgreSQL-compatible schema)  
> **Ownership:** Modularized across `backend/app/models/` so teammates work in isolated domain files without merge conflicts.

---

## 1. Visual Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ AUDIT_LOGS : "triggers"
    USERS ||--o{ CONSOLE_VAULT_DEVICES : "owns"
    USERS ||--o{ VAULT_EVENTS : "acts_on"
    USERS ||--o{ OWNERSHIP_TRANSFER_OTPS : "initiates_or_receives"
    USERS ||--o{ GAMEPAD_CERTIFICATES : "issues"
    USERS ||--o{ WISHLISTS : "saves"
    USERS ||--o{ REVIEWS : "writes"
    USERS ||--o{ CART_ITEMS : "holds_in_cart"
    USERS ||--o{ ORDERS : "places"
    USERS ||--o{ RETURN_REQUESTS : "submits"
    USERS ||--o{ RECOMMENDATION_LOGS : "queries"
    USERS ||--o{ SWAP_LISTINGS : "lists"
    USERS ||--o{ SQUAD_CHECKOUTS : "hosts"
    USERS ||--o{ SQUAD_CONTRIBUTIONS : "contributes"
    USERS ||--o{ SQUAD_BUNDLES : "hosts_bundle"
    USERS ||--o{ SQUAD_BUNDLE_SLOTS : "claims_slot"
    USERS ||--o{ TRADE_IN_QUOTES : "requests_quote"

    CONSOLE_VAULT_DEVICES ||--o{ VAULT_EVENTS : "records_hash_chain"
    CONSOLE_VAULT_DEVICES ||--o{ OWNERSHIP_TRANSFER_OTPS : "authorizes_transfer"
    CONSOLE_VAULT_DEVICES ||--o{ GAMEPAD_CERTIFICATES : "links_hardware"

    PRODUCTS ||--o| PRODUCT_TRUST_PROFILES : "verified_by"
    PRODUCTS ||--o{ WISHLISTS : "wishlisted_in"
    PRODUCTS ||--o{ REVIEWS : "reviewed_in"
    PRODUCTS ||--o{ CART_ITEMS : "added_to"
    PRODUCTS ||--o{ ORDER_ITEMS : "ordered_in"
    PRODUCTS ||--o{ TRADE_IN_QUOTES : "applied_toward"

    SQUAD_BUNDLES ||--o{ SQUAD_BUNDLE_SLOTS : "splits_into"

    ORDERS ||--o{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ ORDER_STATUS_HISTORY : "tracks"
    ORDERS ||--o{ RETURN_REQUESTS : "may_trigger"
    COUPONS ||--o{ ORDERS : "discounts"

    SWAP_CYCLES ||--o{ SWAP_LISTINGS : "groups"
    SQUAD_CHECKOUTS ||--o{ SQUAD_CONTRIBUTIONS : "funded_by"

    USERS {
        int id PK
        string full_name
        string email UK
        string password_hash
        string role "super_admin | inventory_manager | customer"
        string phone
        string city
        text shipping_address
        bool is_active
        datetime created_at
    }

    AUDIT_LOGS {
        int id PK
        int actor_id FK
        string actor_email
        string actor_role
        string action
        string entity_type
        string entity_id
        text details_json
        string ip_address
        datetime created_at
    }

    CONSOLE_VAULT_DEVICES {
        int id PK
        string serial_number UK
        int owner_id FK
        string device_type "PS5 | PS4 | Xbox Series X | DualSense | Nintendo Switch"
        string model_name
        string status "CLEAN | FLAGGED_STOLEN"
        string purchase_date
        string warranty_expiry
        text incident_notes
        string police_report_ref
        datetime created_at
        datetime updated_at
    }

    VAULT_EVENTS {
        int id PK
        int device_id FK
        int actor_id FK
        string event_type "REGISTERED | MAINTENANCE_LOG | REPORTED_STOLEN | RECOVERED | OWNERSHIP_TRANSFERRED | GAMEPAD_LINKED"
        text payload_json
        string event_timestamp_iso
        string prev_hash
        string current_hash
        text tamper_backup_payload
        datetime created_at
    }

    OWNERSHIP_TRANSFER_OTPS {
        int id PK
        int device_id FK
        int seller_id FK
        int buyer_id FK
        string otp_hash
        datetime expires_at
        bool is_used
        int attempts
        datetime created_at
    }

    GAMEPAD_CERTIFICATES {
        int id PK
        string cert_code UK
        int issuer_id FK
        string linked_serial_number FK
        string controller_name
        string connection_type
        float left_drift_pct
        float right_drift_pct
        float l2_max_pressure
        float r2_max_pressure
        int buttons_tested_count
        int total_buttons_count
        float polling_rate_hz
        string health_grade "A | B | C | FAIL"
        int health_score
        bool is_simulated
        text telemetry_json
        string verification_hash
        datetime issued_at
    }

    PRODUCTS {
        int id PK
        string title
        string slug UK
        string category
        string platform
        string genres_tags
        text description
        float price_egp
        int stock_qty
        string pegi_rating
        string image_url
        bool is_featured
        datetime created_at
    }

    WISHLISTS {
        int id PK
        int user_id FK
        int product_id FK
        datetime created_at
    }

    REVIEWS {
        int id PK
        int user_id FK
        int product_id FK
        int rating
        string title
        text comment
        bool verified_purchase
        datetime created_at
    }

    CART_ITEMS {
        int id PK
        int user_id FK
        int product_id FK
        int quantity
        datetime added_at
    }

    COUPONS {
        int id PK
        string code UK
        string discount_type "PERCENT | FIXED_EGP"
        float discount_value
        float min_order_egp
        int max_uses
        int used_count
        bool is_active
        datetime expires_at
    }

    ORDERS {
        int id PK
        string order_number UK
        int user_id FK
        int coupon_id FK
        float subtotal_egp
        float discount_egp
        float total_egp
        string payment_method "COD | INSTAPAY | VODAFONE_CASH"
        string payment_reference
        string status "PLACED | CONFIRMED | PACKED | SHIPPED | DELIVERED"
        text shipping_snapshot_json
        datetime created_at
    }

    ORDER_ITEMS {
        int id PK
        int order_id FK
        int product_id FK
        int quantity
        float unit_price_egp
    }

    ORDER_STATUS_HISTORY {
        int id PK
        int order_id FK
        string status
        string note
        datetime created_at
    }

    RETURN_REQUESTS {
        int id PK
        int order_id FK
        int user_id FK
        text reason
        string status "PENDING | APPROVED | REJECTED | REFUNDED"
        text admin_notes
        datetime created_at
    }

    SEARCH_GAPS {
        int id PK
        string query_text UK
        int search_count
        datetime last_searched_at
    }

    RECOMMENDATION_LOGS {
        int id PK
        int user_id FK
        text query_text
        int extracted_budget_egp
        text recommended_product_ids
        datetime created_at
    }

    SWAP_LISTINGS {
        int id PK
        int owner_id FK
        string offered_title
        string offered_platform
        string condition_grade
        string desired_title
        string city
        string status "OPEN | CYCLE_PROPOSED | LOCKED | COMPLETED | CANCELLED"
        int cycle_id FK
        datetime created_at
    }

    SWAP_CYCLES {
        int id PK
        string cycle_code UK
        int cycle_length
        text participant_map_json
        string status "CYCLE_PROPOSED | PARTIALLY_ACCEPTED | LOCKED_FOR_COURIER | COMPLETED | ROLLED_BACK"
        datetime created_at
    }

    SQUAD_CHECKOUTS {
        int id PK
        string share_code UK
        int host_user_id FK
        float target_total_egp
        string status "OPEN | FUNDED | EXPIRED | CONVERTED"
        datetime expires_at
    }

    SQUAD_CONTRIBUTIONS {
        int id PK
        int squad_checkout_id FK
        int contributor_id FK
        float amount_egp
        string payment_status
        datetime created_at
    }

    PRODUCT_TRUST_PROFILES {
        int id PK
        int product_id FK
        string condition "NEW | VERIFIED_PRE_OWNED"
        string condition_grade "FACTORY_SEALED | MINT | GOOD"
        string linked_serial_number
        string linked_cert_code
        string arabic_keywords
        int warranty_months
        text inspection_summary
        datetime created_at
    }

    SQUAD_BUNDLES {
        int id PK
        string share_code UK
        string title
        int host_user_id FK
        string host_name
        int squad_size
        float discount_pct
        float subtotal_egp
        float discount_egp
        float total_egp
        float per_player_egp
        text items_json
        string status "OPEN | READY"
        datetime created_at
    }

    SQUAD_BUNDLE_SLOTS {
        int id PK
        int bundle_id FK
        int slot_number
        int claimed_by_user_id FK
        string claimer_name
        float share_egp
        string status "OPEN | CLAIMED"
        datetime claimed_at
    }

    TRADE_IN_QUOTES {
        int id PK
        string quote_code UK
        int user_id FK
        int target_product_id FK
        string device_category "CONSOLE | CONTROLLER | GAME_DISC"
        string device_model
        string condition_grade "MINT | GOOD | FAIR"
        string cert_code
        string cert_health_grade
        float cert_max_drift_pct
        float base_value_egp
        float condition_multiplier
        float cert_bonus_multiplier
        float trade_in_value_egp
        float target_price_egp
        float net_payable_egp
        string status "QUOTED"
        datetime created_at
    }
```

---

## 2. Domain File Ownership (`backend/app/models/`)

| Model File | Tables Included | Primary Owner |
|---|---|---|
| `user.py` | `users`, `audit_logs` | **Role 1 — Integration, Security & Hardware** (Implemented) |
| `vault.py` | `console_vault_devices`, `vault_events`, `ownership_transfer_otps` | **Role 1 — Integration, Security & Hardware** (Implemented) |
| `gamepad.py` | `gamepad_certificates` | **Role 1 — Integration, Security & Hardware** (Implemented) |
| `storefront.py` | `product_trust_profiles` | **Role 2 — Storefront & Discovery** (Implemented on `dev`) |
| `squad_bundles.py` | `squad_bundles`, `squad_bundle_slots` | **Role 2 — Storefront & Discovery** (Implemented on `dev`) |
| `trade_in.py` | `trade_in_quotes` | **Role 2 — Storefront & Discovery** (Implemented on `dev`) |
| `commerce.py` | `products`, `wishlists`, `reviews`, `cart_items`, `coupons`, `orders`, `order_items`, `order_status_history`, `return_requests`, `search_gaps`, `recommendation_logs` | **Role 2** (`products`, `wishlists`, `reviews`, `search_gaps` active on `dev`) · **Roles 3 & 4** (`cart_items`, `coupons`, `orders`, `return_requests`, `recommendation_logs` pre-provisioned & pending) |
| `advanced.py` | `swap_listings`, `swap_cycles`, `squad_checkouts`, `squad_contributions` | **Role 1 — Post-Wednesday Sprint (Graph Swap R&D)** |

---

## 3. Cryptographic & Integrity Guarantees

1. **`vault_events` Global Sequential Hash Chain:**
   - Ordered strictly by `vault_events.id ASC`.
   - `id = 1` anchors `prev_hash = "GENESIS"`.
   - Every subsequent block `k` enforces `block[k].prev_hash == block[k-1].current_hash`.
   - `current_hash = SHA256(f"{prev_hash}|{device_id}|{event_type}|{canonical_payload_json}|{event_timestamp_iso}")`.
   - Any direct database alteration (`UPDATE`/`DELETE`) on `payload_json`, `event_type`, `device_id`, `event_timestamp_iso`, or `prev_hash` breaks both the local hash check and downstream linkage.
2. **`ownership_transfer_otps`:**
   - Plaintext 6-digit OTPs are never persisted in the database; only `SHA256(otp)` is stored alongside `expires_at`, `is_used`, and `attempts` (brute-force lockout at 5 invalid attempts).
3. **`gamepad_certificates`:**
   - `verification_hash = SHA256(f"{cert_code}|{controller_name}|{health_grade}|{health_score}|{left_drift_pct}|{right_drift_pct}|{issued_at_iso}")`.
