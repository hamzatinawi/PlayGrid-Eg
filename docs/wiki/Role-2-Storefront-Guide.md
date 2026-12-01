# Role 2 — Storefront & Discovery Guide (PlayGrid EG v2)

Maintained by **Muhammed** for the **Wednesday, December 2, 2026** demo.

---

## 1. Local Startup

```powershell
# Terminal 1 — Backend (Port 8000)
cd backend
.\venv\Scripts\python.exe seed.py
.\venv\Scripts\python.exe seed_role2.py
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

# Terminal 2 — Frontend (Port 5173)
cd frontend
npm run dev
```

Open `http://localhost:5173/store`. Frontend requests route through `/api` via Vite's dev proxy.

---

## 2. Features Ready for Demo

### Smart Bilingual Catalog (`/store`)
- **Arabic & English Search:** Supports Egyptian gaming queries like `"فيفا ps5"`, `"دراع مفحوص"`, `"بلايستيشن مستعمل"`, `"تعاوني"`, as well as English titles.
- **Clean Artwork Framing:** Every card shows full game box art or hardware silhouettes (`object-contain` + dark vignette) with `NEW SEALED` / `PRE-OWNED`, platform, and PEGI badges placed cleanly in a top header bar above the image.
- **Live Trust Badges:** Pre-owned hardware pulls live Serial Vault (`CLEAN` / `FLAGGED_STOLEN`) and Gamepad Lab (`0.0%` drift, `Grade A`) status with links to `/vault/check` and `/verify-cert/:code`.
- **Compare, Wishlist & Reviews:** Pick any 2 items for side-by-side comparison, save favorites to your wishlist, and post reviews.

### 3D Product Viewer & Multi-Angle Inspector (`/store/:productId`)
- Uses **Three.js + `OrbitControls`** with `ResizeObserver` and clamped zoom bounds (`minDistance: 2.75`, `maxDistance: 6.0`)—100% offline.
- Renders category-specific 3D models:
  - **Consoles (`PS5 Slim`, `PS4 Pro`):** Split faceplates, LED light channels, stand, and rear HDMI/LAN/USB/AC port block.
  - **Controllers (`DualSense` variants):** Contoured palm grips, analog sticks, D-pad, face buttons, L1/R1/L2/R2 triggers, and touchpad lightbar.
  - **Games:** 3D translucent Blu-ray keep-case with front cover sleeve, titled spine, back sleeve, and peeking metallic disc.
  - **Headsets:** Dual-band arch and cushioned earcups.
- Includes **4 category-appropriate hotspots** (game disc/region/box checks on games, thermal/ports/SSD/chassis on consoles, stick drift/triggers/battery/shell on controllers) plus a **Real Angles** tab showing front and rear hardware photos.

### Squad Split-Cost Bundles (`/squad-bundles`)
- Combine games, controllers, and headsets for 2 (`8% off`), 3 (`12% off`), or 4 (`15% off`) players.
- Generates a shareable link (`/squad-bundles/PG-SQD-XXXXXX`) with live friend slot claiming (demo bundle: `/squad-bundles/PG-SQD-DEMO01`).

### Instant Trade-In Calculator (`/trade-in` & Product Detail)
- Pick an old console, controller, or game disc + condition (`MINT`, `GOOD`, `FAIR`) and optionally attach a Gamepad Lab cert (`PG-CERT-DEMO01` or `PG-CERT-ZERO01`) for up to `+15%` Grade A credit.
- Blocks stolen serials automatically and saves trade-in credit toward checkout.
