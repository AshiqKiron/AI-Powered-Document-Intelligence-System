from __future__ import annotations

import json
import re
from typing import Any


EXTRACTION_SCHEMA = {
    "invoice_number": None,
    "invoice_date": None,
    "supplier_name": None,
    "customer_name": None,
    "subtotal": None,
    "tax": None,
    "total": None,
    "currency": None,
    "line_items": [],
    "confidence": {},
}


def extract_invoice_fields(text: str, meta: dict[str, Any]) -> dict[str, Any]:
    heuristic = _heuristic_extract(text, meta)
    if len((text or "").strip()) < 20:
        return heuristic

    from processing.llm_client import get_chat_client

    client, model = get_chat_client()
    if not client or not model:
        return heuristic

    prompt = _build_prompt(text[:120000])
    system = (
        "Extract invoice fields from document text. "
        "Never invent values. Use null for unknown fields. "
        "Return JSON with keys: invoice_number, invoice_date, supplier_name, "
        "customer_name, subtotal, tax, total, currency, line_items (array of "
        "description, quantity, unit_price, amount), confidence (per-field 0-1)."
    )
    kwargs: dict[str, Any] = {
        "model": model,
        "temperature": 0,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": prompt},
        ],
    }
    # Groq + OpenAI both support JSON mode on current chat models used here.
    kwargs["response_format"] = {"type": "json_object"}
    try:
        response = client.chat.completions.create(**kwargs)
    except Exception:
        kwargs.pop("response_format", None)
        kwargs["messages"][0]["content"] = system + " Respond with valid JSON only."
        response = client.chat.completions.create(**kwargs)
    content = response.choices[0].message.content or "{}"
    try:
        llm = json.loads(content)
    except json.JSONDecodeError:
        return heuristic
    return _merge_extractions(heuristic, llm)


def _build_prompt(text: str) -> str:
    return f"Document text:\n{text}"


def _heuristic_extract(text: str, meta: dict[str, Any]) -> dict[str, Any]:
    result = json.loads(json.dumps(EXTRACTION_SCHEMA))
    if not text:
        return result

    inv = _first_match(
        text,
        [
            r"(?i)invoice\s*#\s*([A-Z0-9\-]+)",
            r"(?i)invoice\s*(?:number|no\.?)\s*:?\s*([A-Z0-9\-]+)",
            r"(?i)invoice\s*:?\s*([A-Z0-9\-]+)",
            r"(?i)inv[\.\s]*([A-Z0-9\-]+)",
        ],
    )
    date = _first_match(
        text,
        [r"(?i)invoice\s*date\s*:?\s*([0-9]{4}[-/][0-9]{2}[-/][0-9]{2})", r"(?i)date\s*:?\s*([0-9]{2}[-/][0-9]{2}[-/][0-9]{4})"],
    )
    subtotal = _first_match(text, [r"(?i)sub\s*-?\s*total\s*:?\s*\$?\s*([0-9,]+\.?[0-9]*)"])
    total = _first_match(
        text,
        [
            r"(?im)^\s*total\s*:?\s*\$?\s*([0-9,]+\.?[0-9]*)",
            r"(?i)grand\s+total\s*:?\s*\$?\s*([0-9,]+\.?[0-9]*)",
        ],
    )
    tax = _first_match(text, [r"(?i)tax\s*:?\s*\$?\s*([0-9,]+\.?[0-9]*)"])
    currency = "USD" if "$" in text else None

    if meta.get("known_invoice_numbers"):
        inv = inv or str(meta["known_invoice_numbers"][0])

    result.update(
        {
            "invoice_number": inv,
            "invoice_date": date,
            "subtotal": _to_float(subtotal),
            "tax": _to_float(tax),
            "total": _to_float(total),
            "currency": currency,
            "confidence": {
                "invoice_number": 0.4 if inv else 0.0,
                "total": 0.35 if total else 0.0,
            },
        }
    )
    return result


def _merge_extractions(base: dict[str, Any], llm: dict[str, Any]) -> dict[str, Any]:
    merged = dict(base)
    for key, value in llm.items():
        if value is None:
            continue
        if key == "line_items" and isinstance(value, list):
            merged["line_items"] = value
        else:
            merged[key] = value
    if "confidence" in llm and isinstance(llm["confidence"], dict):
        merged["confidence"] = {**base.get("confidence", {}), **llm["confidence"]}
    return merged


def _first_match(text: str, patterns: list[str]) -> str | None:
    for pat in patterns:
        m = re.search(pat, text)
        if m:
            return m.group(1).strip()
    return None


def _to_float(value: str | None) -> float | None:
    if not value:
        return None
    try:
        return float(value.replace(",", ""))
    except ValueError:
        return None