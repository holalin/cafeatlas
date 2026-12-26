from collections import defaultdict
from typing import Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.cache import cache_get_json, cache_set_json
from app.core.config import get_settings
from app.db.models import Shop
from app.db.session import get_db
from app.schemas.common import ApiResponse, ok
from app.schemas.menu import MenuCategorySchema, MenuItemSchema, ParsedMenuSchema
from app.schemas.shop import CameraConfigSchema, HotspotOut, ShopCardOut, ShopDetailOut

router = APIRouter(prefix="/shops", tags=["shops"])


def shop_detail_cache_key(shop_id: UUID) -> str:
    return f"cafeatlas:shop:detail:{shop_id}"


@router.get("/nearby", response_model=ApiResponse[List[ShopCardOut]])
async def get_nearby_shops(
    lat: float = Query(31.2175, ge=-90, le=90, description="用户当前纬度"),
    lng: float = Query(121.4510, ge=-180, le=180, description="用户当前经度"),
    radius: float = Query(5000.0, gt=0, le=50000, description="检索半径（米）"),
    tag: Optional[str] = Query(None, description="可选标签筛选，如：有插座、安静办公"),
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[List[ShopCardOut]]:
    """LBS nearby cafe search powered by PostGIS ST_DWithin & ST_Distance."""
    user_point = func.ST_SetSRID(func.ST_MakePoint(lng, lat), 4326)
    distance_expr = func.ST_Distance(Shop.location, user_point).label("distance_m")
    lat_expr = func.ST_Y(func.ST_GeomFromWKB(func.ST_AsBinary(Shop.location))).label("lat")
    lng_expr = func.ST_X(func.ST_GeomFromWKB(func.ST_AsBinary(Shop.location))).label("lng")

    stmt = (
        select(Shop, distance_expr, lat_expr, lng_expr)
        .where(Shop.status == 1)
        .where(func.ST_DWithin(Shop.location, user_point, radius))
        .order_by(distance_expr.asc())
    )

    if tag:
        stmt = stmt.where(Shop.tags.contains([tag]))

    result = await db.execute(stmt)
    cards: List[ShopCardOut] = []
    for shop, dist_m, shop_lat, shop_lng in result.all():
        cards.append(
            ShopCardOut(
                id=shop.id,
                name=shop.name,
                address=shop.address,
                lat=float(shop_lat),
                lng=float(shop_lng),
                distance_m=round(float(dist_m), 1) if dist_m is not None else None,
                business_hours=shop.business_hours,
                tags=shop.tags or [],
                poster_url=shop.poster_url,
                splat_size_kb=shop.splat_size_kb,
                menu_theme=shop.menu_theme,
            )
        )
    return ok(cards)


@router.get("/{shop_id}", response_model=ApiResponse[ShopDetailOut])
async def get_shop_detail(
    shop_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[ShopDetailOut]:
    """Return full shop metadata, splat_url, camera_config, hotspots, and structured menu."""
    settings = get_settings()
    cache_key = shop_detail_cache_key(shop_id)
    cached = await cache_get_json(cache_key)
    if cached is not None:
        return ok(ShopDetailOut.model_validate(cached))

    lat_expr = func.ST_Y(func.ST_GeomFromWKB(func.ST_AsBinary(Shop.location))).label("lat")
    lng_expr = func.ST_X(func.ST_GeomFromWKB(func.ST_AsBinary(Shop.location))).label("lng")

    stmt = (
        select(Shop, lat_expr, lng_expr)
        .options(selectinload(Shop.hotspots), selectinload(Shop.menu_items))
        .where(Shop.id == shop_id)
    )
    row = (await db.execute(stmt)).first()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="门店不存在")

    shop, shop_lat, shop_lng = row

    grouped: Dict[str, List[MenuItemSchema]] = defaultdict(list)
    for item in shop.menu_items:
        meta = item.meta_json or {}
        grouped[item.category].append(
            MenuItemSchema(
                name=item.name,
                price=float(item.price),
                unit=str(meta.get("unit", "杯")),
                origin=meta.get("origin"),
                process=meta.get("process"),
                tags=list(meta.get("tags", [])),
                flavor_notes=list(meta.get("flavor_notes", [])),
                is_recommended=bool(meta.get("is_recommended", False)),
                is_available=item.is_available,
            )
        )

    parsed_menu = ParsedMenuSchema(
        shop_id=str(shop.id),
        theme=shop.menu_theme,
        updated_at=shop.updated_at.date().isoformat() if shop.updated_at else None,
        categories=[
            MenuCategorySchema(name=cat_name, items=items)
            for cat_name, items in grouped.items()
        ],
    )

    detail = ShopDetailOut(
        id=shop.id,
        name=shop.name,
        address=shop.address,
        lat=float(shop_lat),
        lng=float(shop_lng),
        business_hours=shop.business_hours,
        tags=shop.tags or [],
        poster_url=shop.poster_url,
        splat_size_kb=shop.splat_size_kb,
        menu_theme=shop.menu_theme,
        splat_url=shop.splat_url,
        camera_config=CameraConfigSchema.model_validate(shop.camera_config),
        hotspots=[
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
            for h in shop.hotspots
        ],
        menu=parsed_menu,
    )

    await cache_set_json(
        cache_key,
        detail.model_dump(mode="json"),
        ttl_seconds=settings.shop_detail_cache_ttl,
    )
    return ok(detail)
