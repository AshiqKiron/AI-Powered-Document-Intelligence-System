from __future__ import annotations

import os
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from openai import OpenAI


def llm_provider() -> str:
    explicit = (os.getenv("LLM_PROVIDER") or "").strip().lower()
    if explicit:
        return explicit
    if os.getenv("GROQ_API_KEY"):
        return "groq"
    if os.getenv("OPENAI_API_KEY"):
        return "openai"
    return "none"


def get_chat_client() -> tuple["OpenAI | None", str | None]:
    """Return an OpenAI-compatible client and model name for chat / JSON extraction."""
    try:
        from openai import OpenAI
    except ImportError:
        return None, None

    provider = llm_provider()
    if provider == "groq":
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            return None, None
        model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
        return OpenAI(api_key=api_key, base_url="https://api.groq.com/openai/v1"), model

    if provider == "openai":
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            return None, None
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        return OpenAI(api_key=api_key), model

    return None, None


def get_embedding_client() -> tuple["OpenAI | None", str | None]:
    """Embeddings are not available on Groq; use OpenAI or leave unset (keyword search only)."""
    try:
        from openai import OpenAI
    except ImportError:
        return None, None

    api_key = os.getenv("EMBEDDING_API_KEY") or os.getenv("OPENAI_API_KEY")
    if not api_key:
        return None, None
    model = os.getenv("EMBEDDING_MODEL", "text-embedding-3-small")
    base = os.getenv("EMBEDDING_BASE_URL")
    if base:
        return OpenAI(api_key=api_key, base_url=base), model
    return OpenAI(api_key=api_key), model