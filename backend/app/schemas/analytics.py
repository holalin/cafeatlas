from typing import Any, Dict, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field

AnalyticsEventName = Literal[
    "splat_loaded",
    "stay_duration",
    "hotspot_click",
    "nav_click",
    "menu_open",
    "share_card_generate",
]


class AnalyticsEventIn(BaseModel):
    event_name: AnalyticsEventName
    shop_id: Optional[UUID] = None
    session_id: Optional[str] = Field(default=None, max_length=64)
    payload: Dict[str, Any] = Field(default_factory=dict)


class AnalyticsEventAck(BaseModel):
    accepted: bool = True
    event_name: str
