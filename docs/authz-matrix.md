# API Authorization & Access Control Matrix — Sakshi Clothing

This document details the complete endpoint-level authorization matrix for the Sakshi Clothing API (`backend/src/routes/`), specifying HTTP method, endpoint path, required role/persona, resource ownership verification, input validation, rate limiting controls, and verification results from the automated security test suite (`tests/security/authz.test.js`).

---

## 1. Actor Personas & Privilege Hierarchy

| Persona | Identifier in JWT / Request | Description |
| :--- | :--- | :--- |
| **Anonymous (Public)** | No `Authorization` header or cookie | Public visitor exploring catalog, calculating cart, checking tracking |
| **Guest Customer** | Temporary session UUID in cart | Unauthenticated checkout session |
| **Authenticated Customer** | `role: 'customer'`, verified Clerk JWT | Registered shopper managing profile, cart, addresses, orders, reviews |
| **Staff Admin** | `role: 'admin'`, verified HMAC JWT | Store manager handling products, categories, stock, banners, orders |
| **Superadmin** | `role: 'superadmin'`, verified HMAC JWT | Platform owner managing administrative accounts, system settings, financial exports |

---

## 2. Comprehensive Endpoint Authorization Matrix

### A. Authentication & User Profile Routes (`/api/v1/auth`, `/api/v1/users`)

| Method | Path | Allowed Roles | Ownership Verification | Input Validation Schema | Rate Limit | Test Suite Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/admin-login` | Anonymous | N/A (Authenticates credentials) | Email + Password strings | `adminAuthLimiter` (5 req / 15 min) | Verified Protected |
| `POST` | `/api/v1/auth/admin-logout` | Admin, Superadmin | Session cookie / JWT | N/A | Default API limiter | Verified |
| `POST` | `/api/v1/auth/admin-refresh`| Admin, Superadmin | Refresh cookie | N/A | Default API limiter | Verified |
| `GET` | `/api/v1/auth/admin-me` | Admin, Superadmin | Matches token subject | N/A | Default API limiter | Verified |
| `POST` | `/api/v1/auth/admin-register`| Superadmin | Role check via `authorize('superadmin')` | Joi/Schema validation | Default API limiter | Verified Protected |
| `POST` | `/api/v1/auth/verify` | Anonymous, Customer | Validates Clerk session token | Clerk token string | Default API limiter | Verified |
| `POST` | `/api/v1/auth/sync-user` | Authenticated | Matches Clerk User ID | User profile object | Default API limiter | Verified |
| `POST` | `/api/v1/auth/guest-session` | Anonymous | N/A | None | Default API limiter | Verified |
| `GET` | `/api/v1/users/profile` | Customer, Admin | `req.user._id` (Self only) | None | Default API limiter | Verified |
| `PUT` | `/api/v1/users/profile` | Customer, Admin | `req.user._id` (Self only) | Sanitized profile fields | Default API limiter | **PASSED** (Mass assignment blocked) |
| `GET` | `/api/v1/users/admin/customers` | Admin, Superadmin | Role check via `authorize` | Query pagination | Default API limiter | **PASSED** (Customer rejected 403) |

---

### B. Product Catalog & Categories (`/api/v1/products`, `/api/v1/categories`, `/api/v1/search`)

| Method | Path | Allowed Roles | Ownership Verification | Input Validation Schema | Rate Limit | Test Suite Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/products` | All (Public) | None (Public catalog) | Query filters (page, limit, cat) | Default API limiter | Verified Public |
| `GET` | `/api/v1/products/featured` | All (Public) | None | Query limit | Default API limiter | Verified Public |
| `GET` | `/api/v1/products/slug/:slug` | All (Public) | None | URL slug string | Default API limiter | Verified Public |
| `GET` | `/api/v1/products/:id` | All (Public) | None | Valid Mongo ObjectId | Default API limiter | Verified Public |
| `POST` | `/api/v1/products` | Admin, Superadmin | Role check via `authorize` | Product schema (title, price, sku) | Default API limiter | Verified Protected |
| `PUT` | `/api/v1/products/:id` | Admin, Superadmin | Role check via `authorize` | Updated product schema | Default API limiter | Verified Protected |
| `DELETE` | `/api/v1/products/:id` | Admin, Superadmin | Role check via `authorize` | Mongo ObjectId | Default API limiter | Verified Protected |
| `GET` | `/api/v1/categories` | All (Public) | None | Query pagination | Default API limiter | Verified Public |
| `POST` | `/api/v1/categories` | Admin, Superadmin | Role check via `authorize` | Category name & slug | Default API limiter | Verified Protected |
| `PUT` | `/api/v1/categories/:id` | Admin, Superadmin | Role check via `authorize` | Category schema | Default API limiter | Verified Protected |
| `DELETE` | `/api/v1/categories/:id`| Admin, Superadmin | Role check via `authorize` | Mongo ObjectId | Default API limiter | Verified Protected |
| `GET` | `/api/v1/search` | All (Public) | None | Query parameter `q` | Default API limiter | **Vulnerable to ReDoS** |
| `GET` | `/api/v1/search/suggestions` | All (Public) | None | Query parameter `q` | Default API limiter | **Vulnerable to ReDoS** |

