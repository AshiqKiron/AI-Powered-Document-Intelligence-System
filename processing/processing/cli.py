import argparse
import json
import sys

from processing.pipeline import run_pipeline


def main() -> None:
    parser = argparse.ArgumentParser(description="Run document processing pipeline")
    parser.add_argument("--document-id", required=True)
    parser.add_argument("--file", required=True)
    parser.add_argument("--mime", required=True)
    args = parser.parse_args()
    try:
        result = run_pipeline(args.document_id, args.file, args.mime)
        print(json.dumps(result))
    except Exception as exc:  # noqa: BLE001
        payload = {
            "document_type": "unknown",
            "extracted_text": "",
            "extraction": {},
            "validation_issues": [],
            "status": "failed",
            "error": str(exc),
        }
        print(json.dumps(payload))
        sys.exit(1)


if __name__ == "__main__":
    main()