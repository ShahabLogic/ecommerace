# LUXE NOIR — RBAC 3 Roles Implementation (Super Admin / Admin / User)

## Live Preview
Server running: `node server.js` on 0.0.0.0:3000
Process: LUXE NOIR - RBAC v3 Final

## Roles & Credentials

### Super Admin (Highest Authority)
- Email: `super@luxenoir.pk`
- Password: `super123`
- OTP: `123456` (2FA enforced)
- Can: Everything + Sensitive Integrations + System Settings + Role Management + Audit Logs + Financial Reports + Security + Danger Zone
- Shield badge 🛡️ + RED super admin group in sidebar

### Admin
- Email: `admin@luxenoir.pk`
- Password: `admin123`
- Can: Manage products, categories, inventory, coupons/offers, orders, parcels/deliveries, returns/refunds, view/edit/block user accounts, add/adjust wallet, update order statuses, assign couriers, tracking numbers, approve/reject claims
- CANNOT: View integrations, system settings, audit logs, financial reports, security, danger zone — returns 403 + security alert logged

### User (Customer)
- Email: `ahmed@gmail.com`
- Password: `user123`
- Wallet: Rs. 2500 + 2 addresses (Home default, Office)
- Can: Register/login, manage profile, multiple addresses with default, browse, cart, checkout (COD/JazzCash/Easypaisa/PayFast/Bank/Wallet), order history with live tracking, claims/returns with refund method wallet/original, wallet top-up/use, push notifications

## Backend RBAC

### Middleware
- `generateToken(user)` → base64 payload + timestamp, saves to sessions.json with 24h expiry
- `verifyToken()` → checks Authorization Bearer / x-auth-token / query / body, checks session expiry
- `requireRole(roles)` → 401 if no token, 403 with 🚨 SECURITY ALERT + audit log UNAUTHORIZED_ACCESS_ATTEMPT if role mismatch
- `auditLog(user, action, module, meta)` → saves to audit_logs.json with ip, user_agent, meta

### Auth Endpoints
- POST /api/auth/register — forces role user (prevents privilege escalation)
- POST /api/auth/login — email/phone/password + otp, legacy ADMIN_PASSWORD/SUPER_ADMIN_PASSWORD support, 2FA for super_admin
- POST /api/admin/login — RBAC-aware, returns token+role+isSuperAdmin, requires OTP for super_admin

### Super Admin Exclusive (requireRole('super_admin'))
- GET /api/superadmin/integrations — masked secrets ••••
- GET /api/superadmin/integrations/:id/reveal — audit logged
- PUT/POST /api/superadmin/integrations — update provider config
- GET/PUT /api/superadmin/system-settings — tax, shipping, refund, commission, currency, language, features, legal
- GET /api/superadmin/users — all roles
- POST/PUT/DELETE /api/superadmin/users — create admin/super_admin, prevents delete last super_admin
- GET /api/superadmin/audit-logs — filter role/action/module
- GET /api/superadmin/financial-reports — totalRevenue, walletLiability, byMethod, byStatus, avgOrder
- GET/PUT /api/superadmin/security — 2FA, IP whitelist, session timeout, login alerts
- POST /api/superadmin/danger/maintenance — toggle maintenance mode
- POST /api/superadmin/danger/wipe — requires DELETE_ALL_DATA confirm
- GET /api/superadmin/sessions — active sessions

### Admin (requireRole(['admin','super_admin']))
- GET /api/admin/users — admin sees all except super_admin, super_admin sees all
- PUT /api/admin/users/:id/block — admin cannot block super_admin
- PUT /api/admin/users/:id/wallet — add/deduct/set with audit

### User Side (requireAuth)
- GET/PUT /api/user/profile — name, phone, email, addresses
- POST/PUT/DELETE /api/user/addresses — multiple delivery addresses with default
- GET /api/user/wallet — balance + transactions
- POST /api/user/wallet/topup — add balance
- POST /api/payment/wallet — deduct wallet for checkout
- GET /api/user/orders — filtered for user role, live status tracking
- POST /api/user/claims — reason + refund_method wallet/original
- GET /api/user/notifications — audit logs + order status as push notifications

