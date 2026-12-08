import json
import sys

from processing.verify.cross_check import compare_documents


def main() -> None:
    payload = json.load(sys.stdin)
    issues = compare_documents(payload["left_text"], payload["right_text"])
    print(json.dumps(issues))


if __name__ == "__main__":
    main()