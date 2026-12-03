'use strict';

// Summarises JUnit XML files (node:test and Playwright) as a Markdown table in the
// GitHub Actions run summary, listing failed tests by name. Usage:
//   node scripts/junit-summary.js "Title" reports/a.xml [reports/b.xml ...]
// Missing files are reported, not fatal: the test step itself decides pass/fail.

const fs = require('node:fs');

const [title = 'Test results', ...files] = process.argv.slice(2);

const decode = (s) => s
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const lines = [`## ${title}`, '', '| Report | Tests | Passed | Failed | Skipped |', '|---|---|---|---|---|'];
const failedNames = [];

for (const file of files) {
  if (!fs.existsSync(file)) {
    lines.push(`| \`${file}\` | not produced | | | |`);
    continue;
  }
  const xml = fs.readFileSync(file, 'utf8');
  // Each <testcase ...> is either self-closing or ends at </testcase>.
  const cases = xml.match(/<testcase\b[^>]*?(\/>|>[\s\S]*?<\/testcase>)/g) || [];
  let failed = 0;
  let skipped = 0;
  for (const c of cases) {
    if (/<(failure|error)\b/.test(c)) {
      failed++;
      const name = decode(decode((c.match(/\bname="([^"]*)"/) || [])[1] || '(unnamed)'));
      const cls = decode((c.match(/\bclassname="([^"]*)"/) || [])[1] || '');
      failedNames.push(cls && cls !== 'test' ? `${cls} › ${name}` : name);
    } else if (/<skipped\b/.test(c)) {
      skipped++;
    }
  }
  const passed = cases.length - failed - skipped;
  lines.push(`| \`${file}\` | ${cases.length} | ${passed} | ${failed ? `**${failed}**` : 0} | ${skipped} |`);
}

if (failedNames.length) lines.push('', '### Failed', '', ...failedNames.map((n) => `- ❌ ${n}`));
const markdown = `${lines.join('\n')}\n`;

if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
else process.stdout.write(markdown);
