import logging

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import AnalyticsEvent
from app.db.session import get_db
from app.schemas.analytics import AnalyticsEventAck, AnalyticsEventIn
from app.schemas.common import ApiResponse, ok

logger = logging.getLogger("cafeatlas.analytics")
router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.post("/event", response_model=ApiResponse[AnalyticsEventAck])
async def report_analytics_event(
    body: AnalyticsEventIn,
    db: AsyncSession = Depends(get_db),
) -> ApiResponse[AnalyticsEventAck]:
    """Lightweight event ingestion for 3D load latency, dwell time, hotspot & nav clicks."""
    try:
        record = AnalyticsEvent(
            event_name=body.event_name,
            shop_id=body.shop_id,
            session_id=body.session_id,
            payload=body.payload,
        )
        db.add(record)
        await db.commit()
    except Exception as exc:
        await db.rollback()
        logger.warning("Analytics DB persistence skipped: %s", exc)

    return ok(AnalyticsEventAck(accepted=True, event_name=body.event_name))
