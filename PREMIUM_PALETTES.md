# LUXE NOIR — 32 Premium Palettes (10 New + 10 Dark + 12 Original)

## New 10 Premium Light Palettes — 60/30/10 Rule

All palettes follow 60% dominant, 30% secondary, 10% accent.

### 1. Midnight Royal
- **BG #F5EFE6 (60%)**: Warm beige canvas
- **Secondary #0B1F3A (30%)**: Deep navy foundation
- **Primary #2A5BDB (10%)**: Royal blue CTA
- **Text #111111, Muted #C9A0A0, Border #E2D8C7**
- **Vibe**: Sophisticated corporate-premium, luxury SaaS, fintech
- **Usage**: `--bg #F5EFE6 --surface #FFFFFF --primary #2A5BDB --accent #0B1F3A --text #111111 --muted #C9A0A0 --border #E2D8C7`

### 2. Ivory Noir
- **BG #EFE7DA (60%)**: Ivory beige
- **Secondary #1A1A1A (30%)**: Soft black
- **Primary #B57E8A (10%)**: Dusty pink highlight
- **Vibe**: High-contrast editorial, fashion magazines
- **Usage**: `--bg #EFE7DA --surface #FAFAFA --primary #B57E8A --accent #1A1A1A --text #0D0D0D --muted #B57E8A --border #D9C9A8`

### 3. Royal Cream
- **BG #FAF3E7 (60%)**: Cream canvas
- **Secondary #0F172A (30%)**: Deep navy confidence
- **Primary #1E40AF (10%)**: Royal blue
- **Vibe**: Approachable premium, SaaS dashboards, education

### 4. Blush Navy
- **BG #F3E8DD (60%)**: Blush beige
- **Secondary #0A1A33 (30%)**: Navy depth
- **Primary #B0466A (10%)**: Dark pink
- **Vibe**: Feminine premium, beauty, wellness, boutique hotels

### 5. Deep Harbor
- **BG #E4D5B7 (60%)**: Antique beige minimal
- **Secondary #0F2547 (30%)**: Harbor navy
- **Primary #2E5FE8 (10%)**: Royal blue
- **Text #08172E (dark navy text for light beige contrast)**
- **Vibe**: Masculine, nautical, strong — tech startups, premium finance

### 6. Beige Boutique
- **BG #E9DCC9 (60%)**: Warm beige dominant
- **Secondary #132B4E (30%)**: Deep navy accent
- **Primary #2244CC (10%)**: Royal blue
- **Surface #FBF7F0 (warm off-white cards)**
- **Vibe**: Warm, luxurious, minimal — interior, jewelry

### 7. Cobalt Noir
- **BG #D9C9A8 (60%)**: Beige softener
- **Secondary #0B1E3D (30%)**: Navy depth
- **Primary #1D4ED8 (10%)**: Cobalt blue dominates
- **Text #0A0A0A (true black text)**
- **Vibe**: Bold and modern — creative agencies, music, gaming

### 8. Rose Ink
- **BG #F0E1DA (60%)**: Soft pink-beige
- **Secondary #0F1E3D (30%)**: Ink navy
- **Primary #B4738A (10%)**: Dusty pink
- **Vibe**: Soft premium — cosmetics, wedding, personal branding

### 9. Empire Beige
- **BG #E7D8BD (60%)**: Antique beige
- **Secondary #0A1C3C (30%)**: Empire navy
- **Primary #2C4FD4 (10%)**: Royal blue
- **Surface #F9F4E8**
- **Vibe**: Old-money aesthetic — law, private banking, luxury real estate

### 10. Velvet Dusk
- **BG #E6D2B0 (60%)**: Velvet beige
- **Secondary #142B4F (30%)**: Dusk navy
- **Primary #3A6EE8 (10%)**: Royal blue
- **Text #0C1B33, Accent pink #C98A96**
- **Vibe**: Rich, moody, romantic — premium portfolios, luxury e-commerce

## 10 Dark Counterparts — Exact Spec Match

