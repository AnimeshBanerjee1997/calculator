'use strict';

const { defineConfig, devices } = require('@playwright/test');
const { defineBddConfig } = require('playwright-bdd');

// Behaviour specs live in specs/features/*.feature; `bddgen` turns them into Playwright
// tests in .features-gen/ (generated, not committed) using the steps in test/e2e/.
const testDir = defineBddConfig({
  features: 'specs/features/**/*.feature',
  steps: 'test/e2e/**/*.js',
  outputDir: '.features-gen',
  missingSteps: 'fail-on-gen', // a scenario with no step definition fails fast
});

const PORT = 4173;
// Set BASE_URL to run against a deployed environment instead of a local server.
const BASE_URL = process.env.BASE_URL?.replace(/\/+$/, '');

// BROWSERS=all adds Firefox and WebKit (nightly); the default is Chromium only.
const allBrowsers = process.env.BROWSERS === 'all';

module.exports = defineConfig({
  testDir,
  timeout: 30_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI), // a stray test.only must never hide the rest of the suite
  retries: 0, // a flaky test is a bug to fix, not something to retry past
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'reports/e2e-junit.xml' }]]
    : 'list',
  use: {
    baseURL: BASE_URL ?? `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
    ...(allBrowsers
      ? [
        { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'] } },
        { name: 'desktop-webkit', use: { ...devices['Desktop Safari'] } },
        { name: 'mobile-webkit', use: { ...devices['iPhone 14'] } },
      ]
      : []),
  ],
  webServer: BASE_URL
    ? undefined
    : {
      command: 'node server.js',
      url: `http://127.0.0.1:${PORT}`,
      env: { PORT: String(PORT) },
      reuseExistingServer: false,
      timeout: 20_000,
    },
});
