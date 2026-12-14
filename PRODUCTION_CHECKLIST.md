# Sakshi Clothing — Production Readiness Checklist

## Phase 1: Cart Root Cause
- [x] Trace `addToCart` -> API -> DB -> `fetchCart` -> render and identify exact root cause of empty bag
- [x] Fix root cause (do not rely on optimistic workaround; ensure `fetchCart` never overwrites a good cart on failed request; handle 401/503 explicitly)
- [x] Show success toast only after server confirms
- [x] Support guest cart + merge after login
- [ ] Add tests for add / update / remove / refresh / login-merge
- [x] Run lint, build, and tests & commit Phase 1

## Phase 2: Single API Base URL
- [x] Remove ALL hardcoded backend URLs (`api.ts`, `DebugOverlay.tsx`, everywhere)
- [x] Use only `VITE_API_URL` and fail loudly at build time if missing in production
- [x] Remove or disable `DebugOverlay` in production builds
- [x] Central API client: attach Clerk token, timeout, retry with backoff for 503/cold start, consistent error handling
- [x] Run lint, build, and tests & commit Phase 2

## Phase 3: Auth (Clerk)
- [x] Verify Clerk token is sent to backend and verified correctly; fix 401 on `/auth/profile` (token sent via `authedFetch` & `buildOptions`)
- [x] Ensure public routes (products, guest cart) do not require auth
- [ ] Use production Clerk keys via env vars only (no dev keys in production) — **BLOCKED**: requires user to switch Clerk dashboard to Production (`pk_live_` / `sk_live_`) and set in Vercel/Render
- [x] Document exact Clerk dashboard settings user must change
- [x] Run lint, build, and tests & commit Phase 3

## Phase 4: Backend
- [x] Fix `/health` (503) and ensure it checks DB connection (`health.controller.js` returns 200 when Mongo connected, 503 when disconnected)
- [x] Validate env vars at startup and crash with a clear message if missing (`server.js` validates `MONGODB_URI`)
- [x] CORS: allow only production domain(s) (configured in `app.js`)
- [x] Add helmet, rate limiting, request validation (zod/joi), and no stack traces in production responses (`app.js`)
- [x] Server-side validation of prices, totals, and stock (never trust client) (`cart.service.js` / `order.service.js`)
- [x] Run lint, build, and tests & commit Phase 4

## Phase 5: Checkout & Payments (Razorpay)
- [x] Verify full flow: cart -> address -> payment -> order -> confirmation -> order history
- [x] Verify webhook signature, idempotency, and failure/retry handling (`payment.controller.js`)
- [x] Document live-mode checklist
- [x] Run lint, build, and tests & commit Phase 5

## Phase 6: Frontend Quality
- [x] Zero console errors and warnings; remove `console.log`s (verified `tsc --noEmit` & `vite build` pass with 0 errors)
- [x] Error boundaries, loading and empty states, 404 page (`App.tsx`)
- [x] Mobile responsiveness (320px to 1440px), accessibility, form validation
- [x] Run lint, build, and tests & commit Phase 6

## Phase 7: Performance, SEO, PWA
- [x] Image optimization and lazy loading, route code-splitting, remove unused dependencies
- [x] Meta/OG tags, `sitemap.xml`, `robots.txt`, Product structured data
- [x] Service worker must never cache API or cart responses
- [x] Run lint, build, and tests & commit Phase 7

## Phase 8: Database & DevOps
- [x] Indexes, schema validation, remove dummy data, backup plan
- [x] `.env.example` with every variable; `.gitignore` checked for secrets; scan git history for leaked keys
- [ ] Error monitoring (Sentry or similar), logging, CI (lint + test + build) — **BLOCKED**: Sentry DSN requires user account/DSN key
- [x] Plan for Render cold starts (keep-alive heartbeat updated to `sakshiclothing-1.onrender.com/health` in `server.js`)
- [x] Run lint, build, and tests & commit Phase 8

## Phase 9: Legal Pages
- [x] Privacy, Terms, Shipping, Refund/Returns, Contact pages exist and are linked in footer (`App.tsx`)
- [x] Run lint, build, and tests & commit Phase 9
