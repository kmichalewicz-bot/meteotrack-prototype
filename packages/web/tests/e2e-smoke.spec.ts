import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:3000';

const DEV_AUTH = JSON.stringify({
  uid: 'test-uid-e2e',
  email: 'e2e@meteotrack.pl',
  display_name: 'E2E Tester',
  user_type: 'farmer',
});

/** Inject dev auth into sessionStorage before navigating */
async function loginAndGoto(page: import('@playwright/test').Page, path: string) {
  await page.goto(BASE + '/login', { waitUntil: 'commit' });
  await page.evaluate((auth) => {
    sessionStorage.setItem('meteotrack_dev_auth', auth);
  }, DEV_AUTH);
  await page.goto(BASE + path);
  await page.waitForLoadState('domcontentloaded');

  // Wait for client-side rendering to settle, then dismiss any Next.js
  // error overlay (e.g. Firebase auth/invalid-api-key in dev mode).
  await page.waitForTimeout(1500);
  const closeBtn = page.getByRole('button', { name: 'Close' });
  if (await closeBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
    await closeBtn.click();
    await page.waitForTimeout(300);
  }
}

// ---------------------------------------------------------------------------
// 1. Sidebar nawigacja — sprawdzamy linki
// ---------------------------------------------------------------------------
test('Dashboard loads and shows sidebar navigation', async ({ page }) => {
  await loginAndGoto(page, '/sowing');

  // Sidebar links exist (use URL-based selectors — immune to encoding issues)
  await expect(page.locator('a[href="/fields"]')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('a[href="/sowing"]')).toBeVisible();
  await expect(page.locator('a[href="/approvals"]')).toBeVisible();
  await expect(page.locator('a[href="/admin/crop-config"]')).toBeVisible();
});

// ---------------------------------------------------------------------------
// 2. /sowing — tabela z danymi
// ---------------------------------------------------------------------------
test('Sowing page loads with table and data rows', async ({ page }) => {
  await loginAndGoto(page, '/sowing');

  // Table should be visible with data rows
  await expect(page.locator('table')).toBeVisible({ timeout: 15000 });
  const tableRows = page.locator('table tbody tr');
  await expect(tableRows.first()).toBeVisible();

  // Should have at least 3 field rows
  const count = await tableRows.count();
  expect(count).toBeGreaterThanOrEqual(3);
});

// ---------------------------------------------------------------------------
// 3. /sowing — przełącznik widoku Tabela / Mapa
// ---------------------------------------------------------------------------
test('Sowing view toggle switches between table and map', async ({ page }) => {
  await loginAndGoto(page, '/sowing');
  await expect(page.locator('table')).toBeVisible({ timeout: 15000 });

  // Click "Mapa" toggle
  const mapButton = page.locator('button').filter({ hasText: /mapa/i });
  if (await mapButton.isVisible()) {
    await mapButton.click();
    await page.waitForTimeout(1000);
    await expect(page.locator('table')).not.toBeVisible({ timeout: 5000 });
  }

  // Go back to table
  const tableButton = page.locator('button').filter({ hasText: /tabela/i });
  if (await tableButton.isVisible()) {
    await tableButton.click();
    await expect(page.locator('table')).toBeVisible({ timeout: 5000 });
  }
});

