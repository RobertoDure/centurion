import { expect, test } from '@playwright/test';

/**
 * The landing page is the entry document: it must render the pitch and hand the
 * visitor over to the dashboard.
 */
test('landing page describes the system and links to the dashboard', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { level: 1, name: /One log in, one judgment out/ }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Three question types, one shared schema.' }),
  ).toBeVisible();

  await page
    .getByRole('link', { name: /Open the dashboard/i })
    .first()
    .click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Rules' })).toBeVisible();
});

/**
 * Theme: the toggle cycles system -> light -> dark, the class lands on <html>
 * and the choice survives a reload.
 */
test('theme toggle switches to dark and remembers it', async ({ page }) => {
  await page.goto('/dashboard');
  const toggle = page.getByRole('button', { name: /^Theme:/ });
  await expect(toggle).toHaveAttribute('aria-label', 'Theme: system. Switch to light theme.');

  await toggle.click(); // -> light
  await expect(page.locator('html')).not.toHaveClass(/dark/);

  await toggle.click(); // -> dark
  await expect(page.locator('html')).toHaveClass(/dark/);
  // color-scheme is declared by the .dark token block, so form controls follow it.
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe(
    'dark',
  );

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: /^Theme:/ })).toHaveAttribute(
    'aria-label',
    'Theme: dark. Switch to system theme.',
  );
});

/**
 * Smoke test for the dashboard (T7.7): create a rule, dry-run it in the test
 * panel, then observe the live SSE flag stream and the flag history.
 */
test('creates a rule, shows the test verdict, and surfaces a live flag', async ({ page }) => {
  const ruleName = `E2E rule ${Date.now()}`;

  await page.goto('/dashboard/rules/new');
  await expect(page.getByRole('heading', { name: 'New rule' })).toBeVisible();

  await page.getByLabel('Name').fill(ruleName);
  await page.getByRole('button', { name: /2\. Question/ }).click();
  await page
    .getByLabel('Instructions')
    .fill('Does this log describe a payment failure that needs follow-up?');
  await page.getByText('Noul', { exact: true }).click();
  await page.getByRole('button', { name: /3\. Condition/ }).click();
  await page.getByLabel('Threshold (0 to 1)').fill('0.5');

  // T7.3 test panel: a dry run returns a typed answer and a verdict.
  await page.getByRole('button', { name: /5\. Test/ }).click();
  await page.getByRole('button', { name: 'Run test' }).click();
  await expect(page.getByTestId('rule-test-result')).toContainText('TRIGGERED');

  await page.getByRole('button', { name: 'Save rule' }).click();
  await expect(page.getByRole('heading', { name: 'Rules' })).toBeVisible();
  await expect(page.getByText(ruleName)).toBeVisible();

  // T7.5 live feed: a flag.created event appears on the SSE stream.
  await page.goto('/dashboard/live');
  await expect(page.getByRole('heading', { name: 'Live feed' })).toBeVisible();
  await expect(page.locator('[data-testid="live-flags"] li').first()).toBeVisible({
    timeout: 30_000,
  });

  // T7.5 flags page: history rows expose the answer details.
  await page.goto('/dashboard/flags');
  await expect(page.getByRole('heading', { name: 'Flags' })).toBeVisible();
  const firstRow = page.locator('tbody tr').first();
  await expect(firstRow).toBeVisible();
  await firstRow.getByRole('button', { name: 'Details' }).click();
  const drawer = page.getByRole('dialog', { name: 'Flag details' });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('heading', { name: 'Answer' })).toBeVisible();
});
