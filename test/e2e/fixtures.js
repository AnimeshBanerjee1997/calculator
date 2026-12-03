'use strict';

// Shared fixtures for the BDD steps. Steps get these by name, like Playwright tests.

const { test: base, createBdd } = require('playwright-bdd');

const test = base.extend({
  // Collects console errors and uncaught exceptions from the moment the page opens.
  consoleErrors: async ({ page }, use) => {
    const errors = [];
    page.on('console', (m) => {
      // Web fonts can fail offline or behind a proxy; that isn't an app error.
      if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    await use(errors);
  },
});

module.exports = { test, ...createBdd(test) };
