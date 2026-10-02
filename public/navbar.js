// LUXE NOIR — Unified Navbar — FIXED: Universal branding from /api/settings, theme-aware, no duplicate
(function(){
  const path = window.location.pathname;
  if(path.startsWith('/admin') || path.includes('barcodes') || document.body.dataset.noUnifiedNav === 'true'){
    console.log('Navbar: skipped for admin/special page');
    return;
  }

  const NAV_LINKS = [
    { href:'/', label:'Home' },
    { href:'/shop', label:'Shop' },
    { href:'/collection', label:'Collections' },
    { href:'/story', label:'Craft' },
    { href:'/quiz', label:'Scent Quiz' },
    { href:'/journal', label:'Journal' },
    { href:'/contact', label:'Contact' },
  ];

  function ensureComponentsCSS(){
    const href = '/components.css?v=3-blackfix';
    if(!document.querySelector(`link[href*="components.css"]`)){
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    }
  }

  function applyBrandingToLogo(branding){
    if(!branding) return;
    document.querySelectorAll('.logo').forEach(el=>{
      const logoUrl = branding.logoUrl;
      const logoType = branding.logoType || 'text';
      const logoWidth = branding.logoWidth || 140;
      const brandName = branding.brandName || 'LUXE';
      const brandAccent = branding.brandAccent || 'NOIR';
      
      if(logoUrl && logoType !== 'text'){
        if(logoType === 'image'){
          el.innerHTML = `<img src="${logoUrl}" alt="${branding.fullName||'LUXE NOIR'}" style="max-width:${logoWidth}px; max-height:40px; object-fit:contain" onerror="this.parentElement.innerHTML='${brandName}<span>${brandAccent}</span>'">`;
        } else if(logoType === 'both'){
          el.innerHTML = `<span style="display:flex; align-items:center; gap:8px"><img src="${logoUrl}" alt="" style="max-width:36px; max-height:28px; object-fit:contain" onerror="this.style.display='none'"><span>${brandName}<span style="color:var(--color-accent)">${brandAccent}</span></span></span>`;
        }
      } else {
        el.innerHTML = `${brandName}<span style="color:var(--color-accent)">${brandAccent}</span>`;
      }
      el.title = branding.fullName || 'LUXE NOIR';
    });
  }

  function fetchAndApplyBranding(){
    fetch('/api/settings').then(r=>r.text()).then(t=>{
      if(t.trim().startsWith('<!DOCTYPE')) return null;
      try{ return JSON.parse(t); }catch{ return null; }
    }).then(data=>{
      if(data && data.settings && data.settings.branding){
        applyBrandingToLogo(data.settings.branding);
        console.log('✓ Navbar branding applied universally:', data.settings.branding.fullName);
      }
    }).catch(e=>{ console.log('Branding fetch failed', e); });
  }

  function createUnifiedNavbar(){
    ensureComponentsCSS();

    let nav = document.querySelector('nav#mainNavbar') || document.querySelector('nav.unified-navbar');
    const allNavs = document.querySelectorAll('nav');
    if(allNavs.length > 1){
      for(let i=1; i<allNavs.length; i++){
        const n = allNavs[i];
        if(!n.id.includes('mobile') && !n.closest('#mobileSidebar')){
          if(n.querySelectorAll('a').length < 3 || n.offsetTop > window.innerHeight * 0.8){
            console.log('Removing duplicate nav', n);
            n.remove();
          }
        }
      }
      nav = document.querySelector('nav');
    }

    if(!nav){
      nav = document.createElement('nav');
      nav.id = 'mainNavbar';
      nav.className = 'unified-navbar';
      document.body.prepend(nav);
    }

    nav.id = nav.id || 'mainNavbar';
    nav.classList.add('unified-navbar');

    let logoEl = nav.querySelector('.logo');
    let logoHTML = '';
    if(logoEl && logoEl.innerHTML.includes('img')){
      logoHTML = logoEl.outerHTML;
    } else {
      logoHTML = `<div class="logo" onclick="location.href='/'">LUXE<span>NOIR</span></div>`;
    }

    const currentPath = window.location.pathname;
    const linksHTML = NAV_LINKS.map(l=>{
      const isActive = (currentPath==='/' && l.href==='/') || (l.href!=='/' && currentPath.startsWith(l.href));
      return `<li><a href="${l.href}" class="${isActive?'active':''}">${l.label}</a></li>`;
    }).join('');

    if(nav.dataset.unified === 'true'){
      nav.querySelectorAll('.nav-links a').forEach(a=>{
        const href = a.getAttribute('href');
        const isActive = (currentPath==='/' && href==='/') || (href!=='/' && currentPath.startsWith(href));
        a.classList.toggle('active', isActive);
      });
      fetchAndApplyBranding();
      return;
    }

    const actionsHTML = `
      <div class="nav-actions">
        <button class="icon-btn" onclick="location.href='/shop'" title="Search Shop" aria-label="Shop">⌕</button>
        <button class="icon-btn" id="cartBtn" onclick="location.href='/shop'" title="Cart" aria-label="Cart">◫ <span class="cart-count" id="cartCount" style="display:none">0</span></button>
        <div style="position:relative">
          <button class="icon-btn" id="profileIcon" onclick="handleProfileClick && handleProfileClick()" title="Profile" aria-label="Profile">👤</button>
          <span id="notifBadge" style="display:none; position:absolute; top:-5px; right:-5px; background:var(--color-red, #8B1A1A); color:white; font-size:9px; width:16px; height:16px; border-radius:50%; display:grid; place-items:center; border:2px solid var(--color-bg-card, #FFFFFF); z-index:101">0</span>
        </div>
        <button class="hamburger" id="hamburger" onclick="toggleMobileSidebar()" aria-label="Menu"><span></span><span></span><span></span></button>
      </div>
    `;

    nav.innerHTML = `
      ${logoHTML}
      <ul class="nav-links">${linksHTML}</ul>
      ${actionsHTML}
    `;
    nav.dataset.unified = 'true';

    let sidebar = document.getElementById('mobileSidebar');
    let overlay = document.getElementById('mobileSidebarOverlay');

    if(!sidebar){
      sidebar = document.createElement('div');
      sidebar.id = 'mobileSidebar';
      sidebar.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center">
          <div class="logo" style="font-size:20px">LUXE<span>NOIR</span></div>
          <button onclick="closeMobileSidebar()" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border, #E5DCCB); background:var(--color-bg-card, #FFFFFF); color:var(--color-text, #2B2B2B); cursor:pointer; display:grid; place-items:center">✕</button>
        </div>
        <ul class="mobile-nav-links">
          ${NAV_LINKS.map(l=>`<li><a href="${l.href}">${l.label} <span>→</span></a></li>`).join('')}
          <li><a href="/offers">Offers & Vouchers <span style="color:var(--color-accent)">HOT</span></a></li>
          <li><a href="/profile">My Profile & Orders <span>👤</span></a></li>
          <li><a href="/login">Login / Register <span>→</span></a></li>
        </ul>
        <div class="mobile-sidebar-footer">
          <p>📍 Lahore, Pakistan — Luxury perfumes handcrafted with French oils. 45-day maceration. COD all Pakistan via Leopards & TCS.</p>
          <div style="display:flex; gap:8px; margin-top:12px">
            <button onclick="location.href='/shop'" style="flex:1; padding:12px; background:var(--color-text, #2B2B2B); color:var(--color-bg-card, #FFFFFF); border:none; border-radius:6px; font-size:11px; letter-spacing:0.1em; text-transform:uppercase; font-weight:600; cursor:pointer">Shop Now</button>
            <button onclick="window.open('https://wa.me/923001234567','_blank')" style="flex:1; padding:12px; background:#25D366; color:white; border:none; border-radius:6px; font-size:11px; font-weight:600; cursor:pointer">WhatsApp</button>
          </div>
        </div>
      `;
      document.body.appendChild(sidebar);
    }

    if(!overlay){
      overlay = document.createElement('div');
      overlay.id = 'mobileSidebarOverlay';
      overlay.onclick = ()=> closeMobileSidebar();
      document.body.appendChild(overlay);
    }

    // Fetch branding universally — works for all visitors, not just logged in
    fetchAndApplyBranding();

    console.log('✓ Unified navbar applied — universal branding');
  }

  window.toggleMobileSidebar = function(){
    const sidebar = document.getElementById('mobileSidebar');
    const overlay = document.getElementById('mobileSidebarOverlay');
    const hamburger = document.getElementById('hamburger');
    if(!sidebar) return;
    const isOpen = sidebar.classList.contains('open');
    if(isOpen){
      window.closeMobileSidebar();
    } else {
      sidebar.classList.add('open');
      if(overlay) overlay.classList.add('open');
      if(hamburger) hamburger.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  };

  window.closeMobileSidebar = function(){
    const sidebar = document.getElementById('mobileSidebar');
    const overlay = document.getElementById('mobileSidebarOverlay');
    const hamburger = document.getElementById('hamburger');
    if(sidebar) sidebar.classList.remove('open');
    if(overlay) overlay.classList.remove('open');
    if(hamburger) hamburger.classList.remove('active');
    document.body.style.overflow = '';
  };

  window.openMobileSidebar = function(){
    const sidebar = document.getElementById('mobileSidebar');
    const overlay = document.getElementById('mobileSidebarOverlay');
    const hamburger = document.getElementById('hamburger');
    if(sidebar) sidebar.classList.add('open');
    if(overlay) overlay.classList.add('open');
    if(hamburger) hamburger.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  if(!window.handleProfileClick){
    window.handleProfileClick = function(){
      const token = localStorage.getItem('token') || localStorage.getItem('luxe_token');
      if(token) location.href='/profile';
      else location.href='/login';
    };
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', createUnifiedNavbar);
  } else {
    createUnifiedNavbar();
  }

  window.addEventListener('themeChanged', ()=>{
    const nav = document.querySelector('nav#mainNavbar');
    if(nav) nav.dataset.unified = 'false';
    fetchAndApplyBranding();
  });

  // Re-fetch branding when storage changes (admin saves)
  window.addEventListener('storage', (e)=>{
    if(e.key === 'luxe_branding_updated'){
      fetchAndApplyBranding();
    }
  });
})();
