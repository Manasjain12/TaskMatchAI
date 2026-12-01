import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/services/jobAnalyzerService.js';

test('plumbing request is categorised, skilled and marked urgent', () => {
  const r = analyze('My kitchen sink is leaking and I need a plumber today');
  assert.equal(r.category, 'Plumber');
  assert.deepEqual(r.requiredSkills, ['sink repair', 'pipe repair']);
  assert.equal(r.urgency, 'HIGH');
  assert.equal(r.preferredTime, 'TODAY');
  assert.equal(r.source, 'local-fallback-analyzer');
});

test('duplicate skills are removed (leak + pipe -> one "pipe repair")', () => {
  const r = analyze('Bathroom tap has a pipe leak');
  assert.equal(r.category, 'Plumber');
  assert.deepEqual(r.requiredSkills, ['pipe repair', 'tap repair', 'bathroom plumbing']);
});

test('electrical request', () => {
  const r = analyze('Ceiling fan stopped working');
  assert.equal(r.category, 'Electrician');
  assert.deepEqual(r.requiredSkills, ['fan repair']);
  assert.equal(r.urgency, 'LOW');
  assert.equal(r.preferredTime, 'FLEXIBLE');
});

test('urgency / preferred time rules', () => {
  assert.equal(analyze('fan broken, need it tomorrow').urgency, 'MEDIUM');
  assert.equal(analyze('fan broken, need it tomorrow').preferredTime, 'TOMORROW');
  assert.equal(analyze('I know a fan problem').urgency, 'LOW'); // "know" must not count as "now"
  assert.equal(analyze('fan broken asap').urgency, 'HIGH');
});

test('unknown / empty text falls back to General', () => {
  const r = analyze('hello there');
  assert.equal(r.category, 'General');
  assert.deepEqual(r.requiredSkills, ['general']);
  assert.equal(analyze(null).category, 'General');
  assert.equal(analyze(undefined).problem, null);
});
