from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.commerce import Product
from app.models.gamepad import GamepadCertificate
from app.models.storefront import ProductTrustProfile
from app.models.vault import ConsoleVaultDevice
from app.schemas.viewer3d import (
    CameraPreset3D,
    Hotspot3D,
    InspectionAngle3D,
    Product3DShowcaseResponse,
)


def _resolve_model_preset(product: Product) -> tuple[str, str, str]:
    title_low = product.title.lower()
    if "dualsense" in title_low or "dualshock" in title_low or "controller" in title_low:
        if "cosmic red" in title_low:
            return "dualsense", "cosmic_red", "#f43f5e"
        if "edge" in title_low:
            return "dualsense", "edge_pro", "#06b6d4"
        if "dualshock" in title_low:
            return "dualsense", "dualshock4", "#3b82f6"
        if "midnight black" in title_low:
            return "dualsense", "midnight_black", "#06b6d4"
        return "dualsense", "standard", "#06b6d4"
    if "headset" in title_low or "pulse" in title_low:
        return "headset", "standard", "#8b5cf6"
    if product.category.lower() == "consoles":
        if "ps4" in product.platform.lower():
            return "ps4_console", "ps4_pro", "#3b82f6"
        return "ps5_console", "ps5_slim", "#06b6d4"
    return "game_case", "standard", "#06b6d4"


def _resolve_rear_and_angles(product: Product, preset: str, variant: str) -> tuple[str, list[InspectionAngle3D]]:
    front_url = product.image_url or ""
    rear_url = front_url
    angles: list[InspectionAngle3D] = []

    if front_url:
        front_caption = (
            "Official retail Blu-ray case artwork, seal integrity & PlayStation header alignment."
            if preset == "game_case"
            else "Full exterior hardware condition & authentic chassis alignment."
        )
        angles.append(
            InspectionAngle3D(
                id="front",
                label="Front Cover" if preset == "game_case" else "Front / Hero View",
                image_url=front_url,
                caption=front_caption,
            )
        )

    if preset == "ps5_console":
        rear_url = "/images/products/item_23_rear.jpg"
        angles.append(
            InspectionAngle3D(
                id="rear",
                label="Rear Ports & Cooling",
                image_url=rear_url,
                caption="Verified HDMI 2.1, Dual USB-A, LAN port, AC inlet & dust-free exhaust louvers.",
            )
        )
    elif preset == "ps4_console":
        rear_url = "/images/products/item_27_rear.jpg"
        angles.append(
            InspectionAngle3D(
                id="rear",
                label="Rear Ports & Exhaust",
                image_url=rear_url,
                caption="Verified Optical, HDMI OUT, AUX, LAN, USB & 3-tier rear ventilation grille.",
            )
        )
    elif variant == "cosmic_red":
        rear_url = "/images/products/item_26_rear.jpg"
        angles.append(
            InspectionAngle3D(
                id="rear",
                label="Rear Triggers & Grip",
                image_url=rear_url,
                caption="L1/L2 & R1/R2 adaptive triggers, USB-C charging port & textured micro-grip shell.",
            )
        )
    elif variant == "edge_pro" and front_url:
        angles.append(
            InspectionAngle3D(
                id="rear",
                label="Front & Pro Paddles",
                image_url=front_url,
                caption="Dual angle showing glossy touchpad, Fn buttons & metallic rear pro paddles.",
            )
        )

    return rear_url, angles


