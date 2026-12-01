// Precision@k, Recall@k and NDCG@k (port of the helper methods in MatchingController.java).

const round3 = (x) => Math.round(x * 1000) / 1000;
const log2 = (n) => Math.log(n) / Math.log(2);

const idsOf = (result) => result.workers.map((w) => Number(w.workerId));
const hitsInTopK = (ids, truth, k) => ids.slice(0, k).filter((id) => truth.includes(id)).length;

export function precision(result, truth, k) {
  if (truth.length === 0) return 0;
  const ids = idsOf(result);
  const denominator = Math.min(k, ids.length);
  if (denominator === 0) return 0;
  return round3(hitsInTopK(ids, truth, k) / denominator);
}

export function recall(result, truth, k) {
  if (truth.length === 0) return 0;
  return round3(hitsInTopK(idsOf(result), truth, k) / truth.length);
}

export function ndcg(result, truth, k) {
  if (truth.length === 0) return 0;
  const ids = idsOf(result);
  let dcg = 0;
  for (let i = 0; i < Math.min(k, ids.length); i++) {
    if (truth.includes(ids[i])) dcg += 1 / log2(i + 2);
  }
  let ideal = 0;
  for (let i = 0; i < Math.min(k, truth.length); i++) ideal += 1 / log2(i + 2);
  return round3(ideal === 0 ? 0 : dcg / ideal);
}

export function computeMetrics(baseline, proposed, truth, k) {
  return {
    precisionAt5Baseline: precision(baseline, truth, k),
    precisionAt5Proposed: precision(proposed, truth, k),
    recallAt5Baseline: recall(baseline, truth, k),
    recallAt5Proposed: recall(proposed, truth, k),
    ndcgAt5Baseline: ndcg(baseline, truth, k),
    ndcgAt5Proposed: ndcg(proposed, truth, k),
  };
}
