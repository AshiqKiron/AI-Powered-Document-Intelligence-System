#!/usr/bin/env python3
"""Evaluate extraction accuracy on a labeled JSON dataset.

Dataset format (JSON array):
[
  {
    "file": "samples/invoice1.pdf",
    "mime": "application/pdf",
    "expected": {
      "invoice_number": "INV-100",
      "total": 120.5
    }
  }
]
"""

from __future__ import annotations

import argparse
import json
import time
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1] / "processing"
sys.path.insert(0, str(ROOT))

from processing.pipeline import run_pipeline


def norm(value):
    if value is None:
        return None
    if isinstance(value, float):
        return round(value, 2)
    return str(value).strip().lower()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", required=True, help="Path to labeled JSON dataset")
    args = parser.parse_args()
    repo_root = Path(__file__).resolve().parents[1]
    rows = json.loads(Path(args.dataset).read_text(encoding="utf-8"))

    total = len(rows)
    ok_docs = 0
    field_hits = 0
    field_total = 0
    durations = []

    for row in rows:
        path = Path(row["file"])
        if not path.is_absolute():
            path = repo_root / path
        mime = row.get("mime", "application/pdf")
        started = time.perf_counter()
        try:
            result = run_pipeline("eval", str(path), mime)
            success = result.get("status") != "failed"
        except Exception:
            success = False
            result = {"extraction": {}}
        durations.append(time.perf_counter() - started)
        if success:
            ok_docs += 1
        expected = row.get("expected", {})
        extracted = result.get("extraction", {})
        for key, exp in expected.items():
            field_total += 1
            if norm(extracted.get(key)) == norm(exp):
                field_hits += 1

    report = {
        "documents": total,
        "document_success_rate": round(ok_docs / total, 4) if total else 0,
        "field_accuracy": round(field_hits / field_total, 4) if field_total else 0,
        "failure_rate": round((total - ok_docs) / total, 4) if total else 0,
        "avg_processing_seconds": round(sum(durations) / len(durations), 3) if durations else 0,
        "p95_processing_seconds": round(sorted(durations)[int(0.95 * len(durations)) - 1], 3) if durations else 0,
    }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()