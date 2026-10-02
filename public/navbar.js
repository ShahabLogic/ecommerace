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

    // Logo — starts with default, gets replaced by API branding
    let logoEl = nav.querySelector('.logo');
    let logoHTML = '';
    if(logoEl && logoEl.innerHTML.includes('img')){
      logoHTML = logoEl.outerHTML;
    } else {
      const cachedBrand = window._luxeBranding;
      const bn = cachedBrand && cachedBrand.fullName ? cachedBrand.fullName.split(' ') : ['LUXE','NOIR'];
      logoHTML = `<div class="logo" id="navLogo" onclick="location.href='/'"><span id="navBrand1">${bn[0]}</span><span id="navBrand2">${bn.slice(1).join(' ')}</span></div>`;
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
        <button class="icon-btn" onclick="location.href='/shop'" title="Search Shop" aria-label="Shop"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg></button>
        <button class="icon-btn" id="cartBtn" onclick="window.openGlobalCart()" title="Cart" aria-label="Cart" style="position:relative"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg> <span class="cart-count" id="cartCount" style="display:none; position:absolute; top:-4px; right:-4px; background:var(--color-accent); color:var(--color-bg); width:16px; height:16px; border-radius:50%; font-size:9px; font-weight:700; display:grid; place-items:center; border:2px solid var(--color-bg-card)">0</span></button>
        <div style="position:relative">
          <button class="icon-btn" id="profileIcon" onclick="handleProfileClick && handleProfileClick()" title="Profile" aria-label="Profile"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></button>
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
      const b = window._luxeBranding || {};
      const bn = (b.fullName || 'LUXE NOIR').split(' ');
      const addr = (b.footerText || (window._luxeContact && window._luxeContact.address) || 'Lahore, Pakistan');
      const waNum = (window._luxeContact && window._luxeContact.whatsapp || '+923001234567').replace(/[^0-9]/g,'');
      sidebar = document.createElement('div');
      sidebar.id = 'mobileSidebar';
      sidebar.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center">
          <div class="logo" id="sidebarLogo" style="font-size:20px">${bn[0]}<span>${bn.slice(1).join(' ')}</span></div>
          <button onclick="closeMobileSidebar()" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border, #E5DCCB); background:var(--color-bg-card, #FFFFFF); color:var(--color-text, #2B2B2B); cursor:pointer; display:grid; place-items:center">✕</button>
        </div>
        <ul class="mobile-nav-links">
          ${NAV_LINKS.map(l=>`<li><a href="${l.href}">${l.label} <span>→</span></a></li>`).join('')}
          <li><a href="/offers">Offers & Vouchers <span style="color:var(--color-accent)">HOT</span></a></li>
          <li><a href="/profile">My Profile & Orders <span>👤</span></a></li>
          <li><a href="/login">Login / Register <span>→</span></a></li>
        </ul>
        <div class="mobile-sidebar-footer">
          <p id="sidebarFooterText">📍 ${addr}</p>
          <div style="display:flex; gap:8px; margin-top:12px">
            <button onclick="location.href='/shop'" style="flex:1; padding:12px; background:var(--color-text, #2B2B2B); color:var(--color-bg-card, #FFFFFF); border:none; border-radius:6px; font-size:11px; letter-spacing:0.1em; text-transform:uppercase; font-weight:600; cursor:pointer">Shop Now</button>
            <button id="sidebarWaBtn" onclick="window.open('https://wa.me/${waNum}','_blank')" style="flex:1; padding:12px; background:#25D366; color:white; border:none; border-radius:6px; font-size:11px; font-weight:600; cursor:pointer">WhatsApp</button>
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

    // Ensure Global Cart Sidebar
    let globalCart = document.getElementById('cartDrawer');
    if(!globalCart){
      globalCart = document.createElement('div');
      globalCart.id = 'cartDrawer';
      // Inline CSS to ensure it looks beautiful without needing index.html specific classes
      globalCart.style.cssText = 'position:fixed; top:0; right:-400px; width:100%; max-width:380px; height:100vh; background:var(--color-bg); box-shadow:-10px 0 30px rgba(0,0,0,0.1); z-index:10000; transition:right 0.4s cubic-bezier(0.4,0,0.2,1); display:flex; flex-direction:column';
      
      globalCart.innerHTML = `
        <div class="cart-header" style="padding:24px; border-bottom:1px solid var(--color-border); display:flex; justify-content:space-between; align-items:center; background:var(--color-bg-nav)">
          <h2 style="font-family:var(--font-heading); font-size:20px; color:var(--color-text)">Your Cart</h2>
          <button onclick="window.closeGlobalCart()" style="background:none; border:none; color:var(--color-text); font-size:24px; cursor:pointer">✕</button>
        </div>
        <div class="cart-items" id="globalCartItems" style="flex:1; overflow-y:auto; padding:24px; display:flex; flex-direction:column; gap:16px"></div>
        <div class="cart-footer" style="padding:24px; background:var(--color-bg-nav); border-top:1px solid var(--color-border)">
          <div style="display:flex; justify-content:space-between; margin-bottom:12px; font-size:12px; color:var(--color-text-muted)">
            <span>Subtotal</span><span id="globalCartSubtotal" style="font-weight:600; color:var(--color-text)">Rs. 0</span>
          </div>
          <div style="display:flex; justify-content:space-between; margin-bottom:24px; font-size:18px; font-weight:700; color:var(--color-text)">
            <span>Total</span><span id="globalCartTotal" style="color:var(--color-accent)">Rs. 0</span>
          </div>
          <button onclick="window.location.href='/checkout'" style="width:100%; padding:14px; background:var(--color-accent); color:var(--color-bg); border:none; font-family:var(--font-heading); font-size:13px; font-weight:700; letter-spacing:0.1em; text-transform:uppercase; cursor:pointer; margin-bottom:12px; border-radius:8px">Proceed to Checkout →</button>
          <button onclick="window.orderViaWhatsApp()" style="width:100%; padding:14px; background:var(--color-text); color:var(--color-bg-card); border:none; font-family:'Inter'; font-size:11px; letter-spacing:0.15em; text-transform:uppercase; font-weight:600; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:10px; border-radius:8px">Order via WhatsApp</button>
        </div>
      `;
      document.body.appendChild(globalCart);
      
      let cartOverlay = document.createElement('div');
      cartOverlay.id = 'cartOverlay';
      cartOverlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.5); backdrop-filter:blur(4px); z-index:9999; display:none; opacity:0; transition:opacity 0.4s';
      cartOverlay.onclick = ()=> window.closeGlobalCart();
      document.body.appendChild(cartOverlay);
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

  // Global Toaster
  window.showToast = function(msg, type = 'success') {
    let container = document.getElementById('toasterContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toasterContainer';
      container.style.cssText = 'position:fixed; top:20px; right:20px; z-index:100000; display:flex; flex-direction:column; gap:10px; pointer-events:none; max-width:350px';
      document.body.appendChild(container);
    }
    
    const t = document.createElement('div');
    const bg = type === 'error' ? 'var(--color-red, #ff5252)' : 'var(--color-bg-card)';
    const color = type === 'error' ? '#fff' : 'var(--color-text)';
    const border = type === 'error' ? 'var(--color-red, #ff5252)' : 'var(--color-accent)';
    
    t.style.cssText = `background:${bg}; color:${color}; border:1px solid ${border}; padding:14px 20px; border-radius:8px; font-size:12px; font-family:var(--font-body, 'Inter'); font-weight:500; box-shadow:0 10px 30px rgba(0,0,0,0.15); pointer-events:auto; transition:all 0.3s cubic-bezier(0.4,0,0.2,1); opacity:0; transform:translateX(50px); display:flex; align-items:center; gap:12px`;
    
    const icon = type === 'error' ? '❌' : (type === 'info' ? 'ℹ️' : '✨');
    t.innerHTML = `<span style="font-size:16px">${icon}</span> <span>${msg}</span>`;
    
    container.appendChild(t);
    
    // Animate in
    setTimeout(() => {
      t.style.opacity = '1';
      t.style.transform = 'translateX(0)';
    }, 10);
    
    // Animate out
    setTimeout(() => {
      t.style.opacity = '0';
      t.style.transform = 'translateX(50px)';
      setTimeout(() => t.remove(), 300);
    }, 4000); // 4 seconds
  };

  // Override default system alert to use premium toaster globally
  window.alert = function(msg) {
    if (window.showToast) {
      const type = (msg.toLowerCase().includes('error') || msg.toLowerCase().includes('fail') || msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('insufficient')) ? 'error' : 'info';
      window.showToast(msg, type);
    } else {
      console.log('System Alert:', msg);
    }
  };

  // Cart Functions
  window.openGlobalCart = function(){
    const cart = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartOverlay');
    if(cart) cart.style.right = '0';
    if(overlay) {
      overlay.style.display = 'block';
      setTimeout(()=> overlay.style.opacity = '1', 10);
    }
    document.body.style.overflow = 'hidden';
    window.updateGlobalCart();
  };

  window.closeGlobalCart = function(){
    const cart = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartOverlay');
    if(cart) cart.style.right = '-400px';
    if(overlay) {
      overlay.style.opacity = '0';
      setTimeout(()=> overlay.style.display = 'none', 400);
    }
    document.body.style.overflow = '';
  };

  window.updateGlobalCart = function(){
    let cart = JSON.parse(localStorage.getItem('luxe_cart') || '[]');
    
    // Update Badge anywhere it exists
    const count = cart.reduce((a, b) => a + b.qty, 0);
    const cartCounts = document.querySelectorAll('.cart-count, #cartCount');
    cartCounts.forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'grid' : 'none';
    });

    const itemsContainer = document.getElementById('globalCartItems');
    if(!itemsContainer) return;

    const subtotalEl = document.getElementById('globalCartSubtotal');
    const totalEl = document.getElementById('globalCartTotal');
    const total = cart.reduce((a, b) => a + b.price * b.qty, 0);

    if (subtotalEl) subtotalEl.textContent = 'Rs. ' + total.toLocaleString();
    if (totalEl) totalEl.textContent = 'Rs. ' + total.toLocaleString();

    if (cart.length === 0) {
      itemsContainer.innerHTML = '<div style="text-align:center; padding:40px 20px; color:var(--color-text-muted)">Your cart is empty.</div>';
    } else {
      itemsContainer.innerHTML = cart.map(item => `
      <div style="display:flex; gap:16px; border:1px solid var(--color-border); padding:12px; border-radius:8px; position:relative; background:var(--color-bg-alt)">
        <img src="${item.image || '/uploads/perfume-bottle.png'}" style="width:60px; height:80px; object-fit:contain" alt="${item.name}">
        <div style="flex:1">
          <div style="font-weight:600; font-family:var(--font-heading); font-size:16px; color:var(--color-text); margin-bottom:4px">${item.name}</div>
          <div style="font-size:11px; color:var(--color-accent); margin-bottom:4px">${item.size || '100ml'}</div>
          
          <div style="display:flex; align-items:center; justify-content:space-between; margin-top:12px">
            <div style="font-size:13px; color:var(--color-text); font-weight:600">Rs. ${item.price.toLocaleString()}</div>
            <div style="display:flex; align-items:center; background:var(--color-bg-card); border:1px solid var(--color-border); border-radius:4px; overflow:hidden">
              <button onclick="window.updateGlobalCartQty('${item.cartId || item.id}', -1)" style="width:28px; height:24px; border:none; background:none; cursor:pointer; color:var(--color-text); display:grid; place-items:center; font-size:16px; padding:0; margin:0">-</button>
              <span style="font-size:11px; font-weight:700; width:24px; text-align:center; color:var(--color-text)">${item.qty}</span>
              <button onclick="window.updateGlobalCartQty('${item.cartId || item.id}', 1)" style="width:28px; height:24px; border:none; background:none; cursor:pointer; color:var(--color-text); display:grid; place-items:center; font-size:16px; padding:0; margin:0">+</button>
            </div>
          </div>
        </div>
        <button onclick="window.removeFromGlobalCart('${item.cartId || item.id}')" style="position:absolute; top:12px; right:12px; background:none; border:none; color:var(--color-text-muted); cursor:pointer; font-size:16px">✕</button>
      </div>`).join('');
    }
  };

  window.updateGlobalCartQty = function(cartId, change) {
    let cart = JSON.parse(localStorage.getItem('luxe_cart') || '[]');
    const item = cart.find(c => (c.cartId || c.id) == cartId);
    if (item) {
      item.qty += change;
      if (item.qty <= 0) {
        cart = cart.filter(c => (c.cartId || c.id) != cartId);
      }
      localStorage.setItem('luxe_cart', JSON.stringify(cart));
      window.updateGlobalCart();
      if(typeof updateCart === 'function') updateCart(); // sync local pages
    }
  };

  window.removeFromGlobalCart = function(cartId) {
    let cart = JSON.parse(localStorage.getItem('luxe_cart') || '[]');
    cart = cart.filter(c => (c.cartId || c.id) != cartId);
    localStorage.setItem('luxe_cart', JSON.stringify(cart));
    window.updateGlobalCart();
    
    // Attempt to sync with index.html specific function if it exists
    if(typeof updateCart === 'function') updateCart();
  };

  window.orderViaWhatsApp = function() {
    const cart = JSON.parse(localStorage.getItem('luxe_cart') || '[]');
    if (cart.length === 0) return window.showToast ? window.showToast('Cart empty — Add a perfume first', 'error') : alert('Cart empty — Add a perfume first');
    const itemsText = cart.map(i => `${i.name} (${i.size}) x${i.qty} = Rs. ${i.price * i.qty}`).join('%0A');
    const total = cart.reduce((a, b) => a + b.price * b.qty, 0);
    const brand = (window._luxeBranding && window._luxeBranding.fullName) || 'LUXE NOIR';
    const waRaw = (window._luxeContact && window._luxeContact.whatsapp) || '+923001234567';
    const waNum = waRaw.replace(/[^0-9]/g,'');
    const msg = `Hi ${brand}! I want to order:%0A%0A${itemsText}%0A%0A*Total: Rs. ${total}*%0A%0APlease confirm my order.`;
    window.open(`https://wa.me/${waNum}?text=${msg}`, '_blank');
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
    // Redirect to home — NOT reload so admin panel state clears properly
    window.location.href = '/';
  };

  // Fetch and apply global settings (branding, contact) for ALL visitors
  function applyGlobalBrandingFromAPI(data) {
    if (!data) return;
    const b = data.branding || {};
    const c = data.contact || {};

    window._luxeBranding = b;
    window._luxeContact  = c;

    // -- Update nav logo --
    const navLogo = document.getElementById('navLogo') || document.querySelector('nav .logo');
    if (navLogo && !navLogo.querySelector('img') && b.fullName) {
      const parts = b.fullName.split(' ');
      navLogo.innerHTML = `<span>${parts[0]}</span><span>${parts.slice(1).join(' ')}</span>`;
    }

    // -- Update mobile sidebar logo --
    const sidebarLogo = document.getElementById('sidebarLogo');
    if (sidebarLogo && b.fullName) {
      const parts = b.fullName.split(' ');
      sidebarLogo.innerHTML = `${parts[0]}<span>${parts.slice(1).join(' ')}</span>`;
    }

    // -- Update mobile sidebar footer text --
    const sidebarFooter = document.getElementById('sidebarFooterText');
    if (sidebarFooter) {
      const addr = b.footerText || c.address || '';
      if (addr) sidebarFooter.textContent = '📍 ' + addr;
    }

    // -- Update WhatsApp buttons --
    if (c.whatsapp) {
      const waNum = c.whatsapp.replace(/[^0-9]/g,'');
      document.querySelectorAll('[id*="WaBtn"], [onclick*="wa.me"]').forEach(btn => {
        btn.onclick = () => window.open(`https://wa.me/${waNum}`, '_blank');
      });
    }

    // -- Update welcome dropdown brand name --
    document.querySelectorAll('[data-brand-name]').forEach(el => {
      if (b.fullName) el.textContent = b.fullName;
    });

    // -- Update page title if it has old brand --
    if (b.fullName && document.title.match(/LUXE NOIR/i)) {
      document.title = document.title.replace(/LUXE NOIR/gi, b.fullName);
    }

    console.log('✅ Branding applied globally:', b.fullName || 'default');
  }

  // Load settings right away — no auth needed
  fetch('/api/public-settings').then(r=>r.json()).then(data=>{
    if (!data.success) return;
    applyGlobalBrandingFromAPI(data);
    // Rebuild nav with brand after fetch
    const nav = document.querySelector('nav#mainNavbar');
    if (nav) { nav.dataset.unified = 'false'; createUnifiedNavbar(); }
  }).catch(()=>{});

  // Also re-apply when theme.js fires luxeSettingsLoaded
  window.addEventListener('luxeSettingsLoaded', e => {
    applyGlobalBrandingFromAPI(e.detail);
  });

  // Init
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', () => { createUnifiedNavbar(); window.updateGlobalCart(); });
  } else {
    createUnifiedNavbar();
    window.updateGlobalCart();
  }

  // Re-apply on theme change (rebuild nav colors)
  window.addEventListener('themeChanged', ()=>{
    const nav = document.querySelector('nav#mainNavbar');
    if(nav) nav.dataset.unified = 'false';
  });
})();

