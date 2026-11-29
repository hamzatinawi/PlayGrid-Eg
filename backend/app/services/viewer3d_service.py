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
        angles.append(
            InspectionAngle3D(
                id="front",
                label="Front / Hero View",
                image_url=front_url,
                caption="Full exterior hardware condition & authentic chassis alignment.",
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


def build_product_3d_showcase(db: Session, product_id: int) -> Product3DShowcaseResponse:
    """Build photorealistic 3D depth-relief showcase metadata, multi-angle photos, and hotspots."""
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

    trigger_val = (
        f"L2 {cert.l2_max_pressure:.0f}% · R2 {cert.r2_max_pressure:.0f}% Peak"
        if cert
        else "Dual-Stage Haptic Resistance"
    )
    drift_val = (
        f"L {cert.left_drift_pct:.1f}% · R {cert.right_drift_pct:.1f}% (Grade {cert.health_grade})"
        if cert
        else "< 1.5% Factory Deadzone Tolerance"
    )
    thermal_val = (
        "Vault Maintenance Verified · Liquid Metal Nominal"
        if device and device.status == "CLEAN"
        else "Dual-Intake Chamber · Whisper Cooling"
    )
    chassis_val = (
        f"{condition_grade} · Vault {device.status}"
        if device
        else f"{condition_grade} · PlayGrid Retail QC"
    )

    if preset in ("ps5_console", "ps4_console"):
        positions = {
            "triggers": [0.72, 0.25, 0.25],
            "sticks": [-0.65, -0.15, 0.25],
            "thermal": [0.0, 0.65, -0.25],
            "chassis": [0.68, -0.68, 0.25],
        }
    elif preset == "game_case":
        positions = {
            "triggers": [0.58, 0.52, 0.22],
            "sticks": [-0.52, 0.15, 0.22],
            "thermal": [0.72, -0.1, -0.22],
            "chassis": [0.0, -0.72, 0.22],
        }
    else:
        positions = {
            "triggers": [-0.68, 0.45, -0.24],
            "sticks": [-0.32, 0.05, 0.26],
            "thermal": [0.0, 0.52, -0.24],
            "chassis": [0.78, -0.45, 0.24],
        }

    hotspots = [
        Hotspot3D(
            id="adaptive-triggers",
            title="Adaptive Triggers",
            badge="L2/R2 & Ports",
            position=positions["triggers"],
            camera_theta=3.14,
            camera_phi=1.42,
            camera_radius=3.55,
            telemetry_value=trigger_val,
            summary="Full trigger actuator resistance / rear HDMI 2.1, USB & power port physical inspection passed.",
        ),
        Hotspot3D(
            id="hall-effect-sticks",
            title="Hall-Effect Stick Telemetry",
            badge="Zero-Drift Lab",
            position=positions["sticks"],
            camera_theta=-0.28,
            camera_phi=1.45,
            camera_radius=3.35,
            telemetry_value=drift_val,
            summary="Euclidean radial stick centering & 250Hz polling verified via PlayGrid Web Gamepad Diagnostics Lab.",
        ),
        Hotspot3D(
            id="thermal-cooling",
            title="Thermal Cooling",
            badge="Airflow & Temps",
            position=positions["thermal"],
            camera_theta=2.85,
            camera_phi=1.28,
            camera_radius=3.65,
            telemetry_value=thermal_val,
            summary="Internal thermal transfer, dust-free heatsink fins, and sustained 4K/120Hz load stability verified.",
        ),
        Hotspot3D(
            id="chassis-grade",
            title="Chassis Grade",
            badge=condition_grade,
            position=positions["chassis"],
            camera_theta=0.45,
            camera_phi=1.48,
            camera_radius=3.6,
            telemetry_value=chassis_val,
            summary="Cosmetic shell, port integrity, and cryptographic SHA-256 Serial Vault ownership provenance.",
        ),
    ]

    camera_presets = [
        CameraPreset3D(id="hero", label="Hero 3/4", theta=0.38, phi=1.44, radius=3.75),
        CameraPreset3D(id="front", label="Front", theta=0.0, phi=1.52, radius=3.5),
        CameraPreset3D(id="side", label="3D Angle", theta=-0.58, phi=1.35, radius=3.75),
        CameraPreset3D(id="rear", label="Rear / Ports", theta=3.14, phi=1.46, radius=3.55),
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
