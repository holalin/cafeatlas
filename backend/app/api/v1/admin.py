import secrets
import uuid
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.shops import shop_detail_cache_key
from app.core.cache import cache_delete
from app.core.config import get_settings
from app.core.security import create_access_token, require_admin
from app.db.models import Hotspot, Shop
from app.db.session import get_db
from app.schemas.common import ApiResponse, ok
from app.schemas.menu import MenuParseRequest, ParsedMenuSchema
from app.schemas.shop import (
    HotspotBatchUpdateRequest,
    HotspotOut,
    LoginRequest,
    LoginTokenOut,
    ShopCreateRequest,
    UploadSignOut,
    UploadSignRequest,
)
from app.services.ocr_vlm import get_ocr_provider
from app.services.storage_oss import get_storage_provider

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/auth/login", response_model=ApiResponse[LoginTokenOut])
async def admin_login(body: LoginRequest) -> ApiResponse[LoginTokenOut]:
    """Authenticate admin/merchant and issue stateless JWT token."""
    settings = get_settings()
    valid_user = secrets.compare_digest(body.username, settings.admin_username)
    valid_pass = secrets.compare_digest(body.password, settings.admin_password)
    if not (valid_user and valid_pass):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="账号或密码错误",
        )
    token = create_access_token(subject=body.username, role="admin")
    return ok(
        LoginTokenOut(
            access_token=token,
            token_type="bearer",
            expires_in=settings.jwt_expire_minutes * 60,
        )
    )


@router.post("/upload/sign", response_model=ApiResponse[UploadSignOut])
async def sign_direct_upload(
    body: UploadSignRequest,
    _admin: Dict[str, Any] = Depends(require_admin),
) -> ApiResponse[UploadSignOut]:
    """Issue OSS/COS direct-upload presigned URL (zero media bandwidth through backend)."""
    safe_name = body.filename.replace("\\", "/").split("/")[-1]
    suffix = uuid.uuid4().hex[:10]
    object_key = f"cafeatlas/{body.asset_type}/{suffix}_{safe_name}"

    storage = get_storage_provider()
    signed = await storage.get_signed_url(
        object_key=object_key,
        content_type=body.content_type,
        expires_in=900,
    )
    return ok(UploadSignOut.model_validate(signed))


@router.post("/menu/parse", response_model=ApiResponse[ParsedMenuSchema])
async def parse_menu_from_images(
    body: MenuParseRequest,
    _admin: Dict[str, Any] = Depends(require_admin),
) -> ApiResponse[ParsedMenuSchema]:
    """Invoke MenuOCRProvider thin adapter to convert menu images to structured JSON."""
    ocr = get_ocr_provider()
    parsed = await ocr.parse_menu_images(body.image_urls)
    if body.shop_id:
        parsed.shop_id = body.shop_id
    if body.theme:
        parsed.theme = body.theme
    return ok(parsed)


@router.post("/shops", response_model=ApiResponse[Dict[str, str]])
async def create_shop(
    body: ShopCreateRequest,
    db: AsyncSession = Depends(get_db),
    _admin: Dict[str, Any] = Depends(require_admin),
) -> ApiResponse[Dict[str, str]]:
    """Create a new cafe record with PostGIS POINT(lng, lat) location."""
    shop = Shop(
        name=body.name,
        address=body.address,
        location=func.ST_GeogFromText(f"SRID=4326;POINT({body.lng} {body.lat})"),
        business_hours=body.business_hours,
        tags=body.tags,
        poster_url=body.poster_url,
        splat_url=body.splat_url,
        splat_size_kb=body.splat_size_kb,
        camera_config=body.camera_config.model_dump(),
        menu_theme=body.menu_theme,
        status=1,
    )
    db.add(shop)
    await db.commit()
    await db.refresh(shop)
    return ok({"id": str(shop.id)})


@router.put("/shops/{shop_id}/hotspots", response_model=ApiResponse[List[HotspotOut]])
async def replace_shop_hotspots(
    shop_id: uuid.UUID,
    body: HotspotBatchUpdateRequest,
    db: AsyncSession = Depends(get_db),
    _admin: Dict[str, Any] = Depends(require_admin),
) -> ApiResponse[List[HotspotOut]]:
    """Batch full-replace 3D hotspots from the 1-minute AdminEditor and purge Redis cache."""
    existing = await db.scalar(select(Shop.id).where(Shop.id == shop_id))
    if existing is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="门店不存在")

    await db.execute(delete(Hotspot).where(Hotspot.shop_id == shop_id))

    created: List[Hotspot] = []
    for idx, item in enumerate(body.hotspots):
        hotspot = Hotspot(
            shop_id=shop_id,
            type=item.type,
            title=item.title,
            detail=item.detail,
            pos_x=item.pos_x,
            pos_y=item.pos_y,
            pos_z=item.pos_z,
            cam_pos=item.cam_pos,
            sort_order=item.sort_order if item.sort_order else idx,
        )
        db.add(hotspot)
        created.append(hotspot)

    await db.commit()
    for hotspot in created:
        await db.refresh(hotspot)

    # Actively invalidate hot shop detail cache upon admin edit
    await cache_delete(shop_detail_cache_key(shop_id))

    return ok(
        [
            HotspotOut(
                id=h.id,
                type=h.type,  # type: ignore[arg-type]
                title=h.title,
                detail=h.detail,
                pos_x=h.pos_x,
                pos_y=h.pos_y,
                pos_z=h.pos_z,
                cam_pos=h.cam_pos,
                sort_order=h.sort_order,
            )
            for h in created
        ]
    )