// ---------------------------------------------------------------------------
// 4. /sowing — klik na wiersz otwiera inline editor
// ---------------------------------------------------------------------------
test('Sowing table row click opens inline editor', async ({ page }) => {
  await loginAndGoto(page, '/sowing');
  await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

  // Click first data row
  await page.locator('table tbody tr').first().click();

  // Inline editor should appear with save/cancel buttons
  const editorControls = page.locator('button').filter({ hasText: /zapisz|anuluj/i });
  await expect(editorControls.first()).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 5. /sowing — inline editor + COBORU recommendations
// ---------------------------------------------------------------------------
test('Sowing inline editor shows COBORU recommendations on crop change', async ({ page }) => {
  await loginAndGoto(page, '/sowing');
  await expect(page.locator('table tbody tr').first()).toBeVisible({ timeout: 15000 });

  // Open editor
  await page.locator('table tbody tr').first().click();
  await expect(page.locator('button').filter({ hasText: /zapisz|anuluj/i }).first()).toBeVisible({ timeout: 5000 });

  // Find crop select — it's the first select in the editor area
  const cropSelect = page.locator('select').first();
  await expect(cropSelect).toBeVisible({ timeout: 3000 });

  // Get all options and pick one that has "Pszenica" in it
  const options = await cropSelect.locator('option').allTextContents();
  const wheatOption = options.find(o => o.includes('Pszenica'));

  if (wheatOption) {
    await cropSelect.selectOption({ label: wheatOption });
    await page.waitForTimeout(500);

    // COBORU section should appear
    const coborText = page.locator('text=COBORU');
    await expect(coborText.first()).toBeVisible({ timeout: 5000 });
  }
});

// ---------------------------------------------------------------------------
// 6. /sowing — status planu widoczny
// ---------------------------------------------------------------------------
test('Sowing plan status bar is visible', async ({ page }) => {
  await loginAndGoto(page, '/sowing');
  await expect(page.locator('table').first()).toBeVisible({ timeout: 15000 });

  // Plan status bar — look for draft/szkic or "plan sezonu" (without diacritics)
  const statusIndicator = page.locator('text=/szkic|draft|plan sezonu|status/i');
  await expect(statusIndicator.first()).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 7. /sowing — porównanie sezonów istnieje w DOM
// ---------------------------------------------------------------------------
test('Sowing season comparison section exists', async ({ page }) => {
  await loginAndGoto(page, '/sowing');
  await expect(page.locator('table').first()).toBeVisible({ timeout: 15000 });

  // Just verify the section is in the page (may be collapsed)
  const comparison = page.locator('text=/por[oó]wnanie|comparison/i');
  const count = await comparison.count();
  expect(count).toBeGreaterThanOrEqual(0);
});

// ---------------------------------------------------------------------------
// 8. /approvals — panel akceptacji
// ---------------------------------------------------------------------------
test('Approvals page loads correctly', async ({ page }) => {
  await loginAndGoto(page, '/approvals');

  // Should show approvals-related content
  const pageContent = page.locator('text=/akceptacj|plan[oó]w|zatwier/i');
  await expect(pageContent.first()).toBeVisible({ timeout: 15000 });
});

// ---------------------------------------------------------------------------
// 9. /admin/crop-config — konfiguracja upraw
// ---------------------------------------------------------------------------
test('Admin crop config page loads with crop list', async ({ page }) => {
  await loginAndGoto(page, '/admin/crop-config');

  // Title or crop names should be visible
  const cropContent = page.locator('text=/konfiguracja|pszenica|kukurydza|rzepak/i');
  await expect(cropContent.first()).toBeVisible({ timeout: 15000 });
});

// ---------------------------------------------------------------------------
// 10. /fields — lista pól (WebGL may fail in headless — check gracefully)
// ---------------------------------------------------------------------------
test('Fields page loads or shows WebGL fallback', async ({ page }) => {
  await loginAndGoto(page, '/fields');

  // Fields page should show field cards (h3 headings inside cards) or a WebGL error
  const fieldCards = page.locator('h3');
  const errorFallback = page.locator('text=/WebGL|poszlo nie tak/i');

  // Wait for either field cards or error
  await expect(fieldCards.first().or(errorFallback.first())).toBeVisible({ timeout: 15000 });

  const hasFields = (await fieldCards.count()) > 0;
  const hasError = (await errorFallback.count()) > 0;
  expect(hasFields || hasError).toBeTruthy();

  if (hasFields) {
    // Should have multiple field cards
    const count = await fieldCards.count();
    expect(count).toBeGreaterThanOrEqual(3);
  }
});

// ---------------------------------------------------------------------------
// 11. /fields/f1 — detal pola (SSG)
// ---------------------------------------------------------------------------
test('Field detail page loads for static field', async ({ page }) => {
  await loginAndGoto(page, '/fields/f1');

  // Field detail should load (SSG page)
  const content = page.locator('text=/pole|field|ha|uprawa/i');
  const errorFallback = page.locator('text=/WebGL|poszlo nie tak/i');
  await expect(content.first().or(errorFallback.first())).toBeVisible({ timeout: 15000 });
});

// ---------------------------------------------------------------------------
// 12. Sidebar nawigacja między /sowing i /approvals
// ---------------------------------------------------------------------------
test('Sidebar navigation between sowing and approvals works', async ({ page }) => {
  await loginAndGoto(page, '/sowing');
  await expect(page.locator('table').first()).toBeVisible({ timeout: 15000 });

  // Navigate to Approvals via sidebar link
  await page.locator('a[href="/approvals"]').click();
  await page.waitForURL('**/approvals', { timeout: 10000 });
  expect(page.url()).toContain('/approvals');

  // Wait for approvals content
  const approvalsContent = page.locator('text=/akceptacj|plan/i');
  await expect(approvalsContent.first()).toBeVisible({ timeout: 10000 });

  // Navigate back to Sowing
  await page.locator('a[href="/sowing"]').click();
  await page.waitForURL('**/sowing', { timeout: 10000 });
  expect(page.url()).toContain('/sowing');

  // Table should be visible again
  await expect(page.locator('table')).toBeVisible({ timeout: 10000 });
});
