# Research Evaluation

For each test request, annotate one or more genuinely relevant workers as ground truth.

Run `/api/matching/compare` for each request.

Metrics:
- Precision@5: relevant returned workers / returned workers
- Recall@5: relevant returned workers / relevant ground-truth workers
- NDCG@5: ranking-sensitive relevance score
- Response time: measure client/server latency separately

Do not fabricate results. Use the generated numbers only after running the experiment on a labelled dataset.
