// LUXE NOIR — Luxury Theme System — 7 Themes (4 Light + 3 Dark) — FIXED: black bg applies to ALL pages
(function(){
  const THEMES = {
    ivory: {
      name: 'Ivory & Gold',
      description: 'Default — Warm ivory with metallic gold',
      colors: { bg:'#FAF6F0', text:'#2B2B2B', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#F2ECE2', border:'#E5DCCB', textMuted:'#6E6659' }
    },
    blush: {
      name: 'Rosewood Blush',
      description: 'Soft blush with rosewood & dusty rose',
      colors: { bg:'#F7EDE7', text:'#3A2331', accent:'#C89A8E', secondary:'#A9808A', bgAlt:'#F0E0D8', border:'#E8D0C6', textMuted:'#8B6F7A' }
    },
    sage: {
      name: 'Sage & Amber',
      description: 'Earthy sage with amber & forest',
      colors: { bg:'#F6F3EB', text:'#28372B', accent:'#9CAF88', secondary:'#D4B978', bgAlt:'#EDE8D8', border:'#E0D9C3', textMuted:'#6E7A6B' }
    },
    pearl: {
      name: 'Pearl & Bronze',
      description: 'Pearl white with bronze metallic',
      colors: { bg:'#F9F7F4', text:'#1A1A1A', accent:'#9C7A4A', secondary:'#D9D4CC', bgAlt:'#F0EDE6', border:'#E8E2D5', textMuted:'#6E6E6E' }
    },
    noir: {
      name: 'Noir Obsidian — Black',
      description: 'True black luxury — user requested black background',
      colors: { bg:'#0A0A0A', text:'#F9F6F0', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#1A1A1A', border:'rgba(201,169,97,0.15)', textMuted:'#9A9A9A' }
    },
    obsidian: {
      name: 'Obsidian Charcoal',
      description: 'Dark charcoal — soft black',
      colors: { bg:'#1A1A1A', text:'#F9F6F0', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#2A2A2A', border:'rgba(201,169,97,0.12)', textMuted:'#8A8A8A' }
    },
    midnight: {
      name: 'Midnight Blue',
      description: 'Dark blue black — midnight luxury',
      colors: { bg:'#0F1419', text:'#E8E6E1', accent:'#C9A961', secondary:'#8A9BA8', bgAlt:'#1A232E', border:'rgba(201,169,97,0.12)', textMuted:'#8A9BA8' }
    }
  };

  function applyTheme(themeName){
    if(!themeName || themeName==='default') themeName='ivory';
    if(!THEMES[themeName]) themeName='ivory';
    const t = THEMES[themeName];
    
    // Apply to root — theme.css uses :root[data-theme] with !important, applies to ALL pages
    document.documentElement.setAttribute('data-theme', themeName);
    document.body?.setAttribute('data-theme', themeName);
    
    // Also set on html tag for extra specificity
    document.documentElement.dataset.theme = themeName;
    if(document.body) document.body.dataset.theme = themeName;
    
    // Apply to all major containers for 100% coverage
    document.querySelectorAll('.section, .container, .hero, main, .page, .categories-section, .products-section, .related, .details-section').forEach(el=>{
      el.setAttribute('data-theme', themeName);
    });
    
    localStorage.setItem('luxe_theme', themeName);
    
    // Save to backend
    try{
      fetch('/api/settings/theme',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({theme:themeName, colors:t.colors})}).catch(()=>{});
    }catch(e){}
    
    console.log(`🎨 Theme applied: ${t.name} (${themeName}) — BG: ${t.colors.bg} Text: ${t.colors.text} Accent: ${t.colors.accent}`);
    window.dispatchEvent(new CustomEvent('themeChanged', {detail:{theme:themeName, config:t}}));
    
    // Force repaint to ensure all pages get new bg
    document.body.style.backgroundColor = t.colors.bg;
    setTimeout(()=>{ document.body.style.backgroundColor = ''; }, 100);
  }

  function getSavedTheme(){
    // Priority: URL param > localStorage > backend > default
    const urlParams = new URLSearchParams(window.location.search);
    const urlTheme = urlParams.get('theme');
    if(urlTheme && THEMES[urlTheme]) return urlTheme;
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

  // Load from backend — backend takes precedence if no localStorage
  fetch('/api/settings').then(r=>r.text()).then(t=>{
    if(t.startsWith('<!DOCTYPE')) return;
    try{
      const data=JSON.parse(t);
      const backendTheme=data.settings?.theme?.selected || data.settings?.theme?.active || data.settings?.theme?.mode;
      if(backendTheme && THEMES[backendTheme]){
        const hasLocal = localStorage.getItem('luxe_theme');
        const urlParams = new URLSearchParams(window.location.search);
        if(!hasLocal && !urlParams.get('theme')){
          applyTheme(backendTheme);
        } else if(hasLocal !== backendTheme){
          console.log(`Theme mismatch: local=${hasLocal} backend=${backendTheme} — using local, but backend is ${backendTheme}`);
        }
      }
    }catch(e){}
  }).catch(()=>{});

  window.LUXE_THEME = {
    themes: THEMES,
    apply: applyTheme,
    get: getSavedTheme,
    list: ()=>Object.keys(THEMES)
  };

  document.addEventListener('DOMContentLoaded', ()=>{
    const theme=getSavedTheme();
    document.documentElement.setAttribute('data-theme', theme);
    document.body.setAttribute('data-theme', theme);
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
    // Apply to all sections
    document.querySelectorAll('.section, .container, .hero, main, .page').forEach(el=>{
      el.setAttribute('data-theme', theme);
    });
  });

  // Watch for theme changes from other tabs
  window.addEventListener('storage', (e)=>{
    if(e.key==='luxe_theme' && e.newValue && THEMES[e.newValue]){
      applyTheme(e.newValue);
    }
  });
})();
