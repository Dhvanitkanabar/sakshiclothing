# iOS Release & Cloud Build Guide — Sakshi Clothing

> **IMPORTANT NOTICE:** Because the local development machine is running Windows without macOS hardware, iOS `.ipa` builds cannot be compiled locally via Xcode. This guide outlines the exact, verified path to build, sign, and release the Sakshi Clothing iOS application using cloud CI/CD (**Codemagic** or **GitHub Actions macOS runners**).

---

## 1. App Identifier & Capabilities

- **App Name:** Sakshi Clothing
- **Bundle ID:** `store.sakshiclothing.app`
- **Primary Category:** Shopping
- **Secondary Category:** Lifestyle
- **Content Rating:** 4+ (e-commerce retail of ethnic apparel & jewellery)

### Required Capabilities in Apple Developer Portal:
1. **Associated Domains:**
   - `applinks:sakshiclothing.store`
   - `applinks:staging.sakshiclothing.store`
2. **Push Notifications:** (Optional for promotional broadcasts / order tracking alerts)

---

## 2. Apple App Store Guidelines & Compliance

### Physical Goods vs In-App Purchases (Guideline 3.1.5)
- Sakshi Clothing sells physical merchandise (sarees, lehengas, jewellery, fabrics) shipped to physical addresses.
- Under **App Store Review Guideline 3.1.5 (Physical Goods and Services)**, transactions for physical goods **MUST NOT** use Apple In-App Purchase (IAP). Third-party payment gateways (Razorpay, UPI, NetBanking, Credit Cards, Cash on Delivery) are fully permissible and compliant.

### Account & Data Deletion (Guideline 5.1.1(v))
- Apple mandates that any app supporting account creation must also offer account deletion within the app.
- **Implemented:** The customer profile page (`frontend/customer/src/pages/Profile.tsx`) contains a self-serve "Privacy & Account Deletion" tab enabling one-click deletion requests.

### Privacy Manifest (`PrivacyInfo.xcprivacy`)
- Located at `frontend/customer/ios/App/App/PrivacyInfo.xcprivacy`.
- Declares:
  - User contact info (Name, Email, Phone, Address) collected for order processing and app functionality.
  - No user tracking across third-party websites or apps (`NSPrivacyTracking: false`).
  - Required reasons API usage (`CA92.1` for `NSUserDefaults`).

### Privacy Permission Descriptions (`Info.plist`)
- `NSCameraUsageDescription`: *"Sakshi Clothing requires camera access to capture unboxing photos and videos for damage or refund verification."*
- `NSPhotoLibraryUsageDescription`: *"Sakshi Clothing requires photo library access to upload unboxing photos and videos for damage or refund verification."*
- `NSPhotoLibraryAddUsageDescription`: *"Sakshi Clothing requires permission to save invoices and receipts to your photo library."*
- `LSApplicationQueriesSchemes`: Configured for `upi`, `phonepe`, `gpay`, `tez`, `paytmmp`, and `whatsapp`.

---

## 3. Cloud CI/CD Build via Codemagic (No Mac Required)

We have provided a complete `codemagic.yaml` in the root repository.

### Step 1: Create an App Store Connect API Key
1. Log in to [App Store Connect](https://appstoreconnect.apple.com/).
2. Navigate to **Users and Access** > **Integrations** > **App Store Connect API**.
3. Generate a key with **App Manager** or **Admin** role.
4. Note the:
   - **Issuer ID** (UUID)
   - **Key ID** (10-character string)
   - Download the private key file (`AuthKey_XXXXXXXXXX.p8`).

### Step 2: Configure Codemagic
1. Sign up at [Codemagic.io](https://codemagic.io) using your GitHub account.
2. Add the `Dhvanitkanabar/sakshiclothing` repository.
3. In Codemagic **Team Settings** > **Integrations** > **Apple Developer Portal**:
   - Add your App Store Connect API key (`.p8`, Key ID, Issuer ID).
4. In **Environment Variables**, configure the `apple_credentials` group:
   - `APP_STORE_CONNECT_KEY_IDENTIFIER`
   - `APP_STORE_CONNECT_ISSUER_ID`
   - `APP_STORE_CONNECT_PRIVATE_KEY`
   - `CERTIFICATE_PRIVATE_KEY` (RSA private key for automatic distribution certificate generation).

### Step 3: Trigger Build & Distribute
1. Push a git tag following the format: `v1.0.0-ios`
2. Codemagic will:
   - Provision a Mac mini M2 runner.
   - Install dependencies and compile the web bundle (`npm run build`).
   - Run `npx cap sync ios`.
   - Automatically generate distribution signing profiles via App Store Connect API.
   - Compile the `.ipa` using `xcodebuild`.
   - Publish directly to **Apple TestFlight** for internal testing!

---

## 4. Alternative: GitHub Actions macOS Runner

You can also use GitHub Actions to build the `.ipa` on a `macos-14` runner:

```yaml
name: Build iOS IPA
on:
  workflow_dispatch:

jobs:
  build:
    runs-on: macos-14
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: cd frontend/customer && npm ci && npm run build
      - run: cd frontend/customer && npx cap sync ios
      - name: Build Xcode Project
        run: |
          cd frontend/customer/ios/App
          xcodebuild -workspace App.xcworkspace -scheme App -sdk iphoneos -configuration Release CODE_SIGNING_ALLOWED=NO build
```

---

## 5. TestFlight & Store Submission Checklist

- [ ] Register App ID `store.sakshiclothing.app` in Apple Developer Portal.
- [ ] Enable Associated Domains capability (`applinks:sakshiclothing.store`).
- [ ] Create an application entry on App Store Connect.
- [ ] Upload 6.5" and 5.5" iPhone screenshots (captured via Playwright WebKit test suite).
- [ ] Configure Age Rating questionnaire (Shopping, Unrestricted Web Access: NO, Gambling: NO).
- [ ] Add TestFlight internal testers (instant approval without Apple review).
- [ ] Submit for External Testing / App Review.
