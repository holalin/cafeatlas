from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Unified environment configuration loaded from .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "CafeAtlas API"
    app_env: str = "development"
    app_debug: bool = True
    api_v1_prefix: str = "/api/v1"
    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "capacitor://localhost,http://localhost"
    )

    # Stateless JWT authentication
    jwt_secret_key: str = "cafeatlas-dev-change-this-secret-key-2026"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 1440
    admin_username: str = "admin"
    admin_password: str = "cafeatlas_admin"

    # Database & optional Redis cache
    database_url: str = (
        "postgresql+asyncpg://cafeatlas:cafeatlas_pass@localhost:5432/cafeatlas"
    )
    redis_url: str = ""
    shop_detail_cache_ttl: int = 600

    # Object Storage Adapter (aliyun_oss | tencent_cos | mock)
    storage_provider: str = "aliyun_oss"
    oss_access_key_id: str = ""
    oss_access_key_secret: str = ""
    oss_bucket: str = "cafeatlas-assets"
    oss_endpoint: str = "oss-cn-shanghai.aliyuncs.com"
    oss_cdn_base_url: str = "https://cdn.cafeatlas.example.com"

    # AI Menu OCR Adapter (qwen_vl | gemini | openai | mock)
    ocr_provider: str = "qwen_vl"
    ocr_api_key: str = ""
    ocr_api_base_url: str = "https://dashscope.aliyuncs.com/compatible-mode/v1"
    ocr_model_name: str = "qwen-vl-max"

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [item.strip() for item in self.cors_origins.split(",") if item.strip()]
        return origins or ["*"]


@lru_cache()
def get_settings() -> Settings:
    return Settings()
