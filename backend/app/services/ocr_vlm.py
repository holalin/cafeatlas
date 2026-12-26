import json
from datetime import date
from typing import List

import httpx

from app.core.config import Settings, get_settings
from app.schemas.menu import MenuCategorySchema, MenuItemSchema, ParsedMenuSchema
from app.services.ocr_base import MenuOCRProvider

MENU_SYSTEM_PROMPT = """你是一位精品咖啡馆菜单数字化助手。请将图片中的咖啡菜单解析为严格符合如下结构的 JSON 对象（不要输出额外说明或 Markdown 代码块）：
{
  "theme": "warm_oak",
  "categories": [
    {
      "name": "单品手冲 Single Origin",
      "items": [
        {
          "name": "埃塞俄比亚 · 耶加雪菲 果丁丁",
          "price": 42.0,
          "unit": "杯",
          "origin": "埃塞俄比亚 耶加雪菲",
          "process": "水洗",
          "tags": ["水洗", "浅烘"],
          "flavor_notes": ["白花", "柑橘", "蜂蜜感"],
          "is_recommended": true
        }
      ]
    }
  ]
}"""


class OpenAICompatibleVLMProvider(MenuOCRProvider):
    """Supports Qwen-VL (DashScope compatible-mode), Gemini OpenAI endpoint, or GPT-4o."""

    def __init__(self, settings: Settings) -> None:
        self.provider = settings.ocr_provider
        self.api_key = settings.ocr_api_key
        self.base_url = settings.ocr_api_base_url.rstrip("/")
        self.model = settings.ocr_model_name

    async def parse_menu_images(self, image_urls: List[str]) -> ParsedMenuSchema:
        if not self.api_key or self.provider.lower() == "mock":
            return _build_demo_parsed_menu()

        content_parts: List[dict] = [
            {"type": "text", "text": "请识别以下咖啡馆菜单照片并输出标准 JSON："}
        ]
        for url in image_urls:
            content_parts.append({"type": "image_url", "image_url": {"url": url}})

        payload = {
            "model": self.model,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": MENU_SYSTEM_PROMPT},
                {"role": "user", "content": content_parts},
            ],
            "temperature": 0.1,
        }

        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(
                f"{self.base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            resp.raise_for_status()
            body = resp.json()

        raw_text = body["choices"][0]["message"]["content"]
        parsed_dict = json.loads(raw_text)
        parsed_dict.setdefault("updated_at", date.today().isoformat())
        return ParsedMenuSchema.model_validate(parsed_dict)


def _build_demo_parsed_menu() -> ParsedMenuSchema:
    return ParsedMenuSchema(
        theme="warm_oak",
        updated_at=date.today().isoformat(),
        categories=[
            MenuCategorySchema(
                name="单品手冲 Single Origin",
                items=[
                    MenuItemSchema(
                        name="埃塞俄比亚 · 耶加雪菲 果丁丁",
                        price=42.0,
                        unit="杯",
                        origin="埃塞俄比亚 耶加雪菲",
                        process="水洗",
                        tags=["水洗", "浅烘"],
                        flavor_notes=["白花", "柑橘", "蜂蜜感"],
                        is_recommended=True,
                    ),
                    MenuItemSchema(
                        name="哥伦比亚 · 粉红波旁 厌氧日晒",
                        price=48.0,
                        unit="杯",
                        origin="哥伦比亚 慧兰",
                        process="厌氧日晒",
                        tags=["厌氧日晒", "中浅烘"],
                        flavor_notes=["水蜜桃", "玫瑰茶", "红莓果酱"],
                        is_recommended=True,
                    ),
                ],
            ),
            MenuCategorySchema(
                name="经典意式 Espresso",
                items=[
                    MenuItemSchema(
                        name="澳白 Flat White",
                        price=34.0,
                        unit="杯",
                        origin="自烘中深拼配",
                        process="日晒/水洗拼配",
                        tags=["浓醇", "丝绒奶泡"],
                        flavor_notes=["烤榛果", "黑巧", "焦糖尾韵"],
                        is_recommended=False,
                    )
                ],
            ),
        ],
    )


def get_ocr_provider() -> MenuOCRProvider:
    settings = get_settings()
    return OpenAICompatibleVLMProvider(settings)