def _build_game_hotspots(product: Product, condition: str, condition_grade: str) -> list[Hotspot3D]:
    is_preowned = condition == "VERIFIED_PRE_OWNED"
    return [
        Hotspot3D(
            id="disc-integrity",
            title="Disc Surface & Blu-ray Integrity",
            badge="Optical Scan",
            position=[0.66, -0.05, 0.08],
            camera_theta=0.45,
            camera_phi=1.42,
            camera_radius=3.55,
            telemetry_value="0 Read Errors · Mirror Surface" if is_preowned else "Factory Sealed · Unopened Disc",
            summary="Ultra-HD Blu-ray reflective layer verified scratch-free and readable across full sector install.",
        ),
        Hotspot3D(
            id="region-language",
            title="Region & Language Compatibility",
            badge=f"{product.platform} Region 2",
            position=[-0.42, 0.56, 0.14],
            camera_theta=-0.25,
            camera_phi=1.38,
            camera_radius=3.45,
            telemetry_value="Middle East / EU (Region-Free Disc)",
            summary=f"Compatible with all Egyptian PSN accounts (Egypt/UAE/UK/US) on {product.platform}; Arabic/English UI where supported.",
        ),
        Hotspot3D(
            id="patch-dlc-readiness",
            title="Digital Patch / DLC Readiness",
            badge="PSN Sync Ready",
            position=[-0.68, 0.02, 0.06],
            camera_theta=-0.65,
            camera_phi=1.46,
            camera_radius=3.55,
            telemetry_value="Latest Title Update Eligible",
            summary="Base disc builds support automatic PSN day-one patches and Egyptian store add-on compatibility.",
        ),
        Hotspot3D(
            id="box-cover-condition",
            title="Box & Cover Condition",
            badge=condition_grade,
            position=[0.0, -0.62, 0.14],
            camera_theta=0.18,
            camera_phi=1.52,
            camera_radius=3.6,
            telemetry_value=f"{condition_grade} · PEGI {product.pegi_rating}",
            summary="Original PlayStation translucent keep-case, crisp spine alignment, and authentic cover sleeve artwork.",
        ),
    ]


def _build_console_hotspots(
    product: Product,
    condition_grade: str,
    device: ConsoleVaultDevice | None,
) -> list[Hotspot3D]:
    is_ps4 = "ps4" in product.platform.lower()
    thermal_val = (
        "Vault Service Logged · Temps Nominal"
        if device and device.status == "CLEAN"
        else "Liquid-Metal / Exhaust Chamber Clear"
    )
    chassis_val = (
        f"{condition_grade} · Vault {device.status}"
        if device
        else f"{condition_grade} · PlayGrid Retail QC"
    )
    return [
        Hotspot3D(
            id="thermal-cooling",
            title="Thermal Cooling & Fan Acoustics",
            badge="Airflow & Temps",
            position=[0.0, 0.62, 0.22],
            camera_theta=0.35,
            camera_phi=1.22,
            camera_radius=3.7,
            telemetry_value=thermal_val,
            summary="Sustained 4K gaming thermal load test passed with dust-free heatsink fins and quiet fan acoustics.",
        ),
        Hotspot3D(
            id="rear-io-ports",
            title="Rear I/O Ports (HDMI 2.1 / LAN / Power)",
            badge="Port Integrity",
            position=[0.0, -0.18, -0.34],
            camera_theta=3.14,
            camera_phi=1.46,
            camera_radius=3.55,
            telemetry_value="HDMI OUT · Gigabit LAN · USB Verified" if is_ps4 else "HDMI 2.1 · Dual USB-A · LAN · AC Tested",
            summary="All rear display, Ethernet, USB, and AC power connectors physically inspected with zero loose solder joints.",
        ),
        Hotspot3D(
            id="ssd-storage-health",
            title="SSD Expansion & Storage Health",
            badge="1TB NVMe" if not is_ps4 else "1TB SATA",
            position=[0.36, 0.05, 0.2],
            camera_theta=0.58,
            camera_phi=1.42,
            camera_radius=3.55,
            telemetry_value="100% Healthy · 1TB Verified" if not is_ps4 else "100% SMART Healthy · 1TB",
            summary="Internal storage read/write speed benchmarked cleanly; M.2 expansion bay inspected ready for upgrades." if not is_ps4 else "Internal 1TB drive SMART health verified with zero bad sectors.",
        ),
        Hotspot3D(
            id="chassis-seal-grade",
            title="Outer Chassis & Seal Grade",
            badge=condition_grade,
            position=[-0.38, -0.58, 0.22],
            camera_theta=-0.45,
            camera_phi=1.5,
            camera_radius=3.65,
            telemetry_value=chassis_val,
            summary="Faceplates, warranty tamper seals, stand mount, and cryptographic SHA-256 Serial Vault status verified.",
        ),
    ]


