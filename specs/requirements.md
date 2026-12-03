# Requirements

The single list of what the calculator must do. Every requirement has an ID that tests
reference, so we can always answer "what proves this works?".

- **Node tests** put the ID in the test name: `test('[REQ-003] ...')`
- **Feature files** (`specs/features/*.feature`) tag the feature or scenario: `@REQ-003`
- **API spec examples** (`specs/api/openapi.yaml`) put it in the example summary

`npm run trace` checks that every requirement below has at least one test and that no
test refers to an ID that isn't listed here. CI runs it on every change and shows the
matrix in the run summary.

To add a requirement: add a row (next free number, never reuse one), write the spec
(feature scenario and/or API example) and the tests, then run `npm run trace`.

| ID | Requirement |
|---|---|
| REQ-001 | Add, subtract, multiply and divide two numbers |
| REQ-002 | Decimal arithmetic is exact (0.1 + 0.2 = 0.3, no floating-point drift) |
| REQ-003 | A result can have at most 10 digits; a bigger whole-number part shows Limit Over (`LIMIT_OVER`) |
| REQ-004 | A decimal part is rounded half-up so the result fits in 10 digits |
| REQ-005 | Each number entered can have at most 10 digits |
| REQ-006 | Dividing by zero shows an error (`DIVIDE_BY_ZERO`) instead of a result |
| REQ-007 | Invalid input is rejected with a specific error code and never crashes the server |
| REQ-008 | The HTTP API behaves exactly as described in `specs/api/openapi.yaml` |
| REQ-009 | The web app is served safely: correct content types, nothing outside `public/`, survives malformed URLs |
| REQ-010 | Editing keys work: AC clears, ⌫ deletes a digit, ± flips the sign, one decimal point per number |
| REQ-011 | Operations chain left to right, the last operator pressed wins, and a result can be used in the next calculation |
| REQ-012 | Everything can be done from the keyboard |
| REQ-013 | History lists past calculations (including errors) and a past result can be reused |
| REQ-014 | The app works on desktop and mobile without horizontal scrolling, console errors or serious accessibility violations |
| REQ-015 | Results are well-formed: no trailing zeros, never `-0` |
