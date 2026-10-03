// LUXE NOIR — SINGLE UNIFIED FOOTER v6 — One component for all pages, theme aware, universal data from /api/settings
(function(){
  const path = window.location.pathname;
  // FIXED: Check body exists before dataset - was throwing when in <head>
  const noFooter = document.body && document.body.dataset && document.body.dataset.noUnifiedFooter === 'true';
  if(path.startsWith('/admin') || path.includes('barcodes') || noFooter){
    return;
  }

  const DEFAULT_CONTACT={
    address:'DHA Phase 6, Lahore, Pakistan',city:'Lahore',country:'Pakistan',
    phone:'+92 300 1234567',mobile:'+92 300 1234567',whatsapp:'+92 300 1234567',
    whatsappLink:'https://wa.me/923001234567',email:'hello@luxenoir.pk',
    supportEmail:'support@luxenoir.pk',workingHours:'Mon-Sat 10AM-8PM'
  };
  window.__LUXE_CONTACT__={...DEFAULT_CONTACT,...window.__LUXE_CONTACT__};

  function contactNumber(contact=window.__LUXE_CONTACT__){
    return String(contact.whatsapp||contact.phone||contact.mobile||'').replace(/\D/g,'');
  }

  window.getStoreContact=()=>({...DEFAULT_CONTACT,...window.__LUXE_CONTACT__});
  window.getStoreWhatsAppUrl=function(message=''){
    const contact=window.getStoreContact();
    const digits=contactNumber(contact);
    let base=String(contact.whatsappLink||'').trim();
    const linkDigits=base.match(/wa\.me\/(\d+)/i)?.[1];
    if(!base||(/^https?:\/\/(?:www\.)?wa\.me\//i.test(base)&&digits&&linkDigits!==digits)) base=`https://wa.me/${digits}`;
    try{
      const url=new URL(base);
      if(message) url.searchParams.set('text',message);
      return url.href;
    }catch{
      return `https://wa.me/${digits}${message?`?text=${encodeURIComponent(message)}`:''}`;
    }
  };
  window.openStoreWhatsApp=function(message=''){
    window.open(window.getStoreWhatsAppUrl(message),'_blank','noopener');
  };

  function formatAddress(contact){
    const address=String(contact.address||'').trim();
    const parts=[address,contact.city,contact.country].map(value=>String(value||'').trim()).filter(Boolean);
    return parts.filter((part,index)=>!parts.slice(0,index).some(previous=>previous.toLowerCase()===part.toLowerCase())&&!parts.slice(0,index).some(previous=>previous.toLowerCase().includes(part.toLowerCase()))).join(', ');
  }

  function resolveMapUrl(contact){
    const savedUrl=String(contact.googleMapUrl||'').trim();
    if(!savedUrl) return `https://maps.google.com/?q=${encodeURIComponent(formatAddress(contact))}`;
    try{
      const url=new URL(savedUrl);
      const query=url.searchParams.get('q');
      if(url.hostname.toLowerCase().endsWith('google.com')&&query&&!/^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(query)){
        const normalize=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean).filter((word,index,words)=>words.indexOf(word)===index).join(' ');
        const expected=normalize(formatAddress(contact));
        if(expected&&normalize(query)!==expected) return `https://maps.google.com/?q=${encodeURIComponent(formatAddress(contact))}`;
      }
      return savedUrl;
    }catch{
      return `https://maps.google.com/?q=${encodeURIComponent(formatAddress(contact))}`;
    }
  }

  function applyContact(settings){
    const contact={...DEFAULT_CONTACT,...(settings?.contact||settings?.settings?.contact||{})};
    window.__LUXE_CONTACT__=contact;
    const values={
      address:formatAddress(contact),
      city:contact.city||'',
      country:contact.country||'',
      phone:contact.phone||contact.mobile||'',
      whatsapp:contact.whatsapp||contact.phone||contact.mobile||'',
      email:contact.email||contact.supportEmail||'',
      supportEmail:contact.supportEmail||contact.email||'',
      instagram:(()=>{try{return '@'+new URL(contact.instagram).pathname.split('/').filter(Boolean)[0].replace(/^@/,'')}catch{return contact.instagram||''}})(),
      workingHours:contact.workingHours||''
    };
    document.querySelectorAll('[data-contact-text]').forEach(element=>{
      const value=values[element.dataset.contactText];
      if(value!==undefined) element.textContent=value;
    });
    document.querySelectorAll('[data-contact-number]').forEach(element=>{
      element.textContent=values.whatsapp;
    });
    document.querySelectorAll('[data-contact-link]').forEach(element=>{
      const kind=element.dataset.contactLink;
      const href={
        phone:values.phone?`tel:${values.phone}`:'',
        email:values.email?`mailto:${values.email}`:'',
        supportEmail:values.supportEmail?`mailto:${values.supportEmail}`:'',
        whatsapp:window.getStoreWhatsAppUrl(),
          map:resolveMapUrl(contact),
          instagram:contact.instagram||''
      }[kind];
      if(href) element.setAttribute('href',href);
    });
    window.dispatchEvent(new CustomEvent('luxeContactUpdated',{detail:contact}));
  }

  function ensureCSS(){
    if(!document.querySelector('link[href*="components.css"]')){
      const l=document.createElement('link'); l.rel='stylesheet'; l.href='/components.css?v=5-single';
      document.head.appendChild(l);
    }
  }

  function buildFooterHTML(settings){
    const branding = settings?.branding || window.__LUXE_BRANDING__ || {brandName:'LUXE', brandAccent:'NOIR', fullName:'LUXE NOIR', tagline:'Scent of Eternity'};
    const contact = {...DEFAULT_CONTACT,...(settings?.contact||window.__LUXE_CONTACT__||{})};
    const social = settings?.socialMedia || settings?.social || {instagram:'https://instagram.com/luxenoir.pk', facebook:'https://facebook.com/luxenoir.pk', tiktok:'https://tiktok.com/@luxenoir.pk', youtube:'', whatsappChannel:'', linkedin:'', twitter:''};

    const fullName = branding.fullName || `${branding.brandName||'LUXE'} ${branding.brandAccent||'NOIR'}`;
    const brandName = branding.brandName||'LUXE';
    const brandAccent = branding.brandAccent||'NOIR';
    const tagline = branding.tagline||'Scent of Eternity';
    const about = branding.aboutCompany||'Luxury perfumes handcrafted in Pakistan. Parfum concentration 25%, 45-day French oak maceration, 12-18H longevity.';
    const addr = contact.address||'DHA Phase 6, Lahore, Pakistan';
    const cityCountry = [contact.city, contact.country].filter(value=>value&&!addr.toLowerCase().includes(String(value).toLowerCase())).join(', ') || '';
    const phone = contact.phone||contact.mobile||'+92 300 1234567';
    const email = contact.supportEmail||contact.email||'support@luxenoir.pk';
    const insta = social.instagram||contact.instagram||'#';
    const fb = social.facebook||'#';
    const tiktok = social.tiktok||'#';
    const yt = social.youtube||'';
    const whatsapp = contact.whatsapp||phone;
    const cleanPhone = (whatsapp||'').replace(/[^0-9]/g,'');
    const mapUrl = resolveMapUrl(contact);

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
      applyContact(s);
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
        fetchSettings().then(s=>{applyContact(s);ensureSingleFooter(s);});
      }
    });
    window.addEventListener('luxeContactUpdated',event=>{
      if(event.detail) ensureSingleFooter({...window.__LUXE_FOOTER_SETTINGS__,contact:event.detail});
    });
  }

  // Save settings globally for navbar to use
  window.addEventListener('DOMContentLoaded', ()=>{
    fetchSettings().then(s=>{
      window.__LUXE_FOOTER_SETTINGS__ = s;
      applyContact(s);
    });
  });

  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', init);
  }else{
    init();
  }
})();
