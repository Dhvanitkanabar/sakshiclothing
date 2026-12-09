import { test, expect } from '@playwright/test';

const injectSafeAreas = `
  const applySafe = () => {
    const root = document.documentElement;
    if (!root) return;
    root.style.setProperty('--safe-top', '40px');
    root.style.setProperty('--safe-bottom', '24px');
  };
  if (document.documentElement) applySafe();
  else window.addEventListener('DOMContentLoaded', applySafe);
`;

test.describe('Stabilization V2: Safe Areas, Fixed Layers, Touch Rails, Auth & Admin', () => {
  test('1. Home: Safe-area insets, zero horizontal overflow, swipeable rails, BottomNav & WhatsApp non-overlap', async ({ page }) => {
    test.slow();
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(injectSafeAreas);

    await page.goto('http://localhost:4173/', { waitUntil: 'load' });
    // Wait long enough (1.6s) for CookieConsent to mount so we prove BottomNav stays unobstructed
    await page.waitForTimeout(1600);

    // 1. No horizontal overflow
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

    // 2. Announcement bar sits cleanly below 40px status bar (--safe-top)
    const pinBtn = page.locator('button[title="Check delivery timelines to your PIN code"]');
    await expect(pinBtn).toBeVisible();
    const pinRect = await pinBtn.boundingBox();
    expect(pinRect).toBeTruthy();
    expect(pinRect!.y).toBeGreaterThanOrEqual(40);

    // 3. BottomNav tap targets & elementFromPoint unobscured check (even while CookieConsent is visible!)
    const navChecks = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="Mobile Navigation"]');
      if (!nav) return [];
      const items = Array.from(nav.querySelectorAll('a, button'));
      return items.map((target) => {
        const rect = target.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const el = document.elementFromPoint(cx, cy);
        return {
          height: rect.height,
          isTopMost: Boolean(el && (target === el || target.contains(el))),
        };
      });
    });
    expect(navChecks.length).toBe(5);
    for (const item of navChecks) {
      expect(item.height).toBeGreaterThanOrEqual(48);
      expect(item.isTopMost).toBe(true);
    }

    // Dismiss CookieConsent / iOS install prompt (after proving BottomNav wasn't covered) so WhatsApp button appears cleanly above BottomNav
    const essentialBtn = page.getByRole('button', { name: /essential only/i });
    try {
      await essentialBtn.click({ timeout: 2500 });
      await page.waitForTimeout(300);
    } catch {}
    const dismissIosBtn = page.getByRole('button', { name: /dismiss installation prompt/i });
    const isIosUa = await page.evaluate(() => /iphone|ipad|ipod/i.test(navigator.userAgent));
    if (isIosUa) {
      try {
        await dismissIosBtn.click({ timeout: 3500 });
        await page.waitForTimeout(300);
      } catch {}
    }

    // 4. WhatsApp button sits strictly ABOVE BottomNav (zero overlap)
    await page.waitForTimeout(450);
    const waBtn = page.locator('aside[aria-label="Quick Customer Support"] a');
    await expect(waBtn).toBeVisible();
    const waBox = await waBtn.boundingBox();
    const bottomNavBox = await page.locator('nav[aria-label="Mobile Navigation"]').boundingBox();
    expect(waBox).toBeTruthy();
    expect(bottomNavBox).toBeTruthy();
    expect(waBox!.y + waBox!.height).toBeLessThanOrEqual(bottomNavBox!.y - 8);

    // 5. Horizontal category rail scrolls when scrolled horizontally
    const railsCount = await page.locator('.touch-rail').count();
    expect(railsCount).toBeGreaterThan(0);

    const railScrollMoved = await page.evaluate(() => {
      const rails = Array.from(document.querySelectorAll('.touch-rail')) as HTMLElement[];
      for (const rail of rails) {
        if (rail.scrollWidth > rail.clientWidth) {
          rail.scrollLeft = 140;
          if (rail.scrollLeft > 0) return true;
        }
      }
      return false;
    });
    expect(railScrollMoved).toBe(true);

    // 6. Opening CartDrawer hides FloatingWhatsApp automatically
    await page.locator('nav[aria-label="Mobile Navigation"] button[aria-label="Open Shopping Bag"]').click();
    await page.waitForTimeout(300);
    await expect(waBtn).toBeHidden();
    await page.locator('button[aria-label="Close Shopping Bag"]').click();
    await page.waitForTimeout(450);

    await page.screenshot({ path: 'docs/media/v103_home_mobile_verified.png' });
    expect(errors).toEqual([]);
  });

  test('2. Login: WebView hides Google/Apple, non-colliding header, footer at bottom, WhatsApp hidden', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(`
      window.SakshiNativeApp = {
        setSystemBarTheme: () => {},
        getAppVersion: () => '1.0.3'
      };
      ${injectSafeAreas}
    `);

    await page.goto('http://localhost:4173/login', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    await expect(page.getByRole('button', { name: /google/i })).toBeHidden();
    await expect(page.getByRole('button', { name: /apple/i })).toBeHidden();
    await expect(page.locator('aside[aria-label="Quick Customer Support"]')).toBeHidden();

    const backBox = await page.locator('a[aria-label="Back to store"]').boundingBox();
    const logoBox = await page.getByText('SAKSHI', { exact: true }).first().boundingBox();
    expect(backBox).toBeTruthy();
    expect(logoBox).toBeTruthy();
    expect(backBox!.x + backBox!.width).toBeLessThanOrEqual(logoBox!.x);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);

    await page.screenshot({ path: 'docs/media/v103_login_mobile_verified.png' });
  });

  test('3. Legal & Policy Pages: Clean copy with zero TODO/COD leftovers', async ({ page }) => {
    for (const route of ['/terms', '/privacy', '/refund-policy', '/shipping-policy']) {
      await page.goto(`http://localhost:4173${route}`, { waitUntil: 'load' });
      await page.locator('main h1, main h2, header').first().waitFor({ state: 'visible', timeout: 7000 });
      const bodyText = await page.locator('body').innerText();
      expect(bodyText.length).toBeGreaterThan(200);
      expect(bodyText).not.toContain('LAWYER_REVIEW');
      expect(bodyText).not.toContain('CA_REVIEW');
      expect(bodyText).not.toContain('Cash on Delivery');
      expect(bodyText).not.toContain('Express Shipping');
    }
  });

  test('4. Admin Dashboard Login: Zero console/page errors & safe inset layout', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(injectSafeAreas);

    await page.goto('http://localhost:4174/login', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(800);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);

    await page.screenshot({ path: 'docs/media/v103_admin_login_verified.png' });
  });

  test('5. Multi-Device Responsive Matrix (iPhone SE, Landscape, iPad, MacBook): Zero overflow & single-row nav', async ({ page }) => {
    const viewports = [
      { width: 320, height: 568 },
      { width: 844, height: 390 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ];
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto('http://localhost:4173/', { waitUntil: 'load' });
      await page.locator('header').first().waitFor({ state: 'visible', timeout: 7000 });
      await page.waitForTimeout(300);
      const metrics = await page.evaluate(() => {
        const header = document.querySelector('header');
        return {
          cw: document.documentElement.clientWidth,
          sw: document.documentElement.scrollWidth,
          headerH: header ? Math.round(header.getBoundingClientRect().height) : 0,
        };
      });
      expect(metrics.sw).toBeLessThanOrEqual(metrics.cw);
      expect(metrics.headerH).toBeGreaterThanOrEqual(50);
      expect(metrics.headerH).toBeLessThanOrEqual(84);
    }
  });
});
