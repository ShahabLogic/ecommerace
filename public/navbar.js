// LUXE NOIR — SINGLE UNIFIED NAVBAR v5 — FIXED: Name changing, one component for all pages, no duplicates
(function(){
  const path = window.location.pathname;
  // FIXED: Check body exists before accessing dataset - was throwing TypeError when script in <head>
  const noNav = document.body && document.body.dataset && document.body.dataset.noUnifiedNav === 'true';
  if(path.startsWith('/admin') || path.includes('barcodes') || noNav){
    console.log('Navbar: skipped for admin/special');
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

  // Ensure CSS exists
  function ensureCSS(){
    const need = ['/components.css','/theme.css'];
    need.forEach(h=>{
      if(!document.querySelector(`link[href*="${h.split('/').pop().split('.')[0]}"]`)){
        const l=document.createElement('link'); l.rel='stylesheet'; l.href=h+'?v=5-single';
        document.head.appendChild(l);
      }
    });
  }

  function brandingToHTML(b){
    const brandName = (b?.brandName || 'LUXE').trim();
    const brandAccent = (b?.brandAccent || 'NOIR').trim();
    const fullName = b?.fullName || `${brandName} ${brandAccent}`.trim();
    const logoUrl = b?.logoUrl || '';
    const logoType = b?.logoType || 'text';
    const logoWidth = b?.logoWidth || 140;

    if(logoUrl && logoType !== 'text'){
      if(logoType === 'image'){
        return `<div class="logo" onclick="location.href='/'" title="${fullName}"><img src="${logoUrl}" alt="${fullName}" style="max-width:${logoWidth}px; max-height:36px; object-fit:contain" onerror="this.parentElement.innerHTML='${brandName}<span>${brandAccent}</span>'"></div>`;
      }
      if(logoType === 'both'){
        return `<div class="logo" onclick="location.href='/'" title="${fullName}" style="display:flex; align-items:center; gap:8px"><img src="${logoUrl}" alt="" style="max-width:32px; max-height:26px; object-fit:contain" onerror="this.style.display='none'"><span>${brandName}<span>${brandAccent}</span></span></div>`;
      }
    }
    return `<div class="logo" onclick="location.href='/'" title="${fullName}">${brandName}<span>${brandAccent}</span></div>`;
  }

  function getCartCount(){
    try{
      const c = JSON.parse(localStorage.getItem('luxe_cart') || localStorage.getItem('cart') || '[]');
      if(Array.isArray(c)) return c.reduce((s,i)=>s+(i.qty||i.quantity||1),0);
    }catch(e){}
    return parseInt(localStorage.getItem('cartCount')||'0')||0;
  }

  function buildNavbarHTML(branding){
    const current = window.location.pathname;
    const links = NAV_LINKS.map(l=>{
      const active = (current==='/' && l.href==='/') || (l.href!=='/' && current.startsWith(l.href));
      return `<li><a href="${l.href}" class="${active?'active':''}">${l.label}</a></li>`;
    }).join('');

    const cartCount = getCartCount();
    const logoHTML = brandingToHTML(branding);

    return `
      ${logoHTML}
      <ul class="nav-links">${links}</ul>
      <div class="nav-actions">
        <button class="icon-btn" onclick="location.href='/shop'" title="Search" aria-label="Search">⌕</button>
        <button class="icon-btn" id="cartBtn" onclick="location.href='/checkout'" title="Cart" aria-label="Cart">◫ <span class="cart-count" id="cartCount" style="${cartCount>0?'':'display:none'}">${cartCount}</span></button>
        <div style="position:relative">
          <button class="icon-btn" id="profileIcon" onclick="window.LUXE_NAV.handleProfile()" title="Profile" aria-label="Profile">👤</button>
          <span id="notifBadge" style="display:none; position:absolute; top:-4px; right:-4px; background:var(--color-red,#8B1A1A); color:white; font-size:9px; width:16px; height:16px; border-radius:50%; display:grid; place-items:center; border:2px solid var(--color-bg-card,#FFF); z-index:101">0</span>
        </div>
        <button class="hamburger" id="hamburger" onclick="window.LUXE_NAV.toggle()" aria-label="Menu"><span></span><span></span><span></span></button>
      </div>
    `;
  }

  function buildSidebarHTML(branding){
    const fullName = branding?.fullName || 'LUXE NOIR';
    const brandName = branding?.brandName || 'LUXE';
    const brandAccent = branding?.brandAccent || 'NOIR';
    return `
      <div style="display:flex; justify-content:space-between; align-items:center">
        <div class="logo" style="font-size:20px" onclick="location.href='/'">${brandName}<span>${brandAccent}</span></div>
        <button onclick="window.LUXE_NAV.close()" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border,#E5DCCB); background:var(--color-bg-card,#FFF); color:var(--color-text,#2B2B2B); cursor:pointer; display:grid; place-items:center">✕</button>
      </div>
      <ul class="mobile-nav-links">
        ${NAV_LINKS.map(l=>`<li><a href="${l.href}">${l.label} <span>→</span></a></li>`).join('')}
        <li><a href="/offers">Offers & Vouchers <span style="color:var(--color-accent)">HOT</span></a></li>
        <li><a href="/profile">My Profile & Orders <span>👤</span></a></li>
        <li><a href="/login">Login / Register <span>→</span></a></li>
      </ul>
      <div class="mobile-sidebar-footer">
        <p>📍 Lahore, Pakistan — ${fullName} luxury perfumes handcrafted with French oils. 45-day maceration. COD all Pakistan.</p>
        <div style="display:flex; gap:8px; margin-top:12px">
          <button onclick="location.href='/shop'" style="flex:1; padding:12px; background:var(--color-text,#2B2B2B); color:var(--color-bg-card,#FFF); border:none; border-radius:8px; font-size:11px; letter-spacing:0.1em; text-transform:uppercase; font-weight:600; cursor:pointer">Shop Now</button>
          <button onclick="window.open('https://wa.me/923001234567','_blank')" style="flex:1; padding:12px; background:#25D366; color:white; border:none; border-radius:8px; font-size:11px; font-weight:600; cursor:pointer">WhatsApp</button>
        </div>
      </div>
    `;
  }

  function ensureSingleNavbar(branding){
    ensureCSS();

    // Remove ALL existing navs except our main one — fixes duplicate nav bug
    const existingMains = document.querySelectorAll('nav#mainNavbar');
    if(existingMains.length>1){
      for(let i=1;i<existingMains.length;i++) existingMains[i].remove();
    }
    const otherNavs = document.querySelectorAll('nav:not(#mainNavbar)');
    otherNavs.forEach(n=>{
      // Keep if it's inside admin or special, else remove (we will replace with unified)
      if(n.closest('#mobileSidebar') || n.closest('footer')) return;
      // If it's a secondary nav with few links, remove
      n.remove();
    });

    let nav = document.getElementById('mainNavbar');
    if(!nav){
      nav = document.createElement('nav');
      nav.id='mainNavbar';
      nav.className='unified-navbar';
      document.body.prepend(nav);
    }
    nav.id='mainNavbar';
    nav.className='unified-navbar';
    nav.innerHTML = buildNavbarHTML(branding);
    nav.dataset.unified='true';
    nav.style.display='flex';
    nav.style.visibility='visible';
    nav.style.opacity='1';

    // Sidebar
    let sidebar = document.getElementById('mobileSidebar');
    if(!sidebar){
      sidebar=document.createElement('div');
      sidebar.id='mobileSidebar';
      document.body.appendChild(sidebar);
    }
    sidebar.innerHTML = buildSidebarHTML(branding);

    let overlay = document.getElementById('mobileSidebarOverlay');
    if(!overlay){
      overlay=document.createElement('div');
      overlay.id='mobileSidebarOverlay';
      overlay.onclick=()=>window.LUXE_NAV.close();
      document.body.appendChild(overlay);
    }

    // Update cart count
    updateCartCount();
  }

  function applyBrandingToAll(b){
    if(!b) return;
    const html = brandingToHTML(b);
    // Update all logo elements (navbar + footer + sidebar)
    document.querySelectorAll('.logo').forEach(el=>{
      // Skip if inside footer-logo (footer has its own)
      if(el.classList.contains('footer-logo')) return;
      // Preserve click handler, replace content with brand name logic
      const brandName = (b.brandName||'LUXE').trim();
      const brandAccent = (b.brandAccent||'NOIR').trim();
      const logoUrl = b.logoUrl||'';
      const logoType = b.logoType||'text';
      const logoWidth = b.logoWidth||140;
      const fullName = b.fullName||`${brandName} ${brandAccent}`;

      if(logoUrl && logoType!=='text'){
        if(logoType==='image'){
          el.innerHTML=`<img src="${logoUrl}" alt="${fullName}" style="max-width:${logoWidth}px; max-height:36px; object-fit:contain" onerror="this.parentElement.innerHTML='${brandName}<span>${brandAccent}</span>'">`;
        }else if(logoType==='both'){
          el.innerHTML=`<span style="display:flex; align-items:center; gap:8px"><img src="${logoUrl}" alt="" style="max-width:32px; max-height:26px; object-fit:contain" onerror="this.style.display='none'"><span>${brandName}<span>${brandAccent}</span></span></span>`;
        }
      }else{
        el.innerHTML=`${brandName}<span>${brandAccent}</span>`;
      }
      el.title=fullName;
    });

    // Update title if needed
    const fullName = b.fullName||`${b.brandName||'LUXE'} ${b.brandAccent||'NOIR'}`;
    if(document.title.includes('LUXE NOIR') || document.title.includes('LUXE')){
      document.title = document.title.replace(/LUXE NOIR|LUXE/g, fullName);
    }

    // Store for footer
    window.__LUXE_BRANDING__ = b;
    window.dispatchEvent(new CustomEvent('luxeBrandingUpdated',{detail:b}));
  }

  function updateCartCount(){
    const c = getCartCount();
    const el = document.getElementById('cartCount');
    if(el){
      el.textContent=c;
      el.style.display = c>0 ? 'grid' : 'none';
    }
  }

  function fetchBranding(){
    return fetch('/api/settings',{cache:'no-store'}).then(r=>{
      if(!r.ok) throw new Error('settings fetch failed');
      return r.text();
    }).then(t=>{
      if(t.trim().startsWith('<!DOCTYPE')) return null;
      try{ return JSON.parse(t); }catch{ return null; }
    }).then(data=>{
      const b = data?.settings?.branding || data?.branding || null;
      if(b){
        console.log('✓ Navbar: branding from API universal:', b.fullName||`${b.brandName} ${b.brandAccent}`);
        return b;
      }
      return null;
    }).catch(e=>{
      console.log('Navbar branding fetch failed, using default', e.message);
      return null;
    });
  }

  // Public API
  window.LUXE_NAV = {
    toggle: function(){
      const s=document.getElementById('mobileSidebar');
      const o=document.getElementById('mobileSidebarOverlay');
      const h=document.getElementById('hamburger');
      if(!s) return;
      const open=s.classList.contains('open');
      if(open){ this.close(); }else{
        s.classList.add('open'); if(o) o.classList.add('open'); if(h) h.classList.add('active');
        document.body.style.overflow='hidden';
      }
    },
    close: function(){
      const s=document.getElementById('mobileSidebar');
      const o=document.getElementById('mobileSidebarOverlay');
      const h=document.getElementById('hamburger');
      if(s) s.classList.remove('open');
      if(o) o.classList.remove('open');
      if(h) h.classList.remove('active');
      document.body.style.overflow='';
    },
    open: function(){
      const s=document.getElementById('mobileSidebar');
      const o=document.getElementById('mobileSidebarOverlay');
      const h=document.getElementById('hamburger');
      if(s) s.classList.add('open');
      if(o) o.classList.add('open');
      if(h) h.classList.add('active');
      document.body.style.overflow='hidden';
    },
    handleProfile: function(){
      const token=localStorage.getItem('token')||localStorage.getItem('luxe_token')||localStorage.getItem('luxe_user_token');
      if(token) location.href='/profile'; else location.href='/login';
    },
    logout: function(){
      localStorage.removeItem('luxe_token');
      localStorage.removeItem('luxe_user_token');
      localStorage.removeItem('luxe_role');
      localStorage.removeItem('luxe_user');
      localStorage.removeItem('token');
      sessionStorage.clear();
      console.log('✅ LUXE_NAV logout - all tokens cleared');
      location.href='/login';
    },
    updateCart: updateCartCount,
    applyBranding: applyBrandingToAll
  };

  // Legacy globals for old pages
  window.toggleMobileSidebar = ()=>window.LUXE_NAV.toggle();
  window.closeMobileSidebar = ()=>window.LUXE_NAV.close();
  window.openMobileSidebar = ()=>window.LUXE_NAV.open();
  window.handleProfileClick = ()=>window.LUXE_NAV.handleProfile();

  // Init
  function init(){
    const defaultBranding = {brandName:'LUXE', brandAccent:'NOIR', fullName:'LUXE NOIR', logoType:'text', logoUrl:''};
    ensureSingleNavbar(defaultBranding);
    fetchBranding().then(b=>{
      if(b){
        ensureSingleNavbar(b);
        applyBrandingToAll(b);
      }
    });

    // Listen for admin saves (localStorage events)
    window.addEventListener('storage', (e)=>{
      if(e.key==='luxe_branding_updated' || e.key==='luxe_contact_updated' || e.key==='luxe_theme'){
        fetchBranding().then(b=>{
          if(b){ ensureSingleNavbar(b); applyBrandingToAll(b); }
        });
      }
    });
    // Also custom event from same tab
    window.addEventListener('luxeBrandingUpdated', (e)=>{
      if(e.detail){ ensureSingleNavbar(e.detail); applyBrandingToAll(e.detail); }
    });
  }

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', init);
  }else{
    init();
  }

  // Keep cart count live
  setInterval(updateCartCount, 2000);
})();
