'use strict';

// Loads specs/api/openapi.yaml and checks responses against it. Tests never hard-code
// the response shape: if code and spec disagree, the test fails and one of them is wrong.

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert');
const YAML = require('yaml');
const Ajv2020 = require('ajv/dist/2020');

const SPEC_PATH = path.join(__dirname, '..', '..', 'specs', 'api', 'openapi.yaml');
const spec = YAML.parse(fs.readFileSync(SPEC_PATH, 'utf8'));

// OpenAPI 3.1 schemas are JSON Schema 2020-12. Expose components.schemas as $defs
// so the spec's own $refs resolve without a separate OpenAPI library.
const ajv = new Ajv2020({ allErrors: true, strict: false });
ajv.addSchema(
  JSON.parse(JSON.stringify({ $defs: spec.components.schemas }).replaceAll('#/components/schemas/', 'openapi#/$defs/')),
  'openapi',
);

const validators = new Map();

function operationFor(route, method) {
  const op = spec.paths[route]?.[method.toLowerCase()];
  assert.ok(op, `${method} ${route} is not in the API spec`);
  return op;
}

function responseValidator(route, method, status) {
  const key = `${method} ${route} ${status}`;
  if (!validators.has(key)) {
    const response = operationFor(route, method).responses[String(status)];
    assert.ok(response, `${method} ${route} returned ${status}, which the spec does not document`);
    const schema = response.content['application/json'].schema;
    validators.set(key, ajv.compile({ $ref: schema.$ref.replace('#/components/schemas/', 'openapi#/$defs/') }));
  }
  return validators.get(key);
}

// Fails unless `status` is documented for this operation and `body` matches its schema.
function assertMatchesSpec({ route = '/api/calculate', method = 'POST', status, body }) {
  const validate = responseValidator(route, method, status);
  assert.ok(validate(body),
    `${method} ${route} ${status} response does not match the spec: ${ajv.errorsText(validate.errors)}\n` +
    `body: ${JSON.stringify(body)}`);
}

// Every named request example paired with the response example of the same name.
function examples(route = '/api/calculate', method = 'POST') {
  const op = operationFor(route, method);
  const requests = {
    ...op.requestBody.content['application/json'].examples,
    ...op['x-negative-examples'],
  };
  return Object.entries(requests).map(([name, req]) => {
    const match = Object.entries(op.responses).find(([, r]) => r.content?.['application/json']?.examples?.[name]);
    assert.ok(match, `request example "${name}" has no response example with the same name`);
    const [status, response] = match;
    return {
      name,
      summary: req.summary || name,
      request: req.value,
      status: Number(status),
      response: response.content['application/json'].examples[name].value,
    };
  });
}

module.exports = { spec, SPEC_PATH, assertMatchesSpec, examples };
