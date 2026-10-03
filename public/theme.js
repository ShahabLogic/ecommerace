// LUXE NOIR — Luxury Theme System — 12 Themes incl Peach+Teal & Pink+Teal — FIXED: Backend authoritative, product disabled fix, icons visible
(function(){
  const THEMES = {
    ivory: {
      name: 'Ivory & Gold',
      description: 'Default — Warm ivory with metallic gold',
      colors: { bg:'#FAF6F0', text:'#2B2B2B', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#F2ECE2', border:'#E5DCCB', textMuted:'#6E6659', bgCard:'#FFFFFF', bgNav:'rgba(250,246,240,0.94)' }
    },
    blush: {
      name: 'Rosewood Blush',
      description: 'Soft blush with rosewood & dusty rose',
      colors: { bg:'#F7EDE7', text:'#3A2331', accent:'#C89A8E', secondary:'#A9808A', bgAlt:'#F0E0D8', border:'#E8D0C6', textMuted:'#8B6F7A', bgCard:'#FFF9F6', bgNav:'rgba(247,237,231,0.94)' }
    },
    sage: {
      name: 'Sage & Amber',
      description: 'Earthy sage with amber & forest',
      colors: { bg:'#F6F3EB', text:'#28372B', accent:'#9CAF88', secondary:'#D4B978', bgAlt:'#EDE8D8', border:'#E0D9C3', textMuted:'#6E7A6B', bgCard:'#FFFFFF', bgNav:'rgba(246,243,235,0.94)' }
    },
    pearl: {
      name: 'Pearl & Bronze',
      description: 'Pearl white with bronze metallic',
      colors: { bg:'#F9F7F4', text:'#1A1A1A', accent:'#9C7A4A', secondary:'#D9D4CC', bgAlt:'#F0EDE6', border:'#E8E2D5', textMuted:'#6E6E6E', bgCard:'#FFFFFF', bgNav:'rgba(249,247,244,0.94)' }
    },
    noir: {
      name: 'Noir Obsidian — Black',
      description: 'True black luxury — #0A0A0A background — User requested black',
      colors: { bg:'#0A0A0A', text:'#F9F6F0', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#1A1A1A', border:'rgba(201,169,97,0.15)', textMuted:'#9A9A9A', bgCard:'#1E1E1E', bgNav:'rgba(10,10,10,0.94)' }
    },
    obsidian: {
      name: 'Obsidian Charcoal',
      description: 'Dark charcoal #1A1A1A — soft black',
      colors: { bg:'#1A1A1A', text:'#F9F6F0', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#2A2A2A', border:'rgba(201,169,97,0.12)', textMuted:'#8A8A8A', bgCard:'#242424', bgNav:'rgba(26,26,26,0.94)' }
    },
    crimson: {
      name: 'Crimson Noir — Red Rose + Black',
      description: 'Red rose #8B1A1A + True black #0A0A0A — User requested red rose black theme',
      colors: { bg:'#0A0A0A', text:'#F9F6F0', accent:'#8B1A1A', secondary:'#C9A961', bgAlt:'#1A0A0A', border:'rgba(139,26,26,0.18)', textMuted:'#9A8A8A', bgCard:'#1E1212', bgNav:'rgba(10,10,10,0.94)' }
    },
    roseNoir: {
      name: 'Rose Noir — Deep Rose + Black',
      description: 'Deep rose red #C0392B + Black #0F0505 — Alternative red theme',
      colors: { bg:'#0F0505', text:'#FDF0F0', accent:'#C0392B', secondary:'#C9A961', bgAlt:'#1E0A0A', border:'rgba(192,57,43,0.18)', textMuted:'#A88A8A', bgCard:'#241414', bgNav:'rgba(15,5,5,0.94)' }
    },
    midnight: {
      name: 'Midnight Blue',
      description: 'Dark blue black #0F1419 — midnight luxury',
      colors: { bg:'#0F1419', text:'#E8E6E1', accent:'#C9A961', secondary:'#8A9BA8', bgAlt:'#1A232E', border:'rgba(201,169,97,0.12)', textMuted:'#8A9BA8', bgCard:'#1E2936', bgNav:'rgba(15,20,25,0.94)' }
    },
    peachTeal: {
      name: 'Peach Teal — Peach + Teal Blue',
      description: 'Warm peach #FFF7ED background with teal blue #0D7377 accent — Fresh luxury, user requested peach and teal',
      colors: { bg:'#FFF7ED', text:'#2D2A26', accent:'#0D7377', secondary:'#FF8C69', bgAlt:'#FFE5D0', border:'#FFDAB9', textMuted:'#8A7A6E', bgCard:'#FFFFFF', bgNav:'rgba(255,247,237,0.96)' }
    },
    pinkTeal: {
      name: 'Pink Teal — Pink + Teal Blue',
      description: 'Soft pink #FDF2F8 background with teal blue #0D7377 accent + pink #EC4899 secondary — Modern feminine luxury',
      colors: { bg:'#FDF2F8', text:'#2B1A2B', accent:'#0D7377', secondary:'#EC4899', bgAlt:'#FCE7F3', border:'#F9A8D4', textMuted:'#9A6B8A', bgCard:'#FFFFFF', bgNav:'rgba(253,242,248,0.96)' }
    },
    peachBloom: {
      name: 'Peach Bloom — Peach + Teal + Pink',
      description: 'Peach #FFEDD5 with teal #14B8A6 and pink bloom — Vibrant peach teal pink combo',
      colors: { bg:'#FFEDD5', text:'#3A2A1A', accent:'#14B8A6', secondary:'#FB7185', bgAlt:'#FFE4B5', border:'#FDBA74', textMuted:'#9A7A5A', bgCard:'#FFFFFF', bgNav:'rgba(255,237,213,0.96)' }
    }
  };

  function applyTheme(themeName, skipBackend){
    if(!themeName || themeName==='default') themeName='ivory';
    if(!THEMES[themeName]) themeName='ivory';
    const t = THEMES[themeName];
    
    // Apply to root — theme.css uses [data-theme] with !important
    document.documentElement.setAttribute('data-theme', themeName);
    if(document.body) document.body.setAttribute('data-theme', themeName);
    document.documentElement.dataset.theme = themeName;
    if(document.body) document.body.dataset.theme = themeName;
    
    // Apply to all major containers for 100% coverage
    document.querySelectorAll('.section, .container, .hero, main, .page, .categories-section, .products-section, .related, .details-section, .quiz-card, .product-card').forEach(el=>{
      el.setAttribute('data-theme', themeName);
    });
    
    // Directly set CSS variables on :root with !important via style property (highest priority, overrides any inline :root)
    const root = document.documentElement;
    // Use setProperty with important? Not directly, so we inject a style tag with !important
    let styleTag = document.getElementById('luxe-theme-override');
    if(!styleTag){
      styleTag = document.createElement('style');
      styleTag.id = 'luxe-theme-override';
      styleTag.setAttribute('data-theme', themeName);
      document.head.appendChild(styleTag);
    }
    styleTag.textContent = `
      :root[data-theme="${themeName}"], html[data-theme="${themeName}"], html[data-theme="${themeName}"] body, body[data-theme="${themeName}"]{
        --color-bg: ${t.colors.bg} !important;
        --color-text: ${t.colors.text} !important;
        --color-accent: ${t.colors.accent} !important;
        --color-secondary: ${t.colors.secondary} !important;
        --color-bg-alt: ${t.colors.bgAlt} !important;
        --color-border: ${t.colors.border} !important;
        --color-text-muted: ${t.colors.textMuted} !important;
        --color-bg-card: ${t.colors.bgCard} !important;
        --color-bg-nav: ${t.colors.bgNav} !important;
        --bg: ${t.colors.bg} !important;
        --white: ${t.colors.bgCard} !important;
        --black: ${t.colors.text} !important;
        --gold: ${t.colors.accent} !important;
        --cream: ${t.colors.bg} !important;
        --charcoal: ${t.colors.bgAlt} !important;
        --gray: ${t.colors.textMuted} !important;
        --border: ${t.colors.border} !important;
      }
      html, body, .section, .container, .hero, main, .page, .categories-section, .products-section, .related, .details-section{
        background-color: ${t.colors.bg} !important;
        color: ${t.colors.text} !important;
      }
      nav#mainNavbar, nav.unified-navbar, nav{
        background: ${t.colors.bgNav} !important;
        border-bottom-color: ${t.colors.border} !important;
      }
      .product-card, .category-card, .blog-card, .quiz-card, .spec, .card{
        background: ${t.colors.bgCard} !important;
        color: ${t.colors.text} !important;
        border-color: ${t.colors.border} !important;
      }
    `;
    
    localStorage.setItem('luxe_theme', themeName);
    
    // Save to backend unless skipped (to avoid loop)
    if(!skipBackend){
      try{
        fetch('/api/settings/theme',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({theme:themeName, colors:t.colors})}).catch(()=>{});
      }catch(e){}
    }
    
    console.log(`🎨 Theme applied: ${t.name} (${themeName}) — BG: ${t.colors.bg} Text: ${t.colors.text} Accent: ${t.colors.accent} — ALL PAGES`);
    window.dispatchEvent(new CustomEvent('themeChanged', {detail:{theme:themeName, config:t}}));
  }

  function getSavedTheme(){
    const urlParams = new URLSearchParams(window.location.search);
    const urlTheme = urlParams.get('theme');
    if(urlTheme && THEMES[urlTheme]) return urlTheme;
    // Backend will override localStorage, but return localStorage for immediate paint
    return localStorage.getItem('luxe_theme') || 'ivory';
  }

  // Apply immediately to prevent flash — before render
  const saved = getSavedTheme();
  document.documentElement.setAttribute('data-theme', saved);
  document.documentElement.dataset.theme = saved;
  if(document.body) {
    document.body.setAttribute('data-theme', saved);
    document.body.dataset.theme = saved;
  }

  // Load from backend — BACKEND IS AUTHORITATIVE, overrides localStorage
  fetch('/api/settings').then(r=>r.text()).then(t=>{
    if(t.trim().startsWith('<!DOCTYPE')) return;
    try{
      const data=JSON.parse(t);
      const backendTheme=data.settings?.theme?.selected || data.settings?.theme?.active || data.settings?.theme?.mode || data.settings?.theme?.luxuryTheme;
      if(backendTheme && THEMES[backendTheme]){
        const current = localStorage.getItem('luxe_theme');
        if(current !== backendTheme){
          console.log(`🎨 Backend theme ${backendTheme} overrides local ${current} — applying backend (fixes black bg not applying)`);
          applyTheme(backendTheme, true);
        } else {
          // Even if same, re-apply to ensure CSS override tag is injected
          applyTheme(backendTheme, true);
        }
      } else {
        // No backend theme, ensure current is applied with override tag
        applyTheme(saved, true);
      }
    }catch(e){
      console.warn('Theme fetch parse failed', e);
      applyTheme(saved, true);
    }
  }).catch(()=>{
    applyTheme(saved, true);
  });

  window.LUXE_THEME = {
    themes: THEMES,
    apply: applyTheme,
    get: getSavedTheme,
    list: ()=>Object.keys(THEMES)
  };

  document.addEventListener('DOMContentLoaded', ()=>{
    const theme=localStorage.getItem('luxe_theme') || document.documentElement.getAttribute('data-theme') || 'ivory';
    document.documentElement.setAttribute('data-theme', theme);
    if(document.body) document.body.setAttribute('data-theme', theme);
    document.documentElement.dataset.theme = theme;
    if(document.body) document.body.dataset.theme = theme;
    // Re-apply to inject override style tag
    applyTheme(theme, true);
  });

  window.addEventListener('storage', (e)=>{
    if(e.key==='luxe_theme' && e.newValue && THEMES[e.newValue]){
      applyTheme(e.newValue, true);
    }
  });
})();
