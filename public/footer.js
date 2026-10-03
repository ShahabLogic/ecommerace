// LUXE NOIR — SINGLE UNIFIED FOOTER v6 — One component for all pages, theme aware, universal data from /api/settings
(function(){
  const path = window.location.pathname;
  // FIXED: Check body exists before dataset - was throwing when in <head>
  const noFooter = document.body && document.body.dataset && document.body.dataset.noUnifiedFooter === 'true';
  if(path.startsWith('/admin') || path.includes('barcodes') || noFooter){
    return;
  }

  function ensureCSS(){
    if(!document.querySelector('link[href*="components.css"]')){
      const l=document.createElement('link'); l.rel='stylesheet'; l.href='/components.css?v=5-single';
      document.head.appendChild(l);
    }
  }

  function buildFooterHTML(settings){
    const branding = settings?.branding || window.__LUXE_BRANDING__ || {brandName:'LUXE', brandAccent:'NOIR', fullName:'LUXE NOIR', tagline:'Scent of Eternity'};
    const contact = settings?.contact || {address:'DHA Phase 6, Lahore, Pakistan', phone:'+92 300 1234567', email:'hello@luxenoir.pk', instagram:'https://instagram.com/luxenoir.pk', city:'Lahore', country:'Pakistan', workingHours:'Mon-Sat 10AM-8PM'};
    const social = settings?.socialMedia || settings?.social || {instagram:'https://instagram.com/luxenoir.pk', facebook:'https://facebook.com/luxenoir.pk', tiktok:'https://tiktok.com/@luxenoir.pk', youtube:'', whatsappChannel:'', linkedin:'', twitter:''};

    const fullName = branding.fullName || `${branding.brandName||'LUXE'} ${branding.brandAccent||'NOIR'}`;
    const brandName = branding.brandName||'LUXE';
    const brandAccent = branding.brandAccent||'NOIR';
    const tagline = branding.tagline||'Scent of Eternity';
    const about = branding.aboutCompany||'Luxury perfumes handcrafted in Pakistan. Parfum concentration 25%, 45-day French oak maceration, 12-18H longevity.';
    const addr = contact.address||'DHA Phase 6, Lahore, Pakistan';
    const cityCountry = [contact.city, contact.country].filter(Boolean).join(', ') || '';
    const phone = contact.phone||contact.mobile||'+92 300 1234567';
    const email = contact.email||contact.supportEmail||'hello@luxenoir.pk';
    const insta = social.instagram||contact.instagram||'#';
    const fb = social.facebook||'#';
    const tiktok = social.tiktok||'#';
    const yt = social.youtube||'';
    const whatsapp = contact.whatsapp||phone;
    const cleanPhone = (whatsapp||'').replace(/[^0-9]/g,'');
    const mapUrl = contact.googleMapUrl||`https://maps.google.com/?q=${encodeURIComponent(addr)}`;

    return `
      <div class="footer-grid">
        <div>
          <div class="footer-logo" title="${fullName}">${brandName}<span>${brandAccent}</span></div>
          <p class="footer-desc">
            ${about}<br><br>
            <strong style="color:var(--color-text)">${addr}</strong>${cityCountry?`<br>${cityCountry}`:''}<br>
            ${contact.workingHours?`🕒 ${contact.workingHours}<br>`:''}
            COD available 500+ cities via Leopards & TCS. Free shipping above Rs. 5000.<br>
            <span style="font-size:11px; color:var(--color-accent)">${tagline}</span>
          </p>
          <div style="display:flex; gap:10px; margin-top:16px; flex-wrap:wrap">
            ${insta && insta!=='#' ? `<a href="${insta}" target="_blank" title="Instagram" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border); display:grid; place-items:center; text-decoration:none; color:var(--color-text); font-size:14px; background:var(--color-bg-card)">📸</a>` : ''}
            ${fb && fb!=='#' ? `<a href="${fb}" target="_blank" title="Facebook" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border); display:grid; place-items:center; text-decoration:none; color:var(--color-text); font-size:14px; background:var(--color-bg-card)">📘</a>` : ''}
            ${tiktok && tiktok!=='#' ? `<a href="${tiktok}" target="_blank" title="TikTok" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border); display:grid; place-items:center; text-decoration:none; color:var(--color-text); font-size:14px; background:var(--color-bg-card)">🎵</a>` : ''}
            ${yt ? `<a href="${yt}" target="_blank" title="YouTube" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border); display:grid; place-items:center; text-decoration:none; color:var(--color-text); font-size:14px; background:var(--color-bg-card)">▶️</a>` : ''}
            <a href="https://wa.me/${cleanPhone}" target="_blank" title="WhatsApp ${whatsapp}" style="width:36px; height:36px; border-radius:50%; background:#25D366; display:grid; place-items:center; text-decoration:none; color:white; font-size:14px">💬</a>
            ${mapUrl ? `<a href="${mapUrl}" target="_blank" title="View on Map" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border); display:grid; place-items:center; text-decoration:none; color:var(--color-text); font-size:14px; background:var(--color-bg-card)">📍</a>` : ''}
          </div>
        </div>
        <div>
          <div class="footer-title">Shop</div>
          <ul class="footer-links">
            <li><a href="/shop">All Perfumes — 6 Scents</a></li>
            <li><a href="/collection">Collections — For Him/Her/Unisex</a></li>
            <li><a href="/offers">Offers & Vouchers</a></li>
            <li><a href="/quiz">Scent Quiz — Find Signature</a></li>
            <li><a href="/shop?filter=bestseller">Best Sellers</a></li>
            <li><a href="/shop?filter=new">New Arrivals</a></li>
          </ul>
        </div>
        <div>
          <div class="footer-title">Learn</div>
          <ul class="footer-links">
            <li><a href="/story">Our Craft — 45-Day Maceration</a></li>
            <li><a href="/journal">Journal — Perfume Guides</a></li>
            <li><a href="/about">About ${fullName}</a></li>
            <li><a href="/contact">Contact & Store Info</a></li>
            <li><a href="/quiz">How to Choose Perfume</a></li>
            <li><a href="${mapUrl}" target="_blank">📍 Store Location Map</a></li>
          </ul>
        </div>
        <div>
          <div class="footer-title">Support</div>
          <ul class="footer-links">
            <li><a href="tel:${phone}">📞 ${phone}</a></li>
            <li><a href="mailto:${email}">✉️ ${email}</a></li>
            <li><a href="/profile">My Orders & Tracking</a></li>
            <li><a href="/contact">Shipping — Leopards & TCS</a></li>
            <li><a href="/contact">Returns — 7 Days Policy</a></li>
            <li><a href="/profile">Wallet & Refunds</a></li>
            <li><a href="https://wa.me/${cleanPhone}" target="_blank">💬 WhatsApp Support</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <div>© ${new Date().getFullYear()} ${fullName} — ${tagline}. Handcrafted in Lahore, Pakistan. All rights reserved. | COD 500+ cities | Free shipping Rs. 5000+</div>
        <div style="display:flex; gap:16px; align-items:center; flex-wrap:wrap">
          <span style="display:flex; align-items:center; gap:6px"><span style="width:8px; height:8px; background:#4CAF50; border-radius:50%; display:inline-block"></span> COD Available</span>
          <span>PayFast • JazzCash • Easypaisa • Bank • COD</span>
        </div>
      </div>
    `;
  }

  function ensureSingleFooter(settings){
    ensureCSS();

    // Remove duplicate footers
    const all = document.querySelectorAll('footer');
    if(all.length>1){
      for(let i=1;i<all.length;i++){
        const f=all[i];
        // Remove if empty or duplicate
        if(f.id!=='mainFooter' || i>0) {
          // Keep only first mainFooter
          if(f.id==='mainFooter' && i>0) f.remove();
          else if(!f.id.includes('main') && f.textContent.trim().length<100) f.remove();
        }
      }
    }

    let footer = document.getElementById('mainFooter');
    if(!footer){
      footer=document.createElement('footer');
      footer.id='mainFooter';
      footer.className='unified-footer';
      try{
        if(document.body) document.body.appendChild(footer);
        else document.addEventListener('DOMContentLoaded', ()=>{ try{ document.body.appendChild(footer); }catch(e){} });
      }catch(e){ console.warn('Footer append failed', e.message); return; }
    }
    footer.id='mainFooter';
    footer.className='unified-footer';
    try{
      footer.innerHTML = buildFooterHTML(settings);
    }catch(e){ console.warn('Footer build failed', e.message); return; }
    footer.dataset.unified='true';
    console.log('✓ Unified footer applied universal');
  }

  function fetchSettings(){
    return fetch('/api/settings',{cache:'no-store'}).then(r=>r.text()).then(t=>{
      if(t.trim().startsWith('<!DOCTYPE')) return {};
      try{ return JSON.parse(t); }catch{ return {}; }
    }).then(data=>{
      return data.settings||data||{};
    }).catch(()=>{ return {}; });
  }

  function init(){
    const fallback = window.__LUXE_BRANDING__ ? {branding: window.__LUXE_BRANDING__} : {};
    ensureSingleFooter(fallback);

    fetchSettings().then(s=>{
      ensureSingleFooter(s);
    });

    window.addEventListener('luxeBrandingUpdated', (e)=>{
      const current = window.__LUXE_FOOTER_SETTINGS__||{};
      if(e.detail){
        current.branding = e.detail;
        ensureSingleFooter(current);
      }
    });

    window.addEventListener('storage', (e)=>{
      if(e.key && e.key.startsWith('luxe_')){
        fetchSettings().then(s=>ensureSingleFooter(s));
      }
    });
  }

  // Save settings globally for navbar to use
  window.addEventListener('DOMContentLoaded', ()=>{
    fetchSettings().then(s=>{
      window.__LUXE_FOOTER_SETTINGS__ = s;
    });
  });

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', init);
  }else{
    init();
  }
})();
