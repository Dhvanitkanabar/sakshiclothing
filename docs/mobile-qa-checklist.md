# Mobile QA & Real Device Verification Checklist — Sakshi Clothing

This document provides the standard operating procedure (SOP) for QA testers and store operators verifying Sakshi Clothing native Android APKs, the iOS PWA experience, and cloud-built iOS apps on real physical devices.

---

## 1. Device Test Matrix

| Platform | Recommended Physical Devices | Screen Size / Viewport | Operating System |
| :--- | :--- | :--- | :--- |
| **Android (Budget / Mass)** | Xiaomi Redmi Note / Samsung Galaxy A | 360 x 640 / 390 x 844 | Android 11, 12, 13 |
| **Android (Modern Standard)** | Google Pixel 7/8 / OnePlus 11 | 412 x 915 | Android 14, 15, 16 |
| **Android (Tablet / Foldable)** | Samsung Galaxy Tab / Fold inner display | 768 x 1024 / 1280 x 800 | Android 13, 14 |
| **iOS (PWA / App)** | iPhone SE (2nd/3rd gen) | 375 x 667 | iOS 16, 17, 18 |
| **iOS (Modern Notch / Island)** | iPhone 13, 14, 15 Pro, 16 | 390 x 844 / 393 x 852 | iOS 17, 18 |
| **iOS (Pro Max / Plus)** | iPhone 15 Pro Max, 16 Pro Max | 430 x 932 | iOS 17, 18 |

---

## 2. PWA Installation Testing

### iOS Safari (iPhone / iPad)
- [ ] **Launch Safari:** Navigate to `https://sakshiclothing.store` (or staging URL).
- [ ] **Install Banner Display:** Verify the custom bottom sheet prompt appears after page load explaining the 2-step install process:
  1. Tap the Safari Share button (`[↑]`).
  2. Tap "Add to Home Screen" (`[+]`).
- [ ] **Dismissal:** Tap the "Maybe Later" or dismiss button; verify the prompt closes and remembers preference for the session.
- [ ] **Home Screen Icon:** Add to Home Screen; confirm the luxury burgundy icon with gold border appears with title "Sakshi Clothing".
- [ ] **Standalone Launch:** Tap the home screen icon; verify the app opens in full-screen standalone mode without Safari URL bar or navigation buttons.
- [ ] **Safe Area Margins:** Ensure top notch / Dynamic Island and bottom home indicator do not obscure headers, buttons, or tab bars.
- [ ] **Offline Handling:** Switch device to Airplane Mode; refresh or navigate; verify the branded offline screen loads with a functioning "Retry" button.

### Android Chrome
- [ ] **Mini-infobar / Menu:** Open site in Chrome; verify the ambient "Install App" or "Add to Home screen" option is active.
- [ ] **WebAPK Generation:** Confirm Chrome creates a high-res standalone WebAPK with correct icon and theme color (`#7B1E2B`).
- [ ] **Splash Screen:** Verify native splash appears smoothly before rendering the storefront.

---

## 3. Android Native APK Installation & Functionality

### Installation Verification
- [ ] Run PowerShell command:
  ```powershell
  adb install -r android/dist-apks/SakshiClothing-customer-v1.0.0-release.apk
  ```
- [ ] Verify the app installs without Play Protect security flags or signature errors.
- [ ] Launch "Sakshi Clothing"; verify the custom burgundy splash screen displays.

### Edge-to-Edge & Navigation
- [ ] **Hardware Back Button:** Navigate Home -> Category -> Product Details -> Cart. Press hardware/gesture Back button:
  - Step 1: Navigates back from Cart to Product Details.
  - Step 2: Navigates back from Product Details to Category.
  - Step 3: Navigates back to Home.
  - Step 4: Exits app cleanly.
- [ ] **Pull-to-Refresh:** At the top of any page, pull down; verify the custom amber/burgundy spinner spins and refreshes page data. Ensure pull-to-refresh does not trigger when scrolling up from the bottom of a long page.

---

## 4. Payment & Checkout Verification (Razorpay Test Mode)

### Price Parity & Server Single Source of Truth
- [ ] Add item with base price ₹999.
- [ ] Open cart; verify line item price and subtotal.
- [ ] Proceed to checkout; verify shipping fee calculation:
  - Subtotal < ₹300: Standard shipping fee applied.
  - Subtotal ≥ ₹300: Shipping is free (₹0).
- [ ] Click "Place Order & Pay"; verify the Razorpay checkout sheet displays the exact identical amount down to the rupee.

### UPI Intent & App Handoff
- [ ] On a real Android device with Google Pay, PhonePe, or Paytm installed:
  1. In Razorpay modal, select UPI.
  2. Select an installed UPI app (e.g. PhonePe).
  3. Verify the OS prompts and smoothly hands off to the UPI application.
- [ ] **Mid-Payment Cancel / Back:** In the UPI app, cancel the transaction or press Back without paying:
  1. Verify the customer is smoothly returned to the Sakshi Clothing checkout page.
  2. Verify cart items remain intact (not wiped).
  3. Verify a clear notice displays: "Payment was not completed. Please try again."
- [ ] **Successful ₹1 Test Payment:**
  1. Complete a successful test UPI payment (using Razorpay Success flow).
  2. Verify immediate transition to the branded Order Confirmation screen.
  3. Verify Order ID, tracking details, and order items display accurately.

---

## 5. Media & Damage Claim Verification (Camera & File Picker)

- [ ] Navigate to **Profile** > **Orders** > **Report Issue / Claim Damage**.
- [ ] Tap **Upload Unboxing Video or Photo**:
  - Android: Confirm system file picker opens with options for Camera, Files, and Photos.
  - iOS: Confirm permissions dialog shows: *"Sakshi Clothing requires photo library access to upload unboxing photos and videos for damage or refund verification."*
- [ ] Select a 1080p video clip (approx. 20-50 MB).
- [ ] Confirm the upload progress bar displays real percentage progress.
- [ ] Confirm successful upload toast and thumbnail preview.

---

## 6. Invoice PDF Download

- [ ] On the Order Success page or Order History, tap **Download Tax Invoice (PDF)**.
- [ ] Verify the PDF generates and downloads cleanly without crashing the WebView.
- [ ] Confirm Android notification shows "Download complete" and tapping it opens the device's default PDF reader.

---

## 7. Sign-In & Authentication in Native WebView

- [ ] On native Android app, navigate to **Account** / **Sign In**:
  - Confirm Google/Apple OAuth buttons are hidden (preventing `403: disallowed_useragent` errors).
  - Confirm the "Direct App Sign-In" banner informs the patron to use 1-click Email OTP.
- [ ] Enter patron email address:
  - Confirm 6-digit OTP email arrives.
  - Enter OTP; verify instant login and redirect to profile.
  - Restart the app; confirm session persistence (patron remains signed in).