def _build_controller_hotspots(
    condition_grade: str,
    cert: GamepadCertificate | None,
    device: ConsoleVaultDevice | None,
) -> list[Hotspot3D]:
    drift_val = (
        f"L {cert.left_drift_pct:.1f}% · R {cert.right_drift_pct:.1f}% (Grade {cert.health_grade})"
        if cert
        else "< 1.5% Factory Deadzone Tolerance"
    )
    trigger_val = (
        f"L2 {cert.l2_max_pressure:.0f}% · R2 {cert.r2_max_pressure:.0f}% Peak"
        if cert
        else "100% Dual-Stage Adaptive Reach"
    )
    shell_val = (
        f"{condition_grade} · Vault {device.status}"
        if device
        else f"{condition_grade} · PlayGrid Lab QC"
    )
    return [
        Hotspot3D(
            id="hall-effect-sticks",
            title="Hall-Effect / Analog Stick Drift Telemetry",
            badge="Zero-Drift Lab",
            position=[-0.56, 0.28, 0.28],
            camera_theta=-0.22,
            camera_phi=1.35,
            camera_radius=3.35,
            telemetry_value=drift_val,
            summary="Euclidean radial stick centering & 250Hz polling verified via PlayGrid Web Gamepad Diagnostics Lab.",
        ),
        Hotspot3D(
            id="adaptive-triggers",
            title="Adaptive Triggers (L2/R2) Resistance",
            badge="L2 / R2 Actuators",
            position=[0.66, 0.28, -0.46],
            camera_theta=2.85,
            camera_phi=1.32,
            camera_radius=3.45,
            telemetry_value=trigger_val,
            summary="Full L1/R1 tactile click and progressive L2/R2 haptic motor resistance verified.",
        ),
        Hotspot3D(
            id="battery-usbc",
            title="Battery Cycle & USB-C Port",
            badge="Power & Sync",
            position=[0.0, 0.62, -0.35],
            camera_theta=3.14,
            camera_phi=1.28,
            camera_radius=3.45,
            telemetry_value="95%+ Capacity · Snug USB-C",
            summary="Charging port continuity, wireless Bluetooth pairing stability, and internal battery retention verified.",
        ),
        Hotspot3D(
            id="shell-grip",
            title="Shell & Grip Condition",
            badge=condition_grade,
            position=[0.74, -0.52, 0.28],
            camera_theta=0.45,
            camera_phi=1.45,
            camera_radius=3.5,
            telemetry_value=shell_val,
            summary="Textured micro-grip palm handles, face buttons, and Serial Vault ownership status inspected.",
        ),
    ]


def _build_headset_hotspots(condition_grade: str) -> list[Hotspot3D]:
    return [
        Hotspot3D(
            id="audio-drivers",
            title="3D Tempest Audio Drivers",
            badge="40mm Acoustic",
            position=[-0.62, -0.18, 0.16],
            camera_theta=-0.45,
            camera_phi=1.42,
            camera_radius=3.45,
            telemetry_value="L/R Balanced · Zero Distortion",
            summary="Custom-tuned 3D Audio drivers tested across low-bass and spatial directional frequencies.",
        ),
        Hotspot3D(
            id="dual-mics",
            title="Dual Noise-Cancelling Mics",
            badge="Voice Clarity",
            position=[-0.54, -0.45, 0.35],
            camera_theta=0.25,
            camera_phi=1.48,
            camera_radius=3.4,
            telemetry_value="Crystal Clear · Mute Switch OK",
            summary="Hidden dual-array microphones and sidetone monitor controls tested for clear party chat.",
        ),
        Hotspot3D(
            id="battery-dongle",
            title="Battery & Wireless Dongle",
            badge="2.4GHz Lossless",
            position=[0.6, -0.22, -0.14],
            camera_theta=2.8,
            camera_phi=1.4,
            camera_radius=3.5,
            telemetry_value="12h Battery · USB Adapter Paired",
            summary="Low-latency wireless transceiver pairing and USB-C fast charging verified.",
        ),
        Hotspot3D(
            id="headband-cushions",
            title="Headband & Ear Cushions",
            badge=condition_grade,
            position=[0.0, 0.78, 0.05],
            camera_theta=0.38,
            camera_phi=1.18,
            camera_radius=3.6,
            telemetry_value=f"{condition_grade} · Sanitized Pads",
            summary="Suspended headband strap elasticity and plush memory-foam earcup cushions inspected.",
        ),
    ]


