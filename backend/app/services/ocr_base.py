from abc import ABC, abstractmethod
from typing import List

from app.schemas.menu import ParsedMenuSchema


class MenuOCRProvider(ABC):
    """Abstract base class for AI Menu OCR adapters (Qwen-VL / Gemini / GPT-4o)."""

    @abstractmethod
    async def parse_menu_images(self, image_urls: List[str]) -> ParsedMenuSchema:
        """Accept menu/chalkboard image URLs and return strictly validated menu JSON."""
        pass
