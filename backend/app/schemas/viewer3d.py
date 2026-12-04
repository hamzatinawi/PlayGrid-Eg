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


class InspectionAngle3D(BaseModel):
    """Real multi-angle studio photograph for front, rear ports, and inspection views."""

    id: str
    label: str
    image_url: str
    caption: str


class Product3DShowcaseResponse(BaseModel):
    """Complete 3D showcase metadata, real multi-angle photos, camera presets, and hotspots."""

    product_id: int
    product_title: str
    platform: str
    pegi_rating: str
    image_url: str
    rear_image_url: str = ""
    model_preset: str  # dualsense | ps5_console | ps4_console | headset | game_case
    model_variant: str = "standard"
    accent_hex: str
    condition: str
    condition_grade: str
    seller_hub: str = "PlayGrid EG Official Cairo Hub"
    listing_modes: list[str] = ["BUY", "TRADE_IN", "RENT"]
    inspection_angles: list[InspectionAngle3D] = []
    camera_presets: list[CameraPreset3D]
    hotspots: list[Hotspot3D]
