# PlayGrid EG (v2) — Member 4 Security, Architecture & QA Report

**Author:** Member 4 (Security Architect, Cryptography & Hardware Verification Lead)  
**Platform:** PlayGrid EG (v2) — Enterprise Gaming E-Commerce & Hardware Verification Ecosystem  
**Stack:** FastAPI 0.115.6 · SQLAlchemy 2.0.36 · SQLite · PyJWT · bcrypt · React 18 · Vite · Tailwind CSS  

---

## 1. System & Security Architecture Overview

PlayGrid EG (v2) adopts a **decoupled client-server architecture** with strict domain isolation so all four engineering team members can work simultaneously in separate backend routers/models and frontend modules without merge conflicts.

```text
React 18 + Vite + Tailwind (SPA)
   ├── /store, /checkout, /admin/bi          (Teammates 1, 2, 3 Extension Slots)
   ├── /vault/check, /vault/my-devices       (Member 4: Anti-Theft Serial Vault)
   ├── /gamepad-lab, /verify-cert/:code      (Member 4: Web Gamepad Diagnostics Lab)
   └── /admin/security                       (Member 4: Super Admin Integrity & Audit Center)
          │
          ▼  HTTPS / JSON + Bearer JWT
FastAPI Backend (/api/*)
   ├── core/security.py      -> Direct bcrypt (rounds=12) + HS256 JWT
   ├── core/rbac.py          -> get_current_user, require_roles("super_admin", ...)
   ├── core/audit.py         -> Immutable enterprise audit trail + CSV export
   ├── services/hash_chain.py-> Global SHA-256 deterministic vault_events ledger
   ├── services/otp_service.py -> Cryptographic 6-digit OTP (SHA-256 hashed at rest)
   └── services/gamepad_service.py -> Server-side grading (A/B/C/FAIL) + Vault linking
```

### Key Cryptographic & Security Controls
1. **Password Security (`bcrypt`):** Passwords are salted and hashed directly via `bcrypt.gensalt(rounds=12)` and verified in constant time using `bcrypt.checkpw`. Plaintext passwords are never stored or returned.
2. **Stateless JWT + Granular RBAC:** Tokens are signed with HS256 (`PyJWT`). Role guards (`super_admin`, `inventory_manager`, `customer`) reject unauthorized requests with `403 Forbidden` and automatically record a `RBAC_ACCESS_DENIED` entry in `audit_logs`.
3. **Global SHA-256 Hash-Chain Ledger (`vault_events`):**
   - Every event across `vault_events` forms a single global chain ordered by `id ASC` starting from `prev_hash = "GENESIS"`.
   - Each block binds `prev_hash | device_id | event_type | canonical_payload_json | event_timestamp_iso` via `SHA-256`.
   - Direct SQL tampering (`UPDATE`/`DELETE`) on any block invalidates its local digest and/or breaks chain linkage, immediately flagged by `GET /api/vault/admin/verify-integrity`.
4. **6-Digit OTP P2P Ownership Transfers:** Generated with `secrets.randbelow`, stored only as `SHA-256(otp)`, bound to a 10-minute TTL, single-use flag, and 5-attempt lockout, and blocked outright if the hardware is `FLAGGED_STOLEN`.
5. **Web Gamepad API Hardware Diagnostics:** Samples live `navigator.getGamepads()` axes/buttons at 60Hz+, computes Euclidean radial stick drift $\sqrt{x^2+y^2}\times 100\%$, assigns deterministic server-side grades (`A`, `B`, `C`, `FAIL`), signs a SHA-256 `verification_hash`, and optionally anchors a `GAMEPAD_LINKED` block into the Serial Vault.

---

## 2. Automated QA Test Case Matrix (`pytest`)

All **18/18** automated QA tests ran against an isolated SQLite database via FastAPI `TestClient` (`backend/tests/`):

