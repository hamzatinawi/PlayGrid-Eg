from datetime import datetime
from pydantic import BaseModel, ConfigDict


class ProductResponse(BaseModel):
    id: int
    title: str
    slug: str
    category: str
    platform: str
    genres_tags: str
    description: str
    price_egp: float
    stock_qty: int
    pegi_rating: str
    image_url: str
    is_featured: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
