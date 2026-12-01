// Worker ranking (port of MatchingService.java). Pure functions - no database access here.

export const DEFAULT_LATITUDE = 22.7196;
export const DEFAULT_LONGITUDE = 75.8577;

const round2 = (x) => Math.round(x * 100) / 100;
const round3 = (x) => Math.round(x * 1000) / 1000;
const toRadians = (deg) => (deg * Math.PI) / 180;

export function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const sameText = (a, b) => String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase();

export function semanticScore(worker, skills, category) {
  const hay = `${worker.category} ${worker.bio ?? ''}`.toLowerCase();
  let hits = 0;
  for (const skill of skills) {
    const words = skill.toLowerCase().split(/\s+/);
    for (const word of words) {
      if (word.length > 2 && hay.includes(word)) { hits++; break; }
    }
  }
  const skillPart = skills.length === 0 ? 0 : hits / skills.length;
  const cat = sameText(worker.category, category) ? 1 : 0;
  return 0.75 * skillPart + 0.25 * cat;
}

export function scoreWorker(worker, category, skills, lat, lon, proposed) {
  const workerLat = worker.latitude ?? DEFAULT_LATITUDE;
  const workerLon = worker.longitude ?? DEFAULT_LONGITUDE;
  const radius = worker.serviceRadiusKm ?? 15;

  const distance = distanceKm(lat, lon, workerLat, workerLon);
  const distanceScore = Math.max(0, 1 - distance / Math.max(1, radius));
  const categoryScore = sameText(worker.category, category) ? 1 : 0;
  const ratingScore = Math.min(1, (worker.rating ?? 0) / 5.0);
  const availability = worker.available ? 1 : 0;
  const experience = Math.min(1, (worker.experienceYears ?? 0) / 10.0);

  const semantic = semanticScore(worker, skills, category);
  const score = proposed
    ? 0.40 * semantic + 0.20 * distanceScore + 0.15 * availability + 0.15 * experience + 0.10 * ratingScore
    : 0.50 * categoryScore + 0.30 * distanceScore + 0.20 * ratingScore;

  return {
    workerId: worker.id,
    name: worker.name,
    category: worker.category,
    rating: worker.rating,
    experienceYears: worker.experienceYears,
    available: Boolean(worker.available),
    distanceKm: round2(distance),
    semanticSkillSimilarity: round3(semantic),
    score: round3(score),
    bio: worker.bio,
  };
}

/**
 * Filters to available workers, scores them with the baseline or proposed formula,
 * sorts by score (descending) and returns the top `k`.
 */
export function rankWorkers(workers, { category, skills, lat, lon, k }, proposed) {
  return workers
    .filter((w) => w.available)
    .map((w) => scoreWorker(w, category, skills, lat, lon, proposed))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
