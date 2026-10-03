// LUXE NOIR — Luxury Theme System — 32 Themes: 12 Original + 10 Premium Palettes + 10 Dark Counterparts — Backend authoritative
(function(){
  const THEMES = {
    // ===== ORIGINAL 12 =====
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
      description: 'True black luxury — #0A0A0A background',
      colors: { bg:'#0A0A0A', text:'#F9F6F0', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#1A1A1A', border:'rgba(201,169,97,0.15)', textMuted:'#9A9A9A', bgCard:'#1E1E1E', bgNav:'rgba(10,10,10,0.94)' }
    },
    obsidian: {
      name: 'Obsidian Charcoal',
      description: 'Dark charcoal #1A1A1A — soft black',
      colors: { bg:'#1A1A1A', text:'#F9F6F0', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#2A2A2A', border:'rgba(201,169,97,0.12)', textMuted:'#8A8A8A', bgCard:'#242424', bgNav:'rgba(26,26,26,0.94)' }
    },
    crimson: {
      name: 'Crimson Noir — Red Rose + Black',
      description: 'Red rose #8B1A1A + True black #0A0A0A',
      colors: { bg:'#0A0A0A', text:'#F9F6F0', accent:'#8B1A1A', secondary:'#C9A961', bgAlt:'#1A0A0A', border:'rgba(139,26,26,0.18)', textMuted:'#9A8A8A', bgCard:'#1E1212', bgNav:'rgba(10,10,10,0.94)' }
    },
    roseNoir: {
      name: 'Rose Noir — Deep Rose + Black',
      description: 'Deep rose red #C0392B + Black #0F0505',
      colors: { bg:'#0F0505', text:'#FDF0F0', accent:'#C0392B', secondary:'#C9A961', bgAlt:'#1E0A0A', border:'rgba(192,57,43,0.18)', textMuted:'#A88A8A', bgCard:'#241414', bgNav:'rgba(15,5,5,0.94)' }
    },
    midnight: {
      name: 'Midnight Blue',
      description: 'Dark blue black #0F1419 — midnight luxury',
      colors: { bg:'#0F1419', text:'#E8E6E1', accent:'#C9A961', secondary:'#8A9BA8', bgAlt:'#1A232E', border:'rgba(201,169,97,0.12)', textMuted:'#8A9BA8', bgCard:'#1E2936', bgNav:'rgba(15,20,25,0.94)' }
    },
    peachTeal: {
      name: 'Peach Teal — Peach + Teal Blue',
      description: 'Warm peach #FFF7ED with teal #0D7377 — Fresh luxury',
      colors: { bg:'#FFF7ED', text:'#2D2A26', accent:'#0D7377', secondary:'#FF8C69', bgAlt:'#FFE5D0', border:'#FFDAB9', textMuted:'#8A7A6E', bgCard:'#FFFFFF', bgNav:'rgba(255,247,237,0.96)' }
    },
    pinkTeal: {
      name: 'Pink Teal — Pink + Teal Blue',
      description: 'Soft pink #FDF2F8 with teal #0D7377 + pink #EC4899',
      colors: { bg:'#FDF2F8', text:'#2B1A2B', accent:'#0D7377', secondary:'#EC4899', bgAlt:'#FCE7F3', border:'#F9A8D4', textMuted:'#9A6B8A', bgCard:'#FFFFFF', bgNav:'rgba(253,242,248,0.96)' }
    },
    peachBloom: {
      name: 'Peach Bloom — Peach + Teal + Pink',
      description: 'Peach #FFEDD5 with teal #14B8A6 and pink bloom',
      colors: { bg:'#FFEDD5', text:'#3A2A1A', accent:'#14B8A6', secondary:'#FB7185', bgAlt:'#FFE4B5', border:'#FDBA74', textMuted:'#9A7A5A', bgCard:'#FFFFFF', bgNav:'rgba(255,237,213,0.96)' }
    },

    // ===== 10 PREMIUM PALETTES FROM CLIENT REQUEST =====
    midnightRoyal: {
      name: 'Midnight Royal — Navy + Royal Blue + Beige',
      description: 'Palette 1 — Sophisticated corporate-premium, navy foundation with royal blue accents on warm beige. Luxury SaaS, fintech.',
      colors: { bg:'#F5EFE6', text:'#111111', accent:'#2A5BDB', secondary:'#0B1F3A', bgAlt:'#E2D8C7', border:'#E2D8C7', textMuted:'#C9A0A0', bgCard:'#FFFFFF', bgNav:'rgba(245,239,230,0.94)' }
    },
    ivoryNoir: {
      name: 'Ivory Noir — Black + Beige + Dusty Pink',
      description: 'Palette 2 — High-contrast editorial, black base with beige warmth and dusty pink softness. Fashion, magazines.',
      colors: { bg:'#EFE7DA', text:'#0D0D0D', accent:'#B57E8A', secondary:'#1A1A1A', bgAlt:'#E2D8C7', border:'#D9C9A8', textMuted:'#B57E8A', bgCard:'#FFFFFF', bgNav:'rgba(239,231,218,0.94)' }
    },
    royalCream: {
      name: 'Royal Cream — Cream + Royal Blue',
      description: 'Palette 3 — Approachable premium, cream canvas with royal blue confidence. SaaS dashboards, education.',
      colors: { bg:'#FAF3E7', text:'#1C1C1C', accent:'#1E40AF', secondary:'#0F172A', bgAlt:'#E7D8BD', border:'#E7D8BD', textMuted:'#D8A7B1', bgCard:'#FFFFFF', bgNav:'rgba(250,243,231,0.96)' }
    },
    blushNavy: {
      name: 'Blush Navy — Dark Pink + Navy',
      description: 'Palette 4 — Feminine premium, darker pink + navy — elegant and modern. Beauty, wellness, boutique hotels.',
      colors: { bg:'#F3E8DD', text:'#141414', accent:'#B0466A', secondary:'#0A1A33', bgAlt:'#E9DCC9', border:'#E9DCC9', textMuted:'#B0466A', bgCard:'#FFFFFF', bgNav:'rgba(243,232,221,0.96)' }
    },
    deepHarbor: {
      name: 'Deep Harbor — Navy + Royal Blue + Beige',
      description: 'Palette 5 — Masculine, nautical, strong. Navy + royal blue + black with minimal beige. Tech startups, premium finance.',
      colors: { bg:'#E4D5B7', text:'#08172E', accent:'#2E5FE8', secondary:'#0F2547', bgAlt:'#D9C9A8', border:'#D9C9A8', textMuted:'#A8788A', bgCard:'#FFFFFF', bgNav:'rgba(228,213,183,0.96)' }
    },
    beigeBoutique: {
      name: 'Beige Boutique — Warm Beige + Black + Pink',
      description: 'Palette 6 — Warm, luxurious, minimal. Beige-dominant with black accents and pink highlights. Interior, jewelry.',
      colors: { bg:'#E9DCC9', text:'#0E0E0E', accent:'#2244CC', secondary:'#132B4E', bgAlt:'#FBF7F0', border:'#D9C9A8', textMuted:'#C9929B', bgCard:'#FBF7F0', bgNav:'rgba(233,220,201,0.96)' }
    },
    cobaltNoir: {
      name: 'Cobalt Noir — Black + Royal Blue + Beige',
      description: 'Palette 7 — Bold and modern. Black + royal blue dominate; beige softens. Creative agencies, music, gaming.',
      colors: { bg:'#D9C9A8', text:'#0A0A0A', accent:'#1D4ED8', secondary:'#0B1E3D', bgAlt:'#E9DCC9', border:'#D9C9A8', textMuted:'#C48A9A', bgCard:'#FFFFFF', bgNav:'rgba(217,201,168,0.96)' }
    },
    roseInk: {
      name: 'Rose Ink — Dusty Pink + Ink Black + Navy',
      description: 'Palette 8 — Soft premium. Dusty pink meets ink black with navy depth. Cosmetics, wedding, personal branding.',
      colors: { bg:'#F0E1DA', text:'#101010', accent:'#B4738A', secondary:'#0F1E3D', bgAlt:'#E9DCC9', border:'#E9DCC9', textMuted:'#B4738A', bgCard:'#FFFFFF', bgNav:'rgba(240,225,218,0.96)' }
    },
    empireBeige: {
      name: 'Empire Beige — Antique Beige + Navy + Black',
      description: 'Palette 9 — Old-money aesthetic. Beige, navy, black — timeless and authoritative. Law, private banking, luxury real estate.',
      colors: { bg:'#E7D8BD', text:'#111111', accent:'#2C4FD4', secondary:'#0A1C3C', bgAlt:'#F9F4E8', border:'#D9C9A8', textMuted:'#B98C97', bgCard:'#F9F4E8', bgNav:'rgba(231,216,189,0.96)' }
    },
    velvetDusk: {
      name: 'Velvet Dusk — Navy + Pink + Royal Blue',
      description: 'Palette 10 — Rich, moody, romantic. Navy + pink + royal blue for distinctive premium feel. Portfolios, luxury e-commerce.',
      colors: { bg:'#E6D2B0', text:'#0C1B33', accent:'#3A6EE8', secondary:'#142B4F', bgAlt:'#D9C9A8', border:'#D9C9A8', textMuted:'#C98A96', bgCard:'#FFFFFF', bgNav:'rgba(230,210,176,0.96)' }
    },

    // ===== 10 DARK-MODE COUNTERPARTS =====
    midnightRoyalDark: {
      name: 'Midnight Royal Dark — Navy Base',
      description: 'Palette 1 Dark — Dark counterpart: Navy #0B1F3A base with royal blue and beige accents. Premium dark mode.',
      colors: { bg:'#0B1F3A', text:'#F5EFE6', accent:'#2A5BDB', secondary:'#C9A0A0', bgAlt:'#132B4E', border:'rgba(42,91,219,0.2)', textMuted:'#C9A0A0', bgCard:'#0F2547', bgNav:'rgba(11,31,58,0.94)' }
    },
    ivoryNoirDark: {
      name: 'Ivory Noir Dark — Black Base',
      description: 'Palette 2 Dark — True black #0D0D0D base with beige and dusty pink. Fashion dark editorial.',
      colors: { bg:'#0D0D0D', text:'#FAFAFA', accent:'#B57E8A', secondary:'#EFE7DA', bgAlt:'#1A1A1A', border:'rgba(181,126,138,0.18)', textMuted:'#C9A0A0', bgCard:'#1A1A1A', bgNav:'rgba(13,13,13,0.94)' }
    },
    royalCreamDark: {
      name: 'Royal Cream Dark — Deep Navy Base',
      description: 'Palette 3 Dark — Deep navy #0F172A base with royal blue and cream. SaaS dark dashboards.',
      colors: { bg:'#0F172A', text:'#FAF3E7', accent:'#3B6FE0', secondary:'#D8A7B1', bgAlt:'#1E293B', border:'rgba(59,111,224,0.18)', textMuted:'#D8A7B1', bgCard:'#1E293B', bgNav:'rgba(15,23,42,0.96)' }
    },
    blushNavyDark: {
      name: 'Blush Navy Dark — Navy Base',
      description: 'Palette 4 Dark — Navy #0A1A33 base with dark pink and royal blue. Beauty dark premium.',
      colors: { bg:'#0A1A33', text:'#F3E8DD', accent:'#B0466A', secondary:'#3B6FE0', bgAlt:'#132B4E', border:'rgba(176,70,106,0.2)', textMuted:'#C9929B', bgCard:'#0F2547', bgNav:'rgba(10,26,51,0.96)' }
    },
    deepHarborDark: {
      name: 'Deep Harbor Dark — Dark Navy Base',
      description: 'Palette 5 Dark — Original dark design: Dark navy #08172E base, slightly lighter surface, royal blue primary, beige accent, white text.',
      colors: { bg:'#08172E', text:'#F8F8F8', accent:'#2E5FE8', secondary:'#E4D5B7', bgAlt:'#0F2547', border:'rgba(46,95,232,0.2)', textMuted:'#A8788A', bgCard:'#0F2547', bgNav:'rgba(8,23,46,0.96)' }
    },
    beigeBoutiqueDark: {
      name: 'Beige Boutique Dark — Black Base',
      description: 'Palette 6 Dark — Black #0E0E0E base with beige and royal blue. Interior dark luxury.',
      colors: { bg:'#0E0E0E', text:'#FBF7F0', accent:'#2244CC', secondary:'#E9DCC9', bgAlt:'#1B1B1B', border:'rgba(34,68,204,0.18)', textMuted:'#C9929B', bgCard:'#1B1B1B', bgNav:'rgba(14,14,14,0.94)' }
    },
    cobaltNoirDark: {
      name: 'Cobalt Noir Dark — Black Base',
      description: 'Palette 7 Dark — Original dark: Black #0A0A0A base, charcoal surface, royal blue primary, beige accent. Bold dark.',
      colors: { bg:'#0A0A0A', text:'#FFFFFF', accent:'#1D4ED8', secondary:'#0B1E3D', bgAlt:'#1B1B1B', border:'rgba(29,78,216,0.18)', textMuted:'#C48A9A', bgCard:'#1B1B1B', bgNav:'rgba(10,10,10,0.94)' }
    },
    roseInkDark: {
      name: 'Rose Ink Dark — Ink Black Base',
      description: 'Palette 8 Dark — Ink black #101010 base with dusty pink and navy. Cosmetics dark premium.',
      colors: { bg:'#101010', text:'#F0E1DA', accent:'#B4738A', secondary:'#3157D6', bgAlt:'#1B1B1B', border:'rgba(180,115,138,0.18)', textMuted:'#C48A9A', bgCard:'#1B1B1B', bgNav:'rgba(16,16,16,0.94)' }
    },
    empireBeigeDark: {
      name: 'Empire Beige Dark — Deep Navy Base',
      description: 'Palette 9 Dark — Deep navy #0A1C3C base with antique beige and royal blue. Old-money dark.',
      colors: { bg:'#0A1C3C', text:'#F9F4E8', accent:'#2C4FD4', secondary:'#E7D8BD', bgAlt:'#132B4E', border:'rgba(44,79,212,0.18)', textMuted:'#B98C97', bgCard:'#0F2547', bgNav:'rgba(10,28,60,0.96)' }
    },
    velvetDuskDark: {
      name: 'Velvet Dusk Dark — Dark Navy Base',
      description: 'Palette 10 Dark — Original dark: Dark navy #0C1B33 base, deep navy surface, royal blue primary, dusty pink accent, beige highlight.',
      colors: { bg:'#0C1B33', text:'#F5F5F5', accent:'#3A6EE8', secondary:'#C98A96', bgAlt:'#142B4F', border:'rgba(58,110,232,0.18)', textMuted:'#C98A96', bgCard:'#142B4F', bgNav:'rgba(12,27,51,0.96)' }
    }
  };

  function applyTheme(themeName, skipBackend){
    if(!themeName || themeName==='default') themeName='peachTeal';
    if(!THEMES[themeName]) themeName='peachTeal';
    const t = THEMES[themeName];
    
    document.documentElement.setAttribute('data-theme', themeName);
    if(document.body) document.body.setAttribute('data-theme', themeName);
    document.documentElement.dataset.theme = themeName;
    if(document.body) document.body.dataset.theme = themeName;
    
    document.querySelectorAll('.section, .container, .hero, main, .page, .categories-section, .products-section, .related, .details-section, .quiz-card, .product-card').forEach(el=>{
      el.setAttribute('data-theme', themeName);
    });
    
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
        --gold-light: ${t.colors.secondary} !important;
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
    
    if(!skipBackend){
      try{
        fetch('/api/settings/theme',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({theme:themeName, colors:t.colors})}).catch(()=>{});
      }catch(e){}
    }
    
    console.log(`🎨 Theme applied: ${t.name} (${themeName}) — BG: ${t.colors.bg} Text: ${t.colors.text} Accent: ${t.colors.accent}`);
    window.dispatchEvent(new CustomEvent('themeChanged', {detail:{theme:themeName, config:t}}));
    // Also trigger toaster if available — but NOT during loader (prevents 48% stuck screenshot issue)
    try{
      const loaderEl = document.getElementById('loader');
      const isLoaderVisible = loaderEl && loaderEl.style.display !== 'none' && (window.getComputedStyle ? getComputedStyle(loaderEl).display !== 'none' : true);
      if(window.LUXE_TOAST && !isLoaderVisible){
        window.LUXE_TOAST.success(`Theme: ${t.name}`, {duration:2500});
      } else if(window.LUXE_TOAST && isLoaderVisible){
        // Delay toast until after loader hides
        setTimeout(()=>{
          const l = document.getElementById('loader');
          const stillVisible = l && l.style.display !== 'none';
          if(!stillVisible && window.LUXE_TOAST){
            window.LUXE_TOAST.success(`Theme: ${t.name}`, {duration:2500});
          }
        }, 4000);
      }
    }catch(e){}
  }

  function getSavedTheme(){
    const urlParams = new URLSearchParams(window.location.search);
    const urlTheme = urlParams.get('theme');
    if(urlTheme && THEMES[urlTheme]) return urlTheme;
    return localStorage.getItem('luxe_theme') || 'peachTeal';
  }

  const saved = getSavedTheme();
  document.documentElement.setAttribute('data-theme', saved);
  document.documentElement.dataset.theme = saved;
  if(document.body) {
    document.body.setAttribute('data-theme', saved);
    document.body.dataset.theme = saved;
  }

  fetch('/api/settings').then(r=>r.text()).then(t=>{
    if(t.trim().startsWith('<!DOCTYPE')) return;
    try{
      const data=JSON.parse(t);
      const backendTheme=data.settings?.theme?.selected || data.settings?.theme?.active || data.settings?.theme?.mode || data.settings?.theme?.luxuryTheme;
      if(backendTheme && THEMES[backendTheme]){
        const current = localStorage.getItem('luxe_theme');
        if(current !== backendTheme){
          console.log(`🎨 Backend theme ${backendTheme} overrides local ${current}`);
          applyTheme(backendTheme, true);
        } else {
          applyTheme(backendTheme, true);
        }
      } else {
        applyTheme(saved, true);
      }
    }catch(e){
      applyTheme(saved, true);
    }
  }).catch(()=>{
    applyTheme(saved, true);
  });

  window.LUXE_THEME = {
    themes: THEMES,
    apply: applyTheme,
    get: getSavedTheme,
    list: ()=>Object.keys(THEMES),
    count: ()=>Object.keys(THEMES).length
  };

  document.addEventListener('DOMContentLoaded', ()=>{
    const theme=localStorage.getItem('luxe_theme') || document.documentElement.getAttribute('data-theme') || 'peachTeal';
    document.documentElement.setAttribute('data-theme', theme);
    if(document.body) document.body.setAttribute('data-theme', theme);
    document.documentElement.dataset.theme = theme;
    if(document.body) document.body.dataset.theme = theme;
    applyTheme(theme, true);
  });

  window.addEventListener('storage', (e)=>{
    if(e.key==='luxe_theme' && e.newValue && THEMES[e.newValue]){
      applyTheme(e.newValue, true);
    }
  });
})();
