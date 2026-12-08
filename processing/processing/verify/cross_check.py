from __future__ import annotations

import re
from decimal import Decimal
from typing import Any


def compare_documents(left_text: str, right_text: str) -> list[dict[str, Any]]:
    """Cross-verify two extracted texts (PDF-PDF or PDF-Excel/CSV exports)."""
    left = _signals(left_text)
    right = _signals(right_text)
    issues: list[dict[str, Any]] = []

    if left["invoice_number"] and right["invoice_number"]:
        if left["invoice_number"] != right["invoice_number"]:
            issues.append(
                {
                    "code": "CROSS_INV_MISMATCH",
                    "message": f"Invoice numbers differ: {left['invoice_number']} vs {right['invoice_number']}",
                    "severity": "ERROR",
                }
            )

    if left["total"] is not None and right["total"] is not None:
        if abs(left["total"] - right["total"]) > Decimal("0.05"):
            issues.append(
                {
                    "code": "CROSS_TOTAL_MISMATCH",
                    "message": f"Totals differ: {left['total']} vs {right['total']}",
                    "severity": "ERROR",
                }
            )

    if not issues:
        issues.append(
            {
                "code": "CROSS_OK",
                "message": "No material inconsistencies detected between documents",
                "severity": "INFO",
            }
        )
    return issues


def _signals(text: str) -> dict[str, Any]:
    inv = None
    m = re.search(r"(?i)invoice\s*#?\s*:?\s*([A-Z0-9\-]+)", text or "")
    if m:
        inv = m.group(1)
    total = None
    t = re.search(r"(?im)^\s*total\s*:?\s*\$?\s*([0-9,]+\.?[0-9]*)", text or "")
    if t:
        try:
            total = Decimal(t.group(1).replace(",", ""))
        except Exception:  # noqa: BLE001
            total = None
    return {"invoice_number": inv, "total": total}