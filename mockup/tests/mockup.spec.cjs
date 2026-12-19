const { test, expect } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const url = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const go = async (page, route) => page.locator(`#sidebar [data-route="${route}"]`).click();
async function unlock(page) {
  await page.getByLabel('Demo PIN', { exact: true }).fill('1234');
  await page.getByRole('button', { name: 'Unlock demo controls' }).click();
}

test('renders in an actual browser without global API collisions', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'Today’s screen time' })).toBeVisible();
  expect(await page.evaluate(() => window.top === window)).toBe(true);
  for (const route of ['apps', 'profiles', 'settings', 'privacy', 'help', 'today']) {
    await go(page, route);
    await expect(page.locator('main h1')).toBeVisible();
  }
  expect(errors).toEqual([]);
  await page.screenshot({ path: 'test-results/dashboard-desktop.png', fullPage: true });
});

test('edits budget, preserves usage and acknowledges exhaustion without resetting it', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('button', { name: 'Edit daily budget', exact: true }).click();
  await unlock(page);
  await page.getByLabel('Daily budget in minutes').fill('60');
  await page.getByRole('button', { name: 'Save daily budget', exact: true }).click();
  await expect(page.getByRole('img', { name: '42 of 60 minutes used', exact: true })).toBeVisible();
  await page.locator('#scenario').selectOption('exhausted');
  await page.getByRole('button', { name: 'View break screen' }).click();
  await page.getByRole('button', { name: 'Got it', exact: true }).click();
  await expect(page.getByRole('img', { name: '60 of 60 minutes used', exact: true })).toBeVisible();
});

test('app search, selection and child routes work', async ({ page }) => {
  await page.goto(url);
  await go(page, 'apps');
  await page.getByLabel('Find an app').fill('Minecraft');
  await expect(page.locator('.app-row:visible')).toHaveCount(1);
  await page.getByLabel('Select Minecraft', { exact: true }).check();
  await page.getByRole('button', { name: 'Save app selection' }).click();
  await unlock(page);
  await expect(page.locator('.selected-count')).toHaveText('4 selected');
  await go(page, 'profiles');
  await page.locator('[data-profile="2"]').click();
  await unlock(page);
  await expect(page.locator('main h1')).toContainText('Little Sprout');
  await go(page, 'privacy');
  await expect(page.getByRole('dialog')).toContainText('Guardian check');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.locator('main h1')).toContainText('Little Sprout');
});

test('onboarding and offline requests respond', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('button', { name: 'View onboarding' }).click();
  await page.getByRole('button', { name: 'Create a demo account' }).click();
  await page.getByLabel('Demo password (8+ characters)', { exact: true }).fill('fictional-demo');
  for (const checkbox of await page.locator('#signup input[type=checkbox]').all()) await checkbox.check();
  await page.getByRole('button', { name: 'Continue to verification' }).click();
  await page.getByRole('button', { name: 'Simulate verified email' }).click();
  await page.getByRole('button', { name: 'Continue with demo PIN' }).click();
  await page.locator('#monitor-optin').check();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Choose my apps' }).click();
  await expect(page.getByLabel('Find an app')).toBeVisible();
  await go(page, 'today');
  await page.getByRole('button', { name: 'Simulate offline' }).click();
  await go(page, 'privacy');
  await page.getByRole('button', { name: 'Request account export' }).click();
  await expect(page.getByRole('status')).toContainText('no cloud request has been submitted');
});

test('phone layout and dark theme remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'Today’s screen time' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Switch color theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.screenshot({ path: 'test-results/dashboard-mobile-dark.png', fullPage: true });
  await page.locator('#mobile-nav [data-route="settings"]').click();
  await expect(page.locator('main h1')).toContainText('A calmer phone');
});

test('static dashboard is visible even with JavaScript disabled', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'Today’s screen time' })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  await context.close();
});
