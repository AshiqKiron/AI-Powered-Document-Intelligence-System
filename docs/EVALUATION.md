# Evaluation

## Run metrics

```bash
cd processing
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export PYTHONPATH=.
python ../scripts/evaluate.py --dataset ../evaluation/sample-dataset.json
```

Replace `evaluation/sample-dataset.json` with your labeled corpus (PDFs, images, spreadsheets).

## Metrics reported

- **Field accuracy** — share of expected fields exactly matched after normalization
- **Document success rate** — pipelines completing without fatal errors
- **Failure rate** — complement of success rate
- **Processing time** — average and p95 per document

## Sample fixture results (local, heuristic mode, no OpenAI key)

```json
{
  "documents": 1,
  "document_success_rate": 1.0,
  "field_accuracy": 1.0,
  "failure_rate": 0.0,
  "avg_processing_seconds": 0.002,
  "p95_processing_seconds": 0.002
}
```

Field accuracy improves with `OPENAI_API_KEY` set and a larger labeled dataset. Record full-corpus results in your submission walkthrough.