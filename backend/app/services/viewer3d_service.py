from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.commerce import Product
from app.models.gamepad import GamepadCertificate
from app.models.storefront import ProductTrustProfile
from app.models.vault import ConsoleVaultDevice
from app.schemas.viewer3d import CameraPreset3D, Hotspot3D, Product3DShowcaseResponse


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


def build_product_3d_showcase(db: Session, product_id: int) -> Product3DShowcaseResponse:
    """Build procedural Three.js model preset, texture metadata, camera angles, and 4 hardware hotspots."""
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
            "triggers": [0.75, 0.35, 0.55],
            "sticks": [-0.75, 0.2, 0.65],
            "thermal": [0.0, 1.15, -0.35],
            "chassis": [0.65, -0.75, 0.65],
        }
    elif preset == "game_case":
        positions = {
            "triggers": [0.58, 0.52, 0.18],
            "sticks": [-0.52, 0.15, 0.18],
            "thermal": [0.72, -0.1, -0.15],
            "chassis": [0.0, -0.75, 0.18],
        }
    else:
        positions = {
            "triggers": [-0.85, 0.52, -0.58],
            "sticks": [-0.46, 0.36, 0.36],
            "thermal": [0.0, 0.05, -0.5],
            "chassis": [1.05, -0.42, 0.42],
        }

    hotspots = [
        Hotspot3D(
            id="adaptive-triggers",
            title="Adaptive Triggers",
            badge="L2 / R2 Haptics",
            position=positions["triggers"],
            camera_theta=2.65,
            camera_phi=1.08,
            camera_radius=3.9,
            telemetry_value=trigger_val,
            summary="Dynamic force-feedback trigger actuators and full 0-100% analog travel validated on test bench.",
        ),
        Hotspot3D(
            id="hall-effect-sticks",
            title="Hall-Effect Stick Telemetry",
            badge="Zero-Drift Lab",
            position=positions["sticks"],
            camera_theta=-0.45,
            camera_phi=1.02,
            camera_radius=3.6,
            telemetry_value=drift_val,
            summary="Euclidean radial stick centering & 250Hz polling verified via PlayGrid Web Gamepad Diagnostics Lab.",
        ),
        Hotspot3D(
            id="thermal-cooling",
            title="Thermal Cooling",
            badge="Airflow & Temps",
            position=positions["thermal"],
            camera_theta=3.14,
            camera_phi=0.88,
            camera_radius=4.2,
            telemetry_value=thermal_val,
            summary="Internal thermal transfer, dust-free heatsink fins, and sustained 4K/120Hz load stability verified.",
        ),
        Hotspot3D(
            id="chassis-grade",
            title="Chassis Grade",
            badge=condition_grade,
            position=positions["chassis"],
            camera_theta=0.72,
            camera_phi=1.18,
            camera_radius=4.1,
            telemetry_value=chassis_val,
            summary="Cosmetic shell, port integrity, and cryptographic SHA-256 Serial Vault ownership provenance.",
        ),
    ]

    camera_presets = [
        CameraPreset3D(id="hero", label="Hero 3/4", theta=0.58, phi=1.12, radius=4.2),
        CameraPreset3D(id="front", label="Front", theta=0.0, phi=1.32, radius=3.9),
        CameraPreset3D(id="top", label="Top", theta=0.0, phi=0.48, radius=4.3),
        CameraPreset3D(id="rear", label="Rear / Triggers", theta=3.14, phi=1.1, radius=4.0),
    ]

    return Product3DShowcaseResponse(
        product_id=product.id,
        product_title=product.title,
        platform=product.platform,
        pegi_rating=product.pegi_rating,
        image_url=product.image_url,
        model_preset=preset,
        model_variant=variant,
        accent_hex=accent,
        condition=condition,
        condition_grade=condition_grade,
        camera_presets=camera_presets,
        hotspots=hotspots,
    )
