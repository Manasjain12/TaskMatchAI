import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/services/jobAnalyzerService.js';
import { rankWorkers, distanceKm } from '../src/matching/rank.js';
import { precision, recall, ndcg, computeMetrics } from '../src/matching/metrics.js';

// Same two workers as database/schema.sql
const WORKERS = [
  { id: 1, name: 'Ravi Sharma', category: 'Plumber', bio: 'Kitchen, bathroom and pipeline specialist',
    experienceYears: 6, rating: 4.7, available: true, serviceRadiusKm: 20, latitude: 22.7250, longitude: 75.8500 },
  { id: 2, name: 'Amit Verma', category: 'Electrician', bio: 'Residential electrical repair specialist',
    experienceYears: 5, rating: 4.5, available: true, serviceRadiusKm: 18, latitude: 22.7050, longitude: 75.8700 },
];
const USER = { lat: 22.7196, lon: 75.8577 };

function run(text, proposed, workers = WORKERS, k = 5) {
  const a = analyze(text);
  return rankWorkers(workers, { category: a.category, skills: a.requiredSkills, ...USER, k }, proposed);
}

test('baseline ranks the plumber first for a plumbing problem', () => {
  const r = run('My kitchen sink is leaking and I need a plumber today', false);
  assert.equal(r[0].workerId, 1);
  assert.ok(r[0].score > r[1].score);
});

// Behaviour carried over unchanged from the original Java MatchingService.semanticScore():
// the generic word "repair" in the skill phrase "sink repair" also matches the electrician's bio
// ("... electrical repair specialist"), so the electrician gets a full skill match (0.75) while the plumber
// gets 0.625, and the proposed score ends up 0.792 vs 0.774. This test documents that parity.
test('proposed ranking keeps the original semantic-match behaviour', () => {
  const r = run('My kitchen sink is leaking and I need a plumber today', true);
  const byId = Object.fromEntries(r.map((w) => [w.workerId, w]));
  assert.equal(byId[1].semanticSkillSimilarity, 0.625);
  assert.equal(byId[2].semanticSkillSimilarity, 0.75);
  assert.equal(byId[1].score, 0.774);
  assert.equal(byId[2].score, 0.792);
});

test('electrical problem ranks the electrician first', () => {
  assert.equal(run('Fan is not working and there is a wiring issue', true)[0].workerId, 2);
  assert.equal(run('Ceiling fan stopped working', false)[0].workerId, 2);
});

test('scores match hand-computed values from the Java formulas', () => {
  // Plumber for the sink query, baseline: .5*1 + .3*distScore + .2*(4.7/5)
  const d = distanceKm(USER.lat, USER.lon, 22.7250, 75.8500);
  const expectedBaseline = 0.5 + 0.3 * Math.max(0, 1 - d / 20) + 0.2 * (4.7 / 5);
  const base = run('My kitchen sink is leaking and I need a plumber today', false).find((w) => w.workerId === 1);
  assert.equal(base.score, Math.round(expectedBaseline * 1000) / 1000);

  // Proposed: semantic = .75*(1 hit of 2 skills) + .25 = .625 ; .4*.625 + .2*dist + .15 + .15*.6 + .1*.94
  const expectedProposed = 0.4 * 0.625 + 0.2 * Math.max(0, 1 - d / 20) + 0.15 + 0.15 * 0.6 + 0.1 * 0.94;
  const prop = run('My kitchen sink is leaking and I need a plumber today', true).find((w) => w.workerId === 1);
  assert.equal(prop.semanticSkillSimilarity, 0.625);
  assert.equal(prop.score, Math.round(expectedProposed * 1000) / 1000);
});

test('unavailable workers are excluded and topK is respected', () => {
  const busy = WORKERS.map((w) => (w.id === 1 ? { ...w, available: false } : w));
  const r = run('sink leaking', true, busy);
  assert.deepEqual(r.map((w) => w.workerId), [2]);
  assert.equal(run('sink leaking', true, WORKERS, 1).length, 1);
});

test('result objects have the fields the frontend reads', () => {
  const w = run('sink leaking', true)[0];
  for (const key of ['workerId', 'name', 'category', 'rating', 'experienceYears', 'available',
    'distanceKm', 'semanticSkillSimilarity', 'score', 'bio']) {
    assert.ok(key in w, `missing ${key}`);
  }
  assert.equal(typeof w.available, 'boolean');
});

test('distance sanity check (~1 degree latitude is ~111 km)', () => {
  assert.ok(Math.abs(distanceKm(0, 0, 1, 0) - 111.19) < 0.1);
  assert.equal(distanceKm(22.7, 75.8, 22.7, 75.8), 0);
});

test('precision / recall / ndcg', () => {
  const result = { workers: [{ workerId: 1 }, { workerId: 2 }, { workerId: 3 }] };
  assert.equal(precision(result, [1], 5), 0.333);
  assert.equal(recall(result, [1], 5), 1);
  assert.equal(ndcg(result, [1], 5), 1);
  assert.equal(ndcg({ workers: [{ workerId: 2 }, { workerId: 1 }] }, [1], 5), 0.631);
  // no ground truth -> zeros (as in the Java version); empty result must not give NaN
  assert.equal(precision(result, [], 5), 0);
  assert.equal(precision({ workers: [] }, [1], 5), 0);
  assert.deepEqual(computeMetrics(result, result, [], 5), {
    precisionAt5Baseline: 0, precisionAt5Proposed: 0, recallAt5Baseline: 0,
    recallAt5Proposed: 0, ndcgAt5Baseline: 0, ndcgAt5Proposed: 0,
  });
});
