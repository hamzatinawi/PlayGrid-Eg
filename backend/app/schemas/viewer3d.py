from pydantic import BaseModel


class Hotspot3D(BaseModel):
    """Interactive 3D inspection hotspot anchored in Three.js model space."""

    id: str
    title: str
    badge: str
    position: list[float]
    camera_theta: float
    camera_phi: float
    camera_radius: float
    telemetry_value: str
    summary: str


class CameraPreset3D(BaseModel):
    """Named spherical camera orbit preset for the 3D viewer."""

    id: str
    label: str
    theta: float
    phi: float
    radius: float


class Product3DShowcaseResponse(BaseModel):
    """Complete 3D showcase metadata, camera presets, and live-backed hotspots."""

    product_id: int
    product_title: str
    model_preset: str  # dualsense | ps5_console | ps4_console | headset | game_case
    accent_hex: str
    condition: str
    condition_grade: str
    camera_presets: list[CameraPreset3D]
    hotspots: list[Hotspot3D]
