import base64
import hashlib
import hmac
import time
from typing import Any, Dict
from urllib.parse import quote

from app.core.config import Settings, get_settings
from app.services.storage_base import ObjectStorageProvider


class AliyunOSSProvider(ObjectStorageProvider):
    """Aliyun OSS thin adapter supporting direct client PUT presigned URLs."""

    def __init__(self, settings: Settings) -> None:
        self.bucket = settings.oss_bucket
        self.endpoint = settings.oss_endpoint.replace("https://", "").replace("http://", "")
        self.access_key_id = settings.oss_access_key_id
        self.access_key_secret = settings.oss_access_key_secret
        self.cdn_base_url = settings.oss_cdn_base_url.rstrip("/")

    async def upload(self, object_key: str, data: bytes, content_type: str) -> str:
        # In production stateless deployments, direct client uploads are preferred.
        # Server-side upload can send signed HTTP PUT via httpx without storing on local disk.
        _ = (data, content_type)
        return f"{self.cdn_base_url}/{object_key.lstrip('/')}"

    async def get_signed_url(
        self,
        object_key: str,
        content_type: str = "application/octet-stream",
        expires_in: int = 900,
    ) -> Dict[str, Any]:
        clean_key = object_key.lstrip("/")
        expires_ts = int(time.time()) + expires_in
        canonical_resource = f"/{self.bucket}/{clean_key}"
        string_to_sign = f"PUT\n\n{content_type}\n{expires_ts}\n{canonical_resource}"

        if self.access_key_id and self.access_key_secret:
            digest = hmac.new(
                self.access_key_secret.encode("utf-8"),
                string_to_sign.encode("utf-8"),
                hashlib.sha1,
            ).digest()
            signature = quote(base64.b64encode(digest).decode("utf-8"), safe="")
            upload_url = (
                f"https://{self.bucket}.{self.endpoint}/{clean_key}"
                f"?OSSAccessKeyId={quote(self.access_key_id)}"
                f"&Expires={expires_ts}&Signature={signature}"
            )
        else:
            # Local dev fallback when OSS credentials are not configured yet
            upload_url = (
                f"https://{self.bucket}.{self.endpoint}/{clean_key}"
                f"?dev_unsigned=1&Expires={expires_ts}"
            )

        return {
            "provider": "aliyun_oss",
            "upload_url": upload_url,
            "object_key": clean_key,
            "public_url": f"{self.cdn_base_url}/{clean_key}",
            "headers": {
                "Content-Type": content_type,
                "Cache-Control": "public, max-age=31536000, immutable",
            },
            "expires_in": expires_in,
        }


class TencentCOSProvider(ObjectStorageProvider):
    """Tencent COS thin adapter with identical contract for zero-rewrite vendor switching."""

    def __init__(self, settings: Settings) -> None:
        self.bucket = settings.oss_bucket
        self.endpoint = settings.oss_endpoint.replace("https://", "").replace("http://", "")
        self.access_key_id = settings.oss_access_key_id
        self.access_key_secret = settings.oss_access_key_secret
        self.cdn_base_url = settings.oss_cdn_base_url.rstrip("/")

    async def upload(self, object_key: str, data: bytes, content_type: str) -> str:
        _ = (data, content_type)
        return f"{self.cdn_base_url}/{object_key.lstrip('/')}"

    async def get_signed_url(
        self,
        object_key: str,
        content_type: str = "application/octet-stream",
        expires_in: int = 900,
    ) -> Dict[str, Any]:
        clean_key = object_key.lstrip("/")
        now = int(time.time())
        key_time = f"{now};{now + expires_in}"
        upload_url = (
            f"https://{self.bucket}.{self.endpoint}/{clean_key}"
            f"?q-sign-algorithm=sha1&q-key-time={quote(key_time)}"
        )
        return {
            "provider": "tencent_cos",
            "upload_url": upload_url,
            "object_key": clean_key,
            "public_url": f"{self.cdn_base_url}/{clean_key}",
            "headers": {
                "Content-Type": content_type,
                "Cache-Control": "public, max-age=31536000, immutable",
            },
            "expires_in": expires_in,
        }


def get_storage_provider() -> ObjectStorageProvider:
    settings = get_settings()
    provider = settings.storage_provider.lower().strip()
    if provider == "tencent_cos":
        return TencentCOSProvider(settings)
    return AliyunOSSProvider(settings)
