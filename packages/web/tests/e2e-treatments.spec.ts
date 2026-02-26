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
// 1. /treatments — Dashboard loads with heading and navigation tabs
// ---------------------------------------------------------------------------
test('Treatment dashboard loads with heading and navigation tabs', async ({ page }) => {
  await loginAndGoto(page, '/treatments');

  // Main heading
  const heading = page.locator('h1').filter({ hasText: /zabieg/i });
  await expect(heading).toBeVisible({ timeout: 15000 });

  // TreatmentsNav links (6 tabs)
  await expect(page.locator('a[href="/treatments"]')).toBeVisible();
  await expect(page.locator('a[href="/treatments/calendar"]')).toBeVisible();
  await expect(page.locator('a[href="/treatments/map"]')).toBeVisible();
  await expect(page.locator('a[href="/treatments/reports"]')).toBeVisible();
  await expect(page.locator('a[href="/treatments/settings"]')).toBeVisible();
  await expect(page.locator('a[href="/treatments/new"]')).toBeVisible();
});

// ---------------------------------------------------------------------------
// 2. /treatments — Dashboard shows stat cards
// ---------------------------------------------------------------------------
test('Treatment dashboard shows stat cards', async ({ page }) => {
  await loginAndGoto(page, '/treatments');
  await expect(page.locator('h1').filter({ hasText: /zabieg/i })).toBeVisible({ timeout: 15000 });

  // Stat cards — look for treatment-related labels
  const statLabel = page.locator('text=/zabieg[oó]w|koszt|powierzchni|oczekuj|zaplanow/i');
  await expect(statLabel.first()).toBeVisible({ timeout: 10000 });
});

// ---------------------------------------------------------------------------
// 3. /treatments — Dashboard shows treatments table or empty state
// ---------------------------------------------------------------------------
test('Treatment dashboard shows treatments table or empty state', async ({ page }) => {
  await loginAndGoto(page, '/treatments');
  await expect(page.locator('h1').filter({ hasText: /zabieg/i })).toBeVisible({ timeout: 15000 });

  // Table with treatments or empty state message
  const table = page.locator('table');
  const emptyState = page.locator('text=/brak zabieg|dodaj pierwszy/i');
  await expect(table.first().or(emptyState.first())).toBeVisible({ timeout: 10000 });
});

