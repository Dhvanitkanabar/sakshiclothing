# Threat Model — Sakshi Clothing E-Commerce Platform

This threat model outlines the primary assets, potential threat actors, attack surfaces, and high-impact abuse cases for the **Sakshi Clothing** e-commerce ecosystem (Customer Storefront, Admin Dashboard, Node.js Backend API, and Android/iOS Mobile Apps).

---

## 1. System & Architectural Scope

Sakshi Clothing operates a multi-surface retail architecture:
- **Customer Storefront:** React (Vite) Single Page Application + PWA running on `https://sakshiclothing.store`.
- **Admin Dashboard:** React (Vite) Back-office portal running on `https://admin.sakshiclothing.store`.
- **Backend API:** Node.js (Express, Mongoose) monolithic REST service hosted on Render (`https://api.sakshiclothing.store` / `sakshi-clothing-backend.onrender.com`).
- **Database:** MongoDB Atlas (M0/M10 replica set cluster).
- **Third-Party SaaS Integrations:**
  - **Clerk:** Customer identity, session management, OAuth (Google/Apple), and magic link/OTP.
  - **Razorpay:** Payment processing, UPI intents, refunds, webhooks.
  - **Cloudinary / Local Disk:** Media assets, product photography, damage claim evidence.
  - **Gmail / Custom SMTP:** Transactional emails, welcome notifications, broadcast newsletters.
- **Mobile Applications:** Android Native APKs/AABs (Webview wrapper with JavaScript Interface bridge) and iOS PWA / Capacitor container.

---

## 2. Core Assets & Data Classification

| Asset Category | Specific Assets | Impact of Compromise |
| :--- | :--- | :--- |
| **Financial / Revenue** | Razorpay balances, payment verification tokens, webhook signatures, refund triggers, coupon balances. | **Critical:** Financial fraud, unauthorized merchandise dispatch, bogus refunds. |
| **Customer PII** | Full names, phone numbers, delivery addresses, order history, invoice documents, email addresses. | **High:** Violations of India's Digital Personal Data Protection (DPDP) Act 2023, identity theft, customer loss of trust. |
| **Store Administration** | Administrator JWTs, employee passwords, database credentials, SMTP credentials, product pricing, inventory locks. | **Critical:** Total platform defacement, catastrophic data wipe, rogue product pricing, inventory sabotage. |
| **Physical Stock** | Finished goods in Surat warehouse (sarees, lehengas, jewellery). | **High:** Inventory tie-up (stock denial of service), unauthorized order dispatch without verified settlement. |
| **System Availability** | Node.js process stability, MongoDB Atlas connection pools, Render CPU/memory limits. | **Medium-High:** Site downtime during high-traffic festive flash sales or bridal wedding seasons. |

---

## 3. Threat Actors & Capabilities

```
+-----------------------------------------------------------------------------------+
|                                Threat Actor Matrix                                |
+------------------------------------+---------------------+------------------------+
| Threat Actor                       | Skill Level         | Primary Motivations    |
+------------------------------------+---------------------+------------------------+
| 1. Anonymous Internet Attacker     | Script Kiddie / Med | Vandalism, spamming,   |
|                                    |                     | mass scraping          |
| 2. Malicious Customer              | Low to Medium       | Free goods, discounted |
|                                    |                     | prices, coupon abuse   |
| 3. Account Takeover (ATO) Bot      | Automated / High    | Credential stuffing    |
| 4. Disgruntled / Compromised Staff | Insider / High      | Data theft, sabotage   |
| 5. Malicious Android Application   | Medium              | Intent hijacking,      |
|    on Customer Device              |                     | WebView exploitation   |
+------------------------------------+---------------------+------------------------+
```

1. **Anonymous Internet Attacker:** Unauthenticated external actor probing endpoints with automated scanners (OWASP ZAP, Burp Suite), attempting SQL/NoSQL injection, ReDoS, and open directory traversal.
2. **Malicious Customer:** Authenticated customer attempting Horizontal Privilege Escalation (IDOR) to access another customer's orders or invoices, tampering with payment payloads, exploiting concurrency race conditions, or brute-forcing promotional codes.
3. **Automated Credential Stuffing Bots:** High-volume bots attempting password spraying against `/api/v1/auth/admin-login` or subscriber spamming via `/api/v1/subscribers/subscribe`.
4. **Compromised Staff / Internal Operator:** Stolen admin credentials or rogue insider attempting unauthorized order cancellations, stock manipulation, customer PII harvesting, or exfiltration of SMTP passwords.
5. **Malicious App on User Device:** Untrusted local application exploiting Android WebView cleartext allowances, backup flags, or exported intent scheme handlers.

---

