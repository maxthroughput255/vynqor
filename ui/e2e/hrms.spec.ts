import { expect, test } from '@playwright/test';

test.describe('OceanHR Enterprise End-to-End Smoke Flow', () => {
  test('signs in, collapses sidebar, navigates via Ctrl+K, and opens enterprise modules', async ({ page }) => {
    await page.goto('/');

    // Use Quick Login account button on LoginCard
    await expect(page.getByText('Workforce & People Operations')).toBeVisible();
    await page.getByRole('button', { name: /Elena Rostova/i }).click();

    await expect(page.getByRole('heading', { name: 'Analytics Overview' })).toBeVisible();

    // Collapse desktop sidebar rail and confirm persistence on reload
    await page.getByRole('button', { name: 'Collapse navigation drawer' }).click();
    await expect(page.getByRole('button', { name: 'Expand navigation drawer' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Expand navigation drawer' })).toBeVisible();

    // Open Command Palette via Ctrl+K and jump to Shift Schedules
    await page.keyboard.press('Control+k');
    const paletteInput = page.getByRole('dialog', { name: 'Workspace command palette' }).getByRole('textbox');
    await paletteInput.fill('Shift Schedules');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/shifts/);
    await expect(page.getByRole('heading', { name: 'Shift Scheduling & Roster Swaps' })).toBeVisible();

    // Verify Executive Analytics tab renders LineChart & HeatmapChart
    await page.goto('/overview');
    await page.getByRole('tab', { name: 'Executive People Analytics' }).click();
    await expect(page.getByText('Department Attendance & Capacity Matrix')).toBeVisible();

    // Verify Compliance Training & Assets routes
    await page.goto('/training');
    await expect(page.getByRole('heading', { name: 'Compliance Training & Certifications' })).toBeVisible();

    await page.goto('/assets');
    await expect(page.getByRole('heading', { name: 'IT Asset & Equipment Inventory' })).toBeVisible();
  });
});
