# Sakshi Clothing App Shell, System Bars & Safe Area Architecture

**Document Version:** 1.0.0  
**Target Environments:** Android 10 - Android 16 (API 29 - 36), Mobile Web, PWA, iOS  
**Branch:** `fix/app-shell-and-redesign`

---

## 1. Executive Summary & Root Cause Diagnosis

This document defines the unified App Shell architecture for Sakshi Clothing customer storefront and admin dashboard apps, eliminating status-bar overlaps, bottom-navigation collisions, touch-rail lockups, and keyboard obscuration.

### Verified Root Causes from Real-Phone Screenshots

| Screenshot | Observed Failure | Root Cause (File & Line) | Architecture Fix |
| :--- | :--- | :--- | :--- |
| **01 (Home)** | Category rail not swiping; announcement bar under status bar; WhatsApp button behind bottom nav; COD text shown. | 1. `Navbar.tsx:19` hardcodes COD in `ANNOUNCEMENTS`.<br>2. `Navbar.tsx:400` lacked `--safe-top` padding.<br>3. `FloatingWhatsApp.tsx:15` uses `bottom-6` colliding with `BottomNav` (60px).<br>4. `motion.tsx:259` forced `overflow-x-clip`.<br>5. `MainActivity.java:110` `SwipeRefreshLayout` intercepted horizontal gestures. | Inset `--safe-top` into sticky header; move WhatsApp button to `bottom = calc(--bottom-nav-h + --safe-bottom + 16px)`; remove `overflow-x-clip`; add `touch-action: pan-x pan-y`; remove COD from copy. |
| **02 (Login)** | Header elements collide; bottom text overlaps Terms/Privacy; WhatsApp button over form; Google sign-in fails in WebView. | 1. `AuthPage.tsx:75-100` uses tight relative positioning without responsive clamping.<br>2. Form layout lacked `min-h-[100dvh]` with `margin-top: auto` for legal links.<br>3. `FloatingWhatsApp.tsx` unsuppressed on auth routes.<br>4. Google OAuth triggers 403 `disallowed_useragent` in standard WebViews. | Redesign `AuthPage` with single-column mobile & split desktop; hide Google sign-in in Android WebView; hide WhatsApp on auth; use flex column with `mt-auto` footer. |
| **03 (Footer)** | Small horizontal padding; clock overlaps top; bottom nav covers last footer lines. | 1. `Footer.tsx:187` uses `px-4` without horizontal insets.<br>2. Page container lacked `--safe-bottom` bottom clearance spacer.<br>3. Status bar bleeding at top. | Apply `clamp(20px, 5.5vw, 32px) + safe-left/right` padding; add `BottomSafeSpacer` (`--bottom-nav-h + --safe-bottom + 24px`); apply `--safe-top`. |
| **04 (Headers)** | Page headers sit directly under status bar clock/battery. | `Shop.tsx`, `Category.tsx`, `ProductDetails.tsx`, `Cart.tsx`, `Checkout.tsx`, `TrackOrder.tsx`, `Profile.tsx`, `Wishlist.tsx`, admin pages lack uniform top inset container. | Introduce universal `AppShell` and `PageHeader` components enforcing exact single-layer safe insets across every route. |

---

## 2. System Bars & Native WindowInsetsCompat Strategy

### The Android 15/16 Enforced Edge-to-Edge Challenge
Starting in Android 15 (API 35), `WindowCompat.setDecorFitsSystemWindows(window, false)` is enforced system-wide. Chromium/Blink inside Android WebViews does **not** automatically populate CSS `env(safe-area-inset-top)` or `env(safe-area-inset-bottom)` (both return `0px`).

### Two-Way Native Bridge
In `MainActivity.java` (Customer and Admin apps):
1. **WindowInsetsCompat Listener:**
   Attaches to `window.decorView` listening for `WindowInsetsCompat.Type.systemBars()`, `displayCutout()`, and `ime()`:
   ```java
   ViewCompat.setOnApplyWindowInsetsListener(decorView, (v, insets) -> {
       Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
       Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
       float density = getResources().getDisplayMetrics().density;
       int topDp = Math.round(bars.top / density);
       int bottomDp = Math.round(bars.bottom / density);
       int leftDp = Math.round(bars.left / density);
       int rightDp = Math.round(bars.right / density);
       int imeDp = Math.round(ime.bottom / density);
       boolean isKeyboardOpen = ime.bottom > bars.bottom;

       injectCssInsets(topDp, bottomDp, leftDp, rightDp, imeDp, isKeyboardOpen);
       return insets;
   });
   ```
2. **CSS Variable Ingestion:**
   Injected directly into `document.documentElement.style`:
   - `--safe-top: ${topDp}px`
   - `--safe-bottom: ${bottomDp}px`
   - `--safe-left: ${leftDp}px`
   - `--safe-right: ${rightDp}px`
   - `--ime-height: ${imeDp}px`
   - `data-keyboard-open: "true" | "false"`

3. **Browser Fallback:**
   In `index.css`:
   ```css
   :root {
     --safe-top: env(safe-area-inset-top, 0px);
     --safe-bottom: env(safe-area-inset-bottom, 0px);
     --safe-left: env(safe-area-inset-left, 0px);
     --safe-right: env(safe-area-inset-right, 0px);
     --header-h: 60px;
     --bottom-nav-h: 60px;
     --z-header: 40;
     --z-bottom-nav: 50;
     --z-floating-action: 60;
     --z-drawer: 80;
     --z-modal: 90;
     --z-toast: 100;
   }
   ```

