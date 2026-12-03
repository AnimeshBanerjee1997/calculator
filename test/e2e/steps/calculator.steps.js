'use strict';

// Step definitions for specs/features/*.feature. Keep steps small and reusable:
// a new scenario should rarely need a new step.

const { expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { Given, When, Then } = require('../fixtures');

// Letters used in "When I press" sequences for keys that aren't characters.
const KEY_SELECTORS = {
  '+': '[data-op="add"]',
  '-': '[data-op="subtract"]',
  '*': '[data-op="multiply"]',
  '/': '[data-op="divide"]',
  '.': '[data-action="decimal"]',
  '=': '[data-action="equals"]',
  C: '[data-action="clear"]',
  B: '[data-action="backspace"]',
  S: '[data-action="sign"]',
};

const value = (page) => page.locator('#value');
const expression = (page) => page.locator('#expression');
const latestHistory = (page) => page.locator('.history-item').first();

// ---- Given ----

// Takes consoleErrors so console listeners are attached before the page loads.
Given('the calculator is open', async ({ page, consoleErrors }) => {
  void consoleErrors;
  await page.goto('/');
  await expect(value(page)).toHaveText('0');
});

Given('the server takes {int} ms to answer', async ({ page }, ms) => {
  await page.route('**/api/calculate', async (route) => {
    await new Promise((r) => setTimeout(r, ms));
    await route.continue();
  });
});

Given('the color scheme is {string}', async ({ page }, colorScheme) => {
  await page.emulateMedia({ colorScheme });
});

// ---- When ----

// Clicks each on-screen key in turn: digits, + - * / . =, C (AC), B (⌫), S (±).
When('I press {string}', async ({ page }, sequence) => {
  for (const ch of sequence) {
    const selector = /\d/.test(ch) ? `[data-digit="${ch}"]` : KEY_SELECTORS[ch];
    if (!selector) throw new Error(`No key for "${ch}" in "${sequence}"`);
    await page.click(`#keys ${selector}`);
  }
});

When('I type {string} on the keyboard', async ({ page }, text) => {
  await page.keyboard.type(text);
});

When('I press the {string} key', async ({ page }, key) => {
  await page.keyboard.press(key);
});

When('I click the latest history entry', async ({ page }) => {
  await latestHistory(page).click();
});

When('I clear the history', async ({ page }) => {
  await page.click('#historyClear');
});

// ---- Then ----

Then('the display shows {string}', async ({ page }, text) => {
  await expect(value(page)).toHaveText(text);
});

// No auto-wait: checks the display at this exact moment.
Then('the display immediately shows {string}', async ({ page }, text) => {
  expect(await value(page).textContent()).toBe(text);
});

Then('the expression shows {string}', async ({ page }, text) => {
  await expect(expression(page)).toHaveText(text);
});

Then('the expression is empty', async ({ page }) => {
  await expect(expression(page)).toHaveText('');
});

Then('the notice says {string}', async ({ page }, text) => {
  await expect(page.locator('#notice')).toHaveText(text);
});

Then('the display is in the error state', async ({ page }) => {
  await expect(page.locator('#display')).toHaveClass(/error/);
});

Then('the display is not in the error state', async ({ page }) => {
  await expect(page.locator('#display')).not.toHaveClass(/error/);
});

Then('the digit meter shows {string}', async ({ page }, text) => {
  await expect(page.locator('#digitMeter')).toHaveText(text);
});

Then('the history is empty', async ({ page }) => {
  await expect(page.locator('#historyEmpty')).toBeVisible();
  await expect(page.locator('.history-item')).toHaveCount(0);
});

Then('the history has {int} entries', async ({ page }, count) => {
  await expect(page.locator('.history-item')).toHaveCount(count);
});

Then('the latest history entry contains {string}', async ({ page }, text) => {
  await expect(latestHistory(page)).toContainText(text);
});

Then('the latest error in history contains {string}', async ({ page }, text) => {
  await expect(page.locator('.history-item.is-error').first()).toContainText(text);
});

Then('the page does not scroll horizontally', async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

Then('there are no console errors', async ({ consoleErrors }) => {
  expect(consoleErrors).toEqual([]);
});

Then('the page has no serious accessibility violations', async ({ page }) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const serious = violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(serious, serious.join('\n')).toEqual([]);
});
