// LUXE NOIR — UNIVERSAL BRANDING SYNC v1 — Fixes brand identity fetching from DB across all pages
// Ensures every page shows same brand name as set in admin → saved to Postgres/file → universal
(function(){
  const DEFAULT_BRANDING = {
    brandName: 'LUXE',
    brandAccent: 'NOIR',
    fullName: 'LUXE NOIR',
    tagline: 'Scent of Eternity',
    description: 'Luxury perfumes handcrafted in Pakistan'
  };

  let currentBranding = {...DEFAULT_BRANDING};
  let isFetched = false;

  function getFullName(b){
    return (b.fullName || `${b.brandName||'LUXE'} ${b.brandAccent||'NOIR'}`.trim()).trim();
  }

  function applyBrandingToDOM(branding){
    currentBranding = {...DEFAULT_BRANDING, ...branding};
    const fullName = getFullName(currentBranding);
    const brandName = currentBranding.brandName || 'LUXE';
    const brandAccent = currentBranding.brandAccent || 'NOIR';
    const tagline = currentBranding.tagline || 'Scent of Eternity';

    // Store globally for navbar/footer and other scripts
    window.__LUXE_BRANDING__ = currentBranding;
    window.__LUXE_BRANDING_FULL__ = fullName;
    
    try{
      localStorage.setItem('luxe_branding_cache', JSON.stringify(currentBranding));
      localStorage.setItem('luxe_branding_full', fullName);
    }catch(e){}

    // 1. Update document title if contains LUXE NOIR or LUXE
    if(document.title){
      // Only replace if title contains old brand, preserve other parts
      if(document.title.includes('LUXE NOIR') || document.title.includes('LUXE')){
        // Keep structure: e.g. "Shop All Perfumes — LUXE NOIR | ..." → replace LUXE NOIR part
        document.title = document.title.replace(/LUXE NOIR FINAL|LUXE NOIR/g, fullName);
        // If title still has LUXE (from default), ensure fullName present
        if(!document.title.includes(fullName) && document.title.includes('—')){
          // Keep first part, replace brand part
          const parts = document.title.split('—');
          if(parts.length>1){
            // Last part often is brand, replace
            // Simpler: if title is exactly "LUXE NOIR — ..." replace
          }
        }
      }
      // If title doesn't contain fullName but should, add it for shop pages etc
      // Don't override completely to avoid breaking SEO
    }

    // 2. Update all elements with data-branding attributes
    document.querySelectorAll('[data-branding="fullName"]').forEach(el=> el.textContent = fullName);
    document.querySelectorAll('[data-branding="brandName"]').forEach(el=> el.textContent = brandName);
    document.querySelectorAll('[data-branding="brandAccent"]').forEach(el=> el.textContent = brandAccent);
    document.querySelectorAll('[data-branding="tagline"]').forEach(el=> el.textContent = tagline);

    // 3. Update any element with class .brand-full, .brand-name, .brand-accent
    document.querySelectorAll('.brand-full').forEach(el=> el.textContent = fullName);
    document.querySelectorAll('.brand-name').forEach(el=> el.textContent = brandName);
    document.querySelectorAll('.brand-accent').forEach(el=> el.textContent = brandAccent);

    // 4. Update WhatsApp messages that contain hardcoded LUXE NOIR
    // This is done via global function that other pages use
    window.getBrandedWhatsAppMessage = function(base, extra=''){
      return `Hello ${fullName}! ${base}${extra?'\n\n'+extra:''}`;
    };

    // 5. Dispatch event for other components to listen
    window.dispatchEvent(new CustomEvent('luxeBrandingUpdated', {detail: currentBranding}));
    window.dispatchEvent(new CustomEvent('luxeBrandingReady', {detail: {branding: currentBranding, fullName}}));

    console.log('✓ Universal branding applied:', fullName, '|', brandName, brandAccent);
  }

  function fetchBranding(){
    // Try cache first for instant paint
    try{
      const cached = localStorage.getItem('luxe_branding_cache');
      if(cached){
        const parsed = JSON.parse(cached);
        if(parsed && parsed.brandName){
          applyBrandingToDOM(parsed);
        }
      }
    }catch(e){}

    // Fetch fresh from API - universal source of truth (Postgres/file)
    return fetch('/api/settings', {cache:'no-store'})
      .then(r=>r.text())
      .then(t=>{
        if(t.trim().startsWith('<!DOCTYPE')) throw new Error('HTML not JSON');
        try{ return JSON.parse(t); }catch{ throw new Error('Invalid JSON'); }
      })
      .then(data=>{
        const branding = data?.settings?.branding || data?.branding || data?.settings || null;
        if(branding && (branding.brandName || branding.fullName)){
          isFetched = true;
          applyBrandingToDOM(branding);
          return branding;
        }
        throw new Error('No branding in API');
      })
      .catch(err=>{
        console.log('Branding fetch fallback to cache/default:', err.message);
        // Keep cached or default
        if(!isFetched){
          try{
            const cached = localStorage.getItem('luxe_branding_cache');
            if(cached) applyBrandingToDOM(JSON.parse(cached));
            else applyBrandingToDOM(DEFAULT_BRANDING);
          }catch{
            applyBrandingToDOM(DEFAULT_BRANDING);
          }
        }
        return currentBranding;
      });
  }

  // Override product brand display helper
  window.getProductBrandDisplay = function(productBrand){
    // Always use current branding fullName for product brand, not old hardcoded
    // If product has custom brand different from default, respect it only if admin hasn't changed global branding
    // For white-label, all products should show current fullName
    return getFullName(currentBranding);
  };

  // Auto-fix: Replace hardcoded LUXE NOIR text nodes in DOM (for shop, product cards, etc.)
  function replaceHardcodedBrandInDOM(){
    const fullName = getFullName(currentBranding);
    const brandName = currentBranding.brandName || 'LUXE';
    const brandAccent = currentBranding.brandAccent || 'NOIR';
    
    // Always replace if fullName changed from default, even if it's FINAL, to ensure consistency
    const shouldReplace = fullName !== 'LUXE NOIR';
    
    // Update title tags that contain LUXE NOIR
    if(document.title && document.title.includes('LUXE NOIR')){
      document.title = document.title.replace(/LUXE NOIR FINAL|LUXE NOIR/g, fullName);
    }
    
    // Update hero-bg-text
    document.querySelectorAll('.hero-bg-text').forEach(el=>{
      if(el.textContent.includes('LUXE NOIR') || el.textContent.trim() === 'LUXE NOIR'){
        el.textContent = fullName;
      }
    });
    
    // Update any element that is exactly LUXE NOIR or contains it in specific contexts
    document.querySelectorAll('h1, h2, h3, .logo, .footer-logo').forEach(el=>{
      if(el.textContent.trim() === 'LUXE NOIR' || el.textContent.trim() === 'LUXE NOIR FINAL'){
        // Only if it's a brand display, not a product name
        if(el.className.includes('logo') || el.tagName === 'H1' || el.tagName === 'H2'){
          // Check if it's inside hero or about
          if(el.textContent.trim().length < 20){
            el.innerHTML = el.innerHTML.replace(/LUXE NOIR FINAL|LUXE NOIR/g, fullName);
          }
        }
      }
    });

    // Find all text nodes containing LUXE NOIR for more aggressive replacement in product contexts
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function(node){
        const parent = node.parentElement;
        if(!parent) return NodeFilter.FILTER_REJECT;
        if(['SCRIPT','STYLE','CODE','PRE'].includes(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if(node.textContent.includes('LUXE NOIR')) return NodeFilter.FILTER_ACCEPT;
        return NodeFilter.FILTER_REJECT;
      }
    });
    
    const nodes = [];
    let node;
    while(node = walker.nextNode()){
      nodes.push(node);
    }
    
    nodes.forEach(textNode=>{
      const parent = textNode.parentElement;
      const text = textNode.textContent;
      if(!parent) return;
      
      // Replace in product-meta, brand displays, welcome messages, WhatsApp tooltips, etc.
      const isProductMeta = parent.className.includes('product-meta') || parent.className.includes('product-subtitle') || parent.className.includes('footer-logo') || parent.className.includes('hero-bg-text');
      const isBrandContext = text.includes('•') || text.trim().startsWith('Hello LUXE NOIR') || text.trim().startsWith('Welcome to LUXE NOIR') || text.trim() === 'LUXE NOIR' || text.includes('LUXE NOIR —') || text.includes('Why LUXE NOIR') || text.includes('Each LUXE NOIR') || text.includes('LUXE NOIR signature') || text.includes('LUXE NOIR lasts');
      
      if(isProductMeta || isBrandContext || shouldReplace){
        // For product-meta, replace only brand part, keep rest
        if(text.includes('•')){
          textNode.textContent = text.replace(/LUXE NOIR FINAL|LUXE NOIR/g, fullName);
        } else if(text.trim().startsWith('Hello') || text.trim().startsWith('Welcome') || text.trim().length < 100){
          // For welcome/hello messages, replace
          if(text.includes('LUXE NOIR')){
            textNode.textContent = text.replace(/LUXE NOIR FINAL|LUXE NOIR/g, fullName);
          }
        } else if(parent.tagName === 'H1' || parent.tagName === 'H2' || parent.className.includes('logo')){
          // For headers/logos, replace if exact or contains
          if(text.includes('LUXE NOIR')){
            textNode.textContent = text.replace(/LUXE NOIR FINAL|LUXE NOIR/g, fullName);
          }
        }
      }
    });

    // Also update meta description if contains LUXE NOIR? Keep for SEO but update if needed
    // Update all data-branding elements again
    document.querySelectorAll('[data-branding="fullName"]').forEach(el=> el.textContent = fullName);
  }

  // Enhanced product rendering patch - intercept render functions
  function patchProductRendering(){
    // Patch if shop page has render function that uses p.brand||'LUXE NOIR'
    // We will override the global render or wait for branding then re-render
    const originalRender = window.render;
    if(typeof originalRender === 'function' && !originalRender._brandingPatched){
      window.render = function(list){
        // Ensure each product's brand is updated to current branding
        const brandedList = list.map(p=>({...p, brand: getFullName(currentBranding)}));
        return originalRender(brandedList);
      };
      window.render._brandingPatched = true;
    }
  }

  // Listen for storage updates (when admin saves branding)
  window.addEventListener('storage', (e)=>{
    if(e.key === 'luxe_branding_updated' || e.key === 'luxe_branding_cache' || e.key === 'luxe_branding_full'){
      try{
        if(e.newValue){
          const parsed = JSON.parse(e.newValue);
          if(parsed.brandName || parsed.fullName) applyBrandingToDOM(parsed);
        }
      }catch{
        fetchBranding();
      }
    }
  });

  // Listen for custom event from admin
  window.addEventListener('luxeBrandingUpdated', (e)=>{
    if(e.detail && e.detail !== currentBranding) applyBrandingToDOM(e.detail);
  });

  // Initial fetch
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', ()=>{
      fetchBranding().then(()=>{
        setTimeout(replaceHardcodedBrandInDOM, 500);
        setTimeout(patchProductRendering, 600);
      });
    });
  }else{
    fetchBranding().then(()=>{
      setTimeout(replaceHardcodedBrandInDOM, 500);
      setTimeout(patchProductRendering, 600);
    });
  }

  // Re-apply after a delay to catch dynamically rendered content (like shop products)
  setTimeout(()=>{
    if(isFetched) replaceHardcodedBrandInDOM();
  }, 1500);
  setTimeout(()=>{
    if(isFetched) replaceHardcodedBrandInDOM();
  }, 3000);

  // Expose for manual use
  window.LUXE_BRANDING_SYNC = {
    fetch: fetchBranding,
    apply: applyBrandingToDOM,
    getCurrent: ()=>currentBranding,
    getFullName: ()=>getFullName(currentBranding),
    replaceHardcoded: replaceHardcodedBrandInDOM
  };
})();