| Test ID | Module | Verification Objective | Result |
|---|---|---|---|
| **TC-01** | Auth | Registration hashes password with bcrypt (`$2b$` != plaintext) | **PASSED** |
| **TC-02** | Auth & Audit | Valid login issues JWT; invalid password returns `401` & logs `USER_LOGIN_FAILED` | **PASSED** |
| **TC-03** | Auth | `/api/auth/me` rejects missing or malformed JWT with `401` | **PASSED** |
| **TC-04** | RBAC | `customer` blocked (`403`) from `/api/audit-logs` & `/api/vault/admin/verify-integrity` | **PASSED** |
| **TC-05** | RBAC | `inventory_manager` blocked (`403`) from integrity verifier; `super_admin` returns `200` | **PASSED** |
| **TC-06** | Audit Trail | Mutations recorded in `audit_logs` & exported as `text/csv` | **PASSED** |
| **TC-07** | Serial Vault | Console registration anchors `GENESIS` / chained 64-char SHA-256 `REGISTERED` block | **PASSED** |
| **TC-08** | Serial Vault | Duplicate serial number registration rejected (`409 Conflict`) | **PASSED** |
| **TC-09** | Serial Vault | Public serial check works without auth, masks email (`ah***@playgrid.eg`), confirms chain | **PASSED** |
| **TC-10** | Anti-Theft | Reporting stolen sets `FLAGGED_STOLEN`, appends block, and blocks OTP transfers (`400`) | **PASSED** |
| **TC-11** | Anti-Theft | Recovering stolen device restores `CLEAN` status and appends `RECOVERED` block | **PASSED** |
| **TC-12** | OTP Transfer | Initiate + valid 6-digit OTP transfers ownership & appends `OWNERSHIP_TRANSFERRED` | **PASSED** |
| **TC-13** | OTP Security | Wrong OTP (`400`), reused OTP (`400`), and expired OTP (`400`) all rejected | **PASSED** |
| **TC-14** | Cryptography | Direct raw-SQL `UPDATE` on `vault_events` detected by `verify-integrity` with exact `event_id` | **PASSED** |
| **TC-15** | Tamper Lab | `demo-tamper` breaks chain (`is_valid=False`) & `demo-restore` cleanly restores (`is_valid=True`) | **PASSED** |
| **TC-16** | Gamepad Lab | Server grading yields `Grade A` for healthy telemetry vs `Grade FAIL` for `>10%` stick drift | **PASSED** |
| **TC-17** | Gamepad Lab | Public cert verification works without login; nonexistent cert returns `404` | **PASSED** |
| **TC-18** | Integration | Linking certificate to owned Vault serial appends `GAMEPAD_LINKED` visible on passport | **PASSED** |

**Execution Summary:** `18 passed in 32.20s` (100% Pass Rate).

---

## 3. Professor Live Demo Script (Step-by-Step)

1. **Public Anti-Theft Check (Stolen PS5 Shock Factor):**
   - Open `http://localhost:5173/vault/check` (unauthenticated).
   - Click sample chip **`PS5-EG-2024-99104`** -> Immediately displays pulsing crimson **FLAGGED STOLEN** alert, Alexandria police reference `EG-ALEX-2025-4410`, masked owner `yo***@playgrid.eg`, and SHA-256 chain verification blocks.
2. **2-Step OTP Ownership Transfer:**
   - Go to `/login` -> Click **Customer (Ahmed)** 1-click button -> Open **My Vault** (`/vault/my-devices`).
   - On `PS5-EG-2025-88412`, click **Transfer OTP** -> Enter `omar@playgrid.eg` -> Generate 6-digit OTP -> Enter OTP and execute transfer -> Device leaves Ahmed's vault and moves to Omar with a new `OWNERSHIP_TRANSFERRED` hash block.
3. **Live Raw-SQL Tamper Attack & Cryptographic Detection:**
   - Sign in as **Super Admin** (`admin@playgrid.eg`) -> Open **Security Center** (`/admin/security`).
   - Observe **Ledger 100% Authentic** (Green).
   - Click **Simulate Raw-SQL Tamper Attack** -> Show compromised block highlighted in glowing red with side-by-side `Recomputed SHA-256` vs `Stored SHA-256` mismatch!
   - Click **Restore Authentic Ledger** -> Chain returns to 100% Green; switch to **Enterprise Audit Trail** tab and show recorded tamper/audit events + CSV export.
4. **Live Gamepad Hardware Diagnostics & QR Vault Linking:**
   - Open **Gamepad Lab** (`/gamepad-lab`).
   - Toggle **Simulation Mode: ON** -> Test **Healthy DualSense (A)** vs **Severe Stick Drift (FAIL)** -> Run **3-Second Stick Drift Test** -> Link to `DS5-EG-2025-77301` -> Click **Issue Official Hardware Certificate** -> Scan/open QR verification link (`/verify-cert/:code`) and click through to the Serial Vault passport showing `GAMEPAD_LINKED`.
5. **Engineering Depth & Git Workflow Showcase:**
   - Show `git log --oneline --graph --all` demonstrating clean feature branches (`feat/core-security-audit`, `feat/serial-vault`, `feat/gamepad-diagnostics`, `feat/frontend-ui-integration`, `feat/qa-tests-docs`) merged cleanly via `--no-ff` into `dev` and `main`.
