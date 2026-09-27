// LUXE NOIR — Unified Footer — Include in all pages
(function(){
  const path = window.location.pathname;
  if(path.startsWith('/admin') || path.includes('barcodes')){
    return;
  }

  function ensureComponentsCSS(){
    if(!document.querySelector('link[href="/components.css"]')){
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = '/components.css';
      document.head.appendChild(link);
    }
  }

  function createUnifiedFooter(){
    ensureComponentsCSS();

    if(document.body && document.body.dataset.noUnifiedFooter === 'true'){
      return;
    }

    // Remove duplicate footers (keep only one)
    const allFooters = document.querySelectorAll('footer');
    if(allFooters.length > 1){
      // Keep first that looks like main footer, remove others
      for(let i=1; i<allFooters.length; i++){
        const f = allFooters[i];
        // If footer is at bottom and has minimal content, remove duplicate
        if(f.querySelectorAll('a').length < 3 || f.textContent.trim().length < 50){
          f.remove();
        }
      }
    }

    let footer = document.querySelector('footer#mainFooter') || document.querySelector('footer.unified-footer');
    
    // If footer already unified, skip
    if(footer && footer.dataset.unified === 'true'){
      return;
    }

    if(!footer){
      footer = document.createElement('footer');
      footer.id = 'mainFooter';
      footer.className = 'unified-footer';
      document.body.appendChild(footer);
    }

    footer.id = 'mainFooter';
    footer.classList.add('unified-footer');

    // Fetch settings for dynamic content
    fetch('/api/settings').then(r=>r.text()).then(t=>{
      if(t.startsWith('<!DOCTYPE')) return {};
      try{ return JSON.parse(t); }catch{ return {}; }
    }).then(data=>{
      const branding = data.settings?.branding || { brandName:'LUXE', brandAccent:'NOIR', fullName:'LUXE NOIR' };
      const contact = data.settings?.contact || { address:'DHA Phase 6, Lahore, Pakistan', phone:'+92 300 1234567', email:'hello@luxenoir.pk', instagram:'https://instagram.com/luxenoir.pk' };
      const social = data.settings?.socialMedia || { instagram:'https://instagram.com/luxenoir.pk', facebook:'https://facebook.com/luxenoir.pk', tiktok:'https://tiktok.com/@luxenoir.pk' };

      footer.innerHTML = `
        <div class="footer-grid">
          <div>
            <div class="footer-logo">${branding.brandName}<span>${branding.brandAccent}</span></div>
            <p class="footer-desc">
              Luxury perfumes handcrafted in Pakistan. Parfum concentration 25%, 45-day French oak maceration, 12-18H longevity. 
              ${contact.address}<br>
              COD available 500+ cities via Leopards & TCS. Free shipping above Rs. 5000.
            </p>
            <div style="display:flex; gap:10px; margin-top:16px">
              <a href="${social.instagram}" target="_blank" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border); display:grid; place-items:center; text-decoration:none; color:var(--color-text); font-size:14px">📸</a>
              <a href="${social.facebook}" target="_blank" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border); display:grid; place-items:center; text-decoration:none; color:var(--color-text); font-size:14px">📘</a>
              <a href="${social.tiktok}" target="_blank" style="width:36px; height:36px; border-radius:50%; border:1px solid var(--color-border); display:grid; place-items:center; text-decoration:none; color:var(--color-text); font-size:14px">🎵</a>
              <a href="https://wa.me/${contact.phone.replace(/[^0-9]/g,'')}" target="_blank" style="width:36px; height:36px; border-radius:50%; background:#25D366; display:grid; place-items:center; text-decoration:none; color:white; font-size:14px">💬</a>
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
            </ul>
          </div>
          <div>
            <div class="footer-title">Learn</div>
            <ul class="footer-links">
              <li><a href="/story">Our Craft — 45-Day Maceration</a></li>
              <li><a href="/journal">Journal — Perfume Guides</a></li>
              <li><a href="/about">About LUXE NOIR</a></li>
              <li><a href="/contact">Contact & Store Info</a></li>
              <li><a href="/quiz">How to Choose Perfume</a></li>
            </ul>
          </div>
          <div>
            <div class="footer-title">Support</div>
            <ul class="footer-links">
              <li><a href="/contact">Contact: ${contact.phone}</a></li>
              <li><a href="mailto:${contact.email}">${contact.email}</a></li>
              <li><a href="/profile">My Orders & Tracking</a></li>
              <li><a href="/contact">Shipping — Leopards & TCS</a></li>
              <li><a href="/contact">Returns — 7 Days Policy</a></li>
              <li><a href="/profile">Wallet & Refunds</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <div>© ${new Date().getFullYear()} ${branding.fullName} — Scent of Eternity. Handcrafted in Lahore, Pakistan. All rights reserved. | COD 500+ cities | Free shipping Rs. 5000+</div>
          <div style="display:flex; gap:16px; align-items:center">
            <span style="display:flex; align-items:center; gap:6px"><span style="width:8px; height:8px; background:#4CAF50; border-radius:50%; display:inline-block"></span> COD Available</span>
            <span>PayFast • JazzCash • Easypaisa • Bank</span>
          </div>
        </div>
      `;
      footer.dataset.unified = 'true';
      console.log('✓ Unified footer applied');
    }).catch(()=>{
      // Fallback footer without API
      footer.innerHTML = `
        <div class="footer-grid">
          <div>
            <div class="footer-logo">LUXE<span>NOIR</span></div>
            <p class="footer-desc">Luxury perfumes handcrafted in Pakistan. Parfum concentration 25%, 45-day maceration. COD 500+ cities.</p>
          </div>
          <div><div class="footer-title">Shop</div><ul class="footer-links"><li><a href="/shop">All Perfumes</a></li><li><a href="/collection">Collections</a></li><li><a href="/offers">Offers</a></li></ul></div>
          <div><div class="footer-title">Learn</div><ul class="footer-links"><li><a href="/story">Our Craft</a></li><li><a href="/journal">Journal</a></li><li><a href="/about">About</a></li></ul></div>
          <div><div class="footer-title">Support</div><ul class="footer-links"><li><a href="/contact">Contact</a></li><li><a href="/profile">My Orders</a></li></ul></div>
        </div>
        <div class="footer-bottom"><div>© ${new Date().getFullYear()} LUXE NOIR — All rights reserved.</div></div>
      `;
      footer.dataset.unified = 'true';
    });
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', createUnifiedFooter);
  } else {
    createUnifiedFooter();
  }
})();
