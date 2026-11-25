/**
 * Automated Verification: Mobile App Layout, Flows, Safe Areas & Touch Rails
 */
import fs from 'fs';
import path from 'path';

describe('Mobile App Layout, Flows & Safe-Area Verification', () => {

  test('1. Customer & Admin Android MainActivity implement WindowInsetsCompat injection', () => {
    const customerMain = fs.readFileSync(
      path.resolve('android/app-customer/src/main/java/store/sakshiclothing/customer/MainActivity.java'),
      'utf8'
    );
    const adminMain = fs.readFileSync(
      path.resolve('android/app-admin/src/main/java/store/sakshiclothing/admin/MainActivity.java'),
      'utf8'
    );

    [customerMain, adminMain].forEach((content) => {
      expect(content).toContain('setupEdgeToEdgeAndWindowInsets');
      expect(content).toContain("root.style.setProperty('--safe-top'");
      expect(content).toContain("root.style.setProperty('--safe-bottom'");
      expect(content).toContain('WindowInsetsCompat.Type.systemBars()');
      expect(content).toContain('WindowInsetsCompat.Type.displayCutout()');
      expect(content).toContain('setOnChildScrollUpCallback');
    });
  });

  test('2. Customer & Admin index.css define safe-area fallbacks and touch rail utilities', () => {
    const customerCss = fs.readFileSync(path.resolve('frontend/customer/src/index.css'), 'utf8');
    const adminCss = fs.readFileSync(path.resolve('frontend/admin/src/index.css'), 'utf8');

    expect(customerCss).toContain('--safe-top: env(safe-area-inset-top, 0px);');
    expect(customerCss).toContain('--safe-bottom: env(safe-area-inset-bottom, 0px);');
    expect(customerCss).toContain('--bottom-nav-h: 60px;');
    expect(customerCss).toContain('.touch-rail');
    expect(customerCss).toContain('touch-action: pan-x pan-y;');

    expect(adminCss).toContain('--safe-top: env(safe-area-inset-top, 0px);');
    expect(adminCss).toContain('--safe-bottom: env(safe-area-inset-bottom, 0px);');
  });

  test('3. Floating WhatsApp button sits above bottom navigation and avoids collision', () => {
    const waContent = fs.readFileSync(
      path.resolve('frontend/customer/src/components/FloatingWhatsApp.tsx'),
      'utf8'
    );
    expect(waContent).toContain('var(--bottom-nav-h, 60px) + var(--safe-bottom, 0px) + 16px');
    expect(waContent).toContain('isHiddenPage');
  });

  test('4. BottomNav consumes --safe-bottom and enforces min 48px touch targets', () => {
    const navContent = fs.readFileSync(
      path.resolve('frontend/customer/src/components/BottomNav.tsx'),
      'utf8'
    );
    expect(navContent).toContain('var(--safe-bottom, env(safe-area-inset-bottom, 0px))');
    expect(navContent).toContain('min-h-[48px]');
  });

  test('5. StaggerGroup in motion.tsx does not force overflow-x-clip on horizontal rails', () => {
    const motionContent = fs.readFileSync(
      path.resolve('frontend/customer/src/lib/motion.tsx'),
      'utf8'
    );
    expect(motionContent).not.toContain('className={`overflow-x-clip ${className}`}');
    expect(motionContent).toContain('className={className}');
  });

  test('6. Admin dashboard includes global ErrorBoundary with recovery actions', () => {
    expect(fs.existsSync(path.resolve('frontend/admin/src/components/ErrorBoundary.tsx'))).toBe(true);
    const appContent = fs.readFileSync(path.resolve('frontend/admin/src/App.tsx'), 'utf8');
    expect(appContent).toContain('<ErrorBoundary>');
    expect(appContent).toContain('</ErrorBoundary>');
  });

  test('7. DebugOverlay is wired in customer App with ?debug=1 parameter support', () => {
    expect(fs.existsSync(path.resolve('frontend/customer/src/components/DebugOverlay.tsx'))).toBe(true);
    const appContent = fs.readFileSync(path.resolve('frontend/customer/src/App.tsx'), 'utf8');
    expect(appContent).toContain('<DebugOverlay />');
  });

});
