'use strict';

// Spec-driven API tests. Nothing here is hand-written per case: the cases come from
// specs/api/openapi.yaml. Add an example to the spec and it becomes a test.
//
// Runs against the in-process app by default, or a deployed one with API_BASE_URL.

const test = require('node:test');
const assert = require('node:assert');
const { useTarget, postCalc } = require('../helpers/server');
const { assertMatchesSpec, examples } = require('../helpers/openapi');

const ctx = useTarget();

for (const ex of examples()) {
  test(`[REQ-008] spec example "${ex.name}": ${ex.summary}`, async () => {
    const res = await postCalc(ctx, ex.request);
    const body = await res.json();
    assert.strictEqual(res.status, ex.status, `status for ${JSON.stringify(ex.request)}`);
    assert.match(res.headers.get('content-type'), /^application\/json/);
    assert.deepStrictEqual(body, ex.response);
    assertMatchesSpec({ status: res.status, body });
  });
}

test('[REQ-008] 405 for methods other than POST matches the spec', async () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const res = await fetch(`${ctx.url}/api/calculate`, { method, signal: AbortSignal.timeout(5000) });
    const body = await res.json();
    assert.strictEqual(res.status, 405, method);
    assertMatchesSpec({ status: res.status, body });
  }
});

// Schema fuzzing: seeded random requests, valid and invalid. Whatever the server
// answers must be a documented status with a body that matches the spec, and never 500.
const SEED = Number(process.env.REGRESSION_SEED) || 20261203;
const RUNS = Number(process.env.API_FUZZ_RUNS) || 300;

function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = prng(SEED);
const pick = (xs) => xs[Math.floor(rand() * xs.length)];
const digits = (n) => Array.from({ length: n }, () => Math.floor(rand() * 10)).join('');

function randomOperand() {
  return pick([
    () => digits(1 + Math.floor(rand() * 10)),
    () => `-${digits(1 + Math.floor(rand() * 5))}.${digits(1 + Math.floor(rand() * 4))}`,
    () => digits(11 + Math.floor(rand() * 5)), // too long
    () => Math.floor(rand() * 1e6) / 100, // JSON number
    () => pick(['', ' ', 'abc', '1e5', '1.', '.5', '--1', '0x10', '١٢']), // not numbers
    () => pick([null, true, [], {}]),
    () => undefined,
  ])();
}

function randomBody() {
  if (rand() < 0.05) return pick(['{not json', '', 'null', '[]', '"x"', '42']);
  const body = { a: randomOperand(), b: randomOperand(), operation: pick(['add', 'subtract', 'multiply', 'divide', 'modulo', '', undefined, 7]) };
  if (rand() < 0.1) body.extra = 'ignored';
  return body;
}

test(`[REQ-008] fuzz: ${RUNS} random requests all get documented responses (seed ${SEED})`, async () => {
  for (let i = 0; i < RUNS; i++) {
    const body = randomBody();
    const res = await postCalc(ctx, body);
    const json = await res.json();
    assert.notStrictEqual(res.status, 500, `server error for ${JSON.stringify(body)} (seed ${SEED}, run ${i})`);
    assertMatchesSpec({ status: res.status, body: json });
  }
});
