// LUXE NOIR — Global Settings Applier
// Backend is ALWAYS the source of truth. localStorage only used for flash prevention (same session).
(function(){
  const THEMES = {
    ivory:    { name:'Ivory & Gold',       colors:{ bg:'#FAF6F0', text:'#2B2B2B', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#F2ECE2',  border:'#E5DCCB',                  textMuted:'#6E6659', bgCard:'#FFFFFF', bgNav:'rgba(250,246,240,0.95)' } },
    blush:    { name:'Rosewood Blush',     colors:{ bg:'#F7EDE7', text:'#3A2331', accent:'#C89A8E', secondary:'#A9808A', bgAlt:'#F0E0D8',  border:'#E8D0C6',                  textMuted:'#8B6F7A', bgCard:'#FFFFFF', bgNav:'rgba(247,237,231,0.95)' } },
    sage:     { name:'Sage & Amber',       colors:{ bg:'#F6F3EB', text:'#28372B', accent:'#9CAF88', secondary:'#D4B978', bgAlt:'#EDE8D8',  border:'#E0D9C3',                  textMuted:'#6E7A6B', bgCard:'#FFFFFF', bgNav:'rgba(246,243,235,0.95)' } },
    pearl:    { name:'Pearl & Bronze',     colors:{ bg:'#F9F7F4', text:'#1A1A1A', accent:'#9C7A4A', secondary:'#D9D4CC', bgAlt:'#F0EDE6',  border:'#E8E2D5',                  textMuted:'#6E6E6E', bgCard:'#FFFFFF', bgNav:'rgba(249,247,244,0.95)' } },
    noir:     { name:'Noir Obsidian',      colors:{ bg:'#0A0A0A', text:'#F9F6F0', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#1A1A1A',  border:'rgba(201,169,97,0.15)',     textMuted:'#9A9A9A', bgCard:'#111111', bgNav:'rgba(10,10,10,0.97)'   } },
    obsidian: { name:'Obsidian Charcoal',  colors:{ bg:'#1A1A1A', text:'#F9F6F0', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#2A2A2A',  border:'rgba(201,169,97,0.12)',     textMuted:'#8A8A8A', bgCard:'#222222', bgNav:'rgba(26,26,26,0.97)'   } },
    midnight: { name:'Midnight Blue',      colors:{ bg:'#0F1419', text:'#E8E6E1', accent:'#C9A961', secondary:'#8A9BA8', bgAlt:'#1A232E',  border:'rgba(201,169,97,0.12)',     textMuted:'#8A9BA8', bgCard:'#141E28', bgNav:'rgba(15,20,25,0.97)'   } }
  };

  // --- Apply a theme by name, setting all CSS variables on :root ---
  function applyTheme(themeName) {
    if (!themeName || !THEMES[themeName]) themeName = 'ivory';
    const t = THEMES[themeName];
    const c = t.colors;
    const root = document.documentElement;

    root.setAttribute('data-theme', themeName);
    if (document.body) document.body.setAttribute('data-theme', themeName);

    // Apply as CSS custom properties so EVERY element on EVERY page gets them
    root.style.setProperty('--color-bg',        c.bg);
    root.style.setProperty('--color-text',      c.text);
    root.style.setProperty('--color-accent',    c.accent);
    root.style.setProperty('--color-secondary', c.secondary);
    root.style.setProperty('--color-bg-alt',    c.bgAlt);
    root.style.setProperty('--color-border',    c.border);
    root.style.setProperty('--color-text-muted',c.textMuted);
    root.style.setProperty('--color-bg-card',   c.bgCard || c.bg);
    root.style.setProperty('--color-bg-nav',    c.bgNav  || c.bg);
    root.style.setProperty('--bg',              c.bg);
    root.style.setProperty('--black',           c.text);
    root.style.setProperty('--gold',            c.accent);
    root.style.setProperty('--cream',           c.bgAlt);
    root.style.setProperty('--charcoal',        c.bgAlt);
    root.style.setProperty('--gray',            c.textMuted);
    root.style.setProperty('--border',          c.border);

    if (document.body) document.body.style.backgroundColor = c.bg;

    // Store for flash prevention in SAME session only
    try { sessionStorage.setItem('luxe_theme_session', themeName); } catch(e) {}

    window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: themeName, config: t } }));
    console.log('🎨 Theme applied globally:', t.name);
  }

  // --- Apply branding from backend ---
  function applyBranding(branding) {
    if (!branding) return;
    // Update page title if it contains old brand name
    if (branding.seoTitle || branding.fullName) {
      const defaultTitle = branding.seoTitle || (branding.fullName + ' — ' + (branding.tagline || 'Luxury Perfumes Pakistan'));
      if (document.title && document.title.includes('LUXE NOIR')) {
        document.title = document.title.replace('LUXE NOIR', branding.fullName || 'LUXE NOIR');
      }
    }
    // Update all logo elements that contain the brand name
    document.querySelectorAll('.logo, [data-brand-name]').forEach(el => {
      if (el.tagName !== 'IMG' && branding.fullName) {
        const parts = branding.fullName.split(' ');
        if (parts.length >= 2) {
          el.innerHTML = parts[0] + '<span>' + parts.slice(1).join(' ') + '</span>';
        } else {
          el.innerHTML = branding.fullName;
        }
      }
    });
    // Update tagline elements
    if (branding.tagline) {
      document.querySelectorAll('[data-tagline]').forEach(el => { el.textContent = branding.tagline; });
    }
  }

  // --- Flash prevention: apply from sessionStorage BEFORE render ---
  // (sessionStorage is per-tab and clears when browser closes, so stale themes don't persist across visits)
  const sessionTheme = (function() {
    try { return sessionStorage.getItem('luxe_theme_session'); } catch(e) { return null; }
  })();
  if (sessionTheme && THEMES[sessionTheme]) {
    applyTheme(sessionTheme);
  }

  // --- FETCH from backend — ALWAYS overrides any local state ---
  // This runs on every page load for every visitor, logged in or not
  fetch('/api/public-settings').then(r => r.json()).then(data => {
    if (!data.success) return;

    // 1. Apply theme
    const backendTheme = data.theme && (data.theme.selected || data.theme.active || data.theme.luxuryTheme || data.theme.mode);
    if (backendTheme && THEMES[backendTheme]) {
      applyTheme(backendTheme);
    } else if (data.theme && data.theme.colors) {
      // Custom colors set directly
      const c = data.theme.colors;
      const root = document.documentElement;
      if (c.bg)         root.style.setProperty('--color-bg',         c.bg);
      if (c.text)       root.style.setProperty('--color-text',       c.text);
      if (c.accent)     root.style.setProperty('--color-accent',     c.accent);
      if (c.secondary)  root.style.setProperty('--color-secondary',  c.secondary);
      if (c.bgAlt)      root.style.setProperty('--color-bg-alt',     c.bgAlt);
      if (c.border)     root.style.setProperty('--color-border',     c.border);
      if (c.textMuted)  root.style.setProperty('--color-text-muted', c.textMuted);
      if (document.body && c.bg) document.body.style.backgroundColor = c.bg;
    }

    // 2. Apply branding
    applyBranding(data.branding);

    // 3. Apply custom CSS color overrides from branding settings (gold, etc.)
    if (data.branding) {
      const root = document.documentElement;
      if (data.branding.accentColor) root.style.setProperty('--color-accent', data.branding.accentColor);
    }

    // 4. Update SEO meta description if set
    if (data.seo && data.seo.description) {
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.name = 'description';
        document.head.appendChild(metaDesc);
      }
      metaDesc.content = data.seo.description;
    }

    // 5. Notify other scripts that settings have loaded
    window.LUXE_SETTINGS = data;
    window.dispatchEvent(new CustomEvent('luxeSettingsLoaded', { detail: data }));

  }).catch(() => {
    // Fallback to ivory if backend unreachable
    if (!sessionTheme) applyTheme('ivory');
  });

  // --- Public API for other scripts ---
  window.LUXE_THEME = {
    themes: THEMES,
    apply: applyTheme,
    applyBranding: applyBranding,
    list: () => Object.keys(THEMES)
  };

  // --- Re-apply on DOMContentLoaded to catch elements added after initial render ---
  document.addEventListener('DOMContentLoaded', () => {
    if (window.LUXE_SETTINGS) {
      applyBranding(window.LUXE_SETTINGS.branding);
    }
  });

  // --- Watch for cross-tab theme changes from admin panel ---
  window.addEventListener('storage', (e) => {
    if (e.key === 'luxe_admin_theme_broadcast' && e.newValue && THEMES[e.newValue]) {
      applyTheme(e.newValue);
    }
  });

})();
