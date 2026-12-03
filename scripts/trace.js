'use strict';

// Requirements traceability: maps each REQ-xxx in specs/requirements.md to the specs
// and tests that reference it. Fails if a requirement has no test, or if a test refers
// to a requirement that doesn't exist. Writes reports/traceability.md and, in GitHub
// Actions, adds the matrix to the run summary.

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const REQUIREMENTS = path.join(ROOT, 'specs', 'requirements.md');
const SOURCES = [
  { dir: 'test', ext: '.js' },
  { dir: path.join('specs', 'features'), ext: '.feature' },
  { dir: path.join('specs', 'api'), ext: '.yaml' },
];
const ID = /REQ-\d{3}/g;

function listFiles(dir, ext) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { recursive: true })
    .filter((f) => f.endsWith(ext))
    .map((f) => path.join(dir, f).split(path.sep).join('/'));
}

const requirements = new Map(); // id -> description
for (const line of fs.readFileSync(REQUIREMENTS, 'utf8').split('\n')) {
  const m = line.match(/^\|\s*(REQ-\d{3})\s*\|\s*(.+?)\s*\|\s*$/);
  if (m) requirements.set(m[1], m[2]);
}

const coverage = new Map([...requirements.keys()].map((id) => [id, new Map()])); // id -> file -> count
const unknown = [];

for (const { dir, ext } of SOURCES) {
  for (const file of listFiles(dir, ext)) {
    const lines = fs.readFileSync(path.join(ROOT, file), 'utf8').split('\n');
    lines.forEach((line, i) => {
      for (const id of line.match(ID) || []) {
        if (!coverage.has(id)) { unknown.push(`${file}:${i + 1} refers to ${id}`); continue; }
        const files = coverage.get(id);
        files.set(file, (files.get(file) || 0) + 1);
      }
    });
  }
}

const uncovered = [...coverage].filter(([, files]) => files.size === 0).map(([id]) => id);

const rows = [...coverage].map(([id, files]) => {
  const where = [...files].map(([f, n]) => `\`${f}\` (${n})`).join('<br>') || '**none**';
  return `| ${files.size ? '✅' : '❌'} ${id} | ${requirements.get(id)} | ${where} |`;
});
const report = [
  '## Requirements traceability',
  '',
  `${requirements.size - uncovered.length} of ${requirements.size} requirements covered.`,
  '',
  '| Requirement | Description | Referenced by (count) |',
  '|---|---|---|',
  ...rows,
  '',
  ...(unknown.length ? ['### Unknown requirement IDs', '', ...unknown.map((u) => `- ${u}`), ''] : []),
].join('\n');

fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports', 'traceability.md'), report);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);

if (requirements.size === 0) {
  console.error(`No requirements found in ${REQUIREMENTS}`);
  process.exit(1);
}
for (const id of uncovered) console.error(`::error::${id} has no tests (${requirements.get(id)})`);
for (const u of unknown) console.error(`::error::${u}, which is not in specs/requirements.md`);
console.log(`Traceability: ${requirements.size - uncovered.length}/${requirements.size} requirements covered, ` +
  `${unknown.length} unknown references. Report: reports/traceability.md`);
process.exit(uncovered.length || unknown.length ? 1 : 0);
