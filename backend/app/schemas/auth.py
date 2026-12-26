from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field

CrowdLevel = Literal["spacious", "moderate", "busy", "closed"]


class WechatLoginRequest(BaseModel):
    js_code: str = Field(..., description="微信小程序 wx.login() 返回的临时 code")
    nickname: Optional[str] = Field(default="微信咖啡客", max_length=40)
    phone_code: Optional[str] = Field(default=None, description="微信手机号快速验证 code")


class MerchantLoginRequest(BaseModel):
    phone: str = Field(..., max_length=32)
    password: str = Field(..., min_length=4, max_length=64)
    shop_id: Optional[UUID] = None


class MerchantApplyRequest(BaseModel):
    shop_name: str = Field(..., max_length=100)
    address: str = Field(..., max_length=255)
    contact_name: str = Field(..., max_length=40)
    phone: str = Field(..., max_length=32)
    need_3d_scan: bool = True


class AuthSessionOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: Literal["user", "merchant", "admin"]
    subject: str
    expires_in: int


class MerchantCrowdUpdateRequest(BaseModel):
    crowd_level: CrowdLevel


class VoucherRedeemRequest(BaseModel):
    code: str = Field(..., min_length=4, max_length=24)
    shop_id: UUID