---

### C. Shopping Cart & Wishlist (`/api/v1/cart`, `/api/v1/wishlist`)

| Method | Path | Allowed Roles | Ownership Verification | Input Validation Schema | Rate Limit | Test Suite Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/cart` | All (Session/Auth) | `userId` if authed or `sessionId` | None | Default API limiter | Verified Isolated |
| `POST` | `/api/v1/cart/add` | All (Session/Auth) | `userId` if authed or `sessionId` | `{ productId, variantId, quantity }` | Default API limiter | Verified Isolated |
| `PUT` | `/api/v1/cart/update` | All (Session/Auth) | `userId` if authed or `sessionId` | `{ productId, variantId, quantity }` | Default API limiter | Verified Isolated |
| `DELETE` | `/api/v1/cart/remove/:p/:v` | All (Session/Auth) | `userId` if authed or `sessionId` | Params validation | Default API limiter | Verified Isolated |
| `DELETE` | `/api/v1/cart/clear` | All (Session/Auth) | `userId` if authed or `sessionId` | None | Default API limiter | Verified Isolated |
| `POST` | `/api/v1/cart/sync` | Customer | `req.user._id` | Cart item array | Default API limiter | Verified Isolated |
| `GET` | `/api/v1/wishlist` | Customer | `req.user._id` | None | Default API limiter | Verified Isolated |
| `POST` | `/api/v1/wishlist/add/:id` | Customer | `req.user._id` | Mongo ObjectId | Default API limiter | Verified Isolated |
| `DELETE` | `/api/v1/wishlist/remove/:id`| Customer | `req.user._id` | Mongo ObjectId | Default API limiter | Verified Isolated |

---

### D. Customer Delivery Addresses (`/api/v1/addresses`)

| Method | Path | Allowed Roles | Ownership Verification | Input Validation Schema | Rate Limit | Test Suite Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/addresses` | Customer | `user: req.user._id` | None | Default API limiter | Verified Isolated |
| `POST` | `/api/v1/addresses` | Customer | Set to `req.user._id` | Address fields (pincode, street, city) | Default API limiter | Verified Isolated |
| `PUT` | `/api/v1/addresses/:id` | Customer | `Address.findOne({ _id, user: req.user._id })` | Valid address object | Default API limiter | **PASSED** (Customer A blocked from B) |
| `DELETE` | `/api/v1/addresses/:id` | Customer | `Address.findOne({ _id, user: req.user._id })` | Mongo ObjectId | Default API limiter | **PASSED** (Customer A blocked from B) |
| `PATCH` | `/api/v1/addresses/:id/default`| Customer | `Address.findOne({ _id, user: req.user._id })` | Mongo ObjectId | Default API limiter | Verified Isolated |

---

### E. Orders & Damage Claims (`/api/v1/orders`)

