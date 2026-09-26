# LUXE NOIR - What's Missing, Rebranding & Production Setup Guide
### For Pakistan Market - Complete Testing & Payment Integration

---

## 1. WHAT'S MISSING IN CURRENT PROJECT? (Audit)

Current version is **80% ready for demo**, but for a real brand launch you need these:

### 🔴 Critical Missing (Must Add Before Launch):

**A. Database Persistence:**
- Currently: All products/orders stored in memory (`let products = []`). If server restarts, orders disappear.
- Needed: MongoDB Atlas (free) or MySQL. So orders stay forever.
- Fix: Add `mongoose` and connect to MongoDB, create Product/Order models.

**B. Real Authentication:**
- Currently: Admin password is hardcoded `admin123`, no customer login.
- Needed: 
  - Customer: Register/Login with email + Google + OTP (Firebase or NextAuth)
  - Admin: JWT token + bcrypt password hashing
  - Forgot password

**C. Image Upload:**
- Currently: Images are static in `/assets/` folder. You have to manually add URL.
- Needed: Cloudinary or AWS S3 integration for admin to upload bottle photos directly.

**D. Order Tracking Page for Customers:**
- Currently: Tracking ID generated but no page to track.
- Needed: `/track-order` page where customer enters ID/phone and sees status.

**E. Email & SMS Notifications:**
- Currently: No emails sent.
- Needed:
  - Order confirmation email (using Brevo/Resend - free 300 emails/day)
  - SMS via WhatsApp API or Twilio / SMS Alert Pakistan
  - Abandoned cart reminder

**F. Invoice PDF:**
- Needed: Auto-generate invoice with your brand logo when order placed.

### 🟡 Important Missing (For Scaling):

1.  **SEO:** Meta tags, sitemap.xml, robots.txt, schema.org for perfumes
2.  **Admin: Low Stock Email Alert** when stock < 10
3.  **Reviews System:** Customers can leave reviews with photos (currently mock data)
4.  **Wishlist & Compare:** Save perfumes
5.  **Coupon System:** First order 10% off, referral code
6.  **Return/Refund Management**
7.  **Analytics:** Google Analytics 4, Facebook Pixel, TikTok Pixel for ads
8.  **Security:** Rate limiting, helmet, CORS, input sanitization
9.  **PWA:** Make it installable as app on mobile
10. **Multi-City Shipping Rates:** Different price for Karachi vs Lahore vs remote

---

## 2. HOW TO REBRAND IT TO YOUR OWN BRAND?

You can rebrand in 10 minutes. Here's where to change:

### Step 1: Change Brand Name & Logo
**File:** `public/index.html`, `public/admin.html`, `public/product.html`, `public/checkout.html`
Find: `LUXE NOIR` → Replace with your brand e.g. `SCENTORA`, `NOOR FRAGRANCES`, `ARABIAN AURA`
Find: `<div class="logo">LUXE<span>NOIR</span></div>` → Change text

### Step 2: Change Colors (Most Important for Rebrand)
**File:** `public/index.html` top CSS
```css
:root{
  --black:#0A0A0A; /* Main background */
  --gold:#C5A880; /* Your brand accent - CHANGE THIS */
  --cream:#F9F6F0; /* Text color */
  --charcoal:#1A1A1A;
}
```
- For **Black & Gold luxury**: Keep as is
- For **White & Gold minimal**: `--black:#FFFFFF`, `--cream:#0A0A0A`
- For **Feminine pink**: `--gold:#D4A5A5`, `--black:#4A2545`
- For **Royal blue**: `--gold:#8B9A46`, `--black:#1A2A4A`

### Step 3: Change Fonts
In `<head>` Google Fonts link. Replace:
- `Playfair Display` → Try `Prata`, `Cormorant`, `Tenor Sans` for luxury
- Keep `Inter` for body.

### Step 4: Replace Perfume Images & Products
**File:** `server.js` line 10-100
Replace the `products` array with YOUR perfumes:
```js
{
  id: 1,
  name: "YOUR PERFUME NAME",
  price: 5500,
  image: "/assets/your-bottle.png", // Put your photo in public/assets/
  topNotes: ["Your", "Notes"],
  ...
}
```
Add your bottle photos to `public/assets/` folder (PNG with transparent background looks best)

