# Vercel Deployment — Env Vars Setup — FIXED: No DB Drop on Refresh

## Critical: Set Env Vars in Vercel Dashboard (Source of Truth)

On Vercel, file storage (`data/*.json`) is **ephemeral** — it disappears on each deployment / cold start. 
**MongoDB is permanent** and must be configured via Vercel Env Vars.

### 1. Add MONGODB_URI in Vercel Dashboard

1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Add:
   ```
   MONGODB_URI = mongodb+srv://username:password@cluster.mongodb.net/perfume?retryWrites=true&w=majority
   ```
   - Replace username, password, cluster
   - Must be valid Atlas URI, no < > brackets
   - Allow IP 0.0.0.0/0 in Atlas Network Access
3. Add other env vars if needed:
   ```
   ADMIN_PASSWORD=admin123
   SUPER_ADMIN_PASSWORD=super123
   CLOUDINARY_CLOUD_NAME=your_cloud
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
   JWT_SECRET=luxe-noir-secret-2026
   ```
4. Save → Redeploy (Vercel → Deployments → Redeploy)

### 2. How It Works Now (Fixed)

**server.js v2.2 Vercel Ready:**

- **Priority:** `process.env.MONGODB_URI` (Vercel dashboard) > file `settings.json` > default
- On Vercel (`process.env.VERCEL=1`), env var overrides file URI — ensures always uses dashboard value
- **Global cache:** `global.mongooseCache` persists connection across serverless invocations — no drop on refresh
- **Live status:** `/api/database/status` returns actual `mongoose.connection.readyState`, not file flag
- **Auto-reconnect:** If disconnected, `/api/database/reconnect` reconnects without restart
- **Universal persistence:** All saves (theme, branding, products, payments) go to BOTH file AND MongoDB collection `app_data`:
  - `settings` doc: branding, theme (9 themes including Crimson Red+Black), payments
  - `products` doc: 6 perfumes × 3 sizes
  - `categories`, `orders`, `users`

### 3. Verify Connection (No Drop on Refresh)

- Visit `/api/database/status` — should show:
  ```json
  {
    "connected": true,
    "readyStateText": "connected",
    "type": "mongodb",
    "envUriExists": true,
    "envUriValid": true,
    "message": "✅ MongoDB connected — persistent, will NOT drop on refresh"
  }
  ```
- Refresh 5 times — stays `connected:true` (fixed)
- Admin → Database Setup → Check Live Status button shows same

### 4. vercel.json Included

`vercel.json` routes all requests to `server.js` (Express) and includes `public/` assets:
```json
{
  "builds": [{"src":"server.js","use":"@vercel/node","config":{"includeFiles":["public/**","data/**"]}}],
  "routes": [
    { "src":"/api/(.*)", "dest":"/server.js" },
    { "src":"/(.*)", "dest":"/server.js" }
  ]
}
```
- `api/index.js` also exports app for serverless
- `module.exports = app` in server.js for Vercel

### 5. Theme Universal

- Theme saved via Admin → Appearance → Select Theme → Save → POST `/api/settings/theme`
- `theme.js` v4 fetches `/api/settings` on every page load, backend authoritative, overrides localStorage
- All visitors see same theme (Crimson Noir Red Rose + Black #8B1A1A + #0A0A0A, Noir, etc.)
- Persists after logout because saved to MongoDB, not localStorage

### 6. Local Dev

- `.env` file with `MONGODB_URI` for local testing — same logic
- If bad auth, falls back to file storage but shows consistent disconnected (no drop)
- Fix: Update `.env` with correct URI or set in Vercel dashboard

### 7. Troubleshooting Drop on Refresh

- **Old bug:** Connection dropped because no global cache, file flag outdated
- **Fixed:** Global cache + readyState check + auto-reconnect + live status endpoint
- If still drops: Check Atlas IP whitelist 0.0.0.0/0, check password, use `/api/database/reconnect`

### 8. Deploy Steps

1. Push code with `vercel.json` + `api/index.js` + updated `server.js`
2. Vercel auto-deploys
3. Set env vars in dashboard
4. Redeploy
5. Visit `/api/database/status` → connected true
6. Admin → Add product → Refresh as visitor → product visible universally
