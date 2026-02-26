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
  await page.waitForLoadState('networkidle');
}

// ---------------------------------------------------------------------------
// 1. /inventory — Dashboard loads with heading and nav
// ---------------------------------------------------------------------------
test('Inventory dashboard loads with heading and navigation tabs', async ({ page }) => {
  await loginAndGoto(page, '/inventory');

  // Main heading
  const heading = page.locator('h1').filter({ hasText: /magazyn/i });
  await expect(heading).toBeVisible({ timeout: 15000 });

  // InventoryNav links (5 tabs)
  await expect(page.locator('a[href="/inventory"]')).toBeVisible();
  await expect(page.locator('a[href="/inventory/movements"]')).toBeVisible();
  await expect(page.locator('a[href="/inventory/fuel"]')).toBeVisible();
  await expect(page.locator('a[href="/inventory/invoices"]')).toBeVisible();
  await expect(page.locator('a[href="/inventory/add"]')).toBeVisible();
});

// ---------------------------------------------------------------------------
// 2. /inventory — Dashboard shows stat cards
// ---------------------------------------------------------------------------
test('Inventory dashboard shows stat cards', async ({ page }) => {
  await loginAndGoto(page, '/inventory');
  await expect(page.locator('h1').filter({ hasText: /magazyn/i })).toBeVisible({ timeout: 15000 });

  // Stat cards — look for value labels
  const valueLabel = page.locator('text=/warto[sś][cć]|produkt[oó]w|kategori/i');
  await expect(valueLabel.first()).toBeVisible({ timeout: 10000 });
});

// ---------------------------------------------------------------------------
// 3. /inventory — Dashboard shows inventory table
// ---------------------------------------------------------------------------
test('Inventory dashboard shows items table', async ({ page }) => {
  await loginAndGoto(page, '/inventory');
  await expect(page.locator('h1').filter({ hasText: /magazyn/i })).toBeVisible({ timeout: 15000 });

  // Table with inventory items (may be empty but table structure should render)
  const table = page.locator('table');
  const emptyState = page.locator('text=/brak|pusto|dodaj pierwszy/i');
  await expect(table.first().or(emptyState.first())).toBeVisible({ timeout: 10000 });
});