- **deepHarborDark**: BG #08172E (dark navy base), Surface #0F2547, Primary #2E5FE8, Accent #E4D5B7, Text #F8F8F8 — Original dark design preserved
- **cobaltNoirDark**: BG #0A0A0A (black base), Surface #1B1B1B (charcoal), Primary #1D4ED8, Accent #D9C9A8, Text #FFFFFF — Original dark design preserved
- **velvetDuskDark**: BG #0C1B33, Surface #142B4F, Primary #3A6EE8, Accent #C98A96, Text #F5F5F5, Highlight #E6D2B0 — Original dark design preserved
- **midnightRoyalDark**: BG #0B1F3A, Surface #132B4E, Primary #2A5BDB, Accent #C9A0A0, Text #F5EFE6
- **ivoryNoirDark**: BG #0D0D0D, Surface #1A1A1A, Primary #B57E8A, Accent #EFE7DA, Text #FAFAFA
- **royalCreamDark**: BG #0F172A, Surface #1E293B, Primary #3B6FE0, Accent #D8A7B1, Text #FAF3E7
- **blushNavyDark**: BG #0A1A33, Surface #132B4E, Primary #B0466A, Accent #3B6FE0, Text #F3E8DD
- **beigeBoutiqueDark**: BG #0E0E0E, Surface #1B1B1B, Primary #2244CC, Accent #E9DCC9, Text #FBF7F0
- **roseInkDark**: BG #101010, Surface #1B1B1B, Primary #B4738A, Accent #3157D6, Text #F0E1DA
- **empireBeigeDark**: BG #0A1C3C, Surface #132B4E, Primary #2C4FD4, Accent #E7D8BD, Text #F9F4E8

## CSS Variables Mapping

Each theme exposes:
```css
--color-bg: var(--bg) main background
--color-bg-card: var(--surface) card surface
--color-bg-alt: var(--surface-alt) secondary surface
--color-accent: var(--primary) primary CTA
--color-secondary: var(--accent) secondary accent
--color-text: var(--text) primary text
--color-text-muted: var(--muted) muted
--color-border: var(--border) border
```

Shadcn mapping in `public/shadcn-theme.css`:
- `--background` → `--color-bg`
- `--foreground` → `--color-text`
- `--card` → `--color-bg-card`
- `--primary` → `--color-accent`
- `--secondary` → `--color-secondary`
- `--muted` → `--color-bg-alt`
- `--border` → `--color-border`

## Tailwind Config

File: `tailwind.config.js` in project root
- Extends colors with CSS variables
- `darkMode: ['class', '[data-theme*="Dark"]']` auto-detects dark variants
- Includes full `LUXE_PALETTES` object with raw hex for Figma tokens

Usage:
```js
// tailwind.config.js
colors: {
  bg: 'var(--color-bg)',
  surface: 'var(--color-bg-card)',
  primary: 'var(--color-accent)',
  accent: 'var(--color-secondary)',
  text: 'var(--color-text)',
  muted: 'var(--color-text-muted)',
  border: 'var(--color-border)',
}
```

## Premium Toaster

File: `public/toaster.js` v1 premium — 420px max, theme-aware

API:
```js
LUXE_TOAST.success('Title', {message:'...', duration:3500})
LUXE_TOAST.error('Failed', {message:'...', duration:5000})
LUXE_TOAST.info('Info', {message:'...'})
LUXE_TOAST.warning('Warning', {message:'...'})
LUXE_TOAST.cart('Added to cart', 'Size M • Qty 1')
LUXE_TOAST.order('Order Placed! #123', 'Tracking: ...')
LUXE_TOAST.show('success','Title','Message', {actions:[{label:'View Cart', primary:true, onClick:()=>location.href='/shop'}]})
LUXE_TOAST.dismissAll()
window.showToast('msg','success') // backward compat
```

Features:
- Theme-aware: uses `var(--color-bg-card)`, `var(--color-text)`, `var(--color-accent)`, `var(--color-border)`
- Types: success (green), error (red), info (blue/accent), warning (amber), cart (gold gradient), order (blue gradient)
- Icons: ✓ ✕ ℹ ⚠ 👜 📦
- Stacking: max 5, auto-dismiss with progress bar, pause on hover
- Actions: buttons inside toast
- Injected into 22 HTML files: index, shop, collection, story, quiz, journal, contact, product, profile, about, checkout, offers, login, register, presentation, client-presentation, admin, barcodes-all, test-navbar, theme-demo, themes, etc.

Integration:
- `shop.html`, `index.html`, `product.html`: `addToCart` now uses `LUXE_TOAST.cart()` instead of custom div / alert
- `checkout.html`: COD order uses `LUXE_TOAST.order()` with 6s duration
- `admin.html`: `showToast()` now delegates to `LUXE_TOAST` if available, fallback to old container

## Showcase

Page: `/themes.html`
- Grid of 32 cards with live preview (bg/card/accent/secondary swatches)
- Current theme display with swatches
- Copy CSS button: copies `background / text / accent` vars to clipboard + toast feedback
- Toaster demo: cart / order / error / success / stack buttons
- 60/30/10 rule tags

## Verification

- API: `GET /api/settings` → `settings.theme.luxurySystem` count = 32
- Files: `public/theme.js` (32 themes), `public/theme.css` (32 [data-theme] blocks), `server.js` defaultSettings (32 entries)
- Server: `http://localhost:3000` — LUXE Server 32 Themes running on PID 1674
- Toaster: `GET /toaster.js` 200, `GET /shadcn-theme.css` 200, `GET /themes.html` 200
- Admin: `LUXURY_THEMES` object updated to 32 entries in admin.html