## 4. Primary Attack Surfaces & Vectors

```
                                      [ Internet ]
                                           |
                 +-------------------------+-------------------------+
                 |                                                   |
     [ Customer Web / PWA / App ]                           [ Admin Dashboard ]
                 |                                                   |
                 +-------------------------+-------------------------+
                                           |
                                [ HTTPS / TLS 1.3 ]
                                           |
                                   [ Express API ]
             +-----------------------------+-----------------------------+
             |                             |                             |
      (Auth / Clerk)                (Order / Payments)            (Storage & DB)
             |                             |                             |
      Clerk Backend               Razorpay Gateways               MongoDB Atlas
```

### Vector 1: Authentication & Session Exploitation
- Administrator single-factor authentication (passwords vulnerable to brute force or breach reuse without TOTP).
- Persistent JWTs with 7-day lifespans lacking server-side revocation on logout.
- Cross-Site Request Forgery (CSRF) risk arising from `SameSite=None` cookies without anti-CSRF tokens.

### Vector 2: Input Validation, Injection & Resource Exhaustion
- Unescaped strings in `new RegExp()` in Search and Product Category filters permitting catastrophic backtracking (ReDoS).
- Uncapped pagination parameters (`?limit=100000`) leading to process Out-Of-Memory (OOM) denial of service.
- CSV Formula Injection (`=`, `+`, `@`) in export files opened in Microsoft Excel.

### Vector 3: Payment Verification & Business Logic
- Non-constant-time string comparison (`===`) in HMAC signature verification leading to potential timing side-channel leaks.
- Order state manipulation: transitioning non-COD orders to `confirmed` without validating `paymentStatus === 'completed'`.
- Missing per-customer usage bounds on promotional coupons.

### Vector 4: Secrets Management & Database Security
- Plaintext storage of SMTP Application Passwords in the `StoreSettings` MongoDB collection.
- Leaked credentials or keys in documentation files (`AUDIT_REPORT.md`) or historical git commits.

### Vector 5: Mobile App Sandbox & Intent Boundaries
- `android:allowBackup="true"` permitting extraction of application sandbox data via ADB.
- `android:usesCleartextTraffic="true"` allowing HTTP downgrade interception.
- Unvalidated `intent://` scheme handling in WebView and unconstrained `browser_fallback_url` loading.

---

## 5. Top Abuse Cases & Mitigation Summary

| Abuse Case ID | Threat Description | Inherent Risk | Implemented / Recommended Mitigation |
| :--- | :--- | :--- | :--- |
| **AC-01** | Price Tampering (Client sends ₹1 for a ₹999 saree) | **Critical** | **Server Single Source of Truth:** `calculateOrderTotals` re-derives price from DB; explicit rejection of client amount; paise mismatch rejected. |
| **AC-02** | IDOR on Orders & Invoices (Customer A views Customer B's order) | **High** | **Enforced:** `Order.findOne({ _id, customer: userId })` strictly filters by authenticated customer ID. Verified via automated tests. |
| **AC-03** | Public Tracking Enumeration | **Medium** | **Enforced:** Requires unguessable 64-bit tracking token OR authenticated owner OR verified phone/email match. Sensitive telemetry stripped. |
| **AC-04** | Inventory Oversell Race Condition | **High** | **Enforced:** Atomic MongoDB `bulkWrite` with `variants.stock: { $gte: qty }` and `modifiedCount` verification. |
| **AC-05** | Newsletter Email Flooding / SMTP Quota DoS | **High** | **VULNERABLE:** Missing rate limit on `/api/v1/subscribers/subscribe`. Mitigation: Apply 5 req/15min rate limit. |
| **AC-06** | Search ReDoS Denial of Service | **High** | **VULNERABLE:** Raw string passed to `new RegExp(q, 'i')`. Mitigation: Apply regex escaping utility `q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`. |
| **AC-07** | Formula Injection in Exported CSVs | **Medium** | **VULNERABLE:** Raw strings unescaped. Mitigation: Sanitize CSV cells starting with `=`, `+`, `-`, `@` by prepending a single quote (`'`). |
| **AC-08** | Stolen Admin Token Persistent Access | **Medium** | **VULNERABLE:** Tokens valid for 7 days without server-side revocation list. Mitigation: Implement token versioning or redis blocklist. |
| **AC-09** | Mobile App Sandbox Data Extraction | **Medium** | **VULNERABLE:** `android:allowBackup="true"`. Mitigation: Set `android:allowBackup="false"`. |
| **AC-10** | Timing Attack on Webhook HMAC Signatures | **Low-Med** | **VULNERABLE:** Direct `===` comparison. Mitigation: Replace with `crypto.timingSafeEqual`. |
