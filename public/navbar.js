// LUXE NOIR — Unified Navbar — Fixed: no duplicate, uses CSS, icons styled, same links all tabs
(function(){
  // Skip admin and special pages
  const path = window.location.pathname;
  if(path.startsWith('/admin') || path.includes('barcodes')){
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
    if(!document.querySelector('link[href="/components.css"]')){
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/components.css';
      document.head.appendChild(link);
    }
  }

  function createUnifiedNavbar(){
    ensureComponentsCSS();

    if(document.body && document.body.dataset.noUnifiedNav === 'true'){
      return;
    }

    let nav = document.querySelector('nav#mainNavbar') || document.querySelector('nav.unified-navbar');
    // If page has multiple navs, keep only first and remove others that are not mobile sidebar
    const allNavs = document.querySelectorAll('nav');
    if(allNavs.length > 1){
      // Keep first nav that is top, remove others that look like duplicate without proper classes
      for(let i=1; i<allNavs.length; i++){
        const n = allNavs[i];
        if(!n.id.includes('mobile') && !n.closest('#mobileSidebar')){
          // Check if it's duplicate bottom nav without css — remove if it has no logo or looks broken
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

    // Ensure nav has correct id/class
    nav.id = nav.id || 'mainNavbar';
    nav.classList.add('unified-navbar');

    // Preserve existing logo if branded
    let logoEl = nav.querySelector('.logo');
    let logoHTML = '';
    if(logoEl && logoEl.innerHTML.includes('img')){
      logoHTML = logoEl.outerHTML; // Keep branded image logo
    } else {
      logoHTML = `<div class="logo" onclick="location.href='/'">LUXE<span>NOIR</span></div>`;
    }

    // Build links with active state
    const currentPath = window.location.pathname;
    const linksHTML = NAV_LINKS.map(l=>{
      const isActive = (currentPath==='/' && l.href==='/') || (l.href!=='/' && currentPath.startsWith(l.href));
      return `<li><a href="${l.href}" class="${isActive?'active':''}">${l.label}</a></li>`;
    }).join('');

    // Check if nav already unified to avoid rebuilding innerHTML that loses event listeners
    if(nav.dataset.unified === 'true'){
      // Only update active states
      nav.querySelectorAll('.nav-links a').forEach(a=>{
        const href = a.getAttribute('href');
        const isActive = (currentPath==='/' && href==='/') || (href!=='/' && currentPath.startsWith(href));
        a.classList.toggle('active', isActive);
      });
      return;
    }

    // Build nav-actions with styled icons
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

    // Ensure mobile sidebar exists only once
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

    // Ensure body has padding for fixed nav
    if(!document.body.style.paddingTop){
      document.body.style.paddingTop = '0px'; // Nav is fixed, but hero already has padding
    }

    console.log('✓ Unified navbar applied');
  }

  // Global functions — ensure they exist and work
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

  // Handle profile click globally
  window.handleProfileClick = function(){
    let dropdown = document.getElementById('profileDropdown');
    if(!dropdown){
      dropdown = document.createElement('div');
      dropdown.id = 'profileDropdown';
      dropdown.innerHTML = '<div id="profileDropdownContent"></div>';
      document.body.appendChild(dropdown);
    }
    
    const token = localStorage.getItem('luxe_token');
    if (!token) {
      dropdown.style.setProperty('display', dropdown.style.display === 'block' ? 'none' : 'block', 'important');
      document.getElementById('profileDropdownContent').innerHTML = `
    <div style="text-align:center; padding:12px">
      <div style="font-size:14px; font-weight:700; margin-bottom:8px; color:var(--color-text)">Welcome to LUXE NOIR</div>
      <div style="font-size:11px; color:var(--color-text-muted); margin-bottom:12px">Luxury experience — Login to view orders, wallet, returns</div>
      <button onclick="location.href='/login'" style="width:100%; padding:12px; background:var(--color-text); color:var(--color-bg-card); border:none; border-radius:6px; font-weight:600; cursor:pointer; margin-bottom:8px">Login</button>
      <button onclick="location.href='/register'" style="width:100%; padding:12px; background:var(--color-bg-card); border:1px solid var(--color-border); color:var(--color-text); border-radius:6px; cursor:pointer">Register as Buyer</button>
      <div style="margin-top:12px; font-size:10px; color:var(--color-text-muted)">Demo: ahmed@gmail.com / user123 • Wallet Rs.2500</div>
    </div>`;
      return;
    }
    dropdown.style.setProperty('display', dropdown.style.display === 'block' ? 'none' : 'block', 'important');
    const user = JSON.parse(localStorage.getItem('luxe_user') || '{}');
    const role = localStorage.getItem('luxe_role') || user.role || 'user';
    document.getElementById('profileDropdownContent').innerHTML = `
  <div style="padding:8px">
    <div style="display:flex; align-items:center; gap:10px; margin-bottom:14px">
      <div style="width:40px; height:40px; border-radius:50%; background:var(--color-bg-alt); display:grid; place-items:center; color:var(--color-text); font-weight:700; font-size:16px; border:1px solid var(--color-border)">${(user.name || 'U').charAt(0)}</div>
      <div><div style="font-size:14px; font-weight:600; color:var(--color-text)">${user.name || 'User'}</div><div style="font-size:11px; color:var(--color-accent)">${role.toUpperCase()} • Rs. ${(user.wallet_balance || 0).toLocaleString()} wallet</div></div>
    </div>
    <div style="display:grid; gap:6px">
      <button onclick="location.href='/profile'" style="padding:12px; background:var(--color-bg-alt); border:1px solid var(--color-border); color:var(--color-text); border-radius:8px; text-align:left; cursor:pointer; font-size:12px; font-weight:500">👤 My Profile & Orders</button>
      <button onclick="location.href='/profile#wallet'" style="padding:12px; background:var(--color-bg-card); border:1px solid var(--color-border); color:var(--color-text); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">💳 Wallet — Top Up via Gateway</button>
      <button onclick="location.href='/profile#orders'" style="padding:12px; background:var(--color-bg-card); border:1px solid var(--color-border); color:var(--color-text); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">📦 Order Tracking — Live Timeline</button>
      <button onclick="location.href='/profile#claims'" style="padding:12px; background:var(--color-red-soft, rgba(192,57,43,0.15)); border:1px solid var(--color-red, #C0392B); color:var(--color-red, #C0392B); border-radius:8px; text-align:left; cursor:pointer; font-size:12px; font-weight:600">🔄 Return / Refund</button>
      <button onclick="location.href='/profile#notifications'" style="padding:12px; background:var(--color-bg-card); border:1px solid var(--color-border); color:var(--color-text); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">🔔 Notifications <span id="notifCountInline" style="background:var(--color-red, #C0392B); color:white; font-size:9px; padding:2px 6px; border-radius:10px; margin-left:6px">0</span></button>
      ${role === 'admin' || role === 'super_admin' ? `<button onclick="location.href='/admin'" style="padding:12px; background:var(--color-text); border:1px solid var(--color-text); color:var(--color-bg-card); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">🛠️ Admin Dashboard</button>` : ''}
      <button onclick="window.logoutUser()" style="padding:12px; background:var(--color-bg-card); border:1px solid var(--color-border); color:var(--color-text-muted); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">🚪 Logout</button>
    </div>
  </div>`;
    if(window.loadNotifCount) window.loadNotifCount();
  };

  window.logoutUser = function() {
    localStorage.removeItem('luxe_token'); 
    localStorage.removeItem('luxe_role'); 
    localStorage.removeItem('luxe_user'); 
    location.reload();
  };

  // Init
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', createUnifiedNavbar);
  } else {
    createUnifiedNavbar();
  }

  // Re-apply on theme change
  window.addEventListener('themeChanged', ()=>{
    const nav = document.querySelector('nav#mainNavbar');
    if(nav) nav.dataset.unified = 'false'; // Force re-check colors
  });
})();
