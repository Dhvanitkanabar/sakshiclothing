import { test, expect } from '@playwright/test';

// Required viewports: 360x640, 390x844, 412x915, 768x1024, 1024x768, 1280x800, 1536x864, plus phone landscapes
const VIEWPORTS = [
  { name: '360x640 (Compact Phone)', width: 360, height: 640 },
  { name: '640x360 (Compact Phone Landscape)', width: 640, height: 360 },
  { name: '390x844 (Standard Phone - iPhone/Pixel)', width: 390, height: 844 },
  { name: '844x390 (Standard Phone Landscape)', width: 844, height: 390 },
  { name: '412x915 (Modern Android - Galaxy/Pixel XL)', width: 412, height: 915 },
  { name: '915x412 (Modern Android Landscape)', width: 915, height: 412 },
  { name: '768x1024 (Tablet Portrait - iPad)', width: 768, height: 1024 },
  { name: '1024x768 (Tablet Landscape / Netbook)', width: 1024, height: 768 },
  { name: '1280x800 (Laptop / Desktop)', width: 1280, height: 800 },
  { name: '1536x864 (Large Desktop Monitor)', width: 1536, height: 864 }
];

test.describe('STAGE 1: Full Responsive & Functional Pass (Storefront & Admin)', () => {

  for (const vp of VIEWPORTS) {
    test.describe(`Viewport: ${vp.name}`, () => {

      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
      });

      test('Customer Storefront: Zero overflow, key components & interaction', async ({ page }) => {
        const consoleErrors: string[] = [];
        page.on('console', msg => {
          if (msg.type() === 'error' && !msg.text().includes('favicon') && !msg.text().includes('net::ERR_')) {
            consoleErrors.push(msg.text());
          }
        });

        // 1. Home
        await page.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(600);

        // Assert zero horizontal overflow
        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(overflow, `Horizontal overflow detected on Homepage at ${vp.width}x${vp.height}`).toBe(false);

        // Brand wordmark visible
        await expect(page.locator('header a:has-text("SAKSHI")').first()).toBeVisible();

        // Check PIN code modal
        const pinBtn = page.locator('button:has-text("Check Delivery PIN"), button:has-text("PIN")').first();
        if (await pinBtn.isVisible()) {
          await pinBtn.click();
          await page.waitForTimeout(300);
          const pinModal = page.locator('text=/Delivery Availability|Enter 6-digit/i').first();
          await expect(pinModal).toBeVisible();
          // Close modal
          const closeBtn = page.locator('button[aria-label="Close dialog"], button:has(svg.lucide-x)').first();
          if (await closeBtn.isVisible()) {
            await closeBtn.click();
          } else {
            await page.keyboard.press('Escape');
          }
          await page.waitForTimeout(300);
        }

        // 2. Shop Page
        await page.goto('http://localhost:4173/shop', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(400);
        const shopOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(shopOverflow, `Horizontal overflow on Shop at ${vp.width}x${vp.height}`).toBe(false);

        // 3. Product Details Page (navigate via catalog link)
        const productLink = page.locator('a[href^="/product/"]').first();
        if (await productLink.isVisible()) {
          await productLink.click();
          await page.waitForTimeout(500);
          const productOverflow = await page.evaluate(() => {
            return document.documentElement.scrollWidth > document.documentElement.clientWidth;
          });
          expect(productOverflow, `Horizontal overflow on ProductDetails at ${vp.width}x${vp.height}`).toBe(false);
        }

        // 4. Cart Page
        await page.goto('http://localhost:4173/cart', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(400);
        const cartOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(cartOverflow, `Horizontal overflow on Cart at ${vp.width}x${vp.height}`).toBe(false);

        // 5. Auth / Patron Access Page (responsive login form)
        await page.goto('http://localhost:4173/login', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(400);
        const loginOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(loginOverflow, `Horizontal overflow on Login at ${vp.width}x${vp.height}`).toBe(false);

        // 6. Refund Policy Page (No Returns Policy verification)
        await page.goto('http://localhost:4173/refund-policy', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(400);
        const policyOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(policyOverflow, `Horizontal overflow on Refund Policy at ${vp.width}x${vp.height}`).toBe(false);
        const policyHeader = page.locator('text=/No-Return & Damage Policy|All Sales Are Final|No Return/i').first();
        await expect(policyHeader).toBeVisible();
      });

      test('Admin Portal: Responsive layout, login form, and navigation', async ({ page }) => {
        // Admin Login
        await page.goto('http://localhost:4174/', { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(400);

        const adminLoginOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(adminLoginOverflow, `Horizontal overflow on Admin Login at ${vp.width}x${vp.height}`).toBe(false);

        // Login with sakshi / sakshi
        await page.fill('input[placeholder*="username"], input[type="text"]', 'sakshi');
        await page.fill('input[type="password"]', 'sakshi');
        await page.click('button[type="submit"]');
        await page.waitForTimeout(800);

        // Assert zero horizontal overflow in admin dashboard
        const dashboardOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > document.documentElement.clientWidth;
        });
        expect(dashboardOverflow, `Horizontal overflow on Admin Dashboard at ${vp.width}x${vp.height}`).toBe(false);
      });

    });
  }
});