### Step 5: Change Contact Info
**File:** `public/index.html` footer
Change: Lahore address, phone +92 300..., email, Instagram link

### Step 6: Change Loader Text
**File:** `public/index.html` loader section
`<h2>LUXE NOIR</h2>` → Your brand name

**Total rebrand time: 15-20 minutes.**

---

## 3. HOW TO RUN ON YOUR LOCAL PC FOR COMPLETE TESTING?

### For Windows / Mac / Linux - Step by Step:

**Prerequisites:**
1. Install Node.js: https://nodejs.org/ (Download LTS version, install)
2. Install VS Code: https://code.visualstudio.com/
3. Install Git (optional): https://git-scm.com/

**Steps:**

**A. Download Project:**
- Download the `perfume-luxe` folder from Arena workspace
- OR Copy all files to your PC: `C:\Users\YourName\Desktop\perfume-luxe`

**B. Open in Terminal:**
- Windows: Right-click folder → Open in Terminal OR open CMD and `cd Desktop/perfume-luxe`
- Mac: Right-click → New Terminal at Folder

**C. Install Dependencies:**
```bash
npm install
```
This will install express, cors.

**D. Run Server:**
```bash
npm start
# OR
node server.js
```
You will see:
```
LUXE NOIR Full Stack running on http://0.0.0.0:3000
Admin: http://0.0.0.0:3000/admin (password: admin123)
```

**E. Open in Browser:**
```
http://localhost:3000 → Homepage
http://localhost:3000/product?id=1 → 360° product
http://localhost:3000/checkout → Payment page
http://localhost:3000/admin → Admin (pass: admin123)
```

**F. Test Complete Flow:**
1. Add to cart → Checkout → Fill name/phone/address
2. Try payment: Select JazzCash → Enter OTP 123456
3. Go to /admin → See order appears
4. Change order status to Shipped
5. Try adding new product in admin

**G. For Mobile Testing (Same WiFi):**
- Find your PC IP: Windows `ipconfig`, Mac `ifconfig`
- On phone browser: `http://192.168.1.XX:3000`

### Make it Permanent with MongoDB (Optional but Recommended):

1. Create free MongoDB Atlas account: https://www.mongodb.com/atlas
2. Create cluster, get connection string
3. Install mongoose: `npm install mongoose dotenv`
4. Create `.env` file:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/luxenoir
JWT_SECRET=your_secret_key_123
```
5. Update server.js to use MongoDB (I can do this for you if you want)

---

## 4. HOW TO ADD YOUR OWN BANK / JAZZCASH / PAYFAST ACCOUNT?

### This is the MOST IMPORTANT part for Pakistan.

#### OPTION 1: PayFast (RECOMMENDED - All-in-One)
**PayFast supports: Visa/Mastercard, JazzCash, Easypaisa, Bank Transfer in ONE checkout.**

**What You Need to Apply:**
1.  CNIC (Owner)
2.  NTN Certificate (If you have business, else individual NTN from FBR - free)
3.  Business Bank Account OR Personal Bank Account (Meezan, HBL, etc)
4.  Website must be live (even temporary domain works)
5.  Business logo, contact info

**How to Apply:**
1. Go to https://payfast.pk/ → Sign Up as Merchant
2. Fill business details, upload CNIC + Bank proof
3. Wait 2-3 days for approval
4. You get: `MERCHANT_ID` and `SECURE_HASH` (like password)

**Fees:**
- Setup: Free (some packages 15,000 PKR one-time)
- Per transaction: 2.5% + Rs. 10 (e.g. on Rs. 7000 order, fee = Rs. 185)
- Settlement: Next day in your bank

**How to Integrate in Code:**
In `server.js` replace mock:
```js
// BEFORE (Mock):
app.post('/api/payment/payfast/init', (req, res) => {
  // mock success
})

