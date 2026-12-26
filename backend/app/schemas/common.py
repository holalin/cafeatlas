from typing import Generic, Optional, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """Unified RESTful JSON envelope: { code: 0, message: 'ok', data: ... }."""

    code: int = 0
    message: str = "ok"
    data: Optional[T] = None


def ok(data: T, message: str = "ok") -> ApiResponse[T]:
    return ApiResponse(code=0, message=message, data=data)
