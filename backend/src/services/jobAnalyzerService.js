// Local rule-based analyzer (port of JobAnalyzerService.java).
// Keys are matched as substrings of the lower-cased text; the FIRST matching entry wins,
// so the order below matters (the Java version used an unordered Map).

const CATEGORY_RULES = [
  ['plumb', 'Plumber'], ['sink', 'Plumber'], ['tap', 'Plumber'], ['leak', 'Plumber'], ['pipe', 'Plumber'],
  ['fan', 'Electrician'], ['wiring', 'Electrician'], ['switch', 'Electrician'], ['socket', 'Electrician'],
  ['ac', 'AC Technician'], ['cooling', 'AC Technician'],
  ['refrigerator', 'Appliance Technician'],
  ['wood', 'Carpenter'], ['furniture', 'Carpenter'],
  ['paint', 'Painter'], ['wall', 'Painter'],
  ['clean', 'Cleaner'],
  ['brick', 'Mason'],
  ['weld', 'Welder'],
  ['mobile', 'Mobile Repair'],
  ['computer', 'Computer Repair'],
];

const SKILL_RULES = [
  ['sink', 'sink repair'], ['leak', 'pipe repair'], ['tap', 'tap repair'], ['pipe', 'pipe repair'],
  ['bathroom', 'bathroom plumbing'],
  ['fan', 'fan repair'], ['wiring', 'wiring'], ['switch', 'switch repair'],
  ['ac', 'ac servicing'], ['cooling', 'cooling repair'],
  ['furniture', 'furniture repair'], ['paint', 'wall painting'],
  ['mobile', 'mobile repair'], ['computer', 'computer repair'],
];

export function analyze(text) {
  const t = (text ?? '').toString().toLowerCase();

  let category = 'General';
  for (const [key, value] of CATEGORY_RULES) {
    if (t.includes(key)) { category = value; break; }
  }

  // De-duplicated (e.g. "leak" and "pipe" both map to "pipe repair"), insertion order kept
  const skills = [];
  for (const [key, value] of SKILL_RULES) {
    if (t.includes(key) && !skills.includes(value)) skills.push(value);
  }
  if (skills.length === 0) skills.push(category.toLowerCase());

  const urgency = /\b(today|urgent|immediately|asap|now)\b/.test(t) ? 'HIGH'
    : /\b(tomorrow|soon)\b/.test(t) ? 'MEDIUM'
    : 'LOW';
  const preferredTime = t.includes('today') ? 'TODAY' : t.includes('tomorrow') ? 'TOMORROW' : 'FLEXIBLE';

  return {
    category,
    problem: text ?? null,
    requiredSkills: skills,
    urgency,
    preferredTime,
    source: 'local-fallback-analyzer',
  };
}
