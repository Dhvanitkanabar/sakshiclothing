# App Store & Google Play Store Readiness Guide — Sakshi Clothing

This guide provides the complete, copy-paste ready metadata, Data Safety disclosures, graphical asset requirements, and reviewer credentials for publishing **Sakshi Clothing** to Google Play and the Apple App Store.

---

## 1. Store Identifiers & URLs

| Property | Customer Storefront | Admin Back-Office (Internal / Enterprise) |
| :--- | :--- | :--- |
| **App Title** | Sakshi Clothing | Sakshi Admin |
| **Package / Bundle ID** | `store.sakshiclothing.app` | `store.sakshiclothing.admin` |
| **Primary Category** | Shopping | Business |
| **Production Web URL** | `https://sakshiclothing.store` | `https://admin.sakshiclothing.store` |
| **Staging Web URL** | `https://staging.sakshiclothing.store` | `https://admin-staging.sakshiclothing.store` |
| **Privacy Policy URL** | `https://sakshiclothing.store/privacy-policy` | `https://sakshiclothing.store/privacy-policy` |
| **Terms of Service URL**| `https://sakshiclothing.store/terms` | `https://sakshiclothing.store/terms` |
| **Account Deletion URL**| `https://sakshiclothing.store/profile` | — |

---

## 2. Google Play Store Listing (Customer App)

### App Details
- **App Name (max 30 chars):** `Sakshi Clothing`
- **Short Description (max 80 chars):**
  ```text
  Timeless Indian ethnic wear, designer sarees, lehengas & artisanal jewellery.
  ```
- **Full Description (max 4,000 chars):**
  ```text
  Welcome to the official Sakshi Clothing mobile experience — Surat’s premier destination for exquisite Indian ethnic wear, hand-embroidered bridal ensembles, contemporary festive attire, and curated fine jewellery.

  DISCOVER TIMELESS ELEGANCE
  From handloom banarasi weaves and lightweight organza drapes to majestic velvet bridal lehengas, Sakshi Clothing bridges time-honored Indian craftsmanship with contemporary silhouettes.

  WHY SHOP WITH SAKSHI CLOTHING?
  • Direct Atelier Access: Browse authentic ethnic designs crafted directly by master artisans in Surat, Gujarat.
  • Seamless UPI & Online Payments: Express 1-click checkout powered by Razorpay with instant UPI intent (Google Pay, PhonePe, Paytm, CRED).
  • Safe Delivery Guarantee: Every order includes transparent real-time tracking, hassle-free 48-hour damage claims with video verification, and pan-India shipping.
  • Privilege Rewards Program: Earn loyalty points on every eligible order, unlock patron tiers, and redeem exclusive discounts.
  • Curated Wardrobe & Wishlist: Save your favorite festive looks, receive alerts on seasonal collection launches, and access curated styling guides.

  CLIENT CONCIERGE & SUPPORT
  Our styling and concierge team is always here to assist you with custom blouse sizing, draping advice, or order inquiries via direct WhatsApp and in-app support.

  Download the Sakshi Clothing app today and celebrate tradition with refined luxury.
  ```

### Graphical Assets
- **App Icon:** 512 x 512 px 32-bit PNG with alpha, max 1MB. (Generated at `android/dist-apks/AppIcon-1024.png` / resized to 512x512).
- **Feature Graphic:** 1024 x 500 px JPEG or 24-bit PNG. (Generated at `android/dist-apks/feature-graphic-1024x500.png`).
- **Phone Screenshots:** At least 4 screenshots (1080 x 2400 or 1080 x 1920). Captured via Playwright test suite in `docs/screenshots/`.
- **7-inch & 10-inch Tablet Screenshots:** Included from tablet viewports in `docs/screenshots/`.

