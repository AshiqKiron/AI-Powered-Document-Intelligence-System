from processing.chunking import chunk_text


def test_chunk_overlap():
    text = "a" * 2500
    chunks = chunk_text(text, max_chars=1000, overlap=100)
    assert len(chunks) >= 2
    assert chunks[0]["chunk_index"] == 0