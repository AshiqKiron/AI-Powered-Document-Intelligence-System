from __future__ import annotations

from typing import Any

import fitz  # PyMuPDF


def read_pdf(file_path: str) -> tuple[str, str, dict[str, Any]]:
    try:
        doc = fitz.open(file_path)
    except Exception as exc:  # noqa: BLE001
        raise ValueError(f"Corrupted or unreadable PDF: {exc}") from exc

    text_parts: list[str] = []
    ocr_pages = 0
    try:
        for page in doc:
            page_text = page.get_text("text").strip()
            if len(page_text) < 40:
                page_text = _ocr_page(page)
                if page_text:
                    ocr_pages += 1
            text_parts.append(page_text)
    finally:
        doc.close()

    full_text = "\n\n".join(text_parts).strip()
    meta = {
        "page_count": len(text_parts),
        "ocr_pages": ocr_pages,
        "source": "pdf",
    }
    return "pdf", full_text, meta


def _ocr_page(page: fitz.Page) -> str:
    try:
        import pytesseract
        from PIL import Image
    except ImportError:
        return ""
    try:
        pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        return pytesseract.image_to_string(img)
    except Exception:  # noqa: BLE001
        return ""