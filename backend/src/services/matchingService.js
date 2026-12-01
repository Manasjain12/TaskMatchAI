import * as workers from '../repositories/workerRepository.js';
import { analyze } from './jobAnalyzerService.js';
import { rankWorkers, DEFAULT_LATITUDE, DEFAULT_LONGITUDE } from '../matching/rank.js';
import { computeMetrics } from '../matching/metrics.js';
import { HttpError } from '../utils/httpError.js';
import { toNumber } from '../utils/parse.js';

const DEFAULT_TOP_K = 5;

const normalise = (body = {}) => {
  const k = Number(body.topK);
  return {
    text: body.text === undefined || body.text === null ? null : String(body.text),
    lat: toNumber(body.latitude) ?? DEFAULT_LATITUDE,
    lon: toNumber(body.longitude) ?? DEFAULT_LONGITUDE,
    k: Number.isInteger(k) && k > 0 ? k : DEFAULT_TOP_K,
  };
};

/** Baseline (proposed=false) or proposed (proposed=true) ranking for a free-text request. */
export async function match(body, proposed) {
  const { text, lat, lon, k } = normalise(body);
  const analysis = analyze(text);
  const all = await workers.findAll();
  const ranked = rankWorkers(
    all,
    { category: analysis.category, skills: analysis.requiredSkills, lat, lon, k },
    proposed,
  );
  return {
    query: text,
    analysis,
    method: proposed ? 'PROPOSED' : 'BASELINE',
    workers: ranked,
  };
}

/** Runs both algorithms and computes Precision/Recall/NDCG against optional ground-truth worker ids. */
export async function compare(body = {}) {
  const { k } = normalise(body);

  let truth = [];
  if (Array.isArray(body.groundTruthWorkerIds)) {
    truth = body.groundTruthWorkerIds.map(Number);
    if (truth.some((id) => !Number.isFinite(id))) {
      throw new HttpError(400, 'groundTruthWorkerIds must be a list of worker ids');
    }
  }

  const baseline = await match(body, false);
  const proposed = await match(body, true);
  return {
    baseline,
    proposed,
    groundTruthWorkerIds: truth,
    metrics: computeMetrics(baseline, proposed, truth, k),
  };
}
