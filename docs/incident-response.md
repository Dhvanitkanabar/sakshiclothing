# Security Incident Response & Key Rotation Runbook — Sakshi Clothing

This runbook establishes standard operating procedures for detecting, containing, investigating, and remediating security incidents across the Sakshi Clothing platform, as well as step-by-step key rotation procedures and regulatory breach notification workflows under Indian law.

---

## 1. Incident Severity Classification & Escalation Matrix

| Severity Level | Definition | Examples | Response SLA | Primary Incident Commander |
| :--- | :--- | :--- | :--- | :--- |
| **P1 - Critical** | Active data breach, exposed production credentials, payment diversion, total platform outage, unauthorized database modification. | Leaked Razorpay Live Secret, unauthorized admin login, MongoDB ransomware, customer PII dump on public forum. | **< 15 minutes** | Platform Owner / Lead Architect |
| **P2 - High** | Service disruption, authentication bypass on non-admin routes, uncontrolled email/SMS flooding, critical vulnerability with public PoC. | ReDoS causing API crash loop, newsletter SMTP quota exhaustion, unauthenticated file upload. | **< 1 hour** | Backend Security Engineer |
| **P3 - Medium** | Non-critical vulnerabilities, timing attack vulnerabilities, CSV formula injection, rate limit missing on low-value endpoints. | Search query regex error, missing 2FA on admin dashboard, stale dependencies with high CVEs. | **< 24 hours** | Development Team |
| **P4 - Low** | Informational findings, minor header misconfigurations, low-severity library warnings. | Missing HTTP header on staging, outdated documentation. | Next sprint | Development Team |

### External Escalation Contacts

| Service Provider | Service Scope | Contact / Portal | Emergency SLA |
| :--- | :--- | :--- | :--- |
| **Razorpay** | Payment Gateway, Escrow, Refunds | Dashboard -> Help & Support / Priority Fraud Desk: `support@razorpay.com` | 24/7 Priority Support |
| **Render** | API Compute & Container Hosting | `status.render.com` / Dashboard Support Ticket | Business Hours (Urgent for P1) |
| **MongoDB Atlas**| Primary Database Cluster | Atlas Console -> Support / Emergency Case Portal | Enterprise / Pro SLA (2 hr) |
| **Clerk** | Customer Identity & Session Store | `status.clerk.com` / `support@clerk.dev` | Tier-1 support |
| **Cloudinary** | Image Assets & Product Media | `support@cloudinary.com` / Cloudinary Portal | 24/7 Ticket Portal |
| **CERT-In** | Indian National Incident Response | `incident@cert-in.org.in` / Hotline: `1800-11-4949` | **Mandatory 6-hour window** |

---

## 2. Emergency Containment Protocols

### A. Emergency Checkout Kill-Switch
If unauthorized payment activity, price tampering, or payment gateway compromise is suspected:

1. **Option 1: Environment Variable Override (Fastest via Render Dashboard):**
   - Log into Render Dashboard -> Sakshi Backend Service -> **Environment**.
   - Temporarily set `DISABLE_CHECKOUT=true` or change `RAZORPAY_KEY_SECRET` to an invalid temporary string.
   - Click **Save Changes** (Render triggers zero-downtime rolling reload in ~45 seconds).
   - Any attempt to create an order will immediately fail with safe 503 error before reaching payment gateways.

2. **Option 2: Direct Database Maintenance Mode:**
   - Connect to MongoDB Atlas via Mongo Shell or Compass.
   - Execute in `sakshiclothing` database:
     ```javascript
     db.storesettings.updateOne(
       {},
       { $set: { "maintenance.isMaintenanceMode": true, "maintenance.message": "Store undergoing scheduled security maintenance. Checkout temporarily paused." } },
       { upsert: true }
     );
     ```

### B. Instant Admin Account Lockdown
If an admin account is suspected of compromise:

1. Connect to MongoDB Atlas.
2. Immediately invalidate the admin's credentials and block the account:
   ```javascript
   db.users.updateOne(
     { email: "compromised_admin@sakshiclothing.store" },
     {
       $set: {
         isBlocked: true,
         password: "INVALIDATED_HASH_" + new Date().getTime(),
         tokenVersion: (this.tokenVersion || 0) + 1
       }
     }
   );
   ```
