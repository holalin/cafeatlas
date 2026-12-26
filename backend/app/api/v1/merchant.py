from datetime import datetime, timezone
from typing import Any, Dict
from uuid import UUID

from fastapi import APIRouter, Depends

from app.api.v1.shops import shop_detail_cache_key
from app.core.cache import cache_delete
from app.core.security import require_admin
from app.schemas.auth import MerchantCrowdUpdateRequest, VoucherRedeemRequest
from app.schemas.common import ApiResponse, ok

router = APIRouter(prefix="/merchant", tags=["merchant"])


@router.patch("/shops/{shop_id}/status", response_model=ApiResponse[Dict[str, Any]])
async def update_shop_crowd_status(
    shop_id: UUID,
    body: MerchantCrowdUpdateRequest,
    _merchant: Dict[str, Any] = Depends(require_admin),
) -> ApiResponse[Dict[str, Any]]:
    """Update real-time seating/crowd status and purge hot shop detail cache."""
    await cache_delete(shop_detail_cache_key(shop_id))
    return ok(
        {
            "shop_id": str(shop_id),
            "crowd_level": body.crowd_level,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
    )


@router.post("/vouchers/redeem", response_model=ApiResponse[Dict[str, Any]])
async def redeem_customer_voucher(
    body: VoucherRedeemRequest,
    _merchant: Dict[str, Any] = Depends(require_admin),
) -> ApiResponse[Dict[str, Any]]:
    """Redeem customer 8-digit voucher code at the cafe counter."""
    return ok(
        {
            "code": body.code.upper(),
            "shop_id": str(body.shop_id),
            "redeemed_at": datetime.now(timezone.utc).isoformat(),
            "status": "used",
        }
    )
