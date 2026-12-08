from __future__ import annotations

from typing import Any


def chunk_text(text: str, max_chars: int = 1200, overlap: int = 150) -> list[dict[str, Any]]:
    text = (text or "").strip()
    if not text:
        return []
    chunks: list[dict[str, Any]] = []
    start = 0
    idx = 0
    while start < len(text):
        end = min(len(text), start + max_chars)
        chunks.append({"chunk_index": idx, "content": text[start:end]})
        idx += 1
        if end >= len(text):
            break
        start = max(0, end - overlap)
    return chunks


def maybe_embed_chunks(chunks: list[dict[str, Any]]) -> list[dict[str, Any]]:
    from processing.llm_client import get_embedding_client

    client, model = get_embedding_client()
    if not client or not model or not chunks:
        return []
    inputs = [c["content"] for c in chunks]
    response = client.embeddings.create(model=model, input=inputs)
    out: list[dict[str, Any]] = []
    for chunk, item in zip(chunks, response.data):
        out.append({"chunk_index": chunk["chunk_index"], "embedding": item.embedding})
    return out