// ---------------------------------------------------------------------------
// 4. /treatments — "Nowy zabieg" button is present
// ---------------------------------------------------------------------------
test('Treatment dashboard has "Nowy zabieg" action button', async ({ page }) => {
  await loginAndGoto(page, '/treatments');
  await expect(page.locator('h1').filter({ hasText: /zabieg/i })).toBeVisible({ timeout: 15000 });

  const addButton = page.locator('a, button').filter({ hasText: /nowy zabieg/i });
  await expect(addButton.first()).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 5. /treatments/new — Treatment type selector is visible
// ---------------------------------------------------------------------------
test('New treatment page shows treatment type selector', async ({ page }) => {
  await loginAndGoto(page, '/treatments/new');

  const heading = page.locator('h1').filter({ hasText: /nowy zabieg/i });
  await expect(heading).toBeVisible({ timeout: 15000 });

  // Should show treatment type names like Oprysk, Nawozenie, Orka
  const typeButton = page.locator('text=/oprysk|nawo[zż]enie|orka|siew|zbiory|wapnowanie/i');
  await expect(typeButton.first()).toBeVisible({ timeout: 10000 });
});

// ---------------------------------------------------------------------------
// 6. /treatments/new — Form has required fields and action buttons
// ---------------------------------------------------------------------------
test('New treatment page has form fields and action buttons', async ({ page }) => {
  await loginAndGoto(page, '/treatments/new');
  await expect(page.locator('h1').filter({ hasText: /nowy zabieg/i })).toBeVisible({ timeout: 15000 });

  // Field selector (select or combobox)
  const fieldSelect = page.locator('select, [role="combobox"]');
  await expect(fieldSelect.first()).toBeVisible({ timeout: 5000 });

  // Submit and cancel buttons
  const submitButton = page.locator('button').filter({ hasText: /zapisz zabieg/i });
  const cancelButton = page.locator('a, button').filter({ hasText: /anuluj/i });
  await expect(submitButton).toBeVisible({ timeout: 5000 });
  await expect(cancelButton).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 7. /treatments/settings — Treatment types list is visible
// ---------------------------------------------------------------------------
test('Treatment settings page shows treatment types list', async ({ page }) => {
  await loginAndGoto(page, '/treatments/settings');

  const heading = page.locator('h1').filter({ hasText: /ustawieni/i });
  await expect(heading).toBeVisible({ timeout: 15000 });

  // Should show treatment type names
  const typeItem = page.locator('text=/oprysk|nawo[zż]enie|orka|siew/i');
  await expect(typeItem.first()).toBeVisible({ timeout: 10000 });
});

// ---------------------------------------------------------------------------
// 8. /treatments/settings — "Dodaj typ zabiegu" button exists
// ---------------------------------------------------------------------------
test('Treatment settings page has add type button', async ({ page }) => {
  await loginAndGoto(page, '/treatments/settings');
  await expect(page.locator('h1').filter({ hasText: /ustawieni/i })).toBeVisible({ timeout: 15000 });

  const addButton = page.locator('button').filter({ hasText: /dodaj typ/i });
  await expect(addButton).toBeVisible({ timeout: 5000 });
});

// ---------------------------------------------------------------------------
// 9. TreatmentsNav allows navigation between sub-pages
// ---------------------------------------------------------------------------
test('TreatmentsNav allows navigation between treatment sub-pages', async ({ page }) => {
  await loginAndGoto(page, '/treatments');
  await expect(page.locator('h1').filter({ hasText: /zabieg/i })).toBeVisible({ timeout: 15000 });

  // Navigate to Calendar
  await page.locator('a[href="/treatments/calendar"]').click();
  await page.waitForURL('**/treatments/calendar', { timeout: 10000 });
  await expect(page.locator('h1').filter({ hasText: /kalendarz/i })).toBeVisible({ timeout: 10000 });

  // Navigate to Settings
  await page.locator('a[href="/treatments/settings"]').click();
  await page.waitForURL('**/treatments/settings', { timeout: 10000 });
  await expect(page.locator('h1').filter({ hasText: /ustawieni/i })).toBeVisible({ timeout: 10000 });

  // Navigate back to Dashboard
  await page.locator('a[href="/treatments"]').first().click();
  await page.waitForURL(/\/treatments$/, { timeout: 10000 });
  await expect(page.locator('h1').filter({ hasText: /zabieg/i })).toBeVisible({ timeout: 10000 });
});

// ---------------------------------------------------------------------------
// 10. Sidebar has treatments link
// ---------------------------------------------------------------------------
test('Sidebar navigation includes treatments link', async ({ page }) => {
  await loginAndGoto(page, '/treatments');

  // Sidebar should have a link to /treatments
  const sidebarLink = page.locator('nav a[href="/treatments"], aside a[href="/treatments"]');
  await expect(sidebarLink.first()).toBeVisible({ timeout: 15000 });
});

// ---------------------------------------------------------------------------
// 11. /treatments/calendar — Calendar page loads
// ---------------------------------------------------------------------------
test('Treatment calendar page loads with heading', async ({ page }) => {
  await loginAndGoto(page, '/treatments/calendar');

  const heading = page.locator('h1').filter({ hasText: /kalendarz/i });
  await expect(heading).toBeVisible({ timeout: 15000 });
});

// ---------------------------------------------------------------------------
// 12. /treatments/reports — Reports page loads
// ---------------------------------------------------------------------------
test('Treatment reports page loads with heading', async ({ page }) => {
  await loginAndGoto(page, '/treatments/reports');

  const heading = page.locator('h1').filter({ hasText: /raport/i });
  await expect(heading).toBeVisible({ timeout: 15000 });
});
