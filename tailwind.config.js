/** LUXE NOIR — Tailwind v3 Config Snippet — 32 Premium Palettes
 * Maps CSS variables --bg --surface --primary --accent --text --muted --border
 * Usage: copy into your tailwind.config.js extend section
 * All 32 themes provide these 7 core tokens via theme.css [data-theme] vars
 */

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./public/**/*.{html,js}', './src/**/*.{html,js,jsx,ts,tsx}'],
  darkMode: ['class', '[data-theme*="Dark"]'], // auto-dark for dark variants
  theme: {
    extend: {
      colors: {
        // Core semantic mapping — theme-aware via CSS variables
        bg: 'var(--color-bg)',           // --bg: main background
        surface: 'var(--color-bg-card)', // --surface: card/surface
        'surface-alt': 'var(--color-bg-alt)',
        primary: 'var(--color-accent)',  // --primary: main CTA / royal blue / accent
        accent: 'var(--color-secondary)',// --accent: secondary accent / pink / beige
        text: 'var(--color-text)',       // --text: primary text
        muted: 'var(--color-text-muted)',// --muted: muted text / dusty pink
        border: 'var(--color-border)',   // --border: borders
        nav: 'var(--color-bg-nav)',
        overlay: 'var(--color-bg-overlay)',

        // Shadcn-style aliases
        background: 'var(--color-bg)',
        foreground: 'var(--color-text)',
        card: {
          DEFAULT: 'var(--color-bg-card)',
          foreground: 'var(--color-text)',
        },
        popover: {
          DEFAULT: 'var(--color-bg-card)',
          foreground: 'var(--color-text)',
        },
        secondary: {
          DEFAULT: 'var(--color-secondary)',
          foreground: 'var(--color-text)',
        },
        destructive: {
          DEFAULT: '#E76F51',
          foreground: '#FFFFFF',
        },
        input: 'var(--color-border)',
        ring: 'var(--color-accent)',
      },
      fontFamily: {
        heading: ['Playfair Display', 'serif'],
        'heading-alt': ['Cormorant Garamond', 'serif'],
        body: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        soft: '0 4px 20px var(--color-shadow)',
        strong: '0 12px 40px var(--color-shadow-strong)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

/*
 * ============ 32 THEME TOKENS REFERENCE ============
 * Copy this object if you need raw hex values (e.g. for Storybook, Figma tokens)
 */
const LUXE_PALETTES = {
  // Original 12
  ivory:        { bg:'#FAF6F0', surface:'#FFFFFF', primary:'#C9A961', accent:'#B8A48E', text:'#2B2B2B', muted:'#6E6659', border:'#E5DCCB', vibe:'Warm luxury' },
  blush:        { bg:'#F7EDE7', surface:'#FFF9F6', primary:'#C89A8E', accent:'#A9808A', text:'#3A2331', muted:'#8B6F7A', border:'#E8D0C6', vibe:'Romantic soft' },
  sage:         { bg:'#F6F3EB', surface:'#FFFFFF', primary:'#9CAF88', accent:'#D4B978', text:'#28372B', muted:'#6E7A6B', border:'#E0D9C3', vibe:'Earthy calm' },
  pearl:        { bg:'#F9F7F4', surface:'#FFFFFF', primary:'#9C7A4A', accent:'#D9D4CC', text:'#1A1A1A', muted:'#6E6E6E', border:'#E8E2D5', vibe:'Minimal luxe' },
  noir:         { bg:'#0A0A0A', surface:'#1A1A1A', primary:'#C9A961', accent:'#B8A48E', text:'#F9F6F0', muted:'#9A9A9A', border:'rgba(201,169,97,0.15)', vibe:'True black' },
  obsidian:     { bg:'#1A1A1A', surface:'#2A2A2A', primary:'#C9A961', accent:'#B8A48E', text:'#F9F6F0', muted:'#8A8A8A', border:'rgba(201,169,97,0.12)', vibe:'Soft black' },
  midnight:     { bg:'#0F1419', surface:'#1A232E', primary:'#C9A961', accent:'#8A9BA8', text:'#E8E6E1', muted:'#8A9BA8', border:'rgba(201,169,97,0.12)', vibe:'Midnight blue' },
  crimson:      { bg:'#0A0A0A', surface:'#1A0A0A', primary:'#8B1A1A', accent:'#C9A961', text:'#F9F6F0', muted:'#9A8A8A', border:'rgba(139,26,26,0.18)', vibe:'Red rose + black' },
  roseNoir:     { bg:'#0F0505', surface:'#1E0A0A', primary:'#C0392B', accent:'#C9A961', text:'#FDF0F0', muted:'#A88A8A', border:'rgba(192,57,43,0.18)', vibe:'Deep rose + black' },
  peachTeal:    { bg:'#FFF7ED', surface:'#FFFFFF', primary:'#0D7377', accent:'#FF8C69', text:'#2D2A26', muted:'#8A7A6E', border:'#FFDAB9', vibe:'Peach + teal' },
  pinkTeal:     { bg:'#FDF2F8', surface:'#FFFFFF', primary:'#0D7377', accent:'#EC4899', text:'#2B1A2B', muted:'#9A6B8A', border:'#F9A8D4', vibe:'Pink + teal' },
  peachBloom:   { bg:'#FFEDD5', surface:'#FFFFFF', primary:'#14B8A6', accent:'#FB7185', text:'#3A2A1A', muted:'#9A7A5A', border:'#FDBA74', vibe:'Peach bloom' },

  // 10 Premium Light
  midnightRoyal: { bg:'#F5EFE6', surface:'#FFFFFF', primary:'#2A5BDB', accent:'#0B1F3A', text:'#111111', muted:'#C9A0A0', border:'#E2D8C7', vibe:'Corporate premium 60/30/10: beige/navy/royal' },
  ivoryNoir:     { bg:'#EFE7DA', surface:'#FAFAFA', primary:'#B57E8A', accent:'#1A1A1A', text:'#0D0D0D', muted:'#B57E8A', border:'#D9C9A8', vibe:'Editorial fashion' },
  royalCream:    { bg:'#FAF3E7', surface:'#FFFFFF', primary:'#1E40AF', accent:'#0F172A', text:'#1C1C1C', muted:'#D8A7B1', border:'#E7D8BD', vibe:'Approachable SaaS' },
  blushNavy:     { bg:'#F3E8DD', surface:'#FFFFFF', primary:'#B0466A', accent:'#0A1A33', text:'#141414', muted:'#B0466A', border:'#E9DCC9', vibe:'Feminine premium' },
  deepHarbor:    { bg:'#E4D5B7', surface:'#FFFFFF', primary:'#2E5FE8', accent:'#0F2547', text:'#08172E', muted:'#A8788A', border:'#D9C9A8', vibe:'Nautical strong' },
  beigeBoutique: { bg:'#E9DCC9', surface:'#FBF7F0', primary:'#2244CC', accent:'#132B4E', text:'#0E0E0E', muted:'#C9929B', border:'#D9C9A8', vibe:'Warm minimal' },
  cobaltNoir:    { bg:'#D9C9A8', surface:'#FFFFFF', primary:'#1D4ED8', accent:'#0B1E3D', text:'#0A0A0A', muted:'#C48A9A', border:'#D9C9A8', vibe:'Bold modern' },
  roseInk:       { bg:'#F0E1DA', surface:'#FFFFFF', primary:'#B4738A', accent:'#0F1E3D', text:'#101010', muted:'#B4738A', border:'#E9DCC9', vibe:'Soft premium' },
  empireBeige:   { bg:'#E7D8BD', surface:'#F9F4E8', primary:'#2C4FD4', accent:'#0A1C3C', text:'#111111', muted:'#B98C97', border:'#D9C9A8', vibe:'Old-money' },
  velvetDusk:    { bg:'#E6D2B0', surface:'#FFFFFF', primary:'#3A6EE8', accent:'#142B4F', text:'#0C1B33', muted:'#C98A96', border:'#D9C9A8', vibe:'Moody romantic' },

  // 10 Dark Counterparts
  midnightRoyalDark: { bg:'#0B1F3A', surface:'#132B4E', primary:'#2A5BDB', accent:'#C9A0A0', text:'#F5EFE6', muted:'#C9A0A0', border:'rgba(42,91,219,0.2)', vibe:'Navy dark' },
  ivoryNoirDark:     { bg:'#0D0D0D', surface:'#1A1A1A', primary:'#B57E8A', accent:'#EFE7DA', text:'#FAFAFA', muted:'#C9A0A0', border:'rgba(181,126,138,0.18)', vibe:'Black editorial dark' },
  royalCreamDark:    { bg:'#0F172A', surface:'#1E293B', primary:'#3B6FE0', accent:'#D8A7B1', text:'#FAF3E7', muted:'#D8A7B1', border:'rgba(59,111,224,0.18)', vibe:'SaaS dark' },
  blushNavyDark:     { bg:'#0A1A33', surface:'#132B4E', primary:'#B0466A', accent:'#3B6FE0', text:'#F3E8DD', muted:'#C9929B', border:'rgba(176,70,106,0.2)', vibe:'Beauty dark' },
  deepHarborDark:    { bg:'#08172E', surface:'#0F2547', primary:'#2E5FE8', accent:'#E4D5B7', text:'#F8F8F8', muted:'#A8788A', border:'rgba(46,95,232,0.2)', vibe:'Nautical dark' },
  beigeBoutiqueDark: { bg:'#0E0E0E', surface:'#1B1B1B', primary:'#2244CC', accent:'#E9DCC9', text:'#FBF7F0', muted:'#C9929B', border:'rgba(34,68,204,0.18)', vibe:'Interior dark' },
  cobaltNoirDark:    { bg:'#0A0A0A', surface:'#1B1B1B', primary:'#1D4ED8', accent:'#D9C9A8', text:'#FFFFFF', muted:'#C48A9A', border:'rgba(29,78,216,0.18)', vibe:'Bold dark' },
  roseInkDark:       { bg:'#101010', surface:'#1B1B1B', primary:'#B4738A', accent:'#3157D6', text:'#F0E1DA', muted:'#C48A9A', border:'rgba(180,115,138,0.18)', vibe:'Cosmetics dark' },
  empireBeigeDark:   { bg:'#0A1C3C', surface:'#132B4E', primary:'#2C4FD4', accent:'#E7D8BD', text:'#F9F4E8', muted:'#B98C97', border:'rgba(44,79,212,0.18)', vibe:'Old-money dark' },
  velvetDuskDark:    { bg:'#0C1B33', surface:'#142B4F', primary:'#3A6EE8', accent:'#C98A96', text:'#F5F5F5', muted:'#C98A96', border:'rgba(58,110,232,0.18)', vibe:'Moody dark' },
};

module.exports.LUXE_PALETTES = LUXE_PALETTES;
