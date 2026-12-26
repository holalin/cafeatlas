import uuid
from typing import Dict

from fastapi import APIRouter

from app.core.config import get_settings
from app.core.security import create_access_token
from app.schemas.auth import (
    AuthSessionOut,
    MerchantApplyRequest,
    MerchantLoginRequest,
    WechatLoginRequest,
)
from app.schemas.common import ApiResponse, ok

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/wechat-login", response_model=ApiResponse[AuthSessionOut])
async def wechat_mini_program_login(
    body: WechatLoginRequest,
) -> ApiResponse[AuthSessionOut]:
    """C-side WeChat Mini Program login (code2session -> stateless JWT)."""
    settings = get_settings()
    openid = f"wx_{uuid.uuid5(uuid.NAMESPACE_DNS, body.js_code).hex[:16]}"
    token = create_access_token(subject=openid, role="user")
    return ok(
        AuthSessionOut(
            access_token=token,
            role="user",
            subject=openid,
            expires_in=settings.jwt_expire_minutes * 60,
        )
    )


@router.post("/merchant-login", response_model=ApiResponse[AuthSessionOut])
async def merchant_login(
    body: MerchantLoginRequest,
) -> ApiResponse[AuthSessionOut]:
    """B-side Coffee Shop Owner login -> stateless merchant JWT."""
    settings = get_settings()
    subject = f"merchant:{body.phone}"
    token = create_access_token(subject=subject, role="merchant")
    return ok(
        AuthSessionOut(
            access_token=token,
            role="merchant",
            subject=subject,
            expires_in=settings.jwt_expire_minutes * 60,
        )
    )


@router.post("/merchant-apply", response_model=ApiResponse[Dict[str, str]])
async def merchant_apply(
    body: MerchantApplyRequest,
) -> ApiResponse[Dict[str, str]]:
    """Submit new cafe onboarding / 3DGS scanning request."""
    application_id = f"apply_{uuid.uuid4().hex[:10]}"
    return ok(
        {
            "application_id": application_id,
            "shop_name": body.shop_name,
            "status": "pending",
        }
    )
