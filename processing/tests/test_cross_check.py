from processing.verify.cross_check import compare_documents


def test_cross_total_mismatch():
    left = "Invoice #A1\nTotal: 100.00"
    right = "Invoice #A1\nTotal: 200.00"
    issues = compare_documents(left, right)
    assert any(i["code"] == "CROSS_TOTAL_MISMATCH" for i in issues)