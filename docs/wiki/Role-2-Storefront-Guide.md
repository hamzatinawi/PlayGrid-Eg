# Role 2 — Storefront & Discovery Guide (PlayGrid EG v2)

Welcome to the **Storefront & Discovery** user and developer guide for **PlayGrid EG (v2)**, maintained by **Muhammed** for the **Wednesday, December 2, 2026** milestone.

---

## 1. Quick Start (Local Windows PowerShell)

```powershell
# Terminal 1 — Backend API
cd backend
.\venv\Scripts\python.exe seed.py
.\venv\Scripts\python.exe seed_role2.py
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

# Terminal 2 — Frontend SPA
cd frontend
npm run dev
```

Open `http://localhost:5173/store` in your browser. All API calls automatically route through `import.meta.env.VITE_API_BASE_URL || "/api"` (proxied by Vite to port `8000`).

---

## 2. Key Storefront Capabilities

### Bilingual Smart Discovery (`/store`)
- **Arabic & English Multi-Keyword Search:** Search naturally using Egyptian gaming terms such as `"فيفا ps5"`, `"دراع مفحوص"`, `"بلايستيشن مستعمل"`, `"تعاوني"`, or English queries like `"DualSense Edge"` and `"Elden Ring"`.
- **Condition & Provenance Filtering:** Switch between **Factory Sealed (New)** and **Verified Pre-Owned** hardware.
- **Live Hardware Trust Badges:** Pre-owned consoles and controllers display live **Serial Vault Clean** (`GET /api/vault/public/check/{serial}`) and **Gamepad Lab: 0% Drift** (`GET /api/gamepad/certificates/{cert_code}`) badges with one-click deep links to `/vault/check` and `/verify-cert/:code`.
- **Featured Pre-Owned Demo Codes:**
  - `DS5-EG-2025-00010` + `PG-CERT-ZERO01` → DualSense Cosmic Red (`0.0%` drift, Grade A)
  - `DS5-EG-2025-77301` + `PG-CERT-DEMO01` → DualSense Edge Wireless Pro (Grade A)
  - `PS5-EG-2025-88412` → PlayStation 5 Slim 1TB (Verified Clean + Maintenance Event)
- **2-Product Compare, Wishlist & Verified Reviews:** Select any two items to open the side-by-side specification comparison modal, save favorites to your account wishlist, and submit reviews (`VERIFIED PURCHASE` badge granted automatically when backed by an order).

### Interactive 360° Three.js Showcase (`/store/:productId`)
- Powered by **vanilla Three.js** (`Product3DViewer.jsx`) with studio key + cyan/violet rim lighting—works **100% offline** with zero external `.glb` model dependencies.
- Drag to rotate 360°, scroll or click zoom buttons, toggle auto-rotate, or snap between camera presets (**Hero 3/4**, **Front**, **Top**, **Rear / Triggers**).
- Click any of the **4 3D Hotspots** (**Adaptive Triggers**, **Hall-Effect Stick Telemetry**, **Thermal Cooling**, **Chassis Grade**) to smoothly focus the camera and inspect live hardware diagnostics.

### Squad Split-Cost Bundles (`/squad-bundles`)
- Combine Co-Op games, DualSense controllers, and Pulse 3D headsets for **2, 3, or 4 players**:
  - **2 Players:** `8% OFF`
  - **3 Players:** `12% OFF`
  - **4 Players:** `15% OFF`
- Generates a persistent shareable link (`/squad-bundles/PG-SQD-XXXXXX`) with one-click copy and live friend slot claiming (`OPEN` → `SQUAD READY`).
- Seeded Demo Squad: `/squad-bundles/PG-SQD-DEMO01`

### Instant Trade-In Calculator (`/trade-in` & Product Detail)
- Select your old **Console**, **Controller**, or **Game Disc** + condition grade (`MINT`, `GOOD`, `FAIR`).
- Optionally enter a **Gamepad Lab Certificate ID** (try `PG-CERT-DEMO01` or `PG-CERT-ZERO01`) to pull live stick drift and trigger telemetry and unlock up to a **+15% Grade A bonus**.
- Displays transparent EGP math (`New Item Price - Trade-In Credit = Net Cash Payable`) and applies the credit directly into your cart/checkout state.
