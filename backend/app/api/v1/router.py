from fastapi import APIRouter

from app.api.v1 import admin, analytics, auth, merchant, shops

api_v1_router = APIRouter()
api_v1_router.include_router(auth.router)
api_v1_router.include_router(shops.router)
api_v1_router.include_router(merchant.router)
api_v1_router.include_router(admin.router)
api_v1_router.include_router(analytics.router)
