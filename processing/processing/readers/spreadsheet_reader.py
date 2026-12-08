from __future__ import annotations

from typing import Any

import pandas as pd


def read_spreadsheet(file_path: str) -> tuple[str, str, dict[str, Any]]:
    try:
        sheets = pd.read_excel(file_path, sheet_name=None, engine=None)
    except Exception as exc:  # noqa: BLE001
        raise ValueError(f"Corrupted or unreadable spreadsheet: {exc}") from exc

    sections: list[str] = []
    invoice_numbers: list[str] = []
    for name, df in sheets.items():
        if df is None or df.empty:
            continue
        sections.append(f"=== Sheet: {name} ===\n{df.to_csv(index=False)}")
        for col in df.columns:
            if "invoice" in str(col).lower():
                invoice_numbers.extend(df[col].astype(str).dropna().tolist())

    text = "\n\n".join(sections)
    meta = {
        "page_count": len(sheets),
        "source": "spreadsheet",
        "sheet_names": list(sheets.keys()),
        "known_invoice_numbers": invoice_numbers,
        "tabular": True,
    }
    return "spreadsheet", text, meta