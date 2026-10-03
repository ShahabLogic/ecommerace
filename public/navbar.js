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
      const raw = localStorage.getItem('luxe_cart') || localStorage.getItem('cart') || '[]';
      const c = window.safeJSONParse ? window.safeJSONParse(raw, []) : JSON.parse(raw);
      if(Array.isArray(c)) return c.reduce((s,i)=>s+(i.qty||i.quantity||1),0);
    }catch(e){ console.warn('getCartCount failed', e.message); }
    try{ return parseInt(localStorage.getItem('cartCount')||'0')||0; }catch(e){ return 0; }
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
        <button class="icon-btn" id="searchBtn" onclick="window.LUXE_NAV.openSearch()" title="Search products" aria-label="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4 4"></path></svg></button>
        <button class="icon-btn" id="cartBtn" onclick="window.LUXE_NAV.openCart()" title="Cart" aria-label="Cart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z"></path><path d="M9 9V6a3 3 0 0 1 6 0v3"></path></svg><span class="cart-count" id="cartCount" style="${cartCount>0?'':'display:none'}">${cartCount}</span></button>
        <div style="position:relative">
          <button class="icon-btn" id="profileIcon" onclick="window.LUXE_NAV.toggleProfile()" title="Profile or login" aria-label="Profile or login"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"></circle><path d="M5 20a7 7 0 0 1 14 0"></path></svg></button>
          <span id="notifBadge" style="display:none; position:absolute; top:-4px; right:-4px; background:var(--color-red,#8B1A1A); color:white; font-size:9px; width:16px; height:16px; border-radius:50%; display:grid; place-items:center; border:2px solid var(--color-bg-card,#FFF); z-index:101">0</span>
        </div>
        <button class="hamburger" id="hamburger" onclick="window.LUXE_NAV.toggle()" aria-label="Menu"><span></span><span></span><span></span></button>
      </div>
    `;
  }

  function buildSidebarHTML(branding){
    const fullName = branding?.fullName || 'LUXE NOIR';
    const contact = window.getStoreContact ? window.getStoreContact() : {};
    const storeLocation = [contact.city,contact.country].filter(Boolean).join(', ') || 'Lahore, Pakistan';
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
        <p>📍 ${storeLocation} — ${fullName} luxury perfumes handcrafted with French oils. 45-day maceration. COD all Pakistan.</p>
        <div style="display:flex; gap:8px; margin-top:12px">
          <button onclick="location.href='/shop'" style="flex:1; padding:12px; background:var(--color-text,#2B2B2B); color:var(--color-bg-card,#FFF); border:none; border-radius:8px; font-size:11px; letter-spacing:0.1em; text-transform:uppercase; font-weight:600; cursor:pointer">Shop Now</button>
          <button onclick="window.openStoreWhatsApp?window.openStoreWhatsApp():window.open('https://wa.me/'+(window.__LUXE_CONTACT__?.whatsapp||window.__LUXE_CONTACT__?.phone||'').replace(/\\D/g,''),'_blank')" style="flex:1; padding:12px; background:#25D366; color:white; border:none; border-radius:8px; font-size:11px; font-weight:600; cursor:pointer">WhatsApp</button>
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
      try{ if(document.body) document.body.appendChild(sidebar); else document.addEventListener('DOMContentLoaded', ()=>{ try{ document.body.appendChild(sidebar); }catch(e){} }); }catch(e){}
    }
    sidebar.innerHTML = buildSidebarHTML(branding);

    let overlay = document.getElementById('mobileSidebarOverlay');
    if(!overlay){
      overlay=document.createElement('div');
      overlay.id='mobileSidebarOverlay';
      overlay.onclick=()=>window.LUXE_NAV.close();
      try{ if(document.body) document.body.appendChild(overlay); else document.addEventListener('DOMContentLoaded', ()=>{ try{ document.body.appendChild(overlay); }catch(e){} }); }catch(e){}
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
    // FIXED: Cart sidebar not working — now opens cart drawer, not just redirect
    openCart: function(){
      // Try to use existing cartDrawer from index.html
      let drawer=document.getElementById('cartDrawer');
      if(drawer){
        drawer.classList.add('open');
        document.body.style.overflow='hidden';
        // Trigger update if function exists
        if(window.updateCartUI) window.updateCartUI();
        if(window.loadCart) window.loadCart();
        console.log('✅ Cart drawer opened');
        return;
      }
      // Universal cart drawer fallback for pages without it (shop, product, etc)
      let universalDrawer=document.getElementById('universalCartDrawer');
      if(!universalDrawer){
        universalDrawer=document.createElement('div');
        universalDrawer.id='universalCartDrawer';
        universalDrawer.style.cssText='position:fixed; top:0; right:-100%; width:420px; max-width:90vw; height:100vh; background:var(--color-bg-card,#FFF); z-index:9999; transition:right 0.4s cubic-bezier(0.4,0,0.2,1); box-shadow:-20px 0 60px rgba(0,0,0,0.12); display:flex; flex-direction:column; border-left:1.5px solid var(--color-border,#E5DCCB)';
        universalDrawer.innerHTML=`
          <div style="padding:20px; border-bottom:1.5px solid var(--color-border); display:flex; justify-content:space-between; align-items:center; background:var(--color-bg,#FAF6F0)">
            <h3 style="font-family:'Playfair Display'; margin:0">Your Cart — <span id="universalCartCount">0</span> items</h3>
            <button onclick="window.LUXE_NAV.closeCart()" style="width:32px; height:32px; border-radius:50%; border:1px solid var(--color-border); background:var(--color-bg-card); cursor:pointer">✕</button>
          </div>
          <div id="universalCartItems" style="flex:1; overflow-y:auto; padding:20px"></div>
          <div style="padding:20px; border-top:1.5px solid var(--color-border); background:var(--color-bg)">
            <div style="display:flex; justify-content:space-between; margin-bottom:16px"><span>Subtotal</span><strong id="universalCartSubtotal">Rs. 0</strong></div>
            <button onclick="location.href='/checkout'" style="width:100%; padding:14px; background:var(--color-text,#2B2B2B); color:var(--color-bg-card,#FFF); border:none; border-radius:8px; font-weight:700; cursor:pointer; margin-bottom:10px">Checkout →</button>
            <button onclick="window.LUXE_NAV.closeCart()" style="width:100%; padding:12px; background:transparent; border:1.5px solid var(--color-border); border-radius:8px; cursor:pointer">Continue Shopping</button>
          </div>
        `;
        try{ if(document.body) document.body.appendChild(universalDrawer); else document.addEventListener('DOMContentLoaded', ()=>{ try{ document.body.appendChild(universalDrawer); }catch(e){} }); }catch(e){}
        let overlay=document.getElementById('universalCartOverlay');
        if(!overlay){
          overlay=document.createElement('div');
          overlay.id='universalCartOverlay';
          overlay.style.cssText='position:fixed; inset:0; background:rgba(0,0,0,0.4); backdrop-filter:blur(4px); z-index:9998; display:none';
          overlay.onclick=()=>window.LUXE_NAV.closeCart();
          try{ if(document.body) document.body.appendChild(overlay); }catch(e){}
        }
      }
      // Render cart items
      try{
        const cartRaw=localStorage.getItem('luxe_cart')||'[]';
        const cart=window.safeJSONParse ? window.safeJSONParse(cartRaw, []) : JSON.parse(cartRaw);
        const count=cart.reduce((a,b)=>a+(b.qty||1),0);
        const total=cart.reduce((a,b)=>a+(b.price||0)*(b.qty||1),0);
        document.getElementById('universalCartCount').textContent=count;
        document.getElementById('universalCartSubtotal').textContent='Rs. '+total.toLocaleString();
        const itemsEl=document.getElementById('universalCartItems');
        if(cart.length===0){
          itemsEl.innerHTML='<p style="text-align:center; color:var(--color-text-muted); margin-top:60px">Your bottle awaits...<br><span style="font-size:11px">Add a scent to begin</span><br><br><button onclick="location.href=\'/shop\'" style="padding:10px 20px; background:var(--color-text); color:var(--color-bg-card); border:none; border-radius:20px; cursor:pointer">Shop Now →</button></p>';
        } else {
          itemsEl.innerHTML=cart.map(item=>`
            <div style="display:flex; gap:12px; padding:14px 0; border-bottom:1px solid var(--color-border)">
              <img src="${item.image||'/assets/bottle-black.png'}" style="width:60px; height:60px; object-fit:contain; background:var(--color-bg-alt); border-radius:8px" onerror="this.src='/assets/bottle-black.png'">
              <div style="flex:1">
                <div style="font-size:13px; font-weight:600">${item.name||'Perfume'}</div>
                <div style="font-size:11px; color:var(--color-text-muted)">${item.selectedSize||item.size||'50ml'} • Qty: ${item.qty||1}</div>
                <div style="font-weight:700; color:var(--color-accent); margin-top:4px">Rs. ${((item.price||0)*(item.qty||1)).toLocaleString()}</div>
              </div>
              <button onclick="window.LUXE_NAV.removeFromCart('${item.id||item.cartId}')" style="width:28px; height:28px; border-radius:50%; border:1px solid var(--color-border); background:transparent; cursor:pointer">✕</button>
            </div>
          `).join('');
        }
      }catch(e){ console.error('Cart render failed',e); }
      universalDrawer.style.right='0';
      document.getElementById('universalCartOverlay').style.display='block';
      document.body.style.overflow='hidden';
      console.log('✅ Universal cart drawer opened');
    },
    closeCart: function(){
      let drawer=document.getElementById('cartDrawer');
      if(drawer) drawer.classList.remove('open');
      let uni=document.getElementById('universalCartDrawer');
      if(uni) uni.style.right='-100%';
      let overlay=document.getElementById('universalCartOverlay');
      if(overlay) overlay.style.display='none';
      document.body.style.overflow='';
    },
    removeFromCart: function(id){
      try{
        let cartRaw=localStorage.getItem('luxe_cart')||'[]';
        let cart=window.safeJSONParse ? window.safeJSONParse(cartRaw, []) : JSON.parse(cartRaw);
        cart=cart.filter(c=>String(c.id)!==String(id) && String(c.cartId)!==String(id));
        localStorage.setItem('luxe_cart', JSON.stringify(cart));
        updateCartCount();
        this.openCart(); // re-render
        if(window.updateCartUI) window.updateCartUI();
      }catch(e){ console.error('Remove from cart failed',e); }
    },
    // FIXED: User profile dropdown not working — now toggles dropdown with proper content
    toggleProfile: function(){
      // Try existing profileDropdown from index.html
      let dropdown=document.getElementById('profileDropdown');
      if(dropdown){
        const isVisible=dropdown.style.display==='block';
        if(isVisible){
          dropdown.style.display='none';
          return;
        }
        // If index.html has handleProfileClick function, call it to populate
        if(window.handleProfileClick && typeof window.handleProfileClick==='function'){
          try{ window.handleProfileClick(); return; }catch(e){}
        }
        // Fallback populate ourselves
        const token=localStorage.getItem('luxe_token')||localStorage.getItem('luxe_user_token');
        if(!token){
          dropdown.style.display='block';
          const content=document.getElementById('profileDropdownContent');
          if(content) content.innerHTML=`
            <div style="text-align:center; padding:12px">
              <div style="font-size:14px; font-weight:700; margin-bottom:8px; color:var(--color-text)">Welcome to LUXE NOIR</div>
              <div style="font-size:11px; color:var(--color-text-muted); margin-bottom:12px">Login to view orders, wallet, returns</div>
              <button onclick="location.href='/login'" style="width:100%; padding:12px; background:var(--color-text); color:var(--color-bg-card); border:none; border-radius:8px; font-weight:600; cursor:pointer; margin-bottom:8px">Login</button>
              <button onclick="location.href='/register'" style="width:100%; padding:12px; background:var(--color-bg-card); border:1.5px solid var(--color-border); color:var(--color-text); border-radius:8px; cursor:pointer">Register as Buyer</button>
            </div>`;
          return;
        }
        // Logged in — show profile menu
        dropdown.style.display='block';
        try{
          const user=JSON.parse(localStorage.getItem('luxe_user')||'{}');
          const role=localStorage.getItem('luxe_role')||user.role||'user';
          const content=document.getElementById('profileDropdownContent');
          if(content) content.innerHTML=`
            <div style="padding:8px">
              <div style="display:flex; align-items:center; gap:10px; margin-bottom:14px">
                <div style="width:40px; height:40px; border-radius:50%; background:var(--color-text); display:grid; place-items:center; color:var(--color-bg-card); font-weight:700">${(user.name||'U').charAt(0)}</div>
                <div><div style="font-size:14px; font-weight:600">${user.name||'User'}</div><div style="font-size:11px; color:var(--color-accent)">${role.toUpperCase()}</div></div>
              </div>
              <div style="display:grid; gap:6px">
                <button onclick="location.href='/profile'" style="padding:12px; background:var(--color-bg); border:1.5px solid var(--color-border); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">👤 My Profile & Orders</button>
                <button onclick="location.href='/profile#wallet'" style="padding:12px; background:var(--color-bg-card); border:1.5px solid var(--color-border); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">💳 Wallet</button>
                <button onclick="location.href='/profile#orders'" style="padding:12px; background:var(--color-bg-card); border:1.5px solid var(--color-border); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">📦 Orders</button>
                ${role==='admin'||role==='super_admin'?`<button onclick="location.href='/admin'" style="padding:12px; background:var(--color-text); color:var(--color-bg-card); border:none; border-radius:8px; text-align:left; cursor:pointer; font-size:12px">🛠️ Admin Dashboard</button>`:''}
                <button onclick="window.LUXE_NAV.logout()" style="padding:12px; background:var(--color-bg-card); border:1.5px solid var(--color-border); color:var(--color-text-muted); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">🚪 Logout</button>
              </div>
            </div>`;
        }catch(e){ console.error('Profile dropdown failed',e); }
        return;
      }
      // Universal profile dropdown fallback
      let universalDropdown=document.getElementById('universalProfileDropdown');
      if(!universalDropdown){
        universalDropdown=document.createElement('div');
        universalDropdown.id='universalProfileDropdown';
        universalDropdown.style.cssText='position:fixed; top:70px; right:20px; background:var(--color-bg-card,#FFF); border:1.5px solid var(--color-border,#E5DCCB); border-radius:16px; padding:16px; width:300px; z-index:9999; box-shadow:0 20px 60px rgba(0,0,0,0.12); display:none';
        try{ if(document.body) document.body.appendChild(universalDropdown); }catch(e){}
        // Close on outside click
        document.addEventListener('click', (e)=>{
          const dd=document.getElementById('universalProfileDropdown');
          const icon=document.getElementById('profileIcon');
          if(dd && dd.style.display==='block' && !dd.contains(e.target) && !icon.contains(e.target)){
            dd.style.display='none';
          }
        });
      }
      const isVisible=universalDropdown.style.display==='block';
      if(isVisible){
        universalDropdown.style.display='none';
        return;
      }
      const token=localStorage.getItem('luxe_token')||localStorage.getItem('luxe_user_token');
      if(!token){
        universalDropdown.innerHTML=`
          <div style="text-align:center; padding:12px">
            <div style="font-size:14px; font-weight:700; margin-bottom:8px">Welcome to LUXE NOIR</div>
            <div style="font-size:11px; color:var(--color-text-muted); margin-bottom:12px">Login to view orders, wallet, returns</div>
            <button onclick="location.href='/login'" style="width:100%; padding:12px; background:var(--color-text,#2B2B2B); color:var(--color-bg-card,#FFF); border:none; border-radius:8px; font-weight:600; cursor:pointer; margin-bottom:8px">Login</button>
            <button onclick="location.href='/register'" style="width:100%; padding:12px; background:var(--color-bg-card,#FFF); border:1.5px solid var(--color-border); color:var(--color-text); border-radius:8px; cursor:pointer">Register</button>
          </div>`;
      } else {
        try{
          const user=JSON.parse(localStorage.getItem('luxe_user')||'{}');
          const role=localStorage.getItem('luxe_role')||user.role||'user';
          universalDropdown.innerHTML=`
            <div style="padding:8px">
              <div style="display:flex; align-items:center; gap:10px; margin-bottom:14px">
                <div style="width:40px; height:40px; border-radius:50%; background:var(--color-text,#2B2B2B); display:grid; place-items:center; color:var(--color-bg-card,#FFF); font-weight:700">${(user.name||'U').charAt(0)}</div>
                <div><div style="font-size:14px; font-weight:600">${user.name||'User'}</div><div style="font-size:11px; color:var(--color-accent)">${role.toUpperCase()}</div></div>
              </div>
              <div style="display:grid; gap:6px">
                <button onclick="location.href='/profile'" style="padding:12px; background:var(--color-bg,#FAF6F0); border:1.5px solid var(--color-border); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">👤 My Profile & Orders</button>
                <button onclick="location.href='/profile#wallet'" style="padding:12px; background:var(--color-bg-card,#FFF); border:1.5px solid var(--color-border); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">💳 Wallet</button>
                <button onclick="location.href='/profile#orders'" style="padding:12px; background:var(--color-bg-card,#FFF); border:1.5px solid var(--color-border); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">📦 Orders</button>
                ${role==='admin'||role==='super_admin'?`<button onclick="location.href='/admin'" style="padding:12px; background:var(--color-text,#2B2B2B); color:var(--color-bg-card,#FFF); border:none; border-radius:8px; text-align:left; cursor:pointer; font-size:12px">🛠️ Admin Dashboard</button>`:''}
                <button onclick="window.LUXE_NAV.logout()" style="padding:12px; background:var(--color-bg-card,#FFF); border:1.5px solid var(--color-border); color:var(--color-text-muted); border-radius:8px; text-align:left; cursor:pointer; font-size:12px">🚪 Logout</button>
              </div>
            </div>`;
        }catch(e){ universalDropdown.innerHTML='<div style="padding:12px"><button onclick="location.href=\'/login\'" style="width:100%; padding:12px; background:var(--color-text); color:var(--color-bg-card); border:none; border-radius:8px; cursor:pointer">Login</button></div>'; }
      }
      universalDropdown.style.display='block';
      console.log('✅ Profile dropdown toggled');
    },
    // FIXED: Search not working — now opens search overlay with product search
    openSearch: function(){
      let searchOverlay=document.getElementById('universalSearchOverlay');
      if(!searchOverlay){
        searchOverlay=document.createElement('div');
        searchOverlay.id='universalSearchOverlay';
        searchOverlay.style.cssText='position:fixed; inset:0; background:rgba(250,246,240,0.96); backdrop-filter:blur(12px); z-index:10000; display:none; flex-direction:column; padding:20px; overflow-y:auto';
        searchOverlay.innerHTML=`
          <div style="max-width:800px; width:100%; margin:0 auto; padding-top:80px">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px">
              <h2 style="font-family:'Playfair Display'; font-size:28px; margin:0">Search Perfumes</h2>
              <button onclick="window.LUXE_NAV.closeSearch()" style="width:40px; height:40px; border-radius:50%; border:1.5px solid var(--color-border); background:var(--color-bg-card); cursor:pointer; font-size:18px">✕</button>
            </div>
            <div style="position:relative; margin-bottom:24px">
              <input id="universalSearchInput" type="text" placeholder="Search by name, brand, notes... e.g. Oud, Rose, Noir Eclipse" style="width:100%; padding:18px 50px 18px 20px; border:2px solid var(--color-border); border-radius:12px; font-size:16px; outline:none; background:var(--color-bg-card)" autofocus>
              <span style="position:absolute; right:20px; top:50%; transform:translateY(-50%); font-size:20px">⌕</span>
            </div>
            <div id="universalSearchResults" style="display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:16px"></div>
            <div id="universalSearchEmpty" style="text-align:center; padding:40px; color:var(--color-text-muted); display:none">
              <div style="font-size:48px; margin-bottom:16px">🔍</div>
              <div>No perfumes found — try Oud, Rose, Vanilla, Fresh</div>
              <button onclick="location.href='/shop'" style="margin-top:16px; padding:10px 20px; background:var(--color-text); color:var(--color-bg-card); border:none; border-radius:20px; cursor:pointer">Browse All →</button>
            </div>
          </div>
        `;
        try{ if(document.body) document.body.appendChild(searchOverlay); }catch(e){}
        // Search input handler
        searchOverlay.querySelector('#universalSearchInput').addEventListener('input', (e)=>{
          window.LUXE_NAV.doSearch(e.target.value);
        });
        // Close on Esc
        document.addEventListener('keydown', (e)=>{
          if(e.key==='Escape'){
            const overlay=document.getElementById('universalSearchOverlay');
            if(overlay && overlay.style.display!=='none') window.LUXE_NAV.closeSearch();
          }
        });
      }
      searchOverlay.style.display='flex';
      document.body.style.overflow='hidden';
      setTimeout(()=>{ const inp=document.getElementById('universalSearchInput'); if(inp) inp.focus(); },100);
      // Load all products initially
      this.doSearch('');
      console.log('✅ Search overlay opened');
    },
    closeSearch: function(){
      let overlay=document.getElementById('universalSearchOverlay');
      if(overlay) overlay.style.display='none';
      document.body.style.overflow='';
    },
    doSearch: async function(query){
      const resultsEl=document.getElementById('universalSearchResults');
      const emptyEl=document.getElementById('universalSearchEmpty');
      if(!resultsEl) return;
      const q=query.trim().toLowerCase();
      try{
        // Try to get from global allProducts if exists (index.html)
        let products=window.allProducts||[];
        if(products.length===0){
          const res=await fetch('/api/products',{cache:'no-store'});
          if(!res.ok) throw new Error('Products API failed');
          const data=await res.json();
          products=data.products||[];
          window.allProducts=products;
        }
        let filtered=products;
        if(q){
          filtered=products.filter(p=>{
            const searchable=`${p.name||''} ${p.brand||''} ${(p.topNotes||[]).join(' ')} ${(p.heartNotes||[]).join(' ')} ${(p.baseNotes||[]).join(' ')} ${p.concentration||''} ${p.gender||''}`.toLowerCase();
            return searchable.includes(q);
          });
        }
        if(filtered.length===0){
          resultsEl.innerHTML='';
          if(emptyEl) emptyEl.style.display='block';
        } else {
          if(emptyEl) emptyEl.style.display='none';
          resultsEl.innerHTML=filtered.slice(0,12).map(p=>`
            <div onclick="location.href='/product?id=${p.id}'" style="background:var(--color-bg-card); border:1.5px solid var(--color-border); border-radius:12px; padding:16px; cursor:pointer; transition:all 0.3s" onmouseover="this.style.borderColor='var(--color-accent)'; this.style.transform='translateY(-4px)'" onmouseout="this.style.borderColor='var(--color-border)'; this.style.transform='none'">
              <img src="${p.image||'/assets/bottle-black.png'}" alt="${p.name}" style="width:100%; height:140px; object-fit:contain; background:radial-gradient(circle at 50% 50%, var(--color-bg-alt), transparent 70%); border-radius:8px; margin-bottom:12px" onerror="this.src='/assets/bottle-black.png'">
              <div style="font-size:13px; font-weight:600; color:var(--color-text)">${p.name}</div>
              <div style="font-size:11px; color:var(--color-text-muted); margin-top:4px">${p.brand||'LUXE NOIR'} • ${p.concentration||'Eau de Parfum'}</div>
              <div style="font-size:12px; font-weight:700; color:var(--color-accent); margin-top:6px">Rs. ${(p.price||0).toLocaleString()}</div>
              <div style="display:flex; gap:6px; margin-top:10px">
                <button onclick="event.stopPropagation(); window.LUXE_NAV.quickAddToCart(${p.id})" style="flex:1; padding:8px; background:var(--color-text); color:var(--color-bg-card); border:none; border-radius:20px; font-size:10px; cursor:pointer">+ Cart</button>
                <button onclick="event.stopPropagation(); location.href='/product?id=${p.id}'" style="flex:1; padding:8px; background:transparent; border:1px solid var(--color-border); border-radius:20px; font-size:10px; cursor:pointer">View →</button>
              </div>
            </div>
          `).join('');
        }
      }catch(e){
        console.error('Search failed',e);
        resultsEl.innerHTML=`<div style="grid-column:1/-1; padding:20px; text-align:center; color:var(--color-red)">⚠️ Search failed: ${e.message}<br><button onclick="location.href='/shop'" style="margin-top:12px; padding:8px 16px; background:var(--color-text); color:var(--color-bg-card); border:none; border-radius:20px; cursor:pointer">Browse Shop →</button></div>`;
      }
    },
    quickAddToCart: function(id){
      fetch('/api/products/'+id).then(r=>r.json()).then(d=>{
        const p=d.product;
        if(!p) throw new Error('Product not found');
        let cart=JSON.parse(localStorage.getItem('luxe_cart')||'[]');
        const existing=cart.find(c=>String(c.id)===String(id));
        if(existing) existing.qty=(existing.qty||1)+1;
        else cart.push({...p, qty:1, selectedSize:'50ml'});
        localStorage.setItem('luxe_cart', JSON.stringify(cart));
        updateCartCount();
        if(window.updateCartUI) window.updateCartUI();
        alert(`Added ${p.name} to cart! 👜`);
      }).catch(e=>{ console.error('Quick add failed',e); alert('Failed to add to cart: '+e.message); });
    },
    handleProfile: function(){
      // Legacy - now calls toggleProfile
      this.toggleProfile();
    },
    logout: function(){
      localStorage.removeItem('luxe_token');
      localStorage.removeItem('luxe_user_token');
      localStorage.removeItem('luxe_role');
      localStorage.removeItem('luxe_user');
      localStorage.removeItem('token');
      localStorage.removeItem('luxe_cart');
      localStorage.removeItem('cartCount');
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
    window.addEventListener('luxeContactUpdated',event=>{
      const contact=event.detail||window.getStoreContact?.()||{};
      const location=[contact.city,contact.country].filter(Boolean).join(', ')||contact.address||'';
      const footerText=document.querySelector('#mobileSidebar .mobile-sidebar-footer p');
      if(footerText) footerText.textContent=`📍 ${location} — ${(window.__LUXE_BRANDING__?.fullName||'LUXE NOIR')} luxury perfumes handcrafted with French oils. 45-day maceration. COD all Pakistan.`;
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
