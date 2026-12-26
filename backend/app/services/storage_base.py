from abc import ABC, abstractmethod
from typing import Any, Dict


class ObjectStorageProvider(ABC):
    """Abstract interface for OSS/COS so business code never couples to vendor SDKs."""

    @abstractmethod
    async def upload(self, object_key: str, data: bytes, content_type: str) -> str:
        """Upload raw bytes and return the immutable CDN public URL."""
        pass

    @abstractmethod
    async def get_signed_url(
        self,
        object_key: str,
        content_type: str = "application/octet-stream",
        expires_in: int = 900,
    ) -> Dict[str, Any]:
        """Generate a direct-upload presigned URL payload for client-side upload."""
        pass
