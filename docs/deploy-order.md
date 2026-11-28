# Sakshi Clothing — Production & Staging Deployment Order Guide

This guide establishes the mandatory, fail-safe deployment sequence across the Sakshi Clothing ecosystem: Backend API, Customer Storefront, Admin Dashboard, and Mobile Android/iOS apps.

> [!IMPORTANT]
> **Cardinal Deployment Rule:** Always deploy the **Backend API first**, verify all route endpoints and database migrations, then deploy the **Web Frontends**, and finally build and distribute the **Mobile App binaries**. Never release an app or frontend calling endpoints that have not yet been deployed to the backend.

---

## 1. Why Order Matters: Root Cause of "Route Not Found"

During previous app testing, customers encountered:
```
Toast: Route not found - /api/v1/orders/initiate
```
**Root Cause:**
1. The web and mobile code was updated to call `POST /api/v1/orders/initiate` for payment initiation.
2. The remote Render backend container was running an older deployment (from 4.3 days prior) that only mounted `/api/v1/orders/checkout` and `/api/create-order`.
3. Because the client was updated before the backend was redeployed, the backend's Express router returned HTTP 404 with `Route not found - /api/v1/orders/initiate`.
4. The client had no error translation, displaying the raw technical 404 error directly to the customer.

By adhering to the deployment order below, this class of failure is mathematically eliminated.

---

## 2. Step-by-Step Deployment Protocol

```mermaid
flowchart TD
    A["Step 1: Backend Deployment (Render)"] --> B["Step 2: Verify Backend Health & Routes"]
    B --> C["Step 3: Deploy Web Frontends (Customer & Admin)"]
    C --> D["Step 4: Verify Web Build & Version Handshake"]
    D --> E["Step 5: Compile & Package Android Binaries (v1.0.3)"]
    E --> F["Step 6: Verify on Android Emulator / Physical Device"]
```

### Step 1: Deploy Backend API to Render

1. **Service Type:** Web Service (`Node.js`)
2. **Build Command:** `npm install`
3. **Start Command:** `npm start` (or `node src/server.js`)
4. **Root Directory:** `backend`
5. **Environment Variables Required:**
   | Variable | Example / Value | Description |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` (or `staging`) | Runtime environment |
   | `PORT` | `5000` | Port assigned by Render |
   | `MONGO_URI` | `mongodb+srv://...` | MongoDB Atlas replica set URI |
   | `JWT_SECRET` | *(64-byte hex string)* | HS256 JWT signing secret |
   | `CLERK_PUBLISHABLE_KEY` | `pk_live_...` or `pk_test_...` | Clerk authentication public key |
   | `CLERK_SECRET_KEY` | `sk_live_...` or `sk_test_...` | Clerk API secret key |
   | `RAZORPAY_KEY_ID` | `rzp_live_...` or `rzp_test_...` | Razorpay Key ID |
   | `RAZORPAY_KEY_SECRET` | *(Razorpay secret)* | Razorpay Webhook & Order Secret |
   | `RAZORPAY_WEBHOOK_SECRET` | *(Webhook secret)* | Signature verification |
   | `CORS_ORIGIN` | `https://sakshiclothing.store,https://staging.sakshiclothing.store,https://admin.sakshiclothing.store` | Allowed origins |
   | `RENDER_EXTERNAL_URL` | `https://sakshi-clothing-backend.onrender.com` | Public URL for keep-alive self-ping |
   | `APP_MIN_VERSION` | `1.0.0` | Minimum supported client version |
   | `APP_LATEST_VERSION` | `1.0.3` | Current store release version |

---

### Step 2: Verify Backend Health & Endpoints (Pre-Flight Check)

Before proceeding to web or app builds, execute these checks against the deployed backend:

```powershell
# 1. Check health & version metadata
curl -s https://sakshi-clothing-backend.onrender.com/api/v1/health

# Expected Output: HTTP 200 with JSON containing:
# { "status": "healthy", "version": "1.0.3", "featureFlags": { "ordersInitiate": true, ... } }

# 2. Check /api/v1/orders/initiate route existence (MUST return HTTP 401, NOT 404)
curl -s -X POST https://sakshi-clothing-backend.onrender.com/api/v1/orders/initiate `
  -H "Content-Type: application/json" -d "{}"

# Expected Output: HTTP 401:
# { "success": false, "message": "Access denied. No token provided." }

# 3. Check App Version Handshake
curl -s "https://sakshi-clothing-backend.onrender.com/api/v1/app-version?clientVersion=1.0.3"

# Expected Output: HTTP 200:
# { "data": { "updateRequired": false, "updateRecommended": false, ... } }
```

> [!CAUTION]
> If `POST /api/v1/orders/initiate` returns HTTP 404 `Route not found`, **STOP**. Do not proceed to web or app deployment. Check Render build logs and ensure the latest commit on `main` or your release branch has built.

---

### Step 3: Deploy Web Frontends (Customer + Admin)

1. **Customer Web (`frontend/customer`):**
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variables:**
     - `VITE_API_URL=https://sakshi-clothing-backend.onrender.com/api/v1`
     - `VITE_CLERK_PUBLISHABLE_KEY=pk_live_...`
     - `VITE_RAZORPAY_KEY_ID=rzp_live_...` (or test key)
     - `VITE_APP_ENV=production`

2. **Admin Web (`frontend/admin`):**
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variables:**
     - `VITE_API_URL=https://sakshi-clothing-backend.onrender.com/api/v1`

---

### Step 4: Verify Web Deployment & Version Files

Verify that the deployed website returns the correct version and bundle hashes:

```powershell
# Customer Storefront Version check
curl -s https://sakshiclothing.store/version.json

# Admin Dashboard Version check
curl -s https://admin.sakshiclothing.store/version.json
```

---

### Step 5: Build & Sign Android Packages (v1.0.3)

Run the automated build script locally on your Windows development environment:

```powershell
powershell -ExecutionPolicy Bypass -File android/build-apks.ps1 -Clean
```

This compiles:
1. Fresh customer & admin web assets with bundle SHA-256 hash generation
2. Verification of `build-info.json` and `version.json`
3. Gradle compilation of Staging Debug APKs, Production Release APKs, and Production AAB
4. Universal APK extraction from AAB via `bundletool`
5. Cleans older binaries and outputs only `v1.0.3` to `android/dist-apks/`

---

## 3. Render Free Tier Keep-Alive Architecture

To prevent Render free tier from idling out after 15 minutes of inactivity:

1. **Internal Self-Ping Heartbeat:**
   In `backend/src/server.js`, an automated background heartbeat fires every **8 minutes** to ping `https://sakshi-clothing-backend.onrender.com/health`.
2. **External GitHub Actions Cron (`.github/workflows/keep-alive.yml`):**
   A scheduled GitHub Actions workflow fires every **10 minutes** (`cron: '*/10 * * * *'`) from external GitHub runner IPs to hit the public endpoint, keeping the container perpetually warm.
3. **Optional External Monitor:**
   Add `https://sakshi-clothing-backend.onrender.com/health` to a free monitoring service like [UptimeRobot](https://uptimerobot.com) with a 5-minute interval.
