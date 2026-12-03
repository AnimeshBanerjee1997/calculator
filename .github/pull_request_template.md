## What changed

<!-- One or two sentences. -->

## Promotion path

- [ ] This PR is **feature → dev**, **dev → qa** or **qa → main**. Any other path is rejected (no hotfixes).

## Regression checklist

- [ ] `npm run test:all` passes locally
- [ ] Spec updated first: `specs/requirements.md`, `specs/api/openapi.yaml` and/or `specs/features/*.feature`
- [ ] New behaviour has tests tagged with its `REQ-xxx` (`npm run trace` and the coverage gate enforce this)
- [ ] Bug fix? Added a `BUG-NNN` test (or `@BUG-NNN` scenario) that fails without the fix, and listed it in `docs/REGRESSION.md`
- [ ] Golden baseline changed? Every changed result is intended and explained below

## Baseline changes (if any)

<!-- Why did results in calc-golden.json change? -->
