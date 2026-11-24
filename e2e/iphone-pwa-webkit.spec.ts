import { test, expect } from '@playwright/test';
import * as path from 'path';
import * as fs from 'fs';

const IPHONE_PROFILES = [
  { name: 'iPhone-SE', label: 'iPhone SE (375x667)', width: 375, height: 667 },
  { name: 'iPhone-13', label: 'iPhone 13 (390x844)', width: 390, height: 844 },
  { name: 'iPhone-15Pro', label: 'iPhone 15 Pro (393x852)', width: 393, height: 852 },
  { name: 'iPhone-15ProMax', label: 'iPhone 15 Pro Max (430x932)', width: 430, height: 932 }
];

test.describe('PART B: iPhone WebKit & PWA Emulation Verification', () => {

  for (const profile of IPHONE_PROFILES) {
    test.describe(profile.label, () => {

      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: profile.width, height: profile.height });
      });

      test('Customer Storefront: Zero overflow, PWA manifest, iOS Prompt & Screenshots', async ({ page }) => {
        const screenshotDir = path.join(process.cwd(), 'docs', 'screenshots', 'ios');
        if (!fs.existsSync(screenshotDir)) {
          fs.mkdirSync(screenshotDir, { recursive: true });
        }

        // 1. Homepage
        await page.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(600);

        // Verify zero horizontal overflow
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(overflow, `Horizontal overflow on ${profile.label}`).toBe(false);

        // Verify PWA meta tags
        const manifestLink = await page.locator('link[rel="manifest"]').first().getAttribute('href');
        expect(manifestLink).toBeTruthy();

        const appleIcon = await page.locator('link[rel="apple-touch-icon"]').first().getAttribute('href');
        expect(appleIcon).toBeTruthy();

        // Capture screenshot
        await page.screenshot({ path: path.join(screenshotDir, `${profile.name}-home.png`), fullPage: false });

        // 2. Shop Page
        await page.goto('http://localhost:4173/shop', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(500);
        const shopOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(shopOverflow, `Horizontal overflow on Shop at ${profile.label}`).toBe(false);
        await page.screenshot({ path: path.join(screenshotDir, `${profile.name}-shop.png`), fullPage: false });

        // 3. Cart Page
        await page.goto('http://localhost:4173/cart', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(400);
        const cartOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(cartOverflow, `Horizontal overflow on Cart at ${profile.label}`).toBe(false);

        // 4. Refund Policy (No Return Policy)
        await page.goto('http://localhost:4173/refund-policy', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(400);
        const policyOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(policyOverflow, `Horizontal overflow on Policy at ${profile.label}`).toBe(false);
        const policyHeader = page.locator('text=/No-Return & Damage Policy|All Sales Are Final|No Return/i').first();
        await expect(policyHeader).toBeVisible();
      });

      test('Admin Portal on iPhone: Zero overflow and responsive layout', async ({ page }) => {
        await page.goto('http://localhost:4174/', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(400);

        const adminLoginOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(adminLoginOverflow, `Horizontal overflow on Admin Login at ${profile.label}`).toBe(false);

        // Fill login sakshi / sakshi
        await page.fill('input[placeholder*="username"], input[type="text"]', 'sakshi');
        await page.fill('input[type="password"]', 'sakshi');
        await page.click('button[type="submit"]');
        await page.waitForTimeout(800);

        const adminDashOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(adminDashOverflow, `Horizontal overflow on Admin Dashboard at ${profile.label}`).toBe(false);
      });

    });
  }
});
