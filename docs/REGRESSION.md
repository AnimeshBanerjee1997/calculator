# Testing Framework: spec-driven, regression-first

**Principles**

1. **Specs are the source of truth.** Behaviour is written down first, as a requirement,
   an API spec or a Gherkin scenario, and tests are derived from it.
2. **Anything that worked before must still work after every change.** Every change runs
   the *entire* suite, and nothing reaches `main` without passing it on the exact commit
   being released.

## Where the specs live

```
specs/
  requirements.md        REQ-001 … REQ-015: what the calculator must do
  api/openapi.yaml       HTTP contract for POST /api/calculate (OpenAPI 3.1)
  features/*.feature     UI behaviour in Given / When / Then (Gherkin)
```

| Spec | Turned into tests by | Runs as |
|---|---|---|
| `requirements.md` | `scripts/trace.js`: every REQ must be referenced by a test; unknown IDs fail | `npm run trace` |
| `api/openapi.yaml` | `test/api/spec-examples.test.js`: every named request example is executed and must return the response example with the same name. Every response in every API test is validated against the schema (`test/helpers/openapi.js`) | `npm run test:api` |
| `features/*.feature` | `playwright-bdd` generates Playwright tests from each scenario, using the step definitions in `test/e2e/steps/` | `npm run test:e2e` |

### Spec-driven workflow for a change

1. **Requirement:** add or edit a row in `specs/requirements.md` (new ID = next free number; never reuse one).
2. **Spec:** describe the behaviour.
   - API change → edit `specs/api/openapi.yaml` (schema + a named request example and the
     matching response example). `npm run lint:spec` must pass.
   - UI change → add a scenario to a `.feature` file, tagged `@REQ-xxx` (and `@smoke` if it
     belongs in the post-deploy check).
3. **Red:** run the tests and see the new spec fail (`npm run test:api` / `npm run test:e2e`).
   A scenario that uses a step nobody has written yet fails at generation time; add the
   step in `test/e2e/steps/calculator.steps.js`.
4. **Green:** implement until they pass, then run `npm run test:all`.
5. **PR:** reviewers read the spec diff first; it tells them what behaviour changed.

### Tags

| Tag | Meaning | Run with |
|---|---|---|
| `@REQ-xxx` | covers a requirement (Node tests use `[REQ-xxx]` in the test name) | `npx playwright test --grep @REQ-003` |
| `@smoke` | small, fast subset run after every deploy | `npm run test:smoke` |
| `@regression`, `@BUG-xxx` | bug registry | `npx playwright test --grep @BUG-007` |

## Release pipeline

```
 feature/* branch
      │  PR → dev           Dev CI: full suite on the PR
      ▼
 ┌─────────┐  Dev CI: full suite on every push
 │   dev   │
 └────┬────┘
      │  PR dev → qa        QA Gate: source must be dev  +  full suite
      ▼
 ┌─────────┐  QA Regression & Promote: full suite on the merged qa commit,
 │   qa    │  then opens a "Release: qa → main" PR and merges it
 └────┬────┘
      │  PR qa → main       Main Gate: source must be qa  +  full suite
      ▼
 ┌─────────┐  Post-release Verification: full suite on main (every release + weekly)
 │  main   │
 └─────────┘
```

**No hotfixes.** A PR into `main` from any branch other than `qa`, and a PR into `qa`
from any branch other than `dev`, fails the **Source branch policy** check, and the
branch rulesets refuse to merge it. A production bug is fixed on `dev` and goes through
qa like everything else.

| Workflow | Trigger | What it does |
|---|---|---|
| `dev-ci.yml` | PR into `dev`, push to `dev` | full suite (early feedback) |
| `qa-gate.yml` | PR into `qa` | source must be `dev`, then full suite |
| `qa-promote.yml` | push to `qa` | full suite on the qa commit → open + merge release PR into `main` |
| `main-gate.yml` | PR into `main` | source must be `qa`, then full suite |
| `main-verify.yml` | push to `main`, weekly | full suite on production code |
| `regression.yml` | called by all of the above | the suite itself |

### What the suite runs (`regression.yml`)

| Job | Steps |
|---|---|
| Static checks + traceability | ESLint, Redocly spec lint, `npm audit --audit-level=high`, `npm run trace` |
| Unit + API + regression (Node 22, 24) | `npm run test:ci` (coverage gate + JUnit report), then property and API fuzz tests with a fresh seed |
| End-to-end BDD specs | every `.feature` scenario in Chromium desktop + mobile |
| **Regression verdict** | the single required check: passes only if all jobs pass |

Every job writes a results table to the run's **Summary** page (failed tests listed by
name) and uploads its reports as artifacts: `node-junit-*` and `playwright-report-*`
(HTML report, traces and screenshots of failures). The traceability matrix also appears
in the summary.

### Running the pipeline by hand

- **Actions → Dev CI → Run workflow** (or `gh workflow run dev-ci.yml --ref <branch>`).
- **Actions → Main Post-release Verification → Run workflow** re-checks production code.
- Re-run a failed job from its run page; the property/fuzz seed is printed in the log.

## What the suite contains

