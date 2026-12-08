from processing.validate.rules import validate_extraction


def test_total_mismatch_flags_error():
    extraction = {
        "invoice_number": "INV-1",
        "invoice_date": "2024-01-01",
        "supplier_name": "Acme",
        "subtotal": 100,
        "tax": 10,
        "total": 50,
        "line_items": [],
    }
    issues = validate_extraction(extraction, [])
    codes = {i["code"] for i in issues}
    assert "TOTAL_MISMATCH" in codes


def test_missing_fields_warning():
    issues = validate_extraction({}, [])
    assert any(i["code"] == "MISSING_FIELD" for i in issues)