from __future__ import annotations

import os
from typing import Any

from processing.chunking import chunk_text, maybe_embed_chunks
from processing.extract.llm_extractor import extract_invoice_fields
from processing.readers.csv_reader import read_csv
from processing.readers.image_reader import read_image
from processing.readers.pdf_reader import read_pdf
from processing.readers.spreadsheet_reader import read_spreadsheet
from processing.validate.rules import validate_extraction


def run_pipeline(document_id: str, file_path: str, mime: str) -> dict[str, Any]:
    del document_id  # used for logging extension points
    if not os.path.isfile(file_path):
        raise FileNotFoundError(f"File not found: {file_path}")

    doc_type, text, meta = _read_document(file_path, mime)
    chunks = chunk_text(text)
    extraction = extract_invoice_fields(text, meta)
    issues = validate_extraction(extraction, meta.get("known_invoice_numbers", []))
    embeddings = maybe_embed_chunks(chunks)

    status = "completed"
    if any(i.get("severity") == "ERROR" for i in issues):
        status = "needs_review"

    return {
        "document_type": doc_type,
        "page_count": meta.get("page_count"),
        "extracted_text": text,
        "extraction": extraction,
        "validation_issues": issues,
        "chunks": chunks,
        "embeddings": embeddings,
        "status": status,
        "error": None,
    }


def _read_document(file_path: str, mime: str) -> tuple[str, str, dict[str, Any]]:
    mime = (mime or "").lower()
    if mime == "application/pdf" or file_path.lower().endswith(".pdf"):
        return read_pdf(file_path)
    if mime.startswith("image/") or file_path.lower().endswith((".jpg", ".jpeg", ".png", ".tiff", ".tif")):
        return read_image(file_path)
    if mime in ("text/csv", "application/csv") or file_path.lower().endswith(".csv"):
        return read_csv(file_path)
    if "spreadsheet" in mime or "excel" in mime or file_path.lower().endswith((".xlsx", ".xls")):
        return read_spreadsheet(file_path)
    if mime.startswith("text/") or file_path.lower().endswith(".txt"):
        with open(file_path, encoding="utf-8", errors="ignore") as f:
            text = f.read()
        return "pdf", text, {"page_count": 1, "source": "text"}
    raise ValueError(f"Unsupported mime type: {mime}")