// ==========================================
// LIVE EDIT SYSTEM (Admin / Super Admin)
// ==========================================
(function() {
  const user = JSON.parse(localStorage.getItem('luxe_user') || '{}');
  const role = localStorage.getItem('luxe_role') || user.role || 'user';
  let isEditMode = false;
  let contentCache = {};

  async function loadContent() {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      if(data.success && data.settings && data.settings.content) {
        contentCache = data.settings.content;
        applyContent();
      }
    } catch(e) { console.error('Failed to load content', e); }
  }

  function getEditableElements() {
    // Only target semantic text and images, ignoring nav/footer/product cards
    const els = document.querySelectorAll('h1, h2, h3, h4, p, img');
    return Array.from(els).filter(el => {
      return !el.closest('nav') && 
             !el.closest('footer') && 
             !el.closest('#productGrid') && 
             !el.closest('.product-card') &&
             !el.closest('#cartDrawer');
    });
  }

  function applyContent() {
    const path = (window.location.pathname === '/' ? '/index' : window.location.pathname).replace('.html', '');
    getEditableElements().forEach((el, index) => {
      const key = `${path}_${el.tagName}_${index}`;
      el.dataset.liveId = key;
      if (contentCache[key]) {
        if (el.tagName === 'IMG') el.src = contentCache[key];
        else el.innerHTML = contentCache[key];
      }
    });
  }

  async function saveContent(key, value) {
    try {
      const token = localStorage.getItem('luxe_token');
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ key, value })
      });
      const data = await res.json();
      if(data.success) window.showToast('success', 'Content saved successfully');
      else window.showToast('error', data.message || 'Failed to save');
    } catch(e) { window.showToast('error', 'Error saving content'); }
  }

  function toggleLiveEdit() {
    isEditMode = !isEditMode;
    const btn = document.getElementById('liveEditFab');
    if(btn) btn.innerHTML = isEditMode ? '💾 Save Mode ON' : '✏️ Live Edit';
    if(btn) btn.style.background = isEditMode ? 'var(--color-green, #2ecc71)' : 'var(--color-text)';

    getEditableElements().forEach(el => {
      if(isEditMode) {
        if(el.tagName === 'IMG') {
          el.style.outline = '2px dashed var(--color-accent)';
          el.style.cursor = 'pointer';
          el.dataset.oldClick = el.onclick;
          el.onclick = (e) => {
            e.preventDefault();
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            input.onchange = async (e) => {
              const file = e.target.files[0];
              if(!file) return;
              const token = localStorage.getItem('luxe_token');
              const formData = new FormData();
              formData.append('image', file);
              
              window.showToast('info', 'Uploading image...');
              try {
                const res = await fetch('/api/admin/upload', {
                  method: 'POST',
                  headers: { 'Authorization': `Bearer ${token}` },
                  body: formData
                });
                const data = await res.json();
                if(data.success && data.url) {
                  el.src = data.url;
                  saveContent(el.dataset.liveId, data.url);
                } else {
                  window.showToast('error', data.message || 'Upload failed');
                }
              } catch(err) {
                window.showToast('error', 'Error uploading image');
              }
            };
            input.click();
          };
        } else {
          el.contentEditable = "true";
          el.style.outline = '2px dashed var(--color-accent)';
          el.style.padding = '2px';
          el.dataset.oldHtml = el.innerHTML;
          el.onblur = () => {
            if(el.innerHTML !== el.dataset.oldHtml) {
              saveContent(el.dataset.liveId, el.innerHTML);
              el.dataset.oldHtml = el.innerHTML;
            }
          };
        }
      } else {
        if(el.tagName === 'IMG') {
          el.style.outline = 'none';
          el.style.cursor = '';
          el.onclick = el.dataset.oldClick;
        } else {
          el.contentEditable = "false";
          el.style.outline = 'none';
          el.style.padding = '';
          el.onblur = null;
        }
      }
    });
  }

  // Init
  if(role === 'admin' || role === 'super_admin') {
    window.addEventListener('DOMContentLoaded', () => {
      const fab = document.createElement('button');
      fab.id = 'liveEditFab';
      fab.innerHTML = '✏️ Live Edit';
      fab.style.cssText = 'position:fixed; bottom:20px; right:20px; padding:12px 20px; border-radius:30px; background:var(--color-text); color:var(--color-bg-card); font-weight:700; border:none; cursor:pointer; z-index:99999; box-shadow:0 4px 15px rgba(0,0,0,0.3); transition:all 0.3s ease;';
      fab.onclick = toggleLiveEdit;
      document.body.appendChild(fab);
    });
  }

  // Load content early
  loadContent();
})();
