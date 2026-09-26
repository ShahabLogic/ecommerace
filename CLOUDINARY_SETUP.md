# ☁️ Cloudinary Setup - Permanent Image Hosting for Vercel

## Why You Need Cloudinary?

- **Local uploads** (`/uploads/bottle-xxx.png`) work on your PC but **disappear on Vercel** after redeploy (Vercel file system is temporary)
- **Cloudinary** gives permanent CDN URLs like `https://res.cloudinary.com/yourname/image/upload/v123/luxe-noir-perfumes/bottle-123.png` — never disappears, fast in Pakistan, free 25GB

## Free Tier (Enough for 10,000+ bottle images):
- 25GB Storage
- 25GB Bandwidth/month
- 25,000 Transformations/month
- No credit card needed

## Step-by-Step Setup (5 minutes):

### 1. Create Free Account:
- Go to https://cloudinary.com/users/register/free
- Sign up with email, verify
- Go to Dashboard: https://console.cloudinary.com/

### 2. Get Credentials:
Dashboard shows:
- **Cloud Name:** e.g. `dxyz123abc`
- **API Key:** e.g. `123456789012345`
- **API Secret:** e.g. `AbC123Xyz...` (click eye icon to show)

### 3. Add to Your Project:

**Option A: In Admin Panel (Quick Test):**
- Go to `/admin` → Cloudinary Setup
- Paste Cloud Name, API Key, API Secret
- Save → Test Upload

**Option B: In .env File (Permanent, for Vercel):**
Edit `.env`:
```env
CLOUDINARY_CLOUD_NAME=dxyz123abc
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=AbC123Xyz...
```

**Option C: On Vercel:**
- Vercel Dashboard → Your Project → Settings → Environment Variables
- Add 3 variables: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Redeploy

### 4. How It Works in Code:

**server.js already handles both:**
```js
if(cloudinary && process.env.CLOUDINARY_CLOUD_NAME){
  // Upload to Cloudinary → permanent URL
  const result = await cloudinary.uploader.upload_stream(...)
  return result.secure_url; // https://res.cloudinary.com/...
} else {
  // Fallback to local /uploads/...
}
```

So if Cloudinary env vars exist, it uses Cloudinary. If not, local.

### 5. Test:

Admin → Cloudinary Setup → Test Upload → Should show:
```
✅ Upload Test Success!
URL: https://res.cloudinary.com/dxyz123abc/image/upload/v.../luxe-noir-perfumes/bottle-123.png
☁️ Cloudinary mode
```

Or upload a product image in Products → Upload → Check URL — if it starts with `https://res.cloudinary.com`, it's Cloudinary!

### 6. Migration of Old Images:

If you have old local images `/uploads/...`, they will still work on your PC. For Vercel, re-upload them via admin — they will get Cloudinary URLs.

### Troubleshooting:

- **Error: Must supply cloud_name** → You didn't set env vars, or server not restarted after adding .env
- **Upload works but URL is local** → Env vars not loaded, check .env file spelling
- **Vercel: Still local** → Add env vars in Vercel dashboard, not just .env file, then redeploy

### Cost After Free Tier:

- Free tier is enough for most perfume stores (10k images)
- If you exceed: $89/month for 100GB — but you likely never will
- You can also use **AWS S3** or **Supabase Storage** as alternative (code similar)

---

**Need help? Tell me your Cloudinary Cloud Name, API Key, Secret and I'll configure for you.**