// AFTER (Real):
app.post('/api/payment/payfast/init', async (req, res) => {
  const { amount, customer } = req.body;
  const MERCHANT_ID = 'YOUR_ID_FROM_PAYFAST'; // e.g. 10278
  const SECURED_HASH = 'YOUR_HASH'; // long string
  
  // Create hash for PayFast
  const crypto = require('crypto');
  const hashString = `${MERCHANT_ID}:${amount}:...`; // PayFast docs
  const hash = crypto.createHash('sha256').update(hashString).digest('hex');
  
  // Redirect user to PayFast checkout
  // In production, frontend will redirect to:
  // https://ipg1.apps.net.pk/Ecommerce/api/Transaction/PostTransaction
  // With form data: merchant_id, amount, customer details, hash
})
```
I can write full real integration code once you have credentials.

#### OPTION 2: JazzCash Merchant Account (Direct)

**What You Need:**
1.  JazzCash Business App OR visit JazzCash agent
2.  CNIC + Business proof
3.  Apply for MWALLET API at https://www.jazzcash.com.pk/business/

**You Get:**
- `pp_MerchantID` (e.g. MC12345)
- `pp_Password` 
- `Integrity Salt` (for hash)

**Fees:** 1.8% per transaction, settlement same day

**Sandbox Testing:**
- Use sandbox credentials from JazzCash docs to test
- Current code already supports OTP flow: `123456` is demo OTP

**Real Code Snippet:**
```js
const jazzcashData = {
  pp_MerchantID: 'YOUR_MERCHANT_ID',
  pp_Amount: amount * 100, // in paisa
  pp_TxnRefNo: 'T' + Date.now(),
  pp_MobileNumber: phone,
  // ... hash calculation
}
// POST to https://sandbox.jazzcash.com.pk/ApplicationAPI/API/Payment/DoTransaction
```

#### OPTION 3: Easypaisa Merchant

Similar to JazzCash:
1. Apply at https://easypaisa.com.pk/merchant/
2. Get Merchant ID + Hash
3. Fees 1.8%

#### OPTION 4: Direct Bank Transfer (Easiest, No Approval Needed)

Just add your bank details on checkout page:
- Bank: Meezan Bank
- Account Title: Your Name
- Account No: 0123-4567890-1
- IBAN: PK00MEZN...
- JazzCash: 0300-1234567 (Your Name)
- Easypaisa: 0333-1234567

Customer will transfer and upload screenshot (you need to add screenshot upload feature).

**My Recommendation for Start:**
1.  Start with **COD + Bank Transfer + JazzCash Personal Number** (0% fees, no approval)
2.  Apply for **PayFast** in parallel (2-3 days)
3.  Once PayFast approved, you get ALL payment methods in one go

### What to Add in Code for Your Account?

**File:** `server.js` top - Add .env support:
```js
require('dotenv').config();
const PAYFAST_MERCHANT_ID = process.env.PAYFAST_MERCHANT_ID;
const JAZZCASH_MERCHANT_ID = process.env.JAZZCASH_MERCHANT_ID;
const JAZZCASH_SALT = process.env.JAZZCASH_SALT;
```

**File:** `.env` (Create this file, never share publicly):
```
PAYFAST_MERCHANT_ID=10278
PAYFAST_SECURE_HASH=your_long_hash_here
JAZZCASH_MERCHANT_ID=MC12345
JAZZCASH_PASSWORD=your_password
JAZZCASH_SALT=your_salt
BANK_NAME=Meezan Bank
BANK_ACCOUNT=0123456789
BANK_IBAN=PK00MEZN...
JAZZCASH_NUMBER=03001234567
EASYPAISA_NUMBER=03331234567
```

---

## 5. QUICK CHECKLIST TO GO LIVE

- [ ] Rebrand name, colors, logo, products
- [ ] Replace bottle images with your own (transparent PNG)
- [ ] Test locally: `npm start` → full order flow
- [ ] Buy domain (.com or .pk) from Hostinger PK ~ Rs. 3500/year
- [ ] Buy hosting (Hostinger VPS ~ Rs. 1500/month) OR deploy on Vercel (free)
- [ ] Apply for PayFast (2-3 days)
- [ ] Add real bank/JazzCash numbers in checkout
- [ ] Connect MongoDB Atlas (so orders don't disappear)
- [ ] Add Google Analytics + Facebook Pixel
- [ ] Test on mobile phone
- [ ] Launch Instagram ads!

**Want me to:**
1. Convert to MongoDB database so data is permanent?
2. Add real PayFast integration code with your credentials?
3. Create .env template and Cloudinary image upload?

Just say the word and I'll update the live project.