def build_product_3d_showcase(db: Session, product_id: int) -> Product3DShowcaseResponse:
    """Build category-aware 3D showcase metadata, multi-angle photos, and product-specific hotspots."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    profile = db.query(ProductTrustProfile).filter(ProductTrustProfile.product_id == product.id).first()
    condition = profile.condition if profile else "NEW"
    condition_grade = profile.condition_grade if profile else "FACTORY_SEALED"

    cert = None
    if profile and profile.linked_cert_code:
        cert = db.query(GamepadCertificate).filter(GamepadCertificate.cert_code == profile.linked_cert_code).first()

    device = None
    if profile and profile.linked_serial_number:
        device = (
            db.query(ConsoleVaultDevice)
            .filter(ConsoleVaultDevice.serial_number == profile.linked_serial_number)
            .first()
        )

    preset, variant, accent = _resolve_model_preset(product)
    rear_url, angles = _resolve_rear_and_angles(product, preset, variant)

    is_hardware = product.category.lower() in ("consoles", "accessories")
    listing_modes = ["BUY", "TRADE_IN", "RENT"] if is_hardware else ["BUY", "TRADE_IN"]
    seller_hub = (
        "Verified Seller · Cairo Inspection Hub"
        if condition == "VERIFIED_PRE_OWNED"
        else "PlayGrid EG Official Cairo Hub"
    )

    if preset == "game_case":
        hotspots = _build_game_hotspots(product, condition, condition_grade)
        camera_presets = [
            CameraPreset3D(id="hero", label="Hero 3/4", theta=0.42, phi=1.4, radius=3.65),
            CameraPreset3D(id="front", label="Front Cover", theta=0.0, phi=1.5, radius=3.45),
            CameraPreset3D(id="spine", label="Spine & Disc", theta=-0.78, phi=1.38, radius=3.65),
            CameraPreset3D(id="rear", label="Back Sleeve", theta=3.14, phi=1.48, radius=3.55),
        ]
    elif preset in ("ps5_console", "ps4_console"):
        hotspots = _build_console_hotspots(product, condition_grade, device)
        camera_presets = [
            CameraPreset3D(id="hero", label="Hero 3/4", theta=0.45, phi=1.38, radius=3.75),
            CameraPreset3D(id="front", label="Front", theta=0.0, phi=1.5, radius=3.55),
            CameraPreset3D(id="side", label="Side Profile", theta=-0.95, phi=1.38, radius=3.7),
            CameraPreset3D(id="rear", label="Rear I/O Ports", theta=3.14, phi=1.45, radius=3.55),
        ]
    elif preset == "headset":
        hotspots = _build_headset_hotspots(condition_grade)
        camera_presets = [
            CameraPreset3D(id="hero", label="Hero 3/4", theta=0.42, phi=1.38, radius=3.6),
            CameraPreset3D(id="front", label="Front", theta=0.0, phi=1.48, radius=3.45),
            CameraPreset3D(id="side", label="Earcup & Mic", theta=-0.9, phi=1.42, radius=3.55),
            CameraPreset3D(id="rear", label="Rear Band", theta=3.14, phi=1.44, radius=3.55),
        ]
    else:
        hotspots = _build_controller_hotspots(condition_grade, cert, device)
        camera_presets = [
            CameraPreset3D(id="hero", label="Hero 3/4", theta=0.38, phi=1.35, radius=3.55),
            CameraPreset3D(id="front", label="Face & Sticks", theta=0.0, phi=1.22, radius=3.4),
            CameraPreset3D(id="side", label="3D Profile", theta=-0.72, phi=1.32, radius=3.55),
            CameraPreset3D(id="rear", label="Triggers & USB-C", theta=3.14, phi=1.38, radius=3.45),
        ]

    return Product3DShowcaseResponse(
        product_id=product.id,
        product_title=product.title,
        platform=product.platform,
        pegi_rating=product.pegi_rating,
        image_url=product.image_url,
        rear_image_url=rear_url,
        model_preset=preset,
        model_variant=variant,
        accent_hex=accent,
        condition=condition,
        condition_grade=condition_grade,
        seller_hub=seller_hub,
        listing_modes=listing_modes,
        inspection_angles=angles,
        camera_presets=camera_presets,
        hotspots=hotspots,
    )