| Layer | Location | Catches |
|---|---|---|
| Unit | `test/unit/` | each documented rule of the engine |
| Spec-driven API | `test/api/spec-examples.test.js` | the server disagreeing with `openapi.yaml`: examples executed, 300 seeded random requests that must all get documented, schema-valid responses (never 500) |
| API contract | `test/regression/api-contract.test.js` | changed status codes, response shapes (validated against the spec), content types, static serving |
| Golden master | `test/regression/golden.test.js` + `baselines/calc-golden.json` | **any** change to 1,600 recorded results (20 edge-case operands × 20 × 4 operations) |
| Property-based | `test/regression/properties.test.js` | wrong answers on 12,000 seeded random inputs, checked against independent BigInt maths and invariants |
| Bug registry | `test/regression/bugs.test.js`, `specs/features/bug-registry.feature` | a fixed bug coming back |
| End-to-end (BDD) | `specs/features/*.feature` + `test/e2e/steps/` | broken UI flows in a real browser (desktop + mobile), accessibility (axe, WCAG 2 A/AA, light and dark mode) |
| Traceability | `scripts/trace.js` | a requirement with no test, or a test for a requirement that doesn't exist |
| Static | ESLint, Redocly | code mistakes, an invalid or inconsistent API spec |
| Coverage gate | `npm run test:coverage` | new code with no tests (lines ≥ 95%, branches ≥ 85%, functions ≥ 95%) |

CI also runs the property and API fuzz tests with a fresh random seed (the run ID) on
each run, to explore new inputs. If that run fails, the log prints the seed. Reproduce it with:

```
REGRESSION_SEED=<seed> node --test test/regression/properties.test.js test/api/spec-examples.test.js
```

## Running locally

```
npm test                 # unit + API + regression (a few seconds)
npm run test:coverage    # same, with coverage thresholds
npx playwright install chromium   # once
npm run test:e2e         # all Gherkin scenarios in the browser
npm run test:smoke       # only @smoke scenarios
npm run lint:all         # ESLint + OpenAPI lint
npm run trace            # requirements traceability (writes reports/traceability.md)
npm run test:all         # everything CI runs
```

### Against a deployed environment

The API and browser tests can target any URL instead of starting the app locally:

```
API_BASE_URL=https://qa.example.com npm run test:api      # spec examples + fuzzing
BASE_URL=https://qa.example.com npm run test:smoke        # @smoke scenarios
BASE_URL=https://qa.example.com npm run test:e2e          # every scenario
```

On Windows PowerShell set the variable first: `$env:BASE_URL="https://qa.example.com"; npm run test:smoke`.

### Other browsers

`BROWSERS=all npm run test:e2e` adds Firefox, desktop Safari (WebKit) and iPhone (WebKit).
Install them once with `npx playwright install firefox webkit`.

## When a golden test fails

1. **Unintended change → it's a regression.** Fix the code.
2. **Intended change** (for example, a new rounding rule): run `npm run baseline:update`
   and commit the updated `calc-golden.json`. The PR diff then shows exactly which
   results changed, so reviewers can check each one. Explain why in the PR.

Never update the baseline just to make a red build green.

## When you fix a bug

Add a regression test tagged with the next `BUG-NNN` and the requirement it breaks:

- engine or server bug → `test/regression/bugs.test.js`, named `BUG-NNN [REQ-xxx]: <what went wrong>`
- UI bug → a scenario in `specs/features/bug-registry.feature`, tagged `@BUG-NNN @REQ-xxx`

Add it to the table below and confirm it **fails** without your fix. Never delete entries.

| ID | Bug | Test |
|---|---|---|
| BUG-001 | Floating-point drift (0.1 + 0.2) | `bugs.test.js` |
| BUG-002 | Rounding carry into an 11th digit must be Limit Over | `bugs.test.js` |
| BUG-003 | A malformed URL (`/%E0`) crashed the whole server | `bugs.test.js` |
| BUG-004 | Results must never be `-0` | `bugs.test.js` |
| BUG-005 | Static path check matched sibling folders like `public-x/` | `bugs.test.js` |
| BUG-006 | ± right after an operator flipped the first number | `bug-registry.feature` |
| BUG-007 | Keys pressed during a pending calculation changed the display | `bug-registry.feature` |
| BUG-008 | Old expression stayed on screen after starting a new number | `bug-registry.feature` |

## One-time GitHub setup

These settings make the pipeline enforceable. They can't be set from the repo files.

1. **Settings → Actions → General → Workflow permissions:** choose *Read and write
   permissions* and tick *Allow GitHub Actions to create and approve pull requests*.
2. **Settings → General → Pull Requests:** tick *Allow auto-merge*. Leave
   *Automatically delete head branches* **unticked**, or every release would delete `qa`.
3. **Settings → Rules → Rulesets**, one ruleset targeting `main` and `qa`, *Active*:
   - Restrict deletions, Block force pushes
   - Require a pull request before merging (0 approvals if you work alone)
   - Require status checks to pass, with these checks added:
     `Source branch policy` and `regression / Regression verdict`
   - Leave the bypass list empty.
4. **Recommended: a ruleset for `dev`** so feature branches merge only when green:
   require a pull request and the `regression / Regression verdict` check.
5. **Recommended: `PROMOTION_TOKEN` secret.** GitHub's built-in token cannot merge a
   release that changes files in `.github/workflows/`, and PRs it opens don't trigger
   the Main Gate. Create a fine-grained personal access token for this repo only, with
   *Contents: Read and write*, *Pull requests: Read and write* and *Workflows: Read and
   write*. Save it as the Actions secret `PROMOTION_TOKEN`.
   Without it, promotion still works for ordinary code changes, but you merge a release
   PR that touches workflows by hand (it's still gated by the same checks).
