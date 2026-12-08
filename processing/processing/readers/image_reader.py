from __future__ import annotations

from typing import Any

from PIL import Image


def read_image(file_path: str) -> tuple[str, str, dict[str, Any]]:
    try:
        img = Image.open(file_path)
        img.load()
    except Exception as exc:  # noqa: BLE001
        raise ValueError(f"Corrupted or unreadable image: {exc}") from exc

    text = _ocr_image(img)
    meta = {"page_count": 1, "source": "image", "size": img.size}
    return "image", text, meta


def _ocr_image(img: Image.Image) -> str:
    try:
        import pytesseract
    except ImportError:
        return ""
    try:
        return pytesseract.image_to_string(img)
    except Exception:  # noqa: BLE001
        return ""