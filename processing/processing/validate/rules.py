from __future__ import annotations

from decimal import Decimal, InvalidOperation
from typing import Any


def validate_extraction(extraction: dict[str, Any], known_invoice_numbers: list[str]) -> list[dict[str, Any]]:
    issues: list[dict[str, Any]] = []
    required = [
        "invoice_number",
        "invoice_date",
        "supplier_name",
        "total",
    ]
    for field in required:
        if not extraction.get(field):
            issues.append(
                {
                    "code": "MISSING_FIELD",
                    "message": f"Missing required field: {field}",
                    "severity": "WARNING",
                    "field_path": field,
                }
            )

    subtotal = _dec(extraction.get("subtotal"))
    tax = _dec(extraction.get("tax"))
    total = _dec(extraction.get("total"))
    line_items = extraction.get("line_items") or []

    if subtotal is not None and tax is not None and total is not None:
        expected = subtotal + tax
        if abs(expected - total) > Decimal("0.05"):
            issues.append(
                {
                    "code": "TOTAL_MISMATCH",
                    "message": f"subtotal ({subtotal}) + tax ({tax}) != total ({total})",
                    "severity": "ERROR",
                    "field_path": "total",
                }
            )

    line_sum = Decimal("0")
    for idx, item in enumerate(line_items):
        amount = _dec(item.get("amount"))
        qty = _dec(item.get("quantity"))
        unit = _dec(item.get("unit_price"))
        if amount is not None:
            line_sum += amount
        if qty is not None and unit is not None and amount is not None:
            if abs(qty * unit - amount) > Decimal("0.05"):
                issues.append(
                    {
                        "code": "LINE_ITEM_MATH",
                        "message": f"Line {idx + 1}: quantity * unit_price != amount",
                        "severity": "WARNING",
                        "field_path": f"line_items[{idx}]",
                    }
                )

    if subtotal is not None and line_items and line_sum > 0:
        if abs(line_sum - subtotal) > Decimal("0.10"):
            issues.append(
                {
                    "code": "SUBTOTAL_LINE_ITEMS",
                    "message": f"Sum of line items ({line_sum}) does not match subtotal ({subtotal})",
                    "severity": "WARNING",
                    "field_path": "subtotal",
                }
            )

    inv = extraction.get("invoice_number")
    if inv and known_invoice_numbers:
        dupes = [n for n in known_invoice_numbers if str(n) == str(inv)]
        if len(dupes) > 1:
            issues.append(
                {
                    "code": "DUPLICATE_INVOICE_NUMBER",
                    "message": f"Invoice number {inv} appears multiple times in source data",
                    "severity": "ERROR",
                    "field_path": "invoice_number",
                }
            )

    for field in ("subtotal", "tax", "total"):
        val = extraction.get(field)
        if val is not None:
            try:
                if float(val) < 0:
                    issues.append(
                        {
                            "code": "NEGATIVE_AMOUNT",
                            "message": f"{field} cannot be negative",
                            "severity": "ERROR",
                            "field_path": field,
                        }
                    )
            except (TypeError, ValueError):
                issues.append(
                    {
                        "code": "INVALID_NUMBER",
                        "message": f"{field} is not a valid number",
                        "severity": "ERROR",
                        "field_path": field,
                    }
                )

    confidence = extraction.get("confidence") or {}
    for fname, score in confidence.items():
        if isinstance(score, (int, float)) and score < 0.5 and extraction.get(fname):
            issues.append(
                {
                    "code": "LOW_CONFIDENCE",
                    "message": f"Low confidence for {fname} ({score})",
                    "severity": "INFO",
                    "field_path": fname,
                }
            )

    return issues


def _dec(value: Any) -> Decimal | None:
    if value is None or value == "":
        return None
    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError):
        return None