import json
from typing import Any, Optional

from redis.asyncio import Redis

from app.core.config import get_settings

_redis_client: Optional[Redis] = None


def get_redis_client() -> Optional[Redis]:
    """Return optional async Redis client when REDIS_URL is configured."""
    global _redis_client
    settings = get_settings()
    if not settings.redis_url:
        return None
    if _redis_client is None:
        _redis_client = Redis.from_url(settings.redis_url, decode_responses=True)
    return _redis_client


async def cache_get_json(key: str) -> Optional[Any]:
    client = get_redis_client()
    if client is None:
        return None
    try:
        raw = await client.get(key)
        return json.loads(raw) if raw else None
    except Exception:
        return None


async def cache_set_json(key: str, value: Any, ttl_seconds: int = 600) -> None:
    client = get_redis_client()
    if client is None:
        return
    try:
        await client.set(key, json.dumps(value, ensure_ascii=False, default=str), ex=ttl_seconds)
    except Exception:
        return


async def cache_delete(key: str) -> None:
    client = get_redis_client()
    if client is None:
        return
    try:
        await client.delete(key)
    except Exception:
        return
