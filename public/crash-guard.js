// LUXE NOIR — Crash Guard v1 — Prevents website crashes from common errors
// Must be loaded FIRST before any other script
(function(){
  console.log('🛡️ Crash Guard active');

  // 1. Safe localStorage JSON parse
  window.safeJSONParse = function(str, fallback){
    try{
      if(!str) return fallback;
      return JSON.parse(str);
    }catch(e){
      console.warn('safeJSONParse failed, using fallback', e.message);
      return fallback;
    }
  };

  // 2. Safe localStorage getter
  window.safeGetCart = function(){
    try{
      const raw = localStorage.getItem('luxe_cart') || localStorage.getItem('cart') || '[]';
      const parsed = JSON.parse(raw);
      if(Array.isArray(parsed)) return parsed;
      return [];
    }catch(e){
      console.warn('safeGetCart failed, clearing corrupted cart', e.message);
      try{ localStorage.removeItem('luxe_cart'); localStorage.removeItem('cart'); }catch(e2){}
      return [];
    }
  };

  window.safeGetUser = function(){
    try{
      const raw = localStorage.getItem('luxe_user') || '{}';
      return JSON.parse(raw);
    }catch(e){
      console.warn('safeGetUser failed', e.message);
      return {};
    }
  };

  // 3. Global error handlers — prevent white screen
  window.addEventListener('error', function(e){
    console.error('🔴 Global error caught:', e.message, 'at', e.filename+':'+e.lineno);
    // Prevent crash: hide loader if it's stuck
    try{
      const loader = document.getElementById('loader');
      if(loader && loader.style.display !== 'none'){
        const elapsed = Date.now() - (window.__loaderStartTime || Date.now());
        if(elapsed > 2500){
          console.log('🚨 Global error handler forcing loader hide');
          loader.style.cssText += '; display:none !important; visibility:hidden !important;';
          loader.classList.add('loader-hidden');
        }
      }
    }catch(e2){}
    // Don't prevent default, just log
  });

  window.addEventListener('unhandledrejection', function(e){
    console.error('🔴 Unhandled rejection:', e.reason);
    // Prevent crash
    e.preventDefault();
  });

  // 4. Safe document.body check helper
  window.safeBodyAppend = function(el){
    try{
      if(document.body) document.body.appendChild(el);
      else document.addEventListener('DOMContentLoaded', ()=>{ try{ document.body.appendChild(el); }catch(e){} });
      return true;
    }catch(e){
      console.warn('safeBodyAppend failed', e.message);
      return false;
    }
  };

  // 5. Safe GSAP wrapper
  window.safeGSAP = function(fn){
    try{
      if(window.gsap) fn();
    }catch(e){
      console.warn('safeGSAP failed', e.message);
    }
  };

  // 6. Mark loader start time for error handler
  window.__loaderStartTime = Date.now();

  console.log('✅ Crash Guard ready — safeJSONParse, safeGetCart, safeGetUser, global handlers');
})();
