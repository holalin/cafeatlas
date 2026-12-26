from typing import List, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.menu import ParsedMenuSchema

HotspotType = Literal["outlet", "menu", "seat", "equipment"]


class CameraPresetSchema(BaseModel):
    id: str
    label: str
    pos: List[float] = Field(..., min_length=3, max_length=3)
    target: List[float] = Field(..., min_length=3, max_length=3)


class CameraConfigSchema(BaseModel):
    initialPos: List[float] = Field(..., min_length=3, max_length=3)
    target: List[float] = Field(..., min_length=3, max_length=3)
    maxDistance: float = Field(default=8.5, gt=0)
    minDistance: float = Field(default=1.2, gt=0)
    minPolarAngle: float = Field(default=0.45)
    maxPolarAngle: float = Field(default=1.52)
    presets: List[CameraPresetSchema] = Field(default_factory=list)


class HotspotInput(BaseModel):
    type: HotspotType
    title: str = Field(..., max_length=64)
    detail: Optional[str] = None
    pos_x: float
    pos_y: float
    pos_z: float
    cam_pos: Optional[List[float]] = Field(default=None, min_length=3, max_length=3)
    sort_order: int = 0


class HotspotOut(HotspotInput):
    id: UUID


class HotspotBatchUpdateRequest(BaseModel):
    hotspots: List[HotspotInput]


class ShopCardOut(BaseModel):
    id: UUID
    name: str
    address: str
    lat: float
    lng: float
    distance_m: Optional[float] = None
    business_hours: Optional[str] = None
    tags: List[str] = Field(default_factory=list)
    poster_url: str
    splat_size_kb: int = 0
    menu_theme: str = "warm_oak"


class ShopDetailOut(ShopCardOut):
    splat_url: str
    camera_config: CameraConfigSchema
    hotspots: List[HotspotOut] = Field(default_factory=list)
    menu: ParsedMenuSchema


class ShopCreateRequest(BaseModel):
    name: str = Field(..., max_length=100)
    address: str = Field(..., max_length=255)
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)
    business_hours: Optional[str] = Field(default="08:30 - 20:00", max_length=100)
    tags: List[str] = Field(default_factory=list)
    poster_url: str
    splat_url: str
    splat_size_kb: int = Field(default=0, ge=0)
    camera_config: CameraConfigSchema
    menu_theme: str = Field(default="warm_oak", max_length=32)


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginTokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class UploadSignRequest(BaseModel):
    filename: str = Field(..., max_length=200)
    content_type: str = Field(default="application/octet-stream", max_length=100)
    asset_type: Literal["splat", "poster", "menu"] = "splat"


class UploadSignOut(BaseModel):
    provider: str
    upload_url: str
    object_key: str
    public_url: str
    headers: dict
    expires_in: int = 900
