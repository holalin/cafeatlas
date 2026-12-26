from typing import List, Optional

from pydantic import BaseModel, Field


class MenuItemSchema(BaseModel):
    name: str = Field(..., max_length=100)
    price: float = Field(..., ge=0)
    unit: str = Field(default="杯", max_length=20)
    origin: Optional[str] = Field(default=None, max_length=80)
    process: Optional[str] = Field(default=None, max_length=50)
    tags: List[str] = Field(default_factory=list)
    flavor_notes: List[str] = Field(default_factory=list)
    is_recommended: bool = False
    is_available: bool = True


class MenuCategorySchema(BaseModel):
    name: str = Field(..., max_length=50)
    items: List[MenuItemSchema] = Field(default_factory=list)


class ParsedMenuSchema(BaseModel):
    """Structured digital menu schema strictly matching Section 6.2."""

    shop_id: Optional[str] = None
    theme: str = Field(default="warm_oak", max_length=32)
    updated_at: Optional[str] = None
    categories: List[MenuCategorySchema] = Field(default_factory=list)


class MenuParseRequest(BaseModel):
    shop_id: Optional[str] = None
    image_urls: List[str] = Field(..., min_length=1)
    theme: str = Field(default="warm_oak", max_length=32)