3. Rotate `JWT_SECRET` in Render Environment variables to immediately invalidate all active admin JWT bearer tokens across all browser sessions.

---

## 3. Step-by-Step Secret & Key Rotation Procedures

### A. Razorpay API Key & Webhook Secret Rotation
> [!IMPORTANT]
> Because live Razorpay keys were detected in repository documentation and build artifacts, this procedure must be executed immediately prior to public launch.

1. **Generate New Keys in Razorpay Dashboard:**
   - Log into [Razorpay Dashboard](https://dashboard.razorpay.com/).
   - Navigate to **Settings** -> **API Keys**.
   - Click **Regenerate Key**. Razorpay offers two options:
     - *Roll key immediately* OR
     - *Keep old key active for 24 hours while updating applications* (Recommended to prevent customer drops).
   - Copy the newly issued **Key ID** and **Key Secret**.
2. **Update Render Environment:**
   - Go to Render Dashboard -> Backend API -> Environment.
   - Update `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
3. **Rotate Webhook Secret:**
   - In Razorpay Dashboard -> **Settings** -> **Webhooks**.
   - Edit the active webhook endpoint (`https://api.sakshiclothing.store/api/v1/webhooks/razorpay`).
   - Click **Regenerate Secret**. Copy the new secret string.
   - In Render Dashboard, update `RAZORPAY_WEBHOOK_SECRET`.
4. **Deactivate Old Keys:**
   - After deploying and validating a ₹1 test transaction, return to Razorpay Dashboard and immediately deactivate the old compromised key.

### B. Clerk Authentication Key Rotation
1. Log into [Clerk Dashboard](https://dashboard.clerk.com/).
2. Navigate to **API Keys**.
3. Under **Secret Keys**, click **Create New Key**.
4. In Render Dashboard, update `CLERK_SECRET_KEY` and deploy.
5. In Frontend Vercel/Netlify environments, update `VITE_CLERK_PUBLISHABLE_KEY` if the publishable key was rotated.
6. Once deployed, delete the old secret key in Clerk Dashboard.

### C. MongoDB Atlas Database User Password Rotation
1. Log into [MongoDB Atlas](https://cloud.mongodb.com/).
2. Navigate to **Security** -> **Database Access**.
3. Locate the application user (e.g. `sakshi_app_user`).
4. Click **Edit** -> **Edit Password**. Select **Autogenerate a Very Secure Password**.
5. Copy the new password.
6. In Render Dashboard, update `MONGO_URI`:
   ```
   mongodb+srv://sakshi_app_user:<NEW_PASSWORD>@cluster0.xxx.mongodb.net/sakshiclothing?retryWrites=true&w=majority
   ```
7. Click **Save Changes** and monitor connection logs.

### D. Cloudinary Credentials Rotation
1. Log into [Cloudinary Console](https://console.cloudinary.com/).
2. Go to **Settings** -> **Access Keys**.
3. Click **Generate New Key**.
4. In Render Dashboard, update `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`.
5. Verify an image upload in Admin Panel (`/admin/banners` or `/admin/products`).
6. Revoke the old API key in Cloudinary.

### E. SMTP / Email App Password Rotation
1. Log into Google Account Security for the store sender address (`sakshiclothing@gmail.com`).
2. Navigate to **Security** -> **2-Step Verification** -> **App Passwords**.
3. Delete the existing App Password.
4. Generate a new App Password named `Sakshi Clothing API Render`.
5. Update `SMTP_PASS` in Render Environment variables and update the Store Settings model if custom SMTP is saved in MongoDB.

---

## 4. Disaster Recovery & Database Restoration

Sakshi Clothing utilizes MongoDB Atlas continuous cloud backups. In the event of catastrophic data corruption, ransomware, or accidental deletion:

### Atlas Point-In-Time Restoration Procedure:
1. Navigate to **MongoDB Atlas** -> **Deployment** -> **Database Clusters**.
2. Click on the primary cluster -> **Backup** tab.
3. Select **Restore Backup**.
4. Choose restoration type:
   - **Point in Time (PIT) Restore:** Select the exact timestamp (down to the minute) prior to the security incident.
   - **Snapshot Restore:** Select the most recent automated snapshot.
5. Choose target:
   - *Best Practice:* Restore to a **New Cluster** first (e.g. `sakshiclothing-restore-temp`) to verify data integrity without disturbing active forensics.
6. Run data verification checks:
   ```javascript
   // Verify user count
   db.users.countDocuments()
   // Verify last valid order
   db.orders.find().sort({ createdAt: -1 }).limit(1)
   ```
7. Once verified, update Render `MONGO_URI` to point to the restored cluster.

---

## 5. Regulatory Compliance & Notification Obligations (India)

Under the laws of India governing e-commerce operations, Sakshi Clothing is subject to strict statutory notification requirements in the event of a personal data breach or cybersecurity incident:

### A. CERT-In Mandatory 6-Hour Reporting
- **Statutory Authority:** The Indian Computer Emergency Response Team (CERT-In) under Section 70B(6) of the Information Technology Act, 2000 and the Cyber Security Directions of April 28, 2022.
- **Reporting Window:** Within **6 hours** of noticing or being informed of a cybersecurity incident (including unauthorized access to IT systems/data, identity theft, spoofing, or data breach).
- **Reporting Format:** Submit incident report form to `incident@cert-in.org.in` or via CERT-In portal containing:
  - Time and date of incident.
  - Affected systems and infrastructure.
  - Nature of the vulnerability exploited.
  - Scope of compromise and remedial measures initiated.

### B. Digital Personal Data Protection (DPDP) Act, 2023
- **Statutory Authority:** Section 8(6) of the DPDP Act, 2023.
- **Obligation:** In the event of a personal data breach, the Data Fiduciary (Sakshi Clothing) **must** intimate the Data Protection Board of India (DPBI) and each affected Data Principal (customer) in such form and manner as prescribed.
- **Statutory Penalties:** Failure to take reasonable security safeguards to prevent personal data breach carries financial penalties of up to **₹250 Crore (INR 2,500,000,000)** under Schedule 1 of the Act.

---

## 6. Customer Breach Notification Template

If customer personal data (names, phone numbers, delivery addresses) is compromised, dispatch the following email communication within 24 hours of containment:

```email
Subject: Important Security Notice Regarding Your Sakshi Clothing Account

Dear Valued Customer,

At Sakshi Clothing, we hold the trust you place in us with the highest regard. We are writing to inform you of a recent security incident that may have involved some of your personal information, the steps we have taken to protect you, and what you can do.

What Happened?
On [Date], our security monitoring identified unauthorized access attempting to view certain account records. Our technical security team immediately contained the incident within [Number] minutes, blocked the unauthorized vector, and rotated all system security credentials.

What Information Was Involved?
The information involved may have included your name, delivery address, phone number, and order history. 
IMPORTANT: Your payment details (credit/debit cards, UPI PINs, net banking passwords) were NOT affected. Sakshi Clothing does not store your payment card numbers or banking secrets; all payment transactions are handled through secure, encrypted PCI-DSS certified gateways (Razorpay). Furthermore, account login passwords were NOT compromised.

What We Have Done:
1. Immediately terminated the unauthorized access point and reinforced our infrastructure defenses.
2. Revoked and regenerated all platform encryption keys and access credentials.
3. Engaged specialized cybersecurity experts to conduct a complete audit of our systems.
4. Notified statutory regulatory authorities in accordance with applicable data protection laws.

What You Can Do:
While your account password remains secure, as a general precautionary measure:
- Be vigilant against unsolicited communications (emails, SMS, WhatsApp calls) requesting personal or banking information. Sakshi Clothing will NEVER ask for your UPI PIN, OTP, or card CVV over the phone or email.
- Review your order history on https://sakshiclothing.store/orders and contact us immediately if you notice any unfamiliar activity.

If You Have Questions:
Our dedicated customer security response team is available to assist you. Please contact us directly at:
Email: security@sakshiclothing.store
Support Hotline: +91 [Support Phone Number] (9:00 AM - 7:00 PM IST)

We deeply regret any concern or inconvenience this incident may cause you. We remain uncompromising in our commitment to keeping your data protected.

Sincerely,
The Sakshi Clothing Team
Surat, Gujarat, India
```
