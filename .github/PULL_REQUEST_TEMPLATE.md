## Summary
<!-- Briefly describe what this PR implements or fixes. -->

## Related Issue / Ticket
- Closes # (e.g., `PG-201`)

## Role & Domain Isolation Check
- [ ] **Role 1** (Integration, Security & Hardware: `auth`, `audit`, `vault`, `gamepad`)
- [ ] **Role 2** (Storefront & Discovery: `modules/storefront/`, `products`, `wishlist`, `reviews`)
- [ ] **Role 3** (Checkout & Orders: `modules/checkout/`, `cart`, `orders`, `coupons`, `pdf`)
- [ ] **Role 4** (Admin BI & Analytics: `modules/admin_bi/`, `admin_bi`, `returns`, `recommendations`)

## Engineering & Security Checklist
- [ ] Branched from latest `dev` and targeting `dev` (never `main` directly)
- [ ] Zero edits to unrelated teammate domain files
- [ ] Sensitive mutations call `log_audit_event(...)`
- [ ] Protected admin/staff endpoints enforce `require_roles(...)`
- [ ] `backend/venv/Scripts/python.exe -m pytest -v` passes 100%
- [ ] `frontend/npm run build` completes with zero errors
- [ ] Updated `docs/API_CONTRACT.md` if endpoints were added/modified