### Single Inset Guarantee (No Double Padding, No Zero Padding)
- **Rule 1:** `<body>` NEVER has `padding-top: env(...)` or `padding-bottom: env(...)`.
- **Rule 2:** Only the top-most sticky/fixed header (`Navbar` or `PageHeader`) applies `padding-top: var(--safe-top, 0px)`.
- **Rule 3:** Only the bottom navigation container (`BottomNav`) applies `padding-bottom: var(--safe-bottom, 0px)`.
- **Rule 4:** Page content containers use `<BottomSafeSpacer />` to reserve exact clearance (`calc(var(--bottom-nav-h) + var(--safe-bottom) + 24px)`).

---

## 3. Dynamic Native System Bar Theming

On route change, the web application broadcasts its theme (`light` or `dark`):
- **Light Pages** (Home, Shop, Category, Product, Cart, Profile):
  - Status Bar background: `#FAF8F5` (Ivory neutral)
  - Navigation Bar background: `#FAF8F5`
  - Icons: Dark (`WindowInsetsControllerCompat.setAppearanceLightStatusBars(true)`)
- **Dark Pages / Overlays** (Image Lightbox, Night Mode):
  - Status Bar background: `#111111`
  - Navigation Bar background: `#111111`
  - Icons: Light (`WindowInsetsControllerCompat.setAppearanceLightStatusBars(false)`)

---

## 4. Shared Layout Primitives (`AppShell`, `PageHeader`, `BottomSafeSpacer`, `SafeSection`)

1. **`<AppShell>`:** Top-level layout container wrapping each route. Mounts:
   - Dynamic system bar styling.
   - Portal root for modals, toasts, drawers, and floating actions.
   - Global keyboard suppression for bottom nav.
2. **`<PageHeader>`:** Standardized top navbar for secondary pages (Title, Back button, Action icons). Consumes `--safe-top` automatically.
3. **`<BottomSafeSpacer>`:** Invisible block element placed at the end of scrollable pages ensuring the last card/footer is fully visible above `BottomNav`.
4. **`<SafeSection>`:** Section container enforcing `padding-left: max(1rem, var(--safe-left))` and `padding-right: max(1rem, var(--safe-right))`.

---

## 5. Horizontal Touch Rail Specification

Every horizontal rail (Categories, Trending, Lookbook, Reviews, Admin Tabs) adheres strictly to:
```css
.touch-rail {
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-x pan-y;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -ms-overflow-style: none;
  padding-left: max(1rem, var(--safe-left));
  padding-right: max(1rem, var(--safe-right));
}
.touch-rail::-webkit-scrollbar {
  display: none;
}
.touch-rail > * {
  scroll-snap-align: start;
  flex-shrink: 0;
}
```
Native `SwipeRefreshLayout` in `MainActivity.java` checks horizontal scroll bounds via `canScrollHorizontally` so diagonal swipes never trigger false page refreshes.


---

## 6. Map Tile Provider, Proxy Geocoding & Offline PIN Lookup

- **Why Public OpenStreetMap Tiles Are Not Used Directly:** OpenStreetMap's `tile.openstreetmap.org` usage policy prohibits heavy uncached production/mobile app traffic without an attribution & tile-proxy agreement and throttles custom WebView origins. `MapPicker.tsx` defaults to **CARTO Voyager** (`basemaps.cartocdn.com`) with proper OpenStreetMap & CARTO attribution and supports any production tile CDN (such as MapTiler) via `VITE_MAP_TILE_URL`.
- **Backend Reverse Geocode Proxy:** `GET /api/v1/addresses/reverse-geocode` proxies reverse geocoding through the backend (`address.controller.js`) with a custom `User-Agent`, `24h` in-memory LRU caching by rounded coordinates, and graceful fallback.
- **Zero-Dependency Offline PIN Lookup:** `frontend/customer/src/lib/pincodeLookup.ts` resolves 6-digit Indian PIN codes to City, State, and regional center coordinates offline via 3-digit and 2-digit Indian Postal cluster tables, avoiding any runtime dependency on free public PIN code APIs.

---

## 7. Android WebView Clerk Authentication Architecture

1. **Hosted Site Container (`server.url`):** `android/app-customer` loads `customer_store_url` (`https://staging.sakshiclothing.store` in staging, `https://sakshiclothing.store` in production) instead of bundling static local `https://localhost` assets. Because production Clerk publishable keys are cryptographically bound to the registered domain and TLS cookies, loading the live domain guarantees Clerk session cookies (`CookieManager.setAcceptThirdPartyCookies(webView, true)`) and CORS checks work identically to desktop/mobile browsers.
2. **Trade-off:** Instant over-the-air UI updates and domain-bound Clerk/Razorpay origin integrity vs. requiring initial network connectivity (handled natively by `MainActivity.showOfflineView()` and `ConnectivityManager.NetworkCallback` auto-reconnect).
3. **Timeout Guarantees & OAuth Suppression:** `AuthPage.tsx` enforces a strict 12s hydration timeout on `!clerkLoaded` and 15s `withTimeout` guards on every OTP request/verification call, while hiding Google/Apple OAuth inside embedded WebViews (`isNativeApp`) where Google's `403 disallowed_useragent` blocks embedded auth.
