import { test, expect, Page } from '@playwright/test';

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

async function mockLocalPreviewApis(page: Page) {
  await page.route(/\/api\/v1\//, async (route) => {
    const reqOrigin = route.request().headers()['origin'] || 'http://localhost:4173';
    const corsHeaders = {
      'access-control-allow-origin': reqOrigin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'access-control-allow-headers': 'Content-Type, Authorization',
    };
    if (route.request().method() === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: corsHeaders });
    }
    const url = route.request().url();
    if (url.includes('/health') || url.includes('/app-version')) {
      return route.fulfill({
        status: 200,
        headers: corsHeaders,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'ok',
          version: '1.0.3',
          minAppVersion: '1.0.0',
          data: { minVersion: '1.0.0', latestVersion: '1.0.3', updateRequired: false, forceUpdate: false },
        }),
      });
    }
    if (url.includes('/cms/business-config')) {
      return route.fulfill({
        status: 200,
        headers: corsHeaders,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: {} }),
      });
    }
    if (url.includes('/cms/homepage')) {
      return route.fulfill({
        status: 200,
        headers: corsHeaders,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            heroBanners: [],
            spotlightBanners: [],
            lookbookBanners: [],
            announcements: [],
            categories: [],
            featuredProducts: [],
            trendingProducts: [],
            newArrivals: [],
            jewelleryProducts: [],
            reviews: [],
          },
        }),
      });
    }
    return route.fulfill({
      status: 200,
      headers: corsHeaders,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: { data: [] } }),
    });
  });

  // Mock Clerk /v1/* XHRs so WebKit local preview does not trigger third-party cookie or 429 rate-limit failures
  await page.route(/clerk\.accounts\.dev\/v1\//, async (route) => {
    const reqOrigin = route.request().headers()['origin'] || 'http://localhost:4173';
    const clerkHeaders = {
      'access-control-allow-origin': reqOrigin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': '*',
    };
    if (route.request().method() === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: clerkHeaders });
    }
    return route.fulfill({
      status: 200,
      headers: clerkHeaders,
      contentType: 'application/json',
      body: JSON.stringify({ response: {}, client: null }),
    });
  });
}

test.describe('Stabilization V2: Safe Areas, Fixed Layers, Touch Rails, Auth & Admin', () => {
  test('1. Home: Safe-area insets, zero horizontal overflow, swipeable rails, BottomNav & WhatsApp non-overlap', async ({ page }) => {
    test.slow();
    const errors: string[] = [];
    page.on('pageerror', (err) => {
      const msg = err.message || String(err);
      if (!msg.includes('due to access control checks')) errors.push(msg);
    });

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
        await dismissIosBtn.click({ timeout: 4500 });
        await page.waitForTimeout(350);
      } catch {}
    }

    // 4. WhatsApp button sits strictly ABOVE BottomNav (zero overlap)
    const waBtn = page.locator('aside[aria-label="Quick Customer Support"] a');
    await expect(waBtn).toBeVisible({ timeout: 10000 });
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

    // Header respects --safe-top (40px)
    expect(backBox!.y).toBeGreaterThanOrEqual(40);

    await page.screenshot({ path: 'docs/media/v103_login_mobile_verified.png' });
  });

  test('2b. Auth Screens Spec: Sign In & Create Account across Phone, iPad & Desktop', async ({ page }) => {
    test.slow();
    await mockLocalPreviewApis(page);
    await page.addInitScript(`
      localStorage.setItem('sakshi_cookie_consent_choice', 'essential');
      localStorage.setItem('sakshi_ios_install_dismissed', 'true');
      ${injectSafeAreas}
    `);

    // 1) Phone Sign In (390x844 Web): Google/Apple visible, eye toggle works, 16px inputs, validation inline
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:4173/login', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.getByRole('button', { name: /continue with google/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /continue with apple/i })).toBeVisible();

    const inputFontSize = await page.locator('#signin-email').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(inputFontSize).toBeGreaterThanOrEqual(16);

    const pwdInput = page.locator('#signin-password');
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(pwdInput).toHaveAttribute('type', 'text');

    // Submit empty triggers friendly inline validation
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'docs/media/auth_phone_signin.png' });

    // 2) Phone Create Account (390x844 Web) + Live Password Strength Meter
    await page.getByRole('button', { name: 'Create an account' }).click();
    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
    await page.locator('#signup-password').fill('abc');
    await expect(page.getByText('Weak')).toBeVisible();
    await page.locator('#signup-password').fill('Sakshi@2026!');
    await expect(page.getByText('Strong')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'docs/media/auth_phone_signup.png' });

    // 3) Small Phone 320px & iPad Portrait 768px & iPad Landscape 1024px zero horizontal overflow
    for (const vp of [
      { width: 320, height: 568 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
    ]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(200);
      const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      expect(hasOverflow).toBe(false);
    }

    // 4) Desktop 1280x800 Two-Column Sign In & Create Account
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('http://localhost:4173/login', { waitUntil: 'load' });
    const heroBox = await page.locator('.auth-shell__hero').boundingBox();
    const sheetBox = await page.locator('.auth-shell__sheet').boundingBox();
    expect(heroBox).toBeTruthy();
    expect(sheetBox).toBeTruthy();
    expect(heroBox!.x).toBeLessThan(sheetBox!.x);
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'docs/media/auth_desktop_signin.png' });

    await page.getByRole('button', { name: 'Create an account' }).click();
    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'docs/media/auth_desktop_signup.png' });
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
    test.slow();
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

  test('6. Zero Console Errors, Page Errors, or HTTP 5xx across Customer & Admin routes', async ({ browser, browserName }) => {
    test.slow();
    const context = await browser.newContext({
      serviceWorkers: 'block',
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();

    try {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      const serverErrors: string[] = [];
      const notFoundUrls: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          const isThirdPartyClerkRateLimit =
            browserName === 'webkit' &&
            (text.includes('Status code: 429') || text.includes('status of 429') || text.includes('Load failed'));
          if (
            !isThirdPartyClerkRateLimit &&
            !text.includes('clerk') &&
            !text.includes('vercel') &&
            !text.includes('ERR_NAME_NOT_RESOLVED')
          ) {
            consoleErrors.push(text);
          }
        }
      });
      page.on('pageerror', (err) => {
        const msg = err.message || String(err);
        if (!msg.includes('clerk') && !msg.includes('due to access control checks')) {
          pageErrors.push(msg);
        }
      });
      page.on('response', (res) => {
        if (res.status() === 404) {
          notFoundUrls.push(`${res.status()} ${res.url()}`);
        }
        if (res.status() >= 500) {
          serverErrors.push(`${res.status()} ${res.url()}`);
        }
      });

      await mockLocalPreviewApis(page);

      const customerRoutes = [
        '/', '/shop', '/cart', '/login', '/wishlist', '/track-order',
        '/terms', '/privacy', '/refund-policy', '/shipping-policy', '/contact', '/nonexistent-404'
      ];

      for (const r of customerRoutes) {
        await page.goto(`http://localhost:4173${r}`, { waitUntil: 'load' });
        await page.waitForTimeout(250);
      }

      await page.goto('http://localhost:4174/login', { waitUntil: 'load' });
      await page.waitForTimeout(250);

      expect(notFoundUrls).toEqual([]);
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
      expect(serverErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