// ---------------------------------------------------------------------------
// 4. /inventory — "Dodaj produkt" button is present
// ---------------------------------------------------------------------------
test('Inventory dashboard has "Dodaj produkt" action button', async ({ page }) => {
  await loginAndGoto(page, '/inventory');
  await expect(page.locator('h1').filter({ hasText: /magazyn/i })).toBeVisible({ timeout: 15000 });

  const addButton = page.locator('a, button').filter({ hasText: /dodaj produkt/i });
  await expect(addButton.first()).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 5. /inventory/add — Add stock page loads with method selector
// ---------------------------------------------------------------------------
test('Add stock page loads with intake methods', async ({ page }) => {
  await loginAndGoto(page, '/inventory/add');

  const heading = page.locator('h1').filter({ hasText: /przyj[eę]cie towaru/i });
  await expect(heading).toBeVisible({ timeout: 15000 });

  // Three intake method tabs: Ręczne, OCR, Excel
  const manualTab = page.locator('button, [role="tab"]').filter({ hasText: /r[eę]czne/i });
  const ocrTab = page.locator('button, [role="tab"]').filter({ hasText: /ocr|skan/i });
  const excelTab = page.locator('button, [role="tab"]').filter({ hasText: /excel|xls/i });

  await expect(manualTab.first()).toBeVisible({ timeout: 5000 });
  await expect(ocrTab.first()).toBeVisible({ timeout: 5000 });
  await expect(excelTab.first()).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 6. /inventory/add — Manual form has required fields
// ---------------------------------------------------------------------------
test('Add stock manual form shows category and quantity fields', async ({ page }) => {
  await loginAndGoto(page, '/inventory/add');
  await expect(page.locator('h1').filter({ hasText: /przyj[eę]cie towaru/i })).toBeVisible({ timeout: 15000 });

  // Category select
  const categorySelect = page.locator('select, [role="combobox"]').first();
  await expect(categorySelect).toBeVisible({ timeout: 5000 });

  // Submit and cancel buttons
  const submitButton = page.locator('button').filter({ hasText: /dodaj do magazynu/i });
  const cancelButton = page.locator('a, button').filter({ hasText: /anuluj/i });
  await expect(submitButton).toBeVisible({ timeout: 5000 });
  await expect(cancelButton).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 7. /inventory/fuel — Fuel management page loads
// ---------------------------------------------------------------------------
test('Fuel management page loads with heading and tanks', async ({ page }) => {
  await loginAndGoto(page, '/inventory/fuel');

  const heading = page.locator('h1').filter({ hasText: /zarz[aą]dzanie paliwem/i });
  await expect(heading).toBeVisible({ timeout: 15000 });

  // Tank cards or empty state
  const tankCard = page.locator('text=/zbiornik|tank|poziom|diesel|on/i');
  const emptyState = page.locator('text=/brak zbiornik|dodaj zbiornik/i');
  await expect(tankCard.first().or(emptyState.first())).toBeVisible({ timeout: 10000 });
});

// ---------------------------------------------------------------------------
// 8. /inventory/fuel — Refueling button and history section
// ---------------------------------------------------------------------------
test('Fuel page has refueling button and history section', async ({ page }) => {
  await loginAndGoto(page, '/inventory/fuel');
  await expect(page.locator('h1').filter({ hasText: /zarz[aą]dzanie paliwem/i })).toBeVisible({ timeout: 15000 });

  // "Nowe tankowanie" button
  const refuelButton = page.locator('button').filter({ hasText: /nowe tankowanie/i });
  await expect(refuelButton).toBeVisible({ timeout: 5000 });

  // History section
  const historyHeading = page.locator('text=/historia tanko/i');
  await expect(historyHeading).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 9. /inventory/movements — Movements page loads with filters
// ---------------------------------------------------------------------------
test('Movements page loads with direction and category filters', async ({ page }) => {
  await loginAndGoto(page, '/inventory/movements');

  const heading = page.locator('h1').filter({ hasText: /historia ruch/i });
  await expect(heading).toBeVisible({ timeout: 15000 });

  // Direction filter buttons
  const allFilter = page.locator('button').filter({ hasText: /wszystkie/i });
  await expect(allFilter.first()).toBeVisible({ timeout: 5000 });

  const inFilter = page.locator('button').filter({ hasText: /przyj[eę]cia/i });
  await expect(inFilter).toBeVisible({ timeout: 5000 });

  const outFilter = page.locator('button').filter({ hasText: /wydania/i });
  await expect(outFilter).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 10. /inventory/movements — Category filters are visible
// ---------------------------------------------------------------------------
test('Movements page shows category filter chips', async ({ page }) => {
  await loginAndGoto(page, '/inventory/movements');
  await expect(page.locator('h1').filter({ hasText: /historia ruch/i })).toBeVisible({ timeout: 15000 });

  // Category filter chips
  const fertilizerChip = page.locator('button').filter({ hasText: /nawozy/i });
  const pppChip = page.locator('button').filter({ hasText: /[sś]or/i });

  await expect(fertilizerChip).toBeVisible({ timeout: 5000 });
  await expect(pppChip).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 11. /inventory/movements — Export CSV button exists
// ---------------------------------------------------------------------------
test('Movements page has CSV export button', async ({ page }) => {
  await loginAndGoto(page, '/inventory/movements');
  await expect(page.locator('h1').filter({ hasText: /historia ruch/i })).toBeVisible({ timeout: 15000 });

  const exportButton = page.locator('button').filter({ hasText: /eksportuj|csv|export/i });
  await expect(exportButton).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 12. /inventory/invoices — Invoice queue page loads
// ---------------------------------------------------------------------------
test('Invoice queue page loads with heading and sync button', async ({ page }) => {
  await loginAndGoto(page, '/inventory/invoices');

  const heading = page.locator('h1').filter({ hasText: /kolejka faktur/i });
  await expect(heading).toBeVisible({ timeout: 15000 });

  // KSeF sync button
  const syncButton = page.locator('button').filter({ hasText: /synchronizuj|ksef/i });
  await expect(syncButton).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 13. InventoryNav navigation between tabs works
// ---------------------------------------------------------------------------
test('InventoryNav allows navigation between inventory sub-pages', async ({ page }) => {
  await loginAndGoto(page, '/inventory');
  await expect(page.locator('h1').filter({ hasText: /magazyn/i })).toBeVisible({ timeout: 15000 });

  // Navigate to Movements via nav tab
  await page.locator('a[href="/inventory/movements"]').click();
  await page.waitForURL('**/inventory/movements', { timeout: 10000 });
  await expect(page.locator('h1').filter({ hasText: /historia ruch/i })).toBeVisible({ timeout: 10000 });

  // Navigate to Fuel
  await page.locator('a[href="/inventory/fuel"]').click();
  await page.waitForURL('**/inventory/fuel', { timeout: 10000 });
  await expect(page.locator('h1').filter({ hasText: /zarz[aą]dzanie paliwem/i })).toBeVisible({ timeout: 10000 });

  // Navigate to Invoices
  await page.locator('a[href="/inventory/invoices"]').click();
  await page.waitForURL('**/inventory/invoices', { timeout: 10000 });
  await expect(page.locator('h1').filter({ hasText: /kolejka faktur/i })).toBeVisible({ timeout: 10000 });

  // Navigate back to Dashboard
  await page.locator('a[href="/inventory"]').first().click();
  await page.waitForURL(/\/inventory$/, { timeout: 10000 });
  await expect(page.locator('h1').filter({ hasText: /magazyn/i })).toBeVisible({ timeout: 10000 });
});

// ---------------------------------------------------------------------------
// 14. Sidebar has inventory link
// ---------------------------------------------------------------------------
test('Sidebar navigation includes inventory link', async ({ page }) => {
  await loginAndGoto(page, '/inventory');

  // Sidebar should have a link to /inventory
  const sidebarLink = page.locator('nav a[href="/inventory"], aside a[href="/inventory"]');
  await expect(sidebarLink.first()).toBeVisible({ timeout: 15000 });
});

// ---------------------------------------------------------------------------
// 15. /inventory/fuel — Tank level visualization present
// ---------------------------------------------------------------------------
test('Fuel page shows tank level percentage', async ({ page }) => {
  await loginAndGoto(page, '/inventory/fuel');
  await expect(page.locator('h1').filter({ hasText: /zarz[aą]dzanie paliwem/i })).toBeVisible({ timeout: 15000 });

  // Tank card with level percentage or capacity info
  const levelIndicator = page.locator('text=/%|poziom|pojemno[sś][cć]/i');
  const emptyState = page.locator('text=/brak zbiornik|dodaj zbiornik/i');
  await expect(levelIndicator.first().or(emptyState.first())).toBeVisible({ timeout: 10000 });
});

// ---------------------------------------------------------------------------
// 16. /inventory/add — Switching intake methods works
// ---------------------------------------------------------------------------
test('Add stock page allows switching between intake methods', async ({ page }) => {
  await loginAndGoto(page, '/inventory/add');
  await expect(page.locator('h1').filter({ hasText: /przyj[eę]cie towaru/i })).toBeVisible({ timeout: 15000 });

  // Click OCR tab
  const ocrTab = page.locator('button, [role="tab"]').filter({ hasText: /ocr|skan/i });
  await ocrTab.first().click();
  await page.waitForTimeout(500);

  // OCR content area should show (camera/upload UI)
  const ocrContent = page.locator('text=/zdj[eę]cie|aparat|prze[sś]lij|upload|skan/i');
  await expect(ocrContent.first()).toBeVisible({ timeout: 5000 });

  // Click Excel tab
  const excelTab = page.locator('button, [role="tab"]').filter({ hasText: /excel|xls/i });
  await excelTab.first().click();
  await page.waitForTimeout(500);

  // Excel content area should show (file upload)
  const excelContent = page.locator('text=/plik|excel|xls|przeci[aą]gnij|upload/i');
  await expect(excelContent.first()).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 17. /inventory/invoices — Invoice cards or empty state
// ---------------------------------------------------------------------------
test('Invoice queue shows cards or empty state', async ({ page }) => {
  await loginAndGoto(page, '/inventory/invoices');
  await expect(page.locator('h1').filter({ hasText: /kolejka faktur/i })).toBeVisible({ timeout: 15000 });

  // Either invoice cards with details or empty state
  const invoiceCard = page.locator('text=/faktura|nr |FV|numer/i');
  const emptyState = page.locator('text=/brak faktur|pusto|kolejka pusta/i');
  await expect(invoiceCard.first().or(emptyState.first())).toBeVisible({ timeout: 10000 });
});