### Integrations Seeded (10 providers)
- Payment: Stripe, PayFast, JazzCash
- Courier: Leopards, TCS
- Email: SendGrid
- SMS: Twilio
- Push: FCM
- Cloud: AWS S3, Cloudinary

### System Settings Seeded
- Tax 17%, shipping free above 5000 fee 199 courier Leopards, refund 7 days, commission 2.5%, currency PKR, language en/ur, security 2FA/ip whitelist/session timeout, features maintenance mode, legal

## Frontend RBAC

### Admin Dashboard (admin.html)
- Login screen: email + password + OTP 2FA section, fill buttons for Super Admin/Admin demo
- Role-based sidebar:
  - Admin sees: Dashboard, Products, Orders, Payments, Offers, Subscribers, Categories, Shipping, Excel, Barcodes
  - Admin HIDDEN: Bank & Payments, Database, Cloudinary, Integration Guide (data-role=super_admin display:none)
  - Super Admin sees: All + RED group 🔐 SUPER ADMIN ONLY with Integrations Hub, System Settings, Role Management, Audit Logs, Security Center, Financial Reports, Danger Zone
- Shield badge: 🛡️ SUPER ADMIN • ELEVATED ACCESS • AUDIT LOGGED when super_admin
- Avatar red background for super_admin, gold for admin
- Integrations Hub: masked secrets, reveal button audit logged
- Role Management: create user/admin/super_admin modal, edit, block, delete, wallet adjust
- Audit Logs: filter by role/action, red background for UNAUTHORIZED
- Financial Reports: total revenue, wallet liability, byMethod, byStatus
- Security Center: 2FA enforced, session timeout, IP whitelist, active sessions list
- Danger Zone: maintenance toggle, wipe data with DELETE_ALL_DATA confirm
- safeFetch with Authorization Bearer header, toaster system for errors (no JSON parse HTML error)

### User Profile (profile.html) — NEW
- Bottom nav: Home/Categories/Cart/Orders/Profile
- Overview stats: orders, wallet, addresses
- Edit profile, addresses with default, order history with live tracking progress bar, wallet top-up/use, claims with refund method choice, notifications
- Wallet payment at checkout: new Wallet method with instant checkout, balance check

### Checkout (checkout.html) — Enhanced
- New Wallet payment method with balance display, insufficient check, login required
- Uses /api/payment/wallet to deduct balance

## Access Control Verification

```bash
# Super Admin requires 2FA
curl -X POST /api/auth/login -d '{"email":"super@luxenoir.pk","password":"super123"}'
# → {"requires2FA":true}

# Super Admin with OTP
curl -X POST /api/auth/login -d '{"email":"super@luxenoir.pk","password":"super123","otp":"123456"}'
# → token with role super_admin

# Super Admin can access integrations
curl /api/superadmin/integrations -H "Authorization: Bearer SUPER_TOKEN"
# → 200 with masked secrets

# Admin cannot access integrations
curl /api/superadmin/integrations -H "Authorization: Bearer ADMIN_TOKEN"
# → 403 Forbidden + audit log UNAUTHORIZED_ACCESS_ATTEMPT

# User profile
curl /api/user/profile -H "Authorization: Bearer USER_TOKEN"
# → user with addresses and wallet_balance 2500
```

## Files Changed
- server.js — 1965 lines, full RBAC layer
- data/users.json — 3 seed users with wallet + addresses
- data/integrations.json — 10 providers masked
- data/system_settings.json — tax, shipping, refund, security, features
- data/audit_logs.json — logs LOGIN, UNAUTHORIZED, REVEAL_SECRET
- data/sessions.json — token sessions 24h
- public/admin.html — RBAC login, role-based nav hiding, super admin sections, toaster, safeFetch, user modal
- public/profile.html — NEW user dashboard with bottom nav
- public/checkout.html — wallet payment method

## To Test Locally
1. Pull latest server.js and data/ from workspace
2. `pkill -f "node server.js"; node server.js`
3. Visit /admin
   - Login super@luxenoir.pk / super123 → enter OTP 123456 → see shield + Integrations Hub
   - Login admin@luxenoir.pk / admin123 → banking/database hidden, super admin group hidden, try /api/superadmin/integrations → 403
4. Visit /profile
   - Login ahmed@gmail.com / user123 → see wallet Rs. 2500, addresses, orders
5. Checkout with Wallet method