| Method | Path | Allowed Roles | Ownership Verification | Input Validation Schema | Rate Limit | Test Suite Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/orders` | Customer, Guest | Re-derives price from server DB | Shipping address, payment method, items | `orderCreateLimiter` (10 req / 15 min) | Verified Protected |
| `GET` | `/api/v1/orders` | Customer | `Order.find({ customer: req.user._id })` | Query pagination | Default API limiter | Verified Isolated |
| `GET` | `/api/v1/orders/admin` | Admin, Superadmin | Role check via `authorize` | Status filter, page, limit | Default API limiter | **PASSED** (Customer rejected 403) |
| `GET` | `/api/v1/orders/track/:token` | All (Public token) | 64-bit unguessable token OR phone/email | Alphanumeric token / phone | Default API limiter | Verified Protected |
| `GET` | `/api/v1/orders/:id` | Customer | `Order.findOne({ _id, customer: req.user._id })` | Mongo ObjectId | Default API limiter | **PASSED** (Customer A blocked from B) |
| `GET` | `/api/v1/orders/:id/invoice`| Customer | `Order.findOne({ _id, customer: req.user._id })` | Mongo ObjectId | Default API limiter | **PASSED** (Customer A blocked from B) |
| `PATCH` | `/api/v1/orders/:id/cancel` | Customer | `Order.findOne({ _id, customer: req.user._id })` | Cancellation reason | Default API limiter | **PASSED** (Customer A blocked from B) |
| `PATCH` | `/api/v1/orders/admin/:id/status` | Admin, Superadmin | Role check via `authorize` | `{ status, trackingNumber, notes }` | Default API limiter | **PASSED** (Anon 401, Cust 403, Admin 200) |
| `POST` | `/api/v1/orders/:id/claim` | Customer | `Order.findOne({ _id, customer: req.user._id })` | Damage description + uploaded media | Default API limiter | Verified Isolated |

---

### F. Payments & Razorpay Integration (`/api/v1/payments`, `/api/create-order`, `/api/verify-payment`)

| Method | Path | Allowed Roles | Ownership Verification | Input Validation Schema | Rate Limit | Test Suite Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/payments/create-order` | Customer, Guest | Validates order ownership or creates session | Order ID / Cart items | Default API limiter | Verified Protected |
| `POST` | `/api/v1/payments/verify` | Customer, Guest | Cryptographic HMAC SHA256 verification | `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }` | Default API limiter | **Timing-attack audit: SEC-V2-05** |
| `POST` | `/api/create-order` | Customer, Guest | Legacy checkout endpoint (Server re-derives amounts) | Order details | Default API limiter | Verified Protected |
| `POST` | `/api/verify-payment` | Customer, Guest | Legacy verification endpoint (HMAC SHA256) | Payment verification payload | Default API limiter | Verified Protected |

---

### G. Webhooks (`/api/v1/webhooks`)

| Method | Path | Allowed Roles | Signature Verification | Payload Parsing | Rate Limit | Test Suite Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/webhooks/clerk` | Clerk Service | Svix Webhook Secret (`svix-signature`, `svix-timestamp`) | Raw JSON buffer | No rate limit (Cloud SaaS) | Verified Signature Check |
| `POST` | `/api/v1/webhooks/razorpay` | Razorpay Service | Razorpay Webhook Secret (`x-razorpay-signature`) | Raw JSON buffer | No rate limit (Cloud SaaS) | Verified Signature Check |

---

### H. Administrative Analytics, CMS & Settings (`/api/v1/dashboard`, `/api/v1/cms`, `/api/v1/uploads`, `/api/v1/coupons`)

| Method | Path | Allowed Roles | Ownership Verification | Input Validation Schema | Rate Limit | Test Suite Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/dashboard/stats` | Admin, Superadmin | Role check via `authorize` | None | Default API limiter | **PASSED** (Anon 401, Cust 403, Admin 200) |
| `GET` | `/api/v1/dashboard/analytics`| Admin, Superadmin | Role check via `authorize` | Date range query | Default API limiter | Verified Protected |
| `GET` | `/api/v1/dashboard/export-orders`| Admin, Superadmin | Role check via `authorize` | Query filters | Default API limiter | **CSV Injection audit: SEC-V2-07** |
| `GET` | `/api/v1/dashboard/export-inventory`| Admin, Superadmin | Role check via `authorize` | Query filters | Default API limiter | **CSV Injection audit: SEC-V2-07** |
| `GET` | `/api/v1/cms/banners` | All (Public) | None | None | Default API limiter | Verified Public |
| `POST` | `/api/v1/cms/banners` | Admin, Superadmin | Role check via `authorize` | Banner media object | Default API limiter | **PASSED** (Customer rejected 403) |
| `PUT` | `/api/v1/cms/banners/:id` | Admin, Superadmin | Role check via `authorize` | Banner media object | Default API limiter | Verified Protected |
| `DELETE` | `/api/v1/cms/banners/:id` | Admin, Superadmin | Role check via `authorize` | Mongo ObjectId | Default API limiter | Verified Protected |
| `POST` | `/api/v1/uploads` | Admin, Superadmin | Role check via `authorize` | Multer file upload (image mime check) | Upload limiter | Verified Protected |
| `DELETE` | `/api/v1/uploads/:publicId` | Admin, Superadmin | Role check via `authorize` | Public ID string | Default API limiter | Verified Protected |
| `POST` | `/api/v1/coupons/validate` | Customer, Guest | Validates coupon code, min spend, expiry | `{ code, subtotal }` | Default API limiter | Verified Protected |
| `GET` | `/api/v1/coupons` | Admin, Superadmin | Role check via `authorize` | None | Default API limiter | Verified Protected |
| `POST` | `/api/v1/coupons` | Admin, Superadmin | Role check via `authorize` | Coupon creation schema | Default API limiter | Verified Protected |

---

### I. Newsletter, Loyalty & Notifications (`/api/v1/subscribers`, `/api/v1/loyalty`, `/api/v1/notifications`)

| Method | Path | Allowed Roles | Ownership Verification | Input Validation Schema | Rate Limit | Test Suite Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/subscribers/subscribe` | All (Public) | None | Email string | **NONE (MISSING)** | **VULNERABLE (SEC-V2-02)** |
| `POST` | `/api/v1/subscribers/unsubscribe` | All (Public) | None | Email string | None | Verified |
| `GET` | `/api/v1/subscribers` | Admin, Superadmin | Role check via `authorize` | None | Default API limiter | Verified Protected |
| `GET` | `/api/v1/subscribers/settings/smtp` | Admin, Superadmin | Role check via `authorize` | None | Default API limiter | **Plaintext audit: SEC-V2-06** |
| `POST` | `/api/v1/subscribers/settings/smtp` | Admin, Superadmin | Role check via `authorize` | Host, port, user, pass | Default API limiter | **Plaintext audit: SEC-V2-06** |
| `POST` | `/api/v1/subscribers/send-campaign` | Admin, Superadmin | Role check via `authorize` | Subject, body HTML | Default API limiter | Verified Protected |
| `GET` | `/api/v1/loyalty` | Customer | `req.user._id` | None | Default API limiter | Verified Isolated |
| `GET` | `/api/v1/notifications` | Customer | `req.user._id` | None | Default API limiter | Verified Isolated |
| `PATCH` | `/api/v1/notifications/:id/read` | Customer | `req.user._id` | Mongo ObjectId | Default API limiter | Verified Isolated |
| `POST` | `/api/v1/notifications/broadcast` | Admin, Superadmin | Role check via `authorize` | Title, message | Default API limiter | Verified Protected |

---

## 3. Key Authorization Observations & Gap Summary

1. **Horizontal Privilege Enforcement (IDOR):**
   - Address and order lookups strictly filter by `user: req.user._id` or `customer: req.user._id`.
   - Verified 100% effective in automated test suite `tests/security/authz.test.js`. Customer A cannot view, update, delete, or cancel Customer B's resources.
2. **Vertical Privilege Enforcement:**
   - Administrative routes consistently use `authorize('admin', 'superadmin')`.
   - Anonymous requests return `401 Unauthorized`.
   - Customer requests return `403 Forbidden`.
   - Verified 100% effective in automated test suite `tests/security/authz.test.js`.
3. **Mass Assignment:**
   - Customer profile update (`PUT /api/v1/users/profile`) strips sensitive attributes (`role`, `loyaltyPoints`, `isVerified`).
   - Verified via test suite: escalating to `superadmin` fails silently or rejects modification.
4. **Rate Limiting Gaps:**
   - `/api/v1/subscribers/subscribe` completely lacks rate limiting, allowing unbounded automated email dispatches via SMTP.