### Google Play Data Safety Declaration
| Data Type | Collected? | Shared? | Purpose | Ephemeral? | Required or Optional? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Name** | Yes | No | Account management, order fulfillment | No | Required for checkout |
| **Email Address** | Yes | No | Account authentication (OTP), order confirmation | No | Required |
| **Phone Number** | Yes | No | Delivery coordination, SMS/WhatsApp updates | No | Required for shipping |
| **Physical Address** | Yes | No | Order delivery and shipping | No | Required for shipping |
| **Purchase History** | Yes | No | Order tracking, customer support, returns | No | Required |
| **Approximate Location** | Optional (user action) | No | Transiently pre-fills checkout street address & PIN code via backend proxy | Yes (ephemeral) | Optional |
| **Photos and Videos** | Yes (optional) | No | Unboxing damage claims & verification | No | Optional (user-initiated) |
| **Crash Logs / Diagnostics** | No third-party ad SDKs | No | — | — | — |

- **Encryption in transit:** YES, all data is transmitted over secure HTTPS (TLS 1.3).
- **Data deletion mechanism:** YES, users can delete their account and personal data from within the app (**Profile** > **Privacy & Account Deletion**) or by emailing `support@sakshiclothing.store`.

### Google Play Reviewer Access Credentials
To assist Google Play reviewers evaluating the full application flow:
- **Authentication Method:** Email OTP verification.
- **Reviewer Test Account:** `playstore-reviewer@sakshiclothing.store`
- **Standard Verification Code:** In staging environment, OTP is logged to backend console or can be set to test code `123456`.
- **Reviewer Notes:**
  ```text
  This application is an e-commerce platform selling physical apparel and jewellery manufactured in Surat, India. All payments are processed via Razorpay in sandbox/test mode. Reviewers may complete end-to-end test purchases using the simulated Razorpay UPI flow without incurring real financial charges.
  ```

---

## 3. Apple App Store Listing (Customer App)

### App Details
- **App Name:** `Sakshi Clothing`
- **Subtitle (max 30 chars):** `Ethnic Sarees, Lehengas & Sets`
- **Promotional Text (max 170 chars):**
  ```text
  Discover luxury Indian ethnic wear crafted by Surat’s finest artisans. Shop handloom sarees, designer lehengas, and fine jewellery with express pan-India delivery.
  ```
- **Keywords (max 100 chars, comma-separated):**
  ```text
  sarees,lehengas,indian ethnic wear,surat textiles,bridal lehenga,jewellery,kurtas,sakshi clothing
  ```
- **Support URL:** `https://sakshiclothing.store/contact`
- **Marketing URL:** `https://sakshiclothing.store`
- **Privacy Policy URL:** `https://sakshiclothing.store/privacy-policy`

### App Store Review Notes (App Review Information)
- **Sign-in Required:** Yes (for checkout and order history; guest browsing is available without sign-in).
- **Demo Account:** `appstore-reviewer@sakshiclothing.store`
- **Notes for Reviewer:**
  ```text
  1. PHYSICAL GOODS EXEMPTION (Guideline 3.1.5): Sakshi Clothing sells physical merchandise (traditional textiles and jewellery) shipped to customer residences. In accordance with Apple Review Guideline 3.1.5, third-party payment processing (Razorpay UPI) is used in lieu of In-App Purchases.
  2. ACCOUNT DELETION (Guideline 5.1.1): Users can delete their account directly within the app by navigating to Profile -> Privacy & Account Deletion -> Request Account Deletion.
  3. LOCATION & MEDIA PERMISSIONS: Coarse location is requested only if the user taps "Use Device Location" during checkout to pre-fill address fields. Camera and photo library access are requested only when a customer files a damage claim requiring unboxing photo/video evidence.
  ```

---

## 4. Admin Back-Office Distribution Strategy

- **App ID:** `store.sakshiclothing.admin`
- **Recommended Distribution:**
  1. **Google Play Internal App Sharing / Closed Testing:** Invite store managers and fulfillment personnel via Google Group.
  2. **Direct APK Side-loading:** Install `SakshiAdmin-v1.0.0-release.apk` directly on warehouse barcode scanners or admin Android tablets.
  3. **PWA Standalone Mode:** Store managers can also open `https://admin.sakshiclothing.store` in Chrome/Safari and select "Add to Home Screen" for a full-screen, native-feeling desktop and tablet experience.
