from __future__ import annotations

from typing import Any

import pandas as pd


def read_csv(file_path: str) -> tuple[str, str, dict[str, Any]]:
    try:
        df = pd.read_csv(file_path)
    except Exception as exc:  # noqa: BLE001
        raise ValueError(f"Corrupted or unreadable CSV: {exc}") from exc

    text = df.to_csv(index=False)
    invoice_numbers: list[str] = []
    for col in df.columns:
        if "invoice" in str(col).lower():
            invoice_numbers.extend(df[col].astype(str).dropna().tolist())
    meta = {
        "page_count": 1,
        "source": "csv",
        "known_invoice_numbers": invoice_numbers,
        "tabular": True,
    }
    return "csv", text, meta