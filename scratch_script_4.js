
let token=null;
let currentSettings=null;
let allProducts=[];

// Toaster System - Premium LUXE_TOAST integration + fallback
function showToast(message, type='success'){
  if(window.LUXE_TOAST){
    const title = type.charAt(0).toUpperCase()+type.slice(1);
    if(type==='success') LUXE_TOAST.success(title, { message });
    else if(type==='error') LUXE_TOAST.error(title, { message });
    else if(type==='warning') LUXE_TOAST.warning(title, { message });
    else if(type==='info') LUXE_TOAST.info(title, { message });
    else LUXE_TOAST.show(type, title, message);
    console.log(`[${type.toUpperCase()}] ${message}`);
    return;
  }
  const container=document.getElementById('toasterContainer');
  if(!container){ console.log(`[${type.toUpperCase()}] ${message}`); return; }
  const toast=document.createElement('div');
  toast.className=`toast toast-${type}`;
  const icons={success:'✅', error:'❌', warning:'⚠️', info:'ℹ️'};
  toast.innerHTML=`<span class="toast-icon">${icons[type]||'✅'}</span><div style="flex:1"><div style="font-weight:600; margin-bottom:2px">${type.charAt(0).toUpperCase()+type.slice(1)}</div><div style="font-size:12px; opacity:0.9">${message}</div></div><button onclick="this.parentElement.remove()" style="background:none; border:none; color:inherit; cursor:pointer; font-size:16px; opacity:0.7">✕</button>`;
  container.appendChild(toast);
  setTimeout(()=>{ if(toast.parentElement) toast.remove(); }, 5000);
  console.log(`[${type.toUpperCase()}] ${message}`);
}

// Robust fetch wrapper that handles HTML 404 responses
async function safeFetch(url, options={}){
  try{
    const res=await fetch(url, options);
    const text=await res.text();
    // Check if response is HTML (DOCTYPE) instead of JSON
    if(text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')){
      console.error(`❌ API returned HTML instead of JSON for ${url} — Route not found or server not restarted. Status: ${res.status}`);
      throw new Error(`API route not found: ${url} returned HTML (404). Please restart server with latest server.js — run: pkill -f \"node server.js\"; node server.js`);
    }
    try{
      const json=JSON.parse(text);
      if(!res.ok){
        throw new Error(json.message || `HTTP ${res.status}: ${res.statusText}`);
      }
      return json;
    } catch(e){
      if(e.message.includes('API route not found')) throw e;
      // If JSON parse fails but res.ok, return text
      if(res.ok) return { success: true, data: text };
      throw new Error(`Invalid JSON response from ${url}: ${text.slice(0,200)}`);
    }
  } catch(e){
    throw e;
  }
}

let currentUser=null;
let currentRole='admin';

function fillLogin(type){
  if(type==='super'){
    document.getElementById('loginEmail').value='super@luxenoir.pk';
    document.getElementById('adminPass').value='super123';
    showToast('Filled Super Admin credentials — OTP will be required (123456)', 'info');
  } else {
    document.getElementById('loginEmail').value='admin@luxenoir.pk';
    document.getElementById('adminPass').value='admin123';
    showToast('Filled Admin credentials', 'info');
  }
}

async function login(){
  const email=document.getElementById('loginEmail').value.trim();
  const pass=document.getElementById('adminPass').value.trim();
  const otp=document.getElementById('loginOtp')?.value.trim();
  const resultEl=document.getElementById('loginResult');
  
  if(!email){ showToast('Email is required', 'warning'); document.getElementById('loginEmail').focus(); return; }
  if(!pass){ showToast('Password is required', 'warning'); document.getElementById('adminPass').focus(); return; }

  resultEl.innerHTML='⏳ Authenticating...';
  try{
    const payload={ email, password: pass };
    if(otp) payload.otp=otp;
    const data=await safeFetch('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    
    if(data.requires2FA){
      document.getElementById('otpSection').style.display='block';
      resultEl.innerHTML=`<span style="color:#FFE082">🔐 ${data.message} — Enter OTP 123456 below</span>`;
      showToast(data.message+' — Enter OTP 123456', 'warning');
      return;
    }

    if(data.success){
      currentRole=data.role||data.user?.role||'admin';
      // CRITICAL FIX: Block USER role from Admin Dashboard — Role Based Access
      if(currentRole==='user'){
        resultEl.innerHTML=`<span style="color:#FF8A80">❌ ACCESS DENIED — User/Buyer accounts cannot access Admin Dashboard.<br>Redirecting to your Profile dashboard...</span>`;
        showToast('⛔ ACCESS DENIED — Buyer/User cannot access Admin Panel. Redirecting to /profile — This attempt logged as security alert', 'error');
        // Log unauthorized attempt
        try{ await fetch('/api/auth/login',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email, password:pass})}); }catch(e){}
        setTimeout(()=>{ 
          localStorage.setItem('luxe_token', data.token);
          localStorage.setItem('luxe_role', currentRole);
          localStorage.setItem('luxe_user', JSON.stringify(data.user));
          location.href='/profile'; 
        }, 2000);
        return;
      }
      if(currentRole!=='admin' && currentRole!=='super_admin'){
        resultEl.innerHTML=`<span style="color:#FF8A80">❌ Invalid role for admin panel</span>`;
        showToast('Invalid role for admin dashboard', 'error');
        return;
      }

      token=data.token;
      currentUser=data.user;
      localStorage.setItem('luxe_token', token);
      localStorage.setItem('luxe_role', currentRole);
      localStorage.setItem('luxe_user', JSON.stringify(currentUser));
      
      document.getElementById('loginScreen').style.display='none';
      document.getElementById('adminApp').style.display='grid';
      
      // Update UI with role
      document.getElementById('userName').textContent=currentUser.name||currentRole;
      document.getElementById('userRole').textContent=currentRole.toUpperCase()+' • '+(currentUser.email||'');
      document.getElementById('userAvatar').textContent=(currentUser.name||currentRole).charAt(0).toUpperCase();
      document.getElementById('currentRoleLabel').textContent=currentRole.toUpperCase();
      document.getElementById('roleBadge').textContent=currentRole==='super_admin'?'SUPER':'LIVE';
      
      if(currentRole==='super_admin'){
        document.getElementById('superAdminGroup').style.display='block';
        document.getElementById('superShield').style.display='block';
        document.getElementById('userAvatar').style.background='#ff5252';
        showToast(`Welcome Super Admin ${currentUser.name}! 🛡️ Elevated access — All integrations visible, audit logged, 2FA verified`, 'success');
        document.querySelectorAll('[data-role=\"super_admin\"]').forEach(el=>el.style.display='flex');
      } else {
        document.getElementById('superAdminGroup').style.display='none';
        document.getElementById('superShield').style.display='none';
        showToast(`Welcome Admin ${currentUser.name}! You can manage products/orders but NOT sensitive integrations (Super Admin only)`, 'info');
        document.querySelectorAll('[data-role=\"super_admin\"]').forEach(el=>el.style.display='none');
      }

      gsap.from('.sidebar',{x:-100, opacity:0, duration:0.6});
      gsap.from('.main',{y:20, opacity:0, duration:0.6, delay:0.2});
      await loadAll();
      if(currentRole==='super_admin'){
        loadIntegrations();
        loadRoleManagement();
        loadAuditLogs();
        loadFinancialReports();
        loadSessions();
      }
    }
  }catch(e){
    resultEl.innerHTML=`<span style="color:#FF8A80">❌ ${e.message}</span>`;
    showToast('Login failed: '+e.message, 'error');
  }
}

// Check existing session — FIXED: Auto-login, no duplicate login form
(function checkExistingSession(){
  const savedToken=localStorage.getItem('luxe_token');
  const savedRole=localStorage.getItem('luxe_role');
  const savedUser=localStorage.getItem('luxe_user');
  if(savedToken && savedUser){
    try{
      currentUser=JSON.parse(savedUser);
      currentRole=savedRole||currentUser.role||'admin';
      token=savedToken;
      console.log('Found existing session:', currentRole, '— auto-login, hiding duplicate login form');
      // Auto-login: hide login, show app immediately, validate token in background
      document.addEventListener('DOMContentLoaded', ()=>{
        const ls = document.getElementById('loginScreen');
        const app = document.getElementById('adminApp');
        if(ls && app && savedToken){
          ls.style.display='none';
          app.style.display='grid';
          // Validate token
          fetch('/api/admin/stats', {headers:{'Authorization':'Bearer '+savedToken}}).then(r=>r.text()).then(t=>{
            if(t.startsWith('<!DOCTYPE') || t.includes('Unauthorized')){
              console.log('Token invalid, showing login');
              ls.style.display='grid';
              app.style.display='none';
              localStorage.removeItem('luxe_token');
            } else {
              console.log('Token valid, staying logged in');
              try{
                const data = JSON.parse(t);
                if(data.settings) currentSettings=data.settings;
              }catch(e){}
              // Update UI
              document.getElementById('userName').textContent=currentUser.name||currentRole;
              document.getElementById('userRole').textContent=currentRole.toUpperCase()+' • '+(currentUser.email||'');
              document.getElementById('userAvatar').textContent=(currentUser.name||currentRole).charAt(0).toUpperCase();
              document.getElementById('currentRoleLabel').textContent=currentRole.toUpperCase();
              if(currentRole==='super_admin'){
                document.getElementById('superAdminGroup').style.display='block';
                document.getElementById('superShield').style.display='block';
                document.querySelectorAll('[data-role="super_admin"]').forEach(el=>el.style.display='flex');
              }
              loadAll();
            }
          }).catch(()=>{
            console.log('Auto-login validation failed, showing login');
            ls.style.display='grid';
            app.style.display='none';
          });
        }
      });
    }catch(e){
      console.log('Session parse failed', e);
      localStorage.removeItem('luxe_token');
    }
  }
})();

// FIXED: Admin page logout button never logging out admin or super admin — was location.reload() only
function adminLogout(){
  console.log('🚪 Admin logout — clearing all auth keys');
  // Clear ALL auth keys - universal logout
  localStorage.removeItem('luxe_token');
  localStorage.removeItem('luxe_user_token');
  localStorage.removeItem('luxe_role');
  localStorage.removeItem('luxe_user');
  localStorage.removeItem('token');
  localStorage.removeItem('luxe_cart');
  localStorage.removeItem('cartCount');
  localStorage.removeItem('luxe_theme');
  localStorage.removeItem('luxe_branding_updated');
  sessionStorage.clear();
  // Show toast
  if(window.showToast) showToast('Logged out — redirecting to login', 'success');
  // Redirect to login after short delay
  setTimeout(()=>{
    location.href='/login';
  }, 800);
}

function switchTab(tab){
  document.querySelectorAll('.nav-item').forEach(i=>i.classList.remove('active'));
  document.querySelector(`[data-tab="${tab}"]`)?.classList.add('active');
  document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));
  document.getElementById('sec-'+tab)?.classList.add('active');
  gsap.fromTo('#sec-'+tab, {opacity:0, y:10}, {opacity:1, y:0, duration:0.4});
  // Close sidebar on mobile after navigation
  if(window.innerWidth<=900) closeAdminSidebar();
}

function toggleAdminSidebar(){
  document.getElementById('adminSidebar').classList.toggle('open');
  document.getElementById('adminSidebarOverlay').classList.toggle('open');
}
function closeAdminSidebar(){
  document.getElementById('adminSidebar').classList.remove('open');
  document.getElementById('adminSidebarOverlay').classList.remove('open');
}

document.querySelectorAll('.nav-item').forEach(item=>{
  item.addEventListener('click',()=>switchTab(item.dataset.tab));
});

async function loadAll(){
  await loadSettings();
  loadDashboard();
  loadProducts();
  loadOrders();
  loadPayments();
  loadCategories();
  loadAdminClaims();
  loadWalletTopups();
}

async function loadSettings(){
  const res=await fetch('/api/settings');
  const data=await res.json();
  currentSettings=data.settings;
  // Fill branding
  document.getElementById('brandName').value=currentSettings.branding.brandName;
  document.getElementById('brandAccent').value=currentSettings.branding.brandAccent;
  document.getElementById('fullName').value=currentSettings.branding.fullName;
  document.getElementById('tagline').value=currentSettings.branding.tagline;
  document.getElementById('brandDesc').value=currentSettings.branding.description;
  document.getElementById('contactAddress').value=currentSettings.contact.address||'';
  document.getElementById('contactCity').value=currentSettings.contact.city||'Lahore';
  document.getElementById('contactCountry').value=currentSettings.contact.country||'Pakistan';
  document.getElementById('contactPhone').value=currentSettings.contact.phone||'';
  document.getElementById('contactMobile').value=currentSettings.contact.mobile||currentSettings.contact.phone||'';
  document.getElementById('contactWhatsapp').value=currentSettings.contact.whatsapp||'';
  document.getElementById('contactWhatsappLink').value=currentSettings.contact.whatsappLink||'';
  document.getElementById('contactEmail').value=currentSettings.contact.email||'';
  document.getElementById('contactSupportEmail').value=currentSettings.contact.supportEmail||currentSettings.contact.email||'';
  document.getElementById('contactInstagram').value=currentSettings.contact.instagram||'';
  document.getElementById('contactGoogleMapUrl').value=currentSettings.contact.googleMapUrl||'';
  document.getElementById('contactGoogleMapEmbed').value=currentSettings.contact.googleMapEmbed||'';
  document.getElementById('contactLatitude').value=currentSettings.contact.latitude||'';
  document.getElementById('contactLongitude').value=currentSettings.contact.longitude||'';
  document.getElementById('contactWorkingHours').value=currentSettings.contact.workingHours||'Mon-Sat: 10AM - 8PM';
  document.getElementById('contactShowMap').value=String(currentSettings.contact.showMap!==false);
  // Theme
  document.getElementById('color-black').value=currentSettings.theme.black;
  document.getElementById('color-black-text').value=currentSettings.theme.black;
  document.getElementById('color-gold').value=currentSettings.theme.gold;
  document.getElementById('color-gold-text').value=currentSettings.theme.gold;
  document.getElementById('color-cream').value=currentSettings.theme.cream;
  document.getElementById('color-cream-text').value=currentSettings.theme.cream;
  document.getElementById('color-charcoal').value=currentSettings.theme.charcoal;
  document.getElementById('color-charcoal-text').value=currentSettings.theme.charcoal;
  document.getElementById('prev-black').style.background=currentSettings.theme.black;
  document.getElementById('prev-gold').style.background=currentSettings.theme.gold;
  document.getElementById('prev-cream').style.background=currentSettings.theme.cream;
  document.getElementById('prev-charcoal').style.background=currentSettings.theme.charcoal;
  updateLivePreview();
  // Payments
  document.getElementById('codCities').value=currentSettings.payments.cod.cities || 'All Pakistan';
  document.getElementById('codFee').value=currentSettings.payments.cod.fee || 0;
  document.getElementById('bankName').value=currentSettings.payments.bank.bankName;
  document.getElementById('bankTitle').value=currentSettings.payments.bank.accountTitle;
  document.getElementById('bankAccount').value=currentSettings.payments.bank.accountNo;
  document.getElementById('bankIban').value=currentSettings.payments.bank.iban;
  document.getElementById('bankBranch').value=currentSettings.payments.bank.branch;
  document.getElementById('jcNumber').value=currentSettings.payments.jazzcash.number;
  document.getElementById('jcTitle').value=currentSettings.payments.jazzcash.title;
  document.getElementById('jcMerchant').value=currentSettings.payments.jazzcash.merchantId;
  document.getElementById('jcMode').value=currentSettings.payments.jazzcash.mode;
  document.getElementById('jcPassword').value=currentSettings.payments.jazzcash.password;
  document.getElementById('jcSalt').value=currentSettings.payments.jazzcash.salt;
  document.getElementById('epNumber').value=currentSettings.payments.easypaisa.number;
  document.getElementById('epTitle').value=currentSettings.payments.easypaisa.title;
  document.getElementById('epMerchant').value=currentSettings.payments.easypaisa.merchantId;
  document.getElementById('epMode').value=currentSettings.payments.easypaisa.mode;
  document.getElementById('pfMerchant').value=currentSettings.payments.payfast.merchantId;
  document.getElementById('pfHash').value=currentSettings.payments.payfast.secureHash;
  document.getElementById('pfMode').value=currentSettings.payments.payfast.mode;
  document.getElementById('pfFee').value=currentSettings.payments.payfast.feePercent;
  // Shipping
  document.getElementById('freeAbove').value=currentSettings.shipping.freeAbove;
  document.getElementById('defaultFee').value=currentSettings.shipping.defaultFee;
  document.getElementById('courier').value=currentSettings.shipping.courier;
  document.getElementById('leopardsKey').value=currentSettings.shipping.leopardsApiKey;
  // DB — FIXED: Postgres via DATABASE_URL env, no admin integration, guard missing elements — Postgres only
  const dbTypeEl = document.getElementById('dbType');
  if(dbTypeEl) dbTypeEl.value=currentSettings.database.type;
  // Update Postgres status indicators if present
  const pgUrlEl = document.getElementById('postgresUrl');
  if(pgUrlEl) pgUrlEl.value=currentSettings.database.postgresUrl||'';
  // Check live DB status — no drop on refresh
  setTimeout(()=>{ if(typeof checkLiveDbStatus==='function') checkLiveDbStatus(); }, 500);
  document.getElementById('dbStatus').innerHTML=`
    <div style="display:flex; gap:12px; flex-wrap:wrap">
      <span class="status-indicator"><span class="status-dot ${currentSettings.database.connected?'green':'red'}"></span>DB: ${currentSettings.database.type.toUpperCase()} ${currentSettings.database.connected?'(Connected)':'(File-based)'}</span>
      <span class="status-indicator">Products: ${allProducts.length}</span>
      <span class="status-indicator">Last Backup: ${currentSettings.database.lastBackup?new Date(currentSettings.database.lastBackup).toLocaleString():'Never'}</span>
    </div>
  `;
  // Logo handling
  document.getElementById('logoUrl').value=currentSettings.branding.logoUrl||'';
  document.getElementById('logoType').value=currentSettings.branding.logoType||'text';
  document.getElementById('logoWidth').value=currentSettings.branding.logoWidth||140;
  document.getElementById('logoStyle').value=currentSettings.branding.logoStyle||'text';
  if(currentSettings.branding.logoUrl){
    document.getElementById('logoPreview').innerHTML=`<img src="${currentSettings.branding.logoUrl}" style="width:100%; height:100%; object-fit:contain">`;
    document.getElementById('previewLogoImg').src=currentSettings.branding.logoUrl;
    document.getElementById('previewLogoWrap').style.display='grid';
    document.getElementById('previewLogoImg').style.width=(currentSettings.branding.logoWidth||140)+'px';
  }
  // Social links
  if(currentSettings.socialMedia){
    document.getElementById('socialInstagram').value=currentSettings.socialMedia.instagram||'';
    document.getElementById('socialFacebook').value=currentSettings.socialMedia.facebook||'';
    document.getElementById('socialTiktok').value=currentSettings.socialMedia.tiktok||'';
    document.getElementById('socialYoutube').value=currentSettings.socialMedia.youtube||'';
    document.getElementById('socialWhatsappChannel').value=currentSettings.socialMedia.whatsappChannel||'';
    loadSocialPosts();
  }
  // Login brand
  if(currentSettings.branding.logoUrl && currentSettings.branding.logoType!=='text'){
    document.getElementById('loginBrand').innerHTML=`<img src="${currentSettings.branding.logoUrl}" style="max-width:160px; max-height:50px; object-fit:contain"><div style="font-size:11px; color:var(--gold); margin-top:6px">${currentSettings.branding.fullName}</div>`;
    document.getElementById('sidebarBrand').innerHTML=`<img src="${currentSettings.branding.logoUrl}" style="max-width:120px; max-height:36px; object-fit:contain; margin-bottom:6px"><br>${currentSettings.branding.brandName}<span style="color:var(--gold)">${currentSettings.branding.brandAccent}</span>`;
  } else {
    document.getElementById('loginBrand').innerHTML=`${currentSettings.branding.brandName}<span style="color:var(--gold)">${currentSettings.branding.brandAccent}</span>`;
    document.getElementById('sidebarBrand').innerHTML=`${currentSettings.branding.brandName}<span style="color:var(--gold)">${currentSettings.branding.brandAccent}</span>`;
  }
}

function updateLivePreview(){
  const bn=document.getElementById('brandName')?.value||'LUXE';
  const ba=document.getElementById('brandAccent')?.value||'NOIR';
  const tg=document.getElementById('tagline')?.value||'Scent of Eternity';
  document.getElementById('previewText').innerHTML=`${bn}<span style="color:var(--gold)">${ba}</span>`;
  document.getElementById('previewTagline').textContent=tg;
}

document.getElementById('brandName')?.addEventListener('input', updateLivePreview);
document.getElementById('brandAccent')?.addEventListener('input', updateLivePreview);
document.getElementById('tagline')?.addEventListener('input', updateLivePreview);

function updateColorPreview(key, value){
  document.getElementById(`color-${key}-text`).value=value;
  document.getElementById(`prev-${key}`).style.background=value;
  document.documentElement.style.setProperty(`--preview-${key}`, value);
  if(key==='gold') document.getElementById('previewBottle').style.background=`linear-gradient(to bottom, ${value}, #0A0A0A)`;
}
function updateColorFromText(key, value){
  if(/^#[0-9A-F]{6}$/i.test(value)){
    document.getElementById(`color-${key}`).value=value;
    document.getElementById(`prev-${key}`).style.background=value;
    document.documentElement.style.setProperty(`--preview-${key}`, value);
  }
}

function applyPreset(preset){
  document.querySelectorAll('.preset').forEach(p=>p.classList.remove('active'));
  document.querySelector(`[data-preset="${preset}"]`).classList.add('active');
  const presets={
    'luxury-dark': {black:'#0A0A0A', gold:'#C5A880', cream:'#F9F6F0', charcoal:'#1A1A1A'},
    'minimal-light': {black:'#F9F6F0', gold:'#1A1A1A', cream:'#0A0A0A', charcoal:'#FFFFFF'},
    'feminine': {black:'#4A2545', gold:'#E8D5D0', cream:'#F9F6F0', charcoal:'#2D1A2A'},
    'royal': {black:'#0F1B2A', gold:'#D4AF37', cream:'#F5F3EF', charcoal:'#1A2A3A'}
  };
  const p=presets[preset];
  if(p){
    Object.keys(p).forEach(k=>{
      document.getElementById(`color-${k}`).value=p[k];
      document.getElementById(`color-${k}-text`).value=p[k];
      document.getElementById(`prev-${k}`).style.background=p[k];
      document.documentElement.style.setProperty(`--preview-${k}`, p[k]);
    });
  }
}

function previewTheme(){
  alert('Theme preview applied! Open homepage in new tab to see live colors. Save theme to make permanent.');
  window.open('/', '_blank');
}

// === NEW LUXURY THEME SYSTEM 4 Themes ===
const LUXURY_THEMES = {
  ivory: { name:'Ivory & Gold', bg:'#FAF6F0', text:'#2B2B2B', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#F2ECE2', border:'#E5DCCB', muted:'#6E6659', desc:'Default — Warm ivory with metallic gold (Light)' },
  blush: { name:'Rosewood Blush', bg:'#F7EDE7', text:'#3A2331', accent:'#C89A8E', secondary:'#A9808A', bgAlt:'#F0E0D8', border:'#E8D0C6', muted:'#8B6F7A', desc:'Soft blush with rosewood & dusty rose (Light)' },
  sage: { name:'Sage & Amber', bg:'#F6F3EB', text:'#28372B', accent:'#9CAF88', secondary:'#D4B978', bgAlt:'#EDE8D8', border:'#E0D9C3', muted:'#6E7A6B', desc:'Earthy sage with amber & forest (Light)' },
  pearl: { name:'Pearl & Bronze', bg:'#F9F7F4', text:'#1A1A1A', accent:'#9C7A4A', secondary:'#D9D4CC', bgAlt:'#F0EDE6', border:'#E8E2D5', muted:'#6E6E6E', desc:'Pearl white with bronze metallic (Light)' },
  noir: { name:'Noir Obsidian — Black', bg:'#0A0A0A', text:'#F9F6F0', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#1A1A1A', border:'rgba(201,169,97,0.15)', muted:'#9A9A9A', desc:'True black luxury #0A0A0A — User requested black background (Dark) — Applies to ALL pages' },
  obsidian: { name:'Obsidian Charcoal', bg:'#1A1A1A', text:'#F9F6F0', accent:'#C9A961', secondary:'#B8A48E', bgAlt:'#2A2A2A', border:'rgba(201,169,97,0.12)', muted:'#8A8A8A', desc:'Dark charcoal #1A1A1A — soft black (Dark)' },
  midnight: { name:'Midnight Blue', bg:'#0F1419', text:'#E8E6E1', accent:'#C9A961', secondary:'#8A9BA8', bgAlt:'#1A232E', border:'rgba(201,169,97,0.12)', muted:'#8A9BA8', desc:'Dark blue black #0F1419 — midnight luxury (Dark)' },
  crimson: { name:'Crimson Noir — Red Rose + Black', bg:'#0A0A0A', text:'#F9F6F0', accent:'#8B1A1A', secondary:'#C9A961', bgAlt:'#1A0A0A', border:'rgba(139,26,26,0.18)', muted:'#9A8A8A', desc:'Red rose #8B1A1A + True black #0A0A0A — NEW Red Rose + Black Theme — User requested' },
  roseNoir: { name:'Rose Noir — Deep Rose + Black', bg:'#0F0505', text:'#FDF0F0', accent:'#C0392B', secondary:'#C9A961', bgAlt:'#1E0A0A', border:'rgba(192,57,43,0.18)', muted:'#A88A8A', desc:'Deep rose red #C0392B + Black #0F0505 — Alternative red theme' },
  peachTeal: { name:'Peach Teal — Peach + Teal Blue', bg:'#FFF7ED', text:'#2D2A26', accent:'#0D7377', secondary:'#FF8C69', bgAlt:'#FFE5D0', border:'#FFDAB9', muted:'#8A7A6E', desc:'Warm peach #FFF7ED with teal #0D7377 — Fresh luxury (Light)' },
  pinkTeal: { name:'Pink Teal — Pink + Teal Blue', bg:'#FDF2F8', text:'#2B1A2B', accent:'#0D7377', secondary:'#EC4899', bgAlt:'#FCE7F3', border:'#F9A8D4', muted:'#9A6B8A', desc:'Soft pink #FDF2F8 with teal #0D7377 + pink #EC4899 — Modern feminine luxury (Light)' },
  peachBloom: { name:'Peach Bloom — Peach + Teal + Pink', bg:'#FFEDD5', text:'#3A2A1A', accent:'#14B8A6', secondary:'#FB7185', bgAlt:'#FFE4B5', border:'#FDBA74', muted:'#9A7A5A', desc:'Peach #FFEDD5 with teal #14B8A6 and pink bloom — Vibrant peach teal pink combo (Light)' },
  midnightRoyal: { name:'Midnight Royal — Navy + Royal Blue + Beige', bg:'#F5EFE6', text:'#111111', accent:'#2A5BDB', secondary:'#0B1F3A', bgAlt:'#E2D8C7', border:'#E2D8C7', muted:'#C9A0A0', desc:'Palette 1 — Midnight Royal: Sophisticated corporate-premium, navy foundation with royal blue accents on warm beige. Luxury SaaS, fintech.' },
  ivoryNoir: { name:'Ivory Noir — Black + Beige + Dusty Pink', bg:'#EFE7DA', text:'#0D0D0D', accent:'#B57E8A', secondary:'#1A1A1A', bgAlt:'#E2D8C7', border:'#D9C9A8', muted:'#B57E8A', desc:'Palette 2 — Ivory Noir: High-contrast editorial, black base with beige warmth and dusty pink softness. Fashion, magazines.' },
  royalCream: { name:'Royal Cream — Cream + Royal Blue', bg:'#FAF3E7', text:'#1C1C1C', accent:'#1E40AF', secondary:'#0F172A', bgAlt:'#E7D8BD', border:'#E7D8BD', muted:'#D8A7B1', desc:'Palette 3 — Royal Cream: Approachable premium, cream canvas with royal blue confidence. SaaS dashboards, education.' },
  blushNavy: { name:'Blush Navy — Dark Pink + Navy', bg:'#F3E8DD', text:'#141414', accent:'#B0466A', secondary:'#0A1A33', bgAlt:'#E9DCC9', border:'#E9DCC9', muted:'#B0466A', desc:'Palette 4 — Blush Navy: Feminine premium, darker pink + navy — elegant and modern. Beauty, wellness, boutique hotels.' },
  deepHarbor: { name:'Deep Harbor — Navy + Royal Blue + Beige', bg:'#E4D5B7', text:'#08172E', accent:'#2E5FE8', secondary:'#0F2547', bgAlt:'#D9C9A8', border:'#D9C9A8', muted:'#A8788A', desc:'Palette 5 — Deep Harbor: Masculine, nautical, strong. Navy + royal blue + black with minimal beige. Tech startups, premium finance.' },
  beigeBoutique: { name:'Beige Boutique — Warm Beige + Black + Pink', bg:'#E9DCC9', text:'#0E0E0E', accent:'#2244CC', secondary:'#132B4E', bgAlt:'#FBF7F0', border:'#D9C9A8', muted:'#C9929B', desc:'Palette 6 — Beige Boutique: Warm, luxurious, minimal. Beige-dominant with black accents and pink highlights. Interior, jewelry.' },
  cobaltNoir: { name:'Cobalt Noir — Black + Royal Blue + Beige', bg:'#D9C9A8', text:'#0A0A0A', accent:'#1D4ED8', secondary:'#0B1E3D', bgAlt:'#E9DCC9', border:'#D9C9A8', muted:'#C48A9A', desc:'Palette 7 — Cobalt Noir: Bold and modern. Black + royal blue dominate; beige softens. Creative agencies, music, gaming.' },
  roseInk: { name:'Rose Ink — Dusty Pink + Ink Black + Navy', bg:'#F0E1DA', text:'#101010', accent:'#B4738A', secondary:'#0F1E3D', bgAlt:'#E9DCC9', border:'#E9DCC9', muted:'#B4738A', desc:'Palette 8 — Rose Ink: Soft premium. Dusty pink meets ink black with navy depth. Cosmetics, wedding, personal branding.' },
  empireBeige: { name:'Empire Beige — Antique Beige + Navy + Black', bg:'#E7D8BD', text:'#111111', accent:'#2C4FD4', secondary:'#0A1C3C', bgAlt:'#F9F4E8', border:'#D9C9A8', muted:'#B98C97', desc:'Palette 9 — Empire Beige: Old-money aesthetic. Beige, navy, black — timeless and authoritative. Law, private banking, luxury real estate.' },
  velvetDusk: { name:'Velvet Dusk — Navy + Pink + Royal Blue', bg:'#E6D2B0', text:'#0C1B33', accent:'#3A6EE8', secondary:'#142B4F', bgAlt:'#D9C9A8', border:'#D9C9A8', muted:'#C98A96', desc:'Palette 10 — Velvet Dusk: Rich, moody, romantic. Navy + pink + royal blue for distinctive premium feel. Premium portfolios, luxury e-commerce.' },
  midnightRoyalDark: { name:'Midnight Royal Dark — Navy Base', bg:'#0B1F3A', text:'#F5EFE6', accent:'#2A5BDB', secondary:'#C9A0A0', bgAlt:'#132B4E', border:'rgba(42,91,219,0.2)', muted:'#C9A0A0', desc:'Palette 1 Dark — Dark counterpart: Navy #0B1F3A base with royal blue and beige accents. Premium dark mode.' },
  ivoryNoirDark: { name:'Ivory Noir Dark — Black Base', bg:'#0D0D0D', text:'#FAFAFA', accent:'#B57E8A', secondary:'#EFE7DA', bgAlt:'#1A1A1A', border:'rgba(181,126,138,0.18)', muted:'#C9A0A0', desc:'Palette 2 Dark — True black #0D0D0D base with beige and dusty pink. Fashion dark editorial.' },
  royalCreamDark: { name:'Royal Cream Dark — Deep Navy Base', bg:'#0F172A', text:'#FAF3E7', accent:'#3B6FE0', secondary:'#D8A7B1', bgAlt:'#1E293B', border:'rgba(59,111,224,0.18)', muted:'#D8A7B1', desc:'Palette 3 Dark — Deep navy #0F172A base with royal blue and cream. SaaS dark dashboards.' },
  blushNavyDark: { name:'Blush Navy Dark — Navy Base', bg:'#0A1A33', text:'#F3E8DD', accent:'#B0466A', secondary:'#3B6FE0', bgAlt:'#132B4E', border:'rgba(176,70,106,0.2)', muted:'#C9929B', desc:'Palette 4 Dark — Navy #0A1A33 base with dark pink and royal blue. Beauty dark premium.' },
  deepHarborDark: { name:'Deep Harbor Dark — Dark Navy Base', bg:'#08172E', text:'#F8F8F8', accent:'#2E5FE8', secondary:'#E4D5B7', bgAlt:'#0F2547', border:'rgba(46,95,232,0.2)', muted:'#A8788A', desc:'Palette 5 Dark — Deep Harbor Dark: Dark navy #08172E base, royal blue primary, beige accent, white text. Original dark design.' },
  beigeBoutiqueDark: { name:'Beige Boutique Dark — Black Base', bg:'#0E0E0E', text:'#FBF7F0', accent:'#2244CC', secondary:'#E9DCC9', bgAlt:'#1B1B1B', border:'rgba(34,68,204,0.18)', muted:'#C9929B', desc:'Palette 6 Dark — Black #0E0E0E base with beige and royal blue. Interior dark luxury.' },
  cobaltNoirDark: { name:'Cobalt Noir Dark — Black Base', bg:'#0A0A0A', text:'#FFFFFF', accent:'#1D4ED8', secondary:'#0B1E3D', bgAlt:'#1B1B1B', border:'rgba(29,78,216,0.18)', muted:'#C48A9A', desc:'Palette 7 Dark — Cobalt Noir Dark: Black #0A0A0A base, charcoal surface, royal blue primary, beige accent. Bold dark.' },
  roseInkDark: { name:'Rose Ink Dark — Ink Black Base', bg:'#101010', text:'#F0E1DA', accent:'#B4738A', secondary:'#3157D6', bgAlt:'#1B1B1B', border:'rgba(180,115,138,0.18)', muted:'#C48A9A', desc:'Palette 8 Dark — Ink black #101010 base with dusty pink and navy. Cosmetics dark premium.' },
  empireBeigeDark: { name:'Empire Beige Dark — Deep Navy Base', bg:'#0A1C3C', text:'#F9F4E8', accent:'#2C4FD4', secondary:'#E7D8BD', bgAlt:'#132B4E', border:'rgba(44,79,212,0.18)', muted:'#B98C97', desc:'Palette 9 Dark — Deep navy #0A1C3C base with antique beige and royal blue. Old-money dark.' },
  velvetDuskDark: { name:'Velvet Dusk Dark — Dark Navy Base', bg:'#0C1B33', text:'#F5F5F5', accent:'#3A6EE8', secondary:'#C98A96', bgAlt:'#142B4F', border:'rgba(58,110,232,0.18)', muted:'#C98A96', desc:'Palette 10 Dark — Velvet Dusk Dark: Dark navy #0C1B33 base, deep navy surface, royal blue primary, dusty pink accent, beige highlight. Original dark design.' }
};

function renderLuxuryThemeCards(){
  const container=document.getElementById('luxuryThemeCards');
  if(!container) return;
  const current=localStorage.getItem('luxe_theme')||currentSettings?.theme?.selected||'ivory';
  container.innerHTML=Object.entries(LUXURY_THEMES).map(([key,t])=>{
    const isActive=current===key;
    return `<div class="theme-option-card ${isActive?'active':''}" onclick="applyLuxuryTheme('${key}')" data-theme-card="${key}">
      <div style="display:flex; align-items:center; gap:10px">
        <span style="width:28px; height:28px; border-radius:50%; background:${t.bg}; border:2px solid ${t.border}; display:grid; place-items:center; font-size:14px; box-shadow:inset 0 0 0 2px ${t.accent}20">✦</span>
        <div>
          <div style="font-weight:700; font-size:13px; color:#F9F6F0">${t.name} ${isActive?'✓':''}</div>
          <div style="font-size:10px; color:var(--gray); margin-top:2px">${t.desc}</div>
          <div style="font-size:9px; font-family:monospace; color:var(--gray); margin-top:4px">BG ${t.bg} • Text ${t.text} • Accent ${t.accent} • Sec ${t.secondary}</div>
        </div>
      </div>
      <div class="theme-colors">
        <span style="background:${t.bg}; border-color:${t.border}" title="BG ${t.bg}"></span>
        <span style="background:${t.text}" title="Text ${t.text}"></span>
        <span style="background:${t.accent}" title="Accent ${t.accent}"></span>
        <span style="background:${t.secondary}" title="Secondary ${t.secondary}"></span>
        <span style="background:${t.bgAlt}; border-color:${t.border}" title="Alt ${t.bgAlt}"></span>
      </div>
    </div>`;
  }).join('');
}

function applyLuxuryTheme(themeName){
  if(!LUXURY_THEMES[themeName]) themeName='ivory';
  const t=LUXURY_THEMES[themeName];
  // Update data-theme on root — uses theme.css high specificity
  document.documentElement.setAttribute('data-theme', themeName);
  document.body.setAttribute('data-theme', themeName);
  localStorage.setItem('luxe_theme', themeName);
  // Update dropdown
  const sel=document.getElementById('luxuryThemeSelect');
  if(sel) sel.value=themeName;
  // Update live preview card active
  document.querySelectorAll('[data-theme-card]').forEach(el=>{
    el.classList.toggle('active', el.dataset.themeCard===themeName);
  });
  // Update live preview details
  const labelEl=document.getElementById('currentThemeLabel');
  if(labelEl) labelEl.textContent=t.name;
  const bgEl=document.getElementById('previewBgHex');
  if(bgEl) bgEl.textContent=t.bg;
  const textEl=document.getElementById('previewTextHex');
  if(textEl) textEl.textContent=t.text;
  const accEl=document.getElementById('previewAccentHex');
  if(accEl) accEl.textContent=t.accent;

  // Update luxuryLivePreview inline styles to reflect theme (buttons/text/background)
  const preview=document.getElementById('luxuryLivePreview');
  if(preview){
    preview.style.setProperty('--color-bg', t.bg);
    preview.style.setProperty('--color-text', t.text);
    preview.style.setProperty('--color-accent', t.accent);
    preview.style.setProperty('--color-border', t.border);
    preview.style.setProperty('--color-bg-alt', t.bgAlt);
    // Force inline update for demo blocks
    preview.querySelectorAll('[data-preview-bg]').forEach(el=>el.style.background=t.bg);
  }

  // Also update admin page itself if theme.css loaded
  if(window.LUXE_THEME){
    window.LUXE_THEME.apply(themeName);
  } else {
    // Fallback set CSS vars on :root for admin dark theme preview
    document.documentElement.style.setProperty('--gold', t.accent);
  }

  showToast(`🎨 Theme Preview: ${t.name} — ${t.bg} / ${t.text} / ${t.accent}. Click Save to make permanent`, 'info');
  console.log(`🎨 Luxury theme applied: ${t.name}`, t);
}

async function saveLuxuryTheme(){
  const themeName=document.getElementById('luxuryThemeSelect').value||localStorage.getItem('luxe_theme')||'ivory';
  if(!LUXURY_THEMES[themeName]){ showToast('Invalid theme selected','error'); return; }
  const t=LUXURY_THEMES[themeName];
  try{
    // Save to backend /api/settings/theme and /api/admin/settings/theme both
    const payload={ selected: themeName, mode: themeName, active: themeName, colors: { bg:t.bg, text:t.text, accent:t.accent, secondary:t.secondary, bgAlt:t.bgAlt, border:t.border, textMuted:t.muted } };
    // Try new endpoint
    await fetch('/api/settings/theme',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({theme:themeName, colors:payload.colors})}).catch(()=>{});
    // Try admin endpoint
    const data=await safeFetch('/api/admin/settings/theme',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({ selected:themeName, active:themeName, luxuryTheme:themeName, ...payload.colors, black:t.text, gold:t.accent, cream:t.bg, charcoal:t.bgAlt, luxury:true })}).catch(async e=>{
      // fallback to old theme endpoint with new format
      const r=await fetch('/api/admin/settings/theme',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      return r.json();
    });
    showToast(`✅ Luxury Theme Saved: ${t.name} — Whole site now uses ${t.bg} / ${t.accent}. Refresh store to see`, 'success');
    localStorage.setItem('luxe_theme', themeName);
    if(data && data.settings) currentSettings=data.settings;
    // Update backend settings.json via /api/settings if available
    renderLuxuryThemeCards();
  }catch(e){
    showToast('Failed to save luxury theme: '+e.message+' — Saved locally, will sync on refresh','warning');
    localStorage.setItem('luxe_theme', themeName);
  }
}

function previewLuxuryTheme(){
  const themeName=document.getElementById('luxuryThemeSelect').value||localStorage.getItem('luxe_theme')||'ivory';
  applyLuxuryTheme(themeName);
  // Open homepage preview in new tab with theme param
  const t=LUXURY_THEMES[themeName];
  alert(`Live Preview: ${t.name}\n\nBG: ${t.bg}\nText: ${t.text}\nAccent: ${t.accent} (buttons hover, dividers, icons)\nSecondary: ${t.secondary}\n\n• Headings use Playfair Display serif\n• Accent reserved for small UI elements\n• Whole site uses var(--color-*) not hardcoded hex\n\nOpening homepage in new tab — theme persists via localStorage`);
  window.open('/?theme='+themeName, '_blank');
}

function resetLuxuryTheme(){
  applyLuxuryTheme('ivory');
  document.getElementById('luxuryThemeSelect').value='ivory';
  showToast('Reset to Ivory & Gold #FAF6F0 / #C9A961 — Default luxury theme','info');
}

// Initialize luxury theme cards on load
document.addEventListener('DOMContentLoaded', ()=>{
  setTimeout(()=>{
    renderLuxuryThemeCards();
    const saved=localStorage.getItem('luxe_theme')||'ivory';
    const sel=document.getElementById('luxuryThemeSelect');
    if(sel) sel.value=saved;
    applyLuxuryTheme(saved);
  }, 300);
});

// Save functions - Branding with Logo + Toaster + Validation
async function saveBranding(){
  const brandName=document.getElementById('brandName').value.trim();
  const brandAccent=document.getElementById('brandAccent').value.trim();
  const fullName=document.getElementById('fullName').value.trim();
  const tagline=document.getElementById('tagline').value.trim();
  if(!brandName){ showToast('Brand First Part is required (e.g. LUXE)', 'warning'); return; }
  if(!brandAccent){ showToast('Brand Second Part is required (e.g. NOIR)', 'warning'); return; }
  if(!fullName){ showToast('Full Brand Name is required', 'warning'); return; }
  const payload={
    brandName, brandAccent, fullName, tagline,
    description: document.getElementById('brandDesc').value.trim(),
    logoUrl: document.getElementById('logoUrl').value.trim(),
    logoType: document.getElementById('logoType').value,
    logoWidth: parseInt(document.getElementById('logoWidth').value)||140,
    logoStyle: document.getElementById('logoStyle').value
  };
  try{
    const data=await safeFetch('/api/admin/settings/branding',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(data.success){
      showToast(`Brand Identity + Logo Saved! Type: ${payload.logoType} — Universal for all visitors!`, 'success');
      currentSettings=data.settings;
      loadSettings();
      // Trigger universal navbar/footer update for all tabs + same tab
      localStorage.setItem('luxe_branding_updated', Date.now().toString());
      window.dispatchEvent(new CustomEvent('luxeBrandingUpdated',{detail: data.settings.branding}));
      // Also update admin sidebar brand immediately
      if(data.settings.branding){
        const b=data.settings.branding;
        document.querySelectorAll('.logo').forEach(el=>{ el.innerHTML=`${b.brandName}<span style="color:var(--gold)">${b.brandAccent}</span>`; });
      }
    }
  }catch(e){ showToast('Failed to save branding: '+e.message, 'error'); }
}

async function uploadLogo(){
  const fileInput=document.getElementById('logoFile');
  if(!fileInput.files[0]) return alert('Select logo image first');
  const formData=new FormData();
  formData.append('image', fileInput.files[0]);
  document.getElementById('logoUploadStatus').textContent='⏳ Uploading...';
  try{
    const res=await fetch('/api/admin/upload',{method:'POST',body:formData});
    const data=await res.json();
    if(data.success){
      document.getElementById('logoUploadStatus').textContent='✅ Uploaded: '+data.url;
      document.getElementById('logoUrl').value=data.url;
      document.getElementById('logoPreview').innerHTML=`<img src="${data.url}" style="width:100%; height:100%; object-fit:contain">`;
      document.getElementById('previewLogoImg').src=data.url;
      document.getElementById('previewLogoWrap').style.display='grid';
    } else {
      document.getElementById('logoUploadStatus').textContent='❌ '+data.message;
    }
  }catch(e){ document.getElementById('logoUploadStatus').textContent='❌ '+e.message; }
}
document.getElementById('logoUrl')?.addEventListener('input',(e)=>{
  if(e.target.value){
    document.getElementById('logoPreview').innerHTML=`<img src="${e.target.value}" style="width:100%; height:100%; object-fit:contain" onerror="this.parentElement.innerHTML='<span style=\\'font-size:9px\\'>Invalid URL</span>'">`;
    document.getElementById('previewLogoImg').src=e.target.value;
    document.getElementById('previewLogoWrap').style.display='grid';
  }
});

// Social Media Functions
async function saveSocialLinks(){
  const instagram=document.getElementById('socialInstagram').value.trim();
  if(!instagram){ showToast('Instagram URL is required', 'warning'); return; }
  const payload={
    instagram,
    facebook: document.getElementById('socialFacebook').value.trim(),
    tiktok: document.getElementById('socialTiktok').value.trim(),
    youtube: document.getElementById('socialYoutube').value.trim(),
    whatsappChannel: document.getElementById('socialWhatsappChannel').value.trim()
  };
  try{
    const data=await safeFetch('/api/admin/settings/social',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(data.success){ showToast('Social Links Saved! Homepage Instagram section now uses these links', 'success'); currentSettings=data.settings; }
  }catch(e){ showToast('Failed to save social links: '+e.message+' — Ensure /api/admin/settings/social exists', 'error'); }
}

async function uploadSocialPostImage(){
  const fileInput=document.getElementById('postImageFile');
  if(!fileInput.files[0]) return alert('Select image');
  const formData=new FormData();
  formData.append('image', fileInput.files[0]);
  document.getElementById('postUploadStatus').textContent='⏳ Uploading...';
  const res=await fetch('/api/admin/upload',{method:'POST',body:formData});
  const data=await res.json();
  if(data.success){
    document.getElementById('postUploadStatus').textContent='✅ '+data.url;
    document.getElementById('postImage').value=data.url;
    document.getElementById('postImagePreview').innerHTML=`<img src="${data.url}" style="width:100%; height:100%; object-fit:cover">`;
  } else {
    document.getElementById('postUploadStatus').textContent='❌ '+data.message;
  }
}
document.getElementById('postImage')?.addEventListener('input',(e)=>{
  document.getElementById('postImagePreview').innerHTML=`<img src="${e.target.value}" style="width:100%; height:100%; object-fit:cover" onerror="this.parentElement.innerHTML='<span style=\\'font-size:9px\\'>Invalid</span>'">`;
});

async function addSocialPost(){
  const image=document.getElementById('postImage').value.trim()||'/assets/bottle-black.png';
  const caption=document.getElementById('postCaption').value.trim();
  if(!caption){ showToast('Caption is required (e.g. Noir Eclipse — Customer Review)', 'warning'); document.getElementById('postCaption').focus(); return; }
  if(!image){ showToast('Post Image is required — upload or paste URL', 'warning'); return; }
  const payload={
    image, caption,
    link: document.getElementById('postLink').value.trim()||currentSettings.socialMedia.instagram,
    type: document.getElementById('postType').value,
    featured: true
  };
  try{
    const data=await safeFetch('/api/admin/social/posts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(data.success){
      showToast(`Social Post Added! Type: ${payload.type} — Homepage Instagram grid updated`, 'success');
      document.getElementById('postCaption').value='';
      document.getElementById('postLink').value='';
      document.getElementById('postImage').value='';
      document.getElementById('postImagePreview').innerHTML='<span style="font-size:9px; color:var(--gray)">Preview</span>';
      loadSocialPosts();
    }
  }catch(e){ showToast('Failed to add social post: '+e.message, 'error'); }
}

async function loadSocialPosts(){
  const res=await fetch('/api/social');
  const data=await res.json();
  const posts=data.social.posts||[];
  // Grid preview 6 tiles
  document.getElementById('socialPostsGrid').innerHTML=posts.slice(0,6).map(p=>{
    if(p.type==='follow'){
      return `<div style="aspect-ratio:1; background:var(--gold); display:grid; place-items:center; color:var(--black); font-weight:700; font-size:11px; text-align:center; letter-spacing:0.1em; cursor:pointer" onclick="window.open('${p.link}','_blank')">${p.caption.replace('\\n','<br>')}<br>→</div>`;
    }
    return `<div style="aspect-ratio:1; background:rgba(255,255,255,0.03); border:1px solid rgba(197,168,128,0.08); position:relative; overflow:hidden; cursor:pointer" onclick="window.open('${p.link}','_blank')"><img src="${p.image}" style="width:100%; height:100%; object-fit:cover" onerror="this.src='/assets/bottle-black.png'"><div style="position:absolute; bottom:0; left:0; right:0; background:linear-gradient(transparent, rgba(0,0,0,0.8)); padding:8px; font-size:9px; color:white">${p.caption}<br><span style="opacity:0.7">${p.type}</span></div></div>`;
  }).join('');
  // Table
  document.getElementById('socialPostsTable').innerHTML=posts.map(p=>`
    <tr>
      <td><img src="${p.image}" style="width:40px; height:40px; object-fit:cover; border-radius:6px" onerror="this.src='/assets/bottle-black.png'"></td>
      <td><strong>${p.caption}</strong><br><span style="font-size:10px; color:var(--gray)">${p.type}</span></td>
      <td><a href="${p.link}" target="_blank" style="font-size:11px; color:var(--gold)">${p.link.slice(0,30)}...</a></td>
      <td>${p.featured?'<span class="badge badge-paid">Featured</span>':'<span style="font-size:11px; color:var(--gray)">Hidden</span>'}</td>
      <td><button class="btn-sm" onclick="editSocialPost(${p.id})">Edit</button><button class="btn-sm btn-danger" onclick="deleteSocialPost(${p.id})">Delete</button></td>
    </tr>
  `).join('');
}

async function deleteSocialPost(id){
  if(!confirm('Delete this social post?')) return;
  await fetch('/api/admin/social/posts/'+id,{method:'DELETE'});
  loadSocialPosts();
}
async function editSocialPost(id){
  const res=await fetch('/api/social');
  const data=await res.json();
  const post=data.social.posts.find(p=>p.id==id);
  if(!post) return;
  const newCaption=prompt('New caption:', post.caption);
  if(newCaption===null) return;
  const newLink=prompt('New link:', post.link);
  if(newLink===null) return;
  await fetch('/api/admin/social/posts/'+id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({caption:newCaption, link:newLink})});
  loadSocialPosts();
}

async function saveTheme(){
  const payload={
    black: document.getElementById('color-black').value,
    gold: document.getElementById('color-gold').value,
    cream: document.getElementById('color-cream').value,
    charcoal: document.getElementById('color-charcoal').value
  };
  try{
    const data=await safeFetch('/api/admin/settings/theme',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(data.success){ showToast(`Theme Saved! Colors updated: ${payload.gold} on ${payload.black} — Refresh store to see`, 'success'); }
  }catch(e){ showToast('Failed to save theme: '+e.message, 'error'); }
}

async function saveContact(){
  const address=document.getElementById('contactAddress').value.trim();
  const phone=document.getElementById('contactPhone').value.trim();
  if(!address){ showToast('Store Address is required', 'warning'); return; }
  if(!phone){ showToast('Phone is required', 'warning'); return; }
  const payload={
    address, 
    city: document.getElementById('contactCity')?.value.trim() || 'Lahore',
    country: document.getElementById('contactCountry')?.value.trim() || 'Pakistan',
    phone, 
    mobile: document.getElementById('contactMobile')?.value.trim() || phone,
    whatsapp: document.getElementById('contactWhatsapp').value.trim(),
    whatsappLink: document.getElementById('contactWhatsappLink')?.value.trim() || `https://wa.me/${document.getElementById('contactWhatsapp').value.trim().replace(/[^0-9]/g,'')}`,
    email: document.getElementById('contactEmail').value.trim(),
    supportEmail: document.getElementById('contactSupportEmail')?.value.trim() || document.getElementById('contactEmail').value.trim(),
    instagram: document.getElementById('contactInstagram').value.trim(),
    googleMapUrl: document.getElementById('contactGoogleMapUrl')?.value.trim() || `https://maps.google.com/?q=${encodeURIComponent(address)}`,
    googleMapEmbed: document.getElementById('contactGoogleMapEmbed')?.value.trim() || '',
    latitude: document.getElementById('contactLatitude')?.value.trim() || '',
    longitude: document.getElementById('contactLongitude')?.value.trim() || '',
    workingHours: document.getElementById('contactWorkingHours')?.value.trim() || 'Mon-Sat: 10AM - 8PM',
    showMap: (document.getElementById('contactShowMap')?.value === 'true')
  };
  try{
    const data=await safeFetch('/api/admin/settings/contact',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(data.success){
      showToast('✅ Company Details Saved Universally! Footer, contact page, checkout, map, WhatsApp now show updated info for ALL visitors without login', 'success');
      localStorage.setItem('luxe_contact_updated', Date.now());
      // Preview
      document.getElementById('contactPreview').innerHTML=`
        <div style="padding:12px; background:rgba(76,175,80,0.08); border-radius:8px; border:1px solid rgba(76,175,80,0.2)">
          <strong>Saved:</strong> ${payload.address} | ${payload.phone} | ${payload.email}<br>
          <strong>Map:</strong> <a href="${payload.googleMapUrl}" target="_blank" style="color:var(--gold)">${payload.googleMapUrl}</a><br>
          <strong>WhatsApp:</strong> ${payload.whatsapp} | <a href="${payload.whatsappLink}" target="_blank" style="color:#25D366">Open WhatsApp</a>
        </div>
      `;
    }
  }catch(e){ showToast('Failed to save contact: '+e.message, 'error'); }
}

function previewContact(){
  const address=document.getElementById('contactAddress').value;
  const mapUrl=document.getElementById('contactGoogleMapUrl').value || `https://maps.google.com/?q=${encodeURIComponent(address)}`;
  window.open(mapUrl, '_blank');
  window.open('/contact', '_blank');
}

function togglePayment(type){
  const toggle=document.getElementById(`toggle-${type}`);
  toggle.classList.toggle('active');
}

async function savePayments(){
  const payload={
    cod: { cities: document.getElementById('codCities').value, fee: parseInt(document.getElementById('codFee').value), enabled: document.getElementById('toggle-cod').classList.contains('active') },
    bank: { bankName: document.getElementById('bankName').value, accountTitle: document.getElementById('bankTitle').value, accountNo: document.getElementById('bankAccount').value, iban: document.getElementById('bankIban').value, branch: document.getElementById('bankBranch').value, enabled: document.getElementById('toggle-bank').classList.contains('active') },
    jazzcash: { number: document.getElementById('jcNumber').value, title: document.getElementById('jcTitle').value, merchantId: document.getElementById('jcMerchant').value, mode: document.getElementById('jcMode').value, password: document.getElementById('jcPassword').value, salt: document.getElementById('jcSalt').value, enabled: document.getElementById('toggle-jazzcash').classList.contains('active') },
    easypaisa: { number: document.getElementById('epNumber').value, title: document.getElementById('epTitle').value, merchantId: document.getElementById('epMerchant').value, mode: document.getElementById('epMode').value, enabled: document.getElementById('toggle-easypaisa').classList.contains('active') },
    payfast: { merchantId: document.getElementById('pfMerchant').value, secureHash: document.getElementById('pfHash').value, mode: document.getElementById('pfMode').value, feePercent: parseFloat(document.getElementById('pfFee').value), enabled: document.getElementById('toggle-payfast').classList.contains('active') }
  };
  const res=await fetch('/api/admin/settings/payments',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  const data=await res.json();
  if(data.success) alert('✅ All Payment Accounts Saved! Checkout page now shows YOUR bank numbers.');
}

async function saveShipping(){
  const payload={
    freeAbove: parseInt(document.getElementById('freeAbove').value),
    defaultFee: parseInt(document.getElementById('defaultFee').value),
    courier: document.getElementById('courier').value,
    leopardsApiKey: document.getElementById('leopardsKey').value
  };
  const res=await fetch('/api/admin/settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({section:'shipping', data:payload})});
  if((await res.json()).success) alert('✅ Shipping Saved!');
}

async function checkLiveDbStatus(){
  const el=document.getElementById('dbLiveStatus');
  el.innerHTML='⏳ Checking live Postgres status via DATABASE_URL env (no admin integration)...';
  try{
    const res=await fetch('/api/database/status');
    const data=await res.json();
    el.innerHTML=`
      <strong>Live Status:</strong> ${data.connected?'✅ Connected':'❌ Disconnected'} (${data.readyStateText})<br>
      Type: ${data.type} | DB: ${data.dbName||'postgres'}<br>
      Env DATABASE_URL: ${data.envUriExists?(data.envUriValid?'✅ Valid — from env':'⚠️ Invalid'):'❌ Missing — set in Vercel env'}<br>
      Flag: ${data.isPostgresConnectedFlag?'Connected':'Disconnected'}<br>
      <span style="color:${data.connected?'#4CAF50':'#FF5252'}">${data.message}</span><br>
      <small style="color:var(--gray)">${data.note||'Postgres via DATABASE_URL env, always from env, no admin integration'}</small>
    `;
    document.getElementById('dbStatus').innerHTML=`
      <span class="status-indicator"><span class="status-dot ${data.connected?'green':'red'}"></span>DB: ${data.type.toUpperCase()} ${data.connected?'(Connected via DATABASE_URL env — No Drop)':'(File-based / Disconnected — set DATABASE_URL env)'}</span><br>
      <span class="status-indicator">ReadyState: ${data.readyState} (${data.readyStateText}) | Source: ${data.type==='postgres'?'Postgres env':'File'}</span>
    `;
  }catch(e){ el.innerHTML='❌ Failed to check: '+e.message; }
}

async function reconnectDb(){
  const el=document.getElementById('postgresResult');
  el.innerHTML='⏳ Reconnecting Postgres via DATABASE_URL env...';
  try{
    const res=await fetch('/api/database/reconnect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({})});
    const data=await res.json();
    el.innerHTML=data.success?`✅ ${data.message}<br>Live: ${data.liveStatus.readyStateText} | Type: ${data.liveStatus.type||'postgres'}`:`❌ ${data.message}`;
    checkLiveDbStatus();
    loadSettings();
  }catch(e){ el.innerHTML='❌ Reconnect failed: '+e.message; }
}

async function testPostgres(){
  // Postgres only
  const el=document.getElementById('postgresResult');
  el.innerHTML='⏳ Checking Postgres via DATABASE_URL env...';
  try{
    const res=await fetch('/api/admin/database/test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({})});
    const data=await res.json();
    let html = data.success?`✅ ${data.message}`:`❌ ${data.message}`;
    if(data.liveStatus) html+=`<br><small>Live: ${data.liveStatus.readyStateText} | Type: ${data.liveStatus.type||'postgres'}</small>`;
    if(data.tip) html+=`<br><br><div style="background:rgba(59,130,246,0.1); padding:8px; border-radius:6px; border:1px solid rgba(59,130,246,0.3)"><strong>Vercel Postgres Tip:</strong> ${data.tip}</div>`;
    el.innerHTML=html;
    if(data.success) checkLiveDbStatus();
  }catch(e){ el.innerHTML='❌ Check failed: '+e.message; }
}
// Postgres only — use testPostgres()

async function savePostgres(){
  // Postgres via env only — Postgres only
  const el=document.getElementById('postgresResult');
  el.innerHTML='⚠️ Now uses Postgres via DATABASE_URL env var always from env.<br>Set DATABASE_URL in Vercel Dashboard > Settings > Environment Variables.<br>Example: postgres://user:pass@host:5432/db?sslmode=require';
  alert('ℹ️ Now uses Postgres via DATABASE_URL env var always from env. Set DATABASE_URL in Vercel env vars, redeploy. No admin integration needed.');
  checkLiveDbStatus();
}
// Postgres only — use savePostgres()

function switchDbType(type){
  // FIXED: Switch removed — always Postgres via env
  alert('⚠️ Database switch via admin removed as requested. Now always uses Postgres via DATABASE_URL env var from Vercel. Set DATABASE_URL in Vercel env vars. Current: '+ (currentSettings?.database?.type||'file'));
}

async function backupData(){
  try{
    const res=await fetch('/api/admin/database/backup',{method:'POST'});
    const data=await res.json();
    if(data.success) alert('✅ Backup created: '+data.file+'\n'+(data.postgresBackup||'')+'\nNote: '+(data.note||'Postgres via env'));
    else alert('❌ Backup failed: '+(data.message||'unknown'));
  }catch(e){ alert('❌ Backup failed: '+e.message); }
}

async function resetSettings(){
  if(!confirm('Reset all branding, colors, payments to defaults?')) return;
  const res=await fetch('/api/admin/settings',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(defaultSettings)});
  if((await res.json()).success){ alert('Reset done'); location.reload(); }
}

function testPayments(){
  alert('🧪 Payment Test:\n\n1. Go to homepage → Add to cart → Checkout\n2. Try JazzCash → OTP 123456\n3. Try PayFast → Card 4242...\n4. Check Admin → Payments tab\n\nAll using YOUR saved numbers from Bank & Payments tab.');
}

// Dashboard etc
async function loadDashboard(){
  const res=await fetch('/api/admin/stats');
  const data=await res.json();
  const s=data.stats;
  document.getElementById('statsGrid').innerHTML=`
    <div class="stat-card"><h4>Total Revenue</h4><div class="value">Rs. ${s.totalRevenue.toLocaleString()}</div><div class="sub">${s.totalOrders} orders • ${s.dbType.toUpperCase()}</div></div>
    <div class="stat-card"><h4>Total Orders</h4><div class="value">${s.totalOrders}</div><div class="sub">${s.pendingOrders} pending • ${s.lowStock} low stock</div></div>
    <div class="stat-card"><h4>Products</h4><div class="value">${s.totalProducts}</div><div class="sub">${s.lowStock} need restock</div></div>
    <div class="stat-card"><h4>Payments</h4><div class="value">${s.totalPayments}</div><div class="sub">COD + JazzCash + PayFast</div></div>
  `;
  document.getElementById('recentOrdersBody').innerHTML=data.recentOrders.map(o=>`
    <tr><td>${o.id}</td><td>${o.customer.name}</td><td>Rs. ${o.total.toLocaleString()}</td><td><span class="badge badge-${o.status.toLowerCase()}">${o.status}</span></td></tr>
  `).join('');
}

async function loadProducts(){
  const res=await fetch('/api/products');
  const data=await res.json();
  allProducts=data.products;
  document.getElementById('productsBody').innerHTML=allProducts.map(p=>`
    <tr><td><img src="${p.image}" style="width:40px; height:40px; object-fit:contain; background:rgba(255,255,255,0.05); border-radius:6px"></td><td><strong>${p.name}</strong><br><span style="color:var(--gray); font-size:11px">${p.concentration}</span></td><td>Rs. ${p.price.toLocaleString()}</td><td>${p.gender}</td><td style="color:${p.stock<20?'#ff5252':'var(--cream)'}">${p.stock}</td><td><button class="btn-sm" onclick="editProduct(${p.id})">Edit</button><button class="btn-sm btn-danger" onclick="deleteProduct(${p.id})">Delete</button></td></tr>
  `).join('');
}

async function loadOrders(){
  try{
    const data=await safeFetch('/api/admin/orders', { headers: token?{ 'Authorization':'Bearer '+token }:{} });
    document.getElementById('ordersBody').innerHTML=data.orders.map(o=>`
      <tr>
        <td><strong>${o.id}</strong><br><span style="font-size:10px; color:var(--gray)">${new Date(o.createdAt||o.created_at).toLocaleDateString()}<br>${o.trackingNumber||o.trackingId||'No tracking'}</span><br>
          <span class="badge" style="font-size:9px; background:rgba(197,168,128,0.1)">${(o.timeline||[]).length} events</span>
        </td>
        <td>${o.customer?.name||'—'}<br><span style="font-size:10px; color:var(--gray)">${o.customer?.phone||''}<br>${(o.customer?.address||'').slice(0,40)}</span></td>
        <td style="font-size:11px">${(o.items||[]).map(i=>`${i.name||'Item'} x${i.qty||1}`).join('<br>')}</td>
        <td>Rs. ${(o.total||0).toLocaleString()}<br><span style="font-size:10px; color:var(--gray)">Tax: Rs. ${o.tax||0}<br>Ship: Rs. ${o.shippingFee||0}</span></td>
        <td>
          <span class="badge badge-${(o.paymentStatus||'Pending')==='Paid'?'paid':(o.paymentStatus==='Rejected'?'pending':'pending')}" style="${o.paymentStatus==='Rejected'?'background:rgba(255,82,82,0.15); color:#FF8A80':''}">${o.paymentMethod||'COD'}<br>${o.paymentStatus||'Pending'}</span><br>
          <select onchange="updateOrderPaymentStatus('${o.id}', this.value)" style="margin-top:6px; background:rgba(255,255,255,0.05); color:var(--cream); border:1px solid rgba(197,168,128,0.2); padding:4px; font-size:10px; width:100%"><option value="Pending" ${o.paymentStatus==='Pending'?'selected':''}>Pending</option><option value="Paid" ${o.paymentStatus==='Paid'?'selected':''}>Accept/Pay</option><option value="Rejected" ${o.paymentStatus==='Rejected'?'selected':''}>Reject</option><option value="Refunded" ${o.paymentStatus==='Refunded'?'selected':''}>Refunded</option></select>
        </td>
        <td>
          <select onchange="updateOrderStatus('${o.id}', this.value)" style="background:rgba(255,255,255,0.05); color:var(--cream); border:1px solid rgba(197,168,128,0.2); padding:6px; font-size:11px; width:100%"><option ${o.status==='Pending'?'selected':''}>Pending</option><option ${o.status==='Confirmed'?'selected':''}>Confirmed</option><option ${o.status==='Shipped'?'selected':''}>Shipped</option><option ${o.status==='Delivered'?'selected':''}>Delivered</option><option ${o.status==='Returned'?'selected':''}>Returned</option><option ${o.status==='Refund Requested'?'selected':''}>Refund Requested</option><option ${o.status==='Refunded'?'selected':''}>Refunded</option><option ${o.status==='Cancelled'?'selected':''}>Cancelled</option></select>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px; margin-top:6px">
            <select onchange="updateOrderCourierCompany('${o.id}', this.value)" style="padding:4px; font-size:10px; background:rgba(255,255,255,0.05); color:var(--cream); border:1px solid rgba(197,168,128,0.2)"><option value="">Courier Company</option><option value="Leopards" ${o.courier==='Leopards'?'selected':''}>Leopards</option><option value="TCS" ${o.courier==='TCS'?'selected':''}>TCS</option><option value="Trax" ${o.courier==='Trax'?'selected':''}>Trax</option><option value="PostEx" ${o.courier==='PostEx'?'selected':''}>PostEx</option></select>
            <select onchange="updateOrderRefundMethod('${o.id}', this.value)" style="padding:4px; font-size:10px; background:rgba(255,255,255,0.05); color:var(--cream); border:1px solid rgba(197,168,128,0.2)"><option value="">Refund Method</option><option value="wallet" ${o.refund_method==='wallet'?'selected':''}>Wallet</option><option value="bank" ${o.refund_method==='bank'?'selected':''}>Bank</option><option value="easypaisa" ${o.refund_method==='easypaisa'?'selected':''}>Easypaisa</option><option value="jazzcash" ${o.refund_method==='jazzcash'?'selected':''}>JazzCash</option><option value="original" ${o.refund_method==='original'?'selected':''}>Original</option></select>
          </div>
          <input placeholder="Tracking # — Company + Number" value="${o.trackingNumber||o.trackingId||''}" onchange="updateOrderTracking('${o.id}', this.value)" style="margin-top:6px; padding:4px; font-size:10px; width:100%">
          <div style="margin-top:6px; display:flex; gap:4px; flex-wrap:wrap">
            <button class="btn-sm" style="font-size:9px; padding:4px 6px" onclick="viewOrderTimeline('${o.id}')">📜 Timeline</button>
            <button class="btn-sm" style="font-size:9px; padding:4px 6px" onclick="addOrderNote('${o.id}')">💬 Note/Email</button>
            <button class="btn-sm" style="font-size:9px; padding:4px 6px" onclick="addCourierDetails('${o.id}')">🚚 Courier Details</button>
            <button class="btn-sm" style="font-size:9px; padding:4px 6px" onclick="refundOrderEnhanced('${o.id}')">💸 Refund (Wallet/Bank/Easypaisa/JazzCash/Original)</button>
            <button class="btn-sm btn-danger" style="font-size:9px; padding:4px 6px" onclick="deleteOrder('${o.id}')">🗑️ Delete</button>
            <button class="btn-sm" style="font-size:9px; padding:4px 6px" onclick="openWhatsAppAdmin('Order ${o.id} — Customer ${o.customer?.name} — Status ${o.status} — Tracking ${o.trackingNumber||''}')">💬 WhatsApp</button>
          </div>
        </td>
      </tr>
    `).join('');
  }catch(e){
    document.getElementById('ordersBody').innerHTML=`<tr><td colspan="6" style="color:#FF8A80">Failed to load orders: ${e.message} — Admin/Super Admin only. User orders visible in /profile</td></tr>`;
  }
}

async function loadPayments(){
  try{
    const data=await safeFetch('/api/admin/payments', { headers: token?{ 'Authorization':'Bearer '+token }:{} });
    document.getElementById('paymentsBody').innerHTML=data.payments.map(p=>`
      <tr>
        <td>${p.id||p.paymentId}<br><span style="font-size:10px; color:var(--gray)">${p.user_id?'User '+p.user_id:''}</span></td>
        <td><span class="badge" style="background:rgba(197,168,128,0.15); color:var(--gold)">${p.method}</span><br><span style="font-size:10px; color:var(--gray)">${p.paymentId||''}</span></td>
        <td>Rs. ${p.amount?.toLocaleString()||'-'}</td>
        <td>${p.phone||p.bank?.accountNo||'-'}<br><span style="font-size:10px; color:var(--gray)">${p.merchantId||''} ${p.mode||''}</span></td>
        <td>
          <span class="badge badge-${p.status==='Success'||p.status==='Paid'?'paid':p.status==='Rejected'?'pending':'pending'}" style="${p.status==='Rejected'?'background:rgba(255,82,82,0.15); color:#FF8A80':''}">${p.status}</span><br>
          <select onchange="updatePaymentStatus('${p.id}', this.value)" style="margin-top:4px; background:rgba(255,255,255,0.05); color:var(--cream); border:1px solid rgba(197,168,128,0.2); padding:4px; font-size:10px"><option value="Pending" ${p.status==='Pending'?'selected':''}>Pending</option><option value="Success" ${p.status==='Success'?'selected':''}>Accept</option><option value="Paid" ${p.status==='Paid'?'selected':''}>Paid</option><option value="Rejected" ${p.status==='Rejected'?'selected':''}>Reject</option><option value="Refunded" ${p.status==='Refunded'?'selected':''}>Refunded</option></select>
        </td>
        <td>${new Date(p.createdAt||p.created_at).toLocaleString()}<br><button class="btn-sm" style="font-size:9px; margin-top:4px" onclick="deletePayment('${p.id}')">Delete</button></td>
      </tr>
    `).join('');
  }catch(e){
    const res=await fetch('/api/payments'); const data=await res.json();
    document.getElementById('paymentsBody').innerHTML=data.payments.map(p=>`<tr><td>${p.id}</td><td><span class="badge" style="background:rgba(197,168,128,0.15); color:var(--gold)">${p.method}</span></td><td>Rs. ${p.amount?.toLocaleString()||'-'}</td><td>${p.phone||p.bank?.accountNo||'-'}</td><td><span class="badge badge-${p.status==='Success'?'paid':'pending'}">${p.status}</span></td><td>${new Date(p.createdAt).toLocaleString()}</td></tr>`).join('');
  }
}

async function updateOrderStatus(id, status){
  try{
    const data=await safeFetch('/api/admin/orders/'+id,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({status})});
    showToast(`Order ${id} status → ${status} — Timeline updated, user notified`, 'success');
    loadOrders(); loadDashboard();
  }catch(e){ showToast(e.message,'error'); }
}
async function updateOrderPaymentStatus(id, paymentStatus){
  try{
    const data=await safeFetch('/api/admin/orders/'+id,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({paymentStatus})});
    showToast(`Order ${id} payment → ${paymentStatus}`, 'success');
    loadOrders();
  }catch(e){ showToast(e.message,'error'); }
}
async function updateOrderTracking(id, trackingNumber){
  try{
    const data=await safeFetch('/api/admin/orders/'+id,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({trackingNumber})});
    showToast(`Tracking ${trackingNumber} saved for order ${id}`, 'success');
  }catch(e){ showToast(e.message,'error'); }
}
async function updateOrderCourierCompany(id, courier){
  try{
    const data=await safeFetch('/api/admin/orders/'+id,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({courier})});
    showToast(`Courier ${courier} saved for order ${id}`, 'success');
  }catch(e){ showToast(e.message,'error'); }
}
async function updateOrderRefundMethod(id, refund_method){
  try{
    const data=await safeFetch('/api/admin/orders/'+id,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({refund_method})});
    showToast(`Refund method ${refund_method} saved for order ${id}`, 'success');
  }catch(e){ showToast(e.message,'error'); }
}
async function viewOrderTimeline(id){
  try{
    const data=await safeFetch('/api/admin/orders/'+id,{headers:{'Authorization':'Bearer '+token}});
    const o=data.order;
    const timeline=(o.timeline||[]).map(t=>`• ${new Date(t.timestamp).toLocaleString()} — ${t.status} ${t.note?`(${t.note})`:''}`).join('\n');
    alert(`📜 Order ${id} Timeline — User sees this in /profile\n\nStatus: ${o.status}\nPayment: ${o.paymentStatus}\nTracking: ${o.trackingNumber||o.trackingId}\n\nTimeline:\n${timeline||'No events yet'}\n\nNotes: ${(o.notes||[]).map(n=>n.message).join('\n')||'None'}`);
  }catch(e){ showToast(e.message,'error'); }
}
async function addOrderNote(id){
  const message=prompt('Add note / Email support message for user timeline (user will see in profile):');
  if(!message) return;
  try{
    const data=await safeFetch('/api/admin/orders/'+id+'/note',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({message, type:'support'})});
    showToast(`Note added to order ${id} — User notified via timeline`, 'success');
  }catch(e){ showToast(e.message,'error'); }
}
async function refundOrder(id){
  const method=prompt('Refund method: wallet (instant) or original (3-5 days)? Enter wallet/original', 'wallet');
  if(!method) return;
  if(!confirm(`Refund order ${id} to ${method}? This will update payment status to Refunded and add to wallet if wallet chosen.`)) return;
  try{
    const data=await safeFetch('/api/admin/orders/'+id+'/refund',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({refund_method:method})});
    showToast(`Order ${id} refunded to ${method} — Rs. ${data.refund_amount||''}`, 'success');
    loadOrders();
  }catch(e){ showToast(e.message,'error'); }
}
async function deleteOrder(id){
  if(!confirm(`Delete order ${id}? This is audit logged. Cannot undo.`)) return;
  try{
    const data=await safeFetch('/api/admin/orders/'+id,{method:'DELETE',headers:{'Authorization':'Bearer '+token}});
    showToast(`Order ${id} deleted — Audit logged`, 'success');
    loadOrders(); loadDashboard();
  }catch(e){ showToast(e.message,'error'); }
}
async function updatePaymentStatus(id, status){
  try{
    const data=await safeFetch('/api/admin/payments/'+id,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({status})});
    showToast(`Payment ${id} → ${status}`, 'success');
    loadPayments();
  }catch(e){ showToast(e.message,'error'); }
}
async function deletePayment(id){
  if(!confirm(`Delete payment ${id}?`)) return;
  try{
    const data=await safeFetch('/api/admin/payments/'+id,{method:'DELETE',headers:{'Authorization':'Bearer '+token}});
    showToast(`Payment ${id} deleted`, 'success');
    loadPayments();
  }catch(e){ showToast(e.message,'error'); }
}

// ===== CLAIMS / REFUNDS MANAGEMENT =====
async function loadAdminClaims(){
  try{
    const statusFilter=document.getElementById('claimsStatusFilter')?.value||'';
    let url='/api/admin/claims';
    if(statusFilter) url+=`?status=${statusFilter}`;
    const data=await safeFetch(url, { headers:{ 'Authorization':'Bearer '+token } });
    const pending=data.claims.filter(c=>c.status==='pending').length;
    document.getElementById('claimsStats').innerHTML=`
      <div class="stat-card"><h4>Total Claims</h4><div class="value">${data.total}</div><div class="sub">${pending} pending</div></div>
      <div class="stat-card"><h4>Pending</h4><div class="value">${pending}</div><div class="sub">Needs review</div></div>
      <div class="stat-card"><h4>Approved</h4><div class="value">${data.claims.filter(c=>c.status==='approved').length}</div><div class="sub">Refund processing</div></div>
      <div class="stat-card"><h4>Completed</h4><div class="value">${data.claims.filter(c=>c.status==='completed').length}</div><div class="sub">Refunded/Returned</div></div>
    `;
    document.getElementById('adminClaimsBody').innerHTML=data.claims.map(c=>`
      <tr>
        <td><strong>${c.id}</strong><br><span style="font-size:10px; color:var(--gray)">${new Date(c.created_at).toLocaleDateString()}</span></td>
        <td>Order: ${c.order_id}<br><span style="font-size:11px; color:var(--gray)">User ${c.user_id}<br>Rs. ${c.order_total}</span></td>
        <td><span class="badge" style="background:rgba(197,168,128,0.15); color:var(--gold)">${c.refund_type}</span><br><span style="font-size:11px">${c.reason.slice(0,60)}</span></td>
        <td>
          <select onchange="updateClaimRefundMethod('${c.id}', this.value)" style="background:rgba(255,255,255,0.05); color:var(--cream); border:1px solid rgba(197,168,128,0.2); padding:4px; font-size:10px; width:100%">
            <option value="wallet" ${c.refund_method==='wallet'?'selected':''}>Wallet (Instant)</option>
            <option value="bank" ${c.refund_method==='bank'?'selected':''}>Bank Account</option>
            <option value="easypaisa" ${c.refund_method==='easypaisa'?'selected':''}>Easypaisa</option>
            <option value="jazzcash" ${c.refund_method==='jazzcash'?'selected':''}>JazzCash</option>
            <option value="original" ${c.refund_method==='original'?'selected':''}>Original Payment (3-5 days)</option>
          </select>
        </td>
        <td>
          <select onchange="updateClaimStatus('${c.id}', this.value)" style="background:rgba(255,255,255,0.05); color:var(--cream); border:1px solid rgba(197,168,128,0.2); padding:6px; font-size:11px; width:100%">
            <option value="pending" ${c.status==='pending'?'selected':''}>Pending</option>
            <option value="approved" ${c.status==='approved'?'selected':''}>Approved</option>
            <option value="rejected" ${c.status==='rejected'?'selected':''}>Rejected</option>
            <option value="processing" ${c.status==='processing'?'selected':''}>Processing</option>
            <option value="completed" ${c.status==='completed'?'selected':''}>Completed</option>
            <option value="cancelled" ${c.status==='cancelled'?'selected':''}>Cancelled</option>
          </select>
        </td>
        <td style="font-size:11px; max-width:200px">
          ${(c.comments||[]).slice(-3).map(cm=>`<div style="background:rgba(255,255,255,0.02); padding:4px; margin-bottom:4px; border-radius:4px"><span style="color:var(--gold); font-size:10px">${cm.role}:</span> ${cm.message.slice(0,60)}<br><span style="font-size:9px; color:var(--gray)">${new Date(cm.created_at).toLocaleString()}</span></div>`).join('')||'<span style="color:var(--gray)">No comments</span>'}
          <button class="btn-sm" style="font-size:9px; margin-top:4px; width:100%" onclick="askClaimDetails('${c.id}')">💬 Ask Details / Comment</button>
        </td>
        <td>
          <button class="btn-sm" style="font-size:9px" onclick="viewClaimDetails('${c.id}')">View</button>
          <button class="btn-sm" style="font-size:9px; margin-top:4px" onclick="openWhatsAppAdmin('Claim ${c.id} for order ${c.order_id}')">💬 WhatsApp</button>
        </td>
      </tr>
    `).join('');
  }catch(e){ showToast('Failed to load claims: '+e.message,'error'); }
}
async function updateClaimStatus(id, status){
  try{
    const data=await safeFetch('/api/admin/claims/'+id,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({status})});
    showToast(`Claim ${id} → ${status}`, 'success');
    loadAdminClaims();
  }catch(e){ showToast(e.message,'error'); }
}
async function updateClaimRefundMethod(id, method){
  try{
    const data=await safeFetch('/api/admin/claims/'+id,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({refund_method:method})});
    showToast(`Claim ${id} refund method → ${method}`, 'success');
  }catch(e){ showToast(e.message,'error'); }
}
async function askClaimDetails(id){
  const message=prompt('Ask details / Comment to user (user will see in profile and can reply):');
  if(!message) return;
  try{
    const data=await safeFetch('/api/admin/claims/'+id,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({admin_note:message})});
    showToast(`Asked details for claim ${id} — User notified`, 'success');
    loadAdminClaims();
  }catch(e){ showToast(e.message,'error'); }
}
async function viewClaimDetails(id){
  try{
    const data=await safeFetch('/api/admin/claims',{headers:{'Authorization':'Bearer '+token}});
    const c=data.claims.find(x=>x.id===id);
    if(!c) return;
    const comments=(c.comments||[]).map(cm=>`[${new Date(cm.created_at).toLocaleString()}] ${cm.role} (${cm.user_id}): ${cm.message}`).join('\n');
    alert(`Claim ${c.id}\nOrder: ${c.order_id}\nUser: ${c.user_id}\nType: ${c.refund_type}\nReason: ${c.reason}\nRefund Method: ${c.refund_method}\nStatus: ${c.status}\nCreated: ${new Date(c.created_at).toLocaleString()}\n\nComments:\n${comments||'None'}\n\nTimeline: User can cancel/update only when pending. Admin can approve/reject.`);
  }catch(e){ showToast(e.message,'error'); }
}
function openWhatsAppAdmin(msg){
  const waUrl=`https://wa.me/923001234567?text=${encodeURIComponent(msg)}`;
  window.open(waUrl,'_blank');
}

// Wallet Topups Admin
async function loadWalletTopups(){
  try{
    const data=await safeFetch('/api/admin/wallet-topups',{headers:{'Authorization':'Bearer '+token}});
    document.getElementById('walletTopupsBody').innerHTML=data.topups.map(t=>`
      <tr>
        <td><strong>${t.id}</strong><br><span style="font-size:10px; color:var(--gray)">${new Date(t.created_at).toLocaleString()}</span></td>
        <td>User ${t.user_id}</td>
        <td>Rs. ${t.amount.toLocaleString()}</td>
        <td><span class="badge" style="background:rgba(197,168,128,0.15); color:var(--gold)">${t.method}</span><br><span style="font-size:10px; color:var(--gray)">${t.phone||''}</span></td>
        <td><span class="badge badge-${t.status==='Success'?'paid':'pending'}">${t.status}</span></td>
        <td>${new Date(t.created_at).toLocaleDateString()}</td>
        <td>
          ${t.status==='Pending'?`<select onchange="updateWalletTopupStatus('${t.id}', this.value)" style="background:rgba(255,255,255,0.05); color:var(--cream); border:1px solid rgba(197,168,128,0.2); padding:4px; font-size:10px"><option value="Pending" selected>Pending</option><option value="Success">Approve — Add Balance</option><option value="Rejected">Reject</option></select>`:`<span style="font-size:11px; color:var(--gray)">${t.status}</span>`}
        </td>
      </tr>
    `).join('');
  }catch(e){ showToast(e.message,'error'); }
}
async function updateWalletTopupStatus(id, status){
  try{
    const data=await safeFetch('/api/admin/wallet-topups/'+id,{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({status})});
    showToast(`Wallet topup ${id} → ${status} — ${status==='Success'?'Balance added to user':''}`, 'success');
    loadWalletTopups();
  }catch(e){ showToast(e.message,'error'); }
}

// Enhanced Courier Details
async function addCourierDetails(id){
  const company=prompt('Courier Company (Leopards, TCS, Trax, PostEx):','Leopards');
  if(!company) return;
  const tracking=prompt('Tracking Number:','TRK'+Math.floor(100000+Math.random()*900000));
  if(!tracking) return;
  const est=prompt('Estimated Delivery (YYYY-MM-DD):', new Date(Date.now()+3*24*60*60*1000).toISOString().split('T')[0]);
  const fee=prompt('Courier Fee (0 for free):','0');
  try{
    const data=await safeFetch('/api/admin/orders/'+id+'/courier',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({courier_company:company, tracking_number:tracking, estimated_delivery:est, courier_fee:parseInt(fee)||0, courier_status:'Shipped'})});
    showToast(`Courier ${company} — Tracking ${tracking} added to order ${id}`, 'success');
    loadOrders();
  }catch(e){ showToast(e.message,'error'); }
}

// Override refundOrder to include refund method options wallet/bank/etc
async function refundOrderEnhanced(id){
  const method=prompt('Refund method: wallet (instant) / bank / easypaisa / jazzcash / original (3-5 days)? Enter wallet/bank/easypaisa/jazzcash/original','wallet');
  if(!method) return;
  if(!confirm(`Refund order ${id} to ${method}? This will update payment status to Refunded and add to wallet if wallet chosen.`)) return;
  try{
    const data=await safeFetch('/api/admin/orders/'+id+'/refund',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({refund_method:method})});
    showToast(`Order ${id} refunded to ${method} — Rs. ${data.refund_amount||''}`, 'success');
    loadOrders();
  }catch(e){ showToast(e.message,'error'); }
}

let currentVariants = [];

function openProductModal(product=null){
  document.getElementById('productModal').classList.add('open');
  currentVariants = [];
  if(product){
    document.getElementById('modalTitle').textContent='Edit Perfume — '+product.name;
    document.getElementById('pId').value=product.id;
    document.getElementById('pName').value=product.name;
    document.getElementById('pPrice').value=product.price;
    document.getElementById('pOriginal').value=product.originalPrice;
    document.getElementById('pGender').value=product.gender;
    document.getElementById('pConcentration').value=product.concentration||'Eau de Parfum';
    document.getElementById('pImage').value=product.image;
    document.getElementById('pImages').value=(product.images||[]).join(', ');
    document.getElementById('pStock').value=product.stock;
    document.getElementById('pDesc').value=product.description||'';
    document.getElementById('pTopNotes').value=(product.topNotes||[]).join(', ');
    document.getElementById('pHeartNotes').value=(product.heartNotes||[]).join(', ');
    document.getElementById('pBaseNotes').value=(product.baseNotes||[]).join(', ');
    document.getElementById('pLongevity').value=product.longevity||85;
    document.getElementById('pSillage').value=product.sillage||80;
    document.getElementById('pBestseller').checked=product.bestseller||false;
    document.getElementById('pNew').checked=product.isNew||false;
    document.getElementById('pCategories').value=(product.categories||[]).join(', ');
    currentVariants = product.variants || [];
    updateImagePreview(product.image);
  } else {
    document.getElementById('modalTitle').textContent='Add New Perfume — Full Details';
    document.getElementById('pId').value='';
    document.querySelectorAll('#productModal input[type=\"text\"], #productModal input[type=\"number\"], #productModal textarea').forEach(i=>{ if(i.type!=='file') i.value=''; });
    document.getElementById('pGender').value='Unisex';
    document.getElementById('pConcentration').value='Eau de Parfum';
    document.getElementById('pLongevity').value=85;
    document.getElementById('pSillage').value=80;
    document.getElementById('pBestseller').checked=false;
    document.getElementById('pNew').checked=false;
    document.getElementById('pCategories').value='';
    document.getElementById('pImagePreview').innerHTML='<span style=\"font-size:10px; color:var(--gray)\">Preview</span>';
    autoGenerateVariants();
  }
  renderVariants();
}

function closeProductModal(){document.getElementById('productModal').classList.remove('open')}

function updateImagePreview(url){
  if(!url) return;
  document.getElementById('pImagePreview').innerHTML=`<img src="${url}" style="width:100%; height:100%; object-fit:contain">`;
  document.getElementById('pImage').value=url;
}

async function uploadProductImage(){
  const fileInput = document.getElementById('pImageFile');
  if(!fileInput.files[0]) return alert('Select image file first');
  const formData = new FormData();
  formData.append('image', fileInput.files[0]);
  document.getElementById('uploadStatus').textContent='⏳ Uploading...';
  try{
    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if(data.success){
      document.getElementById('uploadStatus').textContent='✅ Uploaded: '+data.url;
      updateImagePreview(data.url);
    } else {
      document.getElementById('uploadStatus').textContent='❌ '+data.message;
    }
  }catch(e){
    document.getElementById('uploadStatus').textContent='❌ Upload failed: '+e.message;
  }
}

document.getElementById('pImage')?.addEventListener('input', (e)=>updateImagePreview(e.target.value));

// Variants - Bottle Sizes
function renderVariants(){
  const container = document.getElementById('variantsContainer');
  if(currentVariants.length===0){
    container.innerHTML='<div style=\"font-size:11px; color:var(--gray); padding:12px; text-align:center; border:1px dashed rgba(197,168,128,0.2); border-radius:8px\">No bottle sizes yet. Click Auto-Generate or Add Bottle Size.</div>';
    document.getElementById('pStock').value=0;
    return;
  }
  container.innerHTML = currentVariants.map((v, idx)=>`
    <div style=\"display:grid; grid-template-columns:80px 1fr 1fr 80px 100px 30px; gap:8px; align-items:center; background:rgba(255,255,255,0.02); padding:10px; border-radius:8px; margin-bottom:8px; border:1px solid rgba(197,168,128,0.08)\">
      <input value="${v.size}" onchange="updateVariant(${idx}, 'size', this.value)" placeholder="30ml" style="padding:8px; font-size:12px; background:rgba(255,255,255,0.03); border:1px solid rgba(197,168,128,0.15); color:var(--cream); border-radius:4px">
      <input type="number" value="${v.price}" onchange="updateVariant(${idx}, 'price', this.value)" placeholder="Price" style="padding:8px; font-size:12px; background:rgba(255,255,255,0.03); border:1px solid rgba(197,168,128,0.15); color:var(--cream); border-radius:4px">
      <input type="number" value="${v.originalPrice||Math.round(v.price*1.25)}" onchange="updateVariant(${idx}, 'originalPrice', this.value)" placeholder="Original" style="padding:8px; font-size:12px; background:rgba(255,255,255,0.03); border:1px solid rgba(197,168,128,0.15); color:var(--cream); border-radius:4px">
      <input type="number" value="${v.stock}" onchange="updateVariant(${idx}, 'stock', this.value)" placeholder="Stock" style="padding:8px; font-size:12px; background:rgba(255,255,255,0.03); border:1px solid rgba(197,168,128,0.15); color:var(--cream); border-radius:4px">
      <input value="${v.sku||''}" onchange="updateVariant(${idx}, 'sku', this.value)" placeholder="SKU" style="padding:8px; font-size:11px; background:rgba(255,255,255,0.03); border:1px solid rgba(197,168,128,0.15); color:var(--gray); border-radius:4px">
      <button onclick="removeVariant(${idx})" style="background:rgba(255,82,82,0.1); border:1px solid rgba(255,82,82,0.2); color:#ff8a80; width:28px; height:28px; border-radius:4px; cursor:pointer">✕</button>
    </div>
  `).join('');
  // Update total stock
  const totalStock = currentVariants.reduce((a,v)=>a+parseInt(v.stock||0), 0);
  document.getElementById('pStock').value=totalStock;
  // Update base price from 100ml
  const main = currentVariants.find(v=>v.size.includes('100')) || currentVariants[0];
  if(main){
    document.getElementById('pPrice').value=main.price;
    document.getElementById('pOriginal').value=main.originalPrice;
  }
}

function updateVariant(idx, field, value){
  if(field==='price' || field==='originalPrice' || field==='stock') value = parseInt(value)||0;
  currentVariants[idx][field]=value;
  renderVariants();
}

function addVariant(){
  currentVariants.push({ size: "100ml", price: 7499, originalPrice: 9500, stock: 20, sku: `PERF-${Date.now().toString().slice(-4)}` });
  renderVariants();
}

function removeVariant(idx){
  currentVariants.splice(idx,1);
  renderVariants();
}

function autoGenerateVariants(){
  const baseName = document.getElementById('pName').value || 'PERF';
  const basePrice = parseInt(document.getElementById('pPrice').value) || 7499;
  const baseOriginal = parseInt(document.getElementById('pOriginal').value) || Math.round(basePrice*1.27);
  currentVariants = [
    { size: "30ml", price: Math.round(basePrice*0.55), originalPrice: Math.round(baseOriginal*0.55), stock: 25, sku: `${baseName.toUpperCase().replace(/\s/g,'')}-30ML` },
    { size: "50ml", price: Math.round(basePrice*0.75), originalPrice: Math.round(baseOriginal*0.75), stock: 35, sku: `${baseName.toUpperCase().replace(/\s/g,'')}-50ML` },
    { size: "100ml", price: basePrice, originalPrice: baseOriginal, stock: 45, sku: `${baseName.toUpperCase().replace(/\s/g,'')}-100ML`, bestseller: true }
  ];
  renderVariants();
}

function editProduct(id){const p=allProducts.find(x=>x.id===id); openProductModal(p);}

async function saveProduct(){
  const id=document.getElementById('pId').value;
  // Collect variants
  if(currentVariants.length===0) autoGenerateVariants();
  
  const categoriesRaw = document.getElementById('pCategories').value;
  const payload={
    name: document.getElementById('pName').value,
    price: parseInt(document.getElementById('pPrice').value) || 7499,
    originalPrice: parseInt(document.getElementById('pOriginal').value) || 9500,
    gender: document.getElementById('pGender').value,
    concentration: document.getElementById('pConcentration').value,
    image: document.getElementById('pImage').value || '/assets/bottle-black.png',
    images: document.getElementById('pImages').value ? document.getElementById('pImages').value.split(',').map(s=>s.trim()).filter(Boolean) : [document.getElementById('pImage').value || '/assets/bottle-black.png'],
    stock: parseInt(document.getElementById('pStock').value) || currentVariants.reduce((a,v)=>a+parseInt(v.stock||0),0),
    description: document.getElementById('pDesc').value,
    topNotes: document.getElementById('pTopNotes').value ? document.getElementById('pTopNotes').value.split(',').map(s=>s.trim()) : ['Bergamot','Saffron'],
    heartNotes: document.getElementById('pHeartNotes').value ? document.getElementById('pHeartNotes').value.split(',').map(s=>s.trim()) : ['Oud','Rose'],
    baseNotes: document.getElementById('pBaseNotes').value ? document.getElementById('pBaseNotes').value.split(',').map(s=>s.trim()) : ['Amber','Musk'],
    longevity: parseInt(document.getElementById('pLongevity').value)||85,
    sillage: parseInt(document.getElementById('pSillage').value)||80,
    bestseller: document.getElementById('pBestseller').checked,
    isNew: document.getElementById('pNew').checked,
    categories: categoriesRaw ? categoriesRaw.split(',').map(s=>parseInt(s.trim())).filter(n=>!isNaN(n)) : [],
    variants: currentVariants,
    brand: currentSettings?.branding?.fullName || 'LUXE NOIR',
    size: currentVariants.find(v=>v.size.includes('100'))?.size || '100ml'
  };
  
  if(!payload.name){ alert('Enter perfume name'); return; }
  
  try{
    let res;
    if(id){
      res = await fetch('/api/admin/products/'+id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    } else {
      res = await fetch('/api/admin/products',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    }
    const data = await res.json();
    if(data.success){
      alert(`✅ Perfume ${id?'Updated':'Added'}!\n\n${payload.name} with ${payload.variants.length} bottle sizes\nTotal Stock: ${payload.stock}\nPrice: Rs. ${payload.price.toLocaleString()}`);
      closeProductModal();
      loadProducts();
      loadDashboard();
    } else {
      alert('Failed: '+data.message);
    }
  }catch(e){
    alert('Error: '+e.message);
  }
}

async function deleteProduct(id){if(!confirm('Delete this perfume? This will remove all variants too.'))return; await fetch('/api/admin/products/'+id,{method:'DELETE'}); loadProducts(); loadDashboard();}

// Categories Management
let allCategories = [];

async function loadCategories(){
  const res = await fetch('/api/categories');
  const data = await res.json();
  allCategories = data.categories;
  // Table
  document.getElementById('categoriesBody').innerHTML = allCategories.map(cat=>`
    <tr>
      <td><img src="${cat.image}" style="width:40px; height:40px; object-fit:contain; background:transparent; border-radius:6px" onerror="this.src='/assets/bottle-black.png'"></td>
      <td><strong>${cat.name}</strong><br><span style="font-size:10px; color:var(--gray); font-family:monospace">${cat.slug}</span></td>
      <td><span style="font-size:11px; color:var(--gray)">${cat.description||'-'}</span></td>
      <td><span class="badge" style="background:rgba(197,168,128,0.15); color:var(--gold)">${cat.productCount} products</span></td>
      <td>${cat.featured?'<span class="badge badge-paid">Featured</span>':'<span style="font-size:11px; color:var(--gray)">Hidden</span>'}</td>
      <td>
        <button class="btn-sm" onclick="editCategory(${cat.id})">Edit</button>
        <button class="btn-sm btn-danger" onclick="deleteCategory(${cat.id})">Delete</button>
      </td>
    </tr>
  `).join('');
  // Grid preview
  document.getElementById('categoriesGrid').innerHTML = allCategories.map(cat=>`
    <div style="background:rgba(255,255,255,0.02); border:1px solid rgba(197,168,128,0.08); padding:16px; border-radius:12px; text-align:center">
      <div style="width:80px; height:80px; margin:0 auto 12px; background:transparent; display:grid; place-items:center">
        <img src="${cat.image}" style="width:100%; height:100%; object-fit:contain; background:transparent" onerror="this.src='/assets/bottle-black.png'">
      </div>
      <div style="font-size:13px; font-weight:600">${cat.name}</div>
      <div style="font-size:10px; color:var(--gray); margin-top:4px">${cat.productCount} products</div>
      <div style="margin-top:8px; padding:4px 8px; background:${cat.color}; color:white; font-size:9px; border-radius:20px; display:inline-block">${cat.slug}</div>
    </div>
  `).join('');
  
  // Update product categories input helper
  const catHelper = allCategories.map(c=>`${c.id}:${c.name}`).join(', ');
  const pCatInput = document.getElementById('pCategories');
  if(pCatInput) pCatInput.placeholder = `e.g. 1,3,6 — Available: ${catHelper}`;
}

function openCategoryModal(cat=null){
  document.getElementById('categoryModal').classList.add('open');
  if(cat){
    document.getElementById('categoryModalTitle').textContent='Edit Category';
    document.getElementById('catId').value=cat.id;
    document.getElementById('catName').value=cat.name;
    document.getElementById('catSlug').value=cat.slug;
    document.getElementById('catDesc').value=cat.description;
    document.getElementById('catColor').value=cat.color;
    document.getElementById('catColorText').value=cat.color;
    document.getElementById('catColorPrev').style.background=cat.color;
    document.getElementById('catImage').value=cat.image;
    document.getElementById('catFeatured').value=cat.featured?'true':'false';
    document.getElementById('catImagePreview').innerHTML=`<img src="${cat.image}" style="width:100%; height:100%; object-fit:contain; background:transparent">`;
  } else {
    document.getElementById('categoryModalTitle').textContent='Add Category';
    document.getElementById('catId').value='';
    document.getElementById('catName').value='';
    document.getElementById('catSlug').value='';
    document.getElementById('catDesc').value='';
    document.getElementById('catColor').value='#0A0A0A';
    document.getElementById('catColorText').value='#0A0A0A';
    document.getElementById('catColorPrev').style.background='#0A0A0A';
    document.getElementById('catImage').value='/assets/bottle-black.png';
    document.getElementById('catFeatured').value='true';
    document.getElementById('catImagePreview').innerHTML='<span style="font-size:9px; color:var(--gray)">Preview</span>';
  }
}
function closeCategoryModal(){document.getElementById('categoryModal').classList.remove('open')}
function editCategory(id){const cat=allCategories.find(c=>c.id===id); openCategoryModal(cat);}

async function uploadCategoryImage(){
  const fileInput = document.getElementById('catImageFile');
  if(!fileInput.files[0]) return alert('Select image');
  const formData = new FormData();
  formData.append('image', fileInput.files[0]);
  document.getElementById('catUploadStatus').textContent='⏳ Uploading...';
  const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
  const data = await res.json();
  if(data.success){
    document.getElementById('catUploadStatus').textContent='✅ '+data.url;
    document.getElementById('catImage').value=data.url;
    document.getElementById('catImagePreview').innerHTML=`<img src="${data.url}" style="width:100%; height:100%; object-fit:contain; background:transparent">`;
  } else {
    document.getElementById('catUploadStatus').textContent='❌ '+data.message;
  }
}

document.getElementById('catName')?.addEventListener('input', (e)=>{
  const slug = e.target.value.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,'');
  document.getElementById('catSlug').value=slug;
});
document.getElementById('catImage')?.addEventListener('input', (e)=>{
  document.getElementById('catImagePreview').innerHTML=`<img src="${e.target.value}" style="width:100%; height:100%; object-fit:contain; background:transparent" onerror="this.parentElement.innerHTML='<span style=\\'font-size:9px\\'>Invalid</span>'">`;
});

async function saveCategory(){
  const name=document.getElementById('catName').value.trim();
  if(!name){ showToast('Category Name is required', 'warning'); document.getElementById('catName').focus(); return; }
  const id=document.getElementById('catId').value;
  const payload={
    name,
    slug: document.getElementById('catSlug').value.trim() || name.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,''),
    description: document.getElementById('catDesc').value.trim(),
    color: document.getElementById('catColor').value,
    image: document.getElementById('catImage').value.trim() || '/assets/bottle-black.png',
    featured: document.getElementById('catFeatured').value==='true'
  };
  try{
    let data;
    if(id) data=await safeFetch('/api/admin/categories/'+id, { method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
    else data=await safeFetch('/api/admin/categories', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
    if(data.success){
      showToast(`Category Saved: ${payload.name} (${payload.slug}) — ${payload.featured?'Featured on homepage':'Hidden'}`, 'success');
      closeCategoryModal();
      loadCategories();
    }
  }catch(e){ showToast('Failed to save category: '+e.message+' — Ensure server.js has /api/admin/categories route and server restarted', 'error'); }
}

async function deleteCategory(id){
  if(!confirm('Delete category? Products will remain but lose this category.')) return;
  await fetch('/api/admin/categories/'+id, { method:'DELETE' });
  loadCategories();
}

// Excel Import
async function uploadExcel(){
  const fileInput = document.getElementById('excelFile');
  if(!fileInput.files[0]) return alert('Select Excel file first');
  const formData = new FormData();
  formData.append('excel', fileInput.files[0]);
  document.getElementById('excelResult').innerHTML='⏳ Importing... Please wait';
  try{
    const res = await fetch('/api/admin/products/import/excel', { method: 'POST', body: formData });
    const data = await res.json();
    if(data.success){
      document.getElementById('excelResult').innerHTML=`
        <div style="background:rgba(76,175,80,0.1); border:1px solid rgba(76,175,80,0.2); padding:16px; border-radius:8px">
          <strong style="color:#4CAF50">✅ ${data.message}</strong><br>
          <span style="font-size:11px">Imported: ${data.imported} / ${data.totalRows} rows<br>
          Total Products Now: ${allProducts.length + data.imported}<br>
          ${data.errors.length?'<span style="color:#ff8a80">Errors:<br>'+data.errors.join('<br>')+'</span>':''}</span>
        </div>
      `;
      loadProducts();
      loadDashboard();
    } else {
      document.getElementById('excelResult').innerHTML=`<div style="color:#ff5252">❌ ${data.message}</div>`;
    }
  }catch(e){
    document.getElementById('excelResult').innerHTML=`<div style="color:#ff5252">❌ ${e.message}</div>`;
  }
}

// Barcode & QR
async function loadBarcodes(){
  const select = document.getElementById('barcodeProductSelect');
  if(!select.value) return alert('Select product');
  const productId = select.value;
  const res = await fetch(`/api/products/${productId}/barcodes`);
  const data = await res.json();
  if(!data.success) return alert('Failed');
  
  document.getElementById('barcodeGrid').innerHTML = data.barcodes.map(b=>`
    <div style="background:rgba(255,255,255,0.02); border:1px solid rgba(197,168,128,0.1); padding:16px; border-radius:8px; text-align:center">
      <div style="font-size:12px; font-weight:600; margin-bottom:4px">${data.product} — ${b.size}</div>
      <div style="font-size:11px; color:var(--gold); margin-bottom:8px">SKU: ${b.sku} | Rs. ${b.price.toLocaleString()} | Stock: ${b.stock}</div>
      <div style="background:white; padding:12px; border-radius:6px; margin-bottom:12px">
        <img src="${b.barcodeUrl}" style="width:100%; height:60px; object-fit:contain" alt="Barcode ${b.sku}">
        <div style="font-size:10px; color:black; margin-top:4px; font-family:monospace">${b.sku}</div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:12px">
        <div style="background:white; padding:8px; border-radius:6px"><img src="${b.qrUrl}" style="width:100%; height:100px; object-fit:contain"><div style="font-size:9px; color:black; margin-top:4px">QR Code</div></div>
        <div style="background:rgba(197,168,128,0.05); padding:8px; border-radius:6px; text-align:left; font-size:10px; line-height:1.5">
          <strong>Size:</strong> ${b.size}<br>
          <strong>Price:</strong> Rs. ${b.price.toLocaleString()}<br>
          <strong>Stock:</strong> ${b.stock}<br>
          <strong>SKU:</strong> ${b.sku}<br>
          <span style="font-size:9px; color:var(--gray)">Scan QR for details</span>
        </div>
      </div>
      <div style="display:flex; gap:6px">
        <button class="btn-sm" style="flex:1" onclick="window.open('${b.barcodeUrl}', '_blank')">View Barcode</button>
        <button class="btn-sm" style="flex:1" onclick="window.open('${b.qrUrl}', '_blank')">View QR</button>
      </div>
    </div>
  `).join('');
}

function printBarcodes(){
  const grid = document.getElementById('barcodeGrid');
  if(!grid.innerHTML.trim()) return alert('Generate barcodes first');
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`<html><head><title>Barcodes - ${new Date().toLocaleDateString()}</title><style>body{font-family:sans-serif; padding:20px} .grid{display:grid; grid-template-columns:repeat(3,1fr); gap:20px} .card{border:1px dashed #ccc; padding:16px; text-align:center; page-break-inside:avoid} img{max-width:100%} @media print{body{padding:0}}</style></head><body><h2>Barcodes - ${new Date().toLocaleDateString()}</h2><div class="grid">${grid.innerHTML}</div>window.print()<\/script></body></html>`);
  printWindow.document.close();
}

// Populate product select for barcode
function populateBarcodeSelect(){
  const select = document.getElementById('barcodeProductSelect');
  if(!select) return;
  select.innerHTML = allProducts.map(p=>`<option value="${p.id}">${p.name} — ${p.variants?.length||1} sizes</option>`).join('');
}

// Cloudinary
async function saveCloudinary(){
  const cloudName = document.getElementById('cloudName').value;
  const apiKey = document.getElementById('cloudApiKey').value;
  const apiSecret = document.getElementById('cloudApiSecret').value;
  if(!cloudName || !apiKey || !apiSecret) return alert('Fill all 3 fields');
  // Save to .env via API (we'll save to settings for now)
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ section: 'cloudinary', data: { cloudName, apiKey, apiSecret, enabled: true } })
  });
  const data = await res.json();
  if(data.success){
    document.getElementById('cloudinaryResult').innerHTML='<span style="color:#4CAF50">✅ Saved! Add these to .env file for permanent:</span><br><code style="font-size:10px; background:#000; padding:8px; display:block; margin-top:8px; border-radius:4px">CLOUDINARY_CLOUD_NAME='+cloudName+'<br>CLOUDINARY_API_KEY='+apiKey+'<br>CLOUDINARY_API_SECRET='+apiSecret+'</code><br><span style="font-size:11px; color:var(--gray)">Restart server after adding to .env for Cloudinary uploads to work. For now, local uploads work.</span>';
    // Also update .env file via backup
    await fetch('/api/admin/database/backup', { method: 'POST' });
  }
}

async function testCloudinary(){
  document.getElementById('cloudinaryResult').innerHTML='⏳ Testing with sample upload...';
  try{
    // Create a tiny 1x1 png for test
    const canvas = document.createElement('canvas');
    canvas.width=1; canvas.height=1;
    const blob = await new Promise(resolve=>canvas.toBlob(resolve, 'image/png'));
    const formData = new FormData();
    formData.append('image', blob, 'test.png');
    const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if(data.success){
      document.getElementById('cloudinaryResult').innerHTML=`✅ Upload Test Success!<br>URL: <a href="${data.url}" target="_blank" style="color:var(--gold); font-size:11px">${data.url}</a><br>${data.cloudinary?'☁️ Cloudinary':'📁 Local'} mode`;
    } else {
      document.getElementById('cloudinaryResult').innerHTML='❌ '+data.message;
    }
  }catch(e){
    document.getElementById('cloudinaryResult').innerHTML='❌ '+e.message;
  }
}

// ===== SUPER ADMIN ONLY - JS =====
let allIntegrations=[];
async function loadIntegrations(){
  if(currentRole!=='super_admin'){ showToast('Only Super Admin can view Integrations Hub — 403 Forbidden', 'error'); return; }
  try{
    const tokenHeader = token ? { 'Authorization': 'Bearer '+token } : {};
    const res=await fetch('/api/superadmin/integrations', { headers: tokenHeader });
    const text=await res.text();
    if(text.includes('<!DOCTYPE')) throw new Error('403 — Super Admin only');
    const data=JSON.parse(text);
    if(!data.success) throw new Error(data.message);
    allIntegrations=data.integrations;
    document.getElementById('integrationsGrid').innerHTML=allIntegrations.map(i=>`
      <div style="background:rgba(255,255,255,0.02); border:1px solid rgba(197,168,128,0.08); padding:16px; border-radius:12px">
        <div style="display:flex; justify-content:space-between"><strong>${i.provider}</strong><span class="badge ${i.is_active?'badge-paid':'badge-pending'}">${i.type}</span></div>
        <div style="font-size:11px; color:var(--gray); margin-top:8px">${Object.keys(i.config).length} config keys • Updated by ${i.updated_by}</div>
        <div style="margin-top:12px; font-size:11px; background:rgba(0,0,0,0.3); padding:8px; border-radius:6px; font-family:monospace; color:var(--gray)">${JSON.stringify(i.config).slice(0,120)}...</div>
        <button class="btn-sm" style="margin-top:12px; width:100%" onclick="revealIntegration(${i.id})">🔓 Reveal Secrets (Audit Logged)</button>
      </div>
    `).join('');
    document.getElementById('integrationsBody').innerHTML=allIntegrations.map(i=>`
      <tr>
        <td><strong>${i.provider}</strong></td>
        <td><span class="badge" style="background:rgba(197,168,128,0.15); color:var(--gold)">${i.type}</span></td>
        <td style="font-size:11px; font-family:monospace">${Object.entries(i.config).map(([k,v])=>`${k}: ${String(v).slice(0,20)}`).join('<br>')}</td>
        <td>${i.is_active?'<span class="badge badge-paid">Active</span>':'<span class="badge badge-pending">Inactive</span>'}</td>
        <td>${i.updated_by}</td>
        <td><button class="btn-sm" onclick="revealIntegration(${i.id})">Reveal</button><button class="btn-sm" onclick="editIntegration(${i.id})">Edit</button></td>
      </tr>
    `).join('');
  }catch(e){ showToast('Failed to load integrations: '+e.message, 'error'); }
}

async function revealIntegration(id){
  try{
    const data=await safeFetch(`/api/superadmin/integrations/${id}/reveal`, { headers: { 'Authorization': 'Bearer '+token } });
    if(data.success){
      const cfg=JSON.stringify(data.integration.config, null, 2);
      alert(`🔓 Integration Secrets — ${data.integration.provider} (${data.integration.type}) — AUDIT LOGGED\n\n${cfg}\n\nThis action has been logged in audit trail.`);
      showToast(`Revealed secrets for ${data.integration.provider} — Audit logged`, 'warning');
    }
  }catch(e){ showToast(e.message, 'error'); }
}

function editIntegration(id){
  const integration=allIntegrations.find(i=>i.id===id);
  if(!integration) return;
  const newConfig=prompt(`Edit config JSON for ${integration.provider}:\nCurrent: ${JSON.stringify(integration.config)}\n\nEnter new JSON:`, JSON.stringify(integration.config));
  if(!newConfig) return;
  try{
    const parsed=JSON.parse(newConfig);
    safeFetch(`/api/superadmin/integrations/${id}`, { method:'PUT', headers:{ 'Content-Type':'application/json', 'Authorization': 'Bearer '+token }, body: JSON.stringify({ config: parsed }) })
      .then(d=>{ if(d.success){ showToast(`Integration ${integration.provider} updated — Audit logged`, 'success'); loadIntegrations(); } })
      .catch(e=>showToast(e.message,'error'));
  }catch(e){ showToast('Invalid JSON', 'error'); }
}

async function loadRoleManagement(){
  if(currentRole!=='super_admin') return;
  try{
    const data=await safeFetch('/api/superadmin/users', { headers: { 'Authorization': 'Bearer '+token } });
    document.getElementById('roleManagementBody').innerHTML=data.users.map(u=>`
      <tr>
        <td>${u.id}</td>
        <td><strong>${u.name}</strong><br><span style="font-size:11px; color:var(--gray)">${u.email}<br>${u.phone||''}</span></td>
        <td><span class="badge ${u.role==='super_admin'?'badge-pending':u.role==='admin'?'badge-confirmed':'badge-paid'}" style="${u.role==='super_admin'?'background:rgba(255,82,82,0.15); color:#FF8A80':''}">${u.role.toUpperCase()}</span></td>
        <td><span class="badge ${u.status==='active'?'badge-paid':'badge-pending'}">${u.status}</span></td>
        <td>Rs. ${(u.wallet_balance||0).toLocaleString()}</td>
        <td>${u.twofa_enabled?'✅':'❌'}</td>
        <td>${new Date(u.created_at).toLocaleDateString()}</td>
        <td><button class="btn-sm" onclick="editUser(${u.id})">Edit</button><button class="btn-sm" onclick="blockUser(${u.id})">${u.status==='active'?'Block':'Unblock'}</button><button class="btn-sm btn-danger" onclick="deleteUser(${u.id})">Delete</button></td>
      </tr>
    `).join('');
  }catch(e){ showToast('Failed to load role management: '+e.message, 'error'); }
}

function openUserModal(user=null){
  document.getElementById('userModal').classList.add('open');
  if(user){
    document.getElementById('userModalTitle').textContent='Edit User';
    document.getElementById('userId').value=user.id;
    document.getElementById('userNameInput').value=user.name;
    document.getElementById('userEmailInput').value=user.email;
    document.getElementById('userPhoneInput').value=user.phone||'';
    document.getElementById('userPasswordInput').value='';
    document.getElementById('userRoleInput').value=user.role;
    document.getElementById('userStatusInput').value=user.status;
    document.getElementById('userTwofaInput').value=user.twofa_enabled?'true':'false';
  } else {
    document.getElementById('userModalTitle').textContent='Create User / Admin';
    document.getElementById('userId').value='';
    document.getElementById('userNameInput').value='';
    document.getElementById('userEmailInput').value='';
    document.getElementById('userPhoneInput').value='';
    document.getElementById('userPasswordInput').value='';
    document.getElementById('userRoleInput').value='admin';
    document.getElementById('userStatusInput').value='active';
    document.getElementById('userTwofaInput').value='false';
  }
}
function closeUserModal(){document.getElementById('userModal').classList.remove('open')}
function editUser(id){
  safeFetch('/api/superadmin/users', { headers: { 'Authorization': 'Bearer '+token } })
    .then(d=>{ const u=d.users.find(x=>x.id===id); if(u) openUserModal(u); });
}

async function saveUser(){
  const name=document.getElementById('userNameInput').value.trim();
  const email=document.getElementById('userEmailInput').value.trim();
  const password=document.getElementById('userPasswordInput').value.trim();
  const role=document.getElementById('userRoleInput').value;
  const id=document.getElementById('userId').value;
  if(!name){ showToast('Name is required', 'warning'); return; }
  if(!email){ showToast('Email is required', 'warning'); return; }
  if(!id && !password){ showToast('Password is required for new user', 'warning'); return; }
  const payload={ name, email, phone: document.getElementById('userPhoneInput').value.trim(), role, status: document.getElementById('userStatusInput').value, twofa_enabled: document.getElementById('userTwofaInput').value==='true' };
  if(password) payload.password=password;
  try{
    let data;
    if(id) data=await safeFetch('/api/superadmin/users/'+id, { method:'PUT', headers:{ 'Content-Type':'application/json', 'Authorization': 'Bearer '+token }, body: JSON.stringify(payload) });
    else data=await safeFetch('/api/superadmin/users', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization': 'Bearer '+token }, body: JSON.stringify(payload) });
    if(data.success){ showToast(`${role.toUpperCase()} ${name} ${id?'updated':'created'} — Audit logged`, 'success'); closeUserModal(); loadRoleManagement(); }
  }catch(e){ showToast('Failed to save user: '+e.message, 'error'); }
}

async function deleteUser(id){
  if(!confirm(`Delete user ${id}? This is audit logged. Cannot undo.`)) return;
  try{
    const data=await safeFetch('/api/superadmin/users/'+id, { method:'DELETE', headers:{ 'Authorization': 'Bearer '+token } });
    if(data.success){ showToast(`User ${id} deleted — Audit logged`, 'success'); loadRoleManagement(); }
  }catch(e){ showToast(e.message, 'error'); }
}

async function blockUser(id){
  try{
    const data=await safeFetch(`/api/admin/users/${id}/block`, { method:'PUT', headers:{ 'Authorization': 'Bearer '+token } });
    if(data.success){ showToast(`User ${id} status toggled to ${data.user.status}`, 'success'); loadRoleManagement(); }
  }catch(e){ showToast(e.message, 'error'); }
}

async function loadAuditLogs(){
  if(currentRole!=='super_admin') return;
  const roleFilter=document.getElementById('auditRoleFilter')?.value||'';
  const actionFilter=document.getElementById('auditActionFilter')?.value||'';
  let url='/api/superadmin/audit-logs?limit=100';
  if(roleFilter) url+=`&role=${roleFilter}`;
  if(actionFilter) url+=`&action=${actionFilter}`;
  try{
    const data=await safeFetch(url, { headers: { 'Authorization': 'Bearer '+token } });
    document.getElementById('auditLogsBody').innerHTML=data.logs.map(log=>`
      <tr style="${log.action.includes('UNAUTHORIZED')?'background:rgba(255,82,82,0.08)':''}">
        <td><span style="font-size:11px">${new Date(log.created_at).toLocaleString()}</span></td>
        <td><strong>${log.user_id}</strong><br><span class="badge ${log.role==='super_admin'?'badge-pending':''}" style="${log.role==='super_admin'?'background:rgba(255,82,82,0.15); color:#FF8A80':''}">${log.role}</span></td>
        <td><span class="badge ${log.action.includes('UNAUTHORIZED')?'badge-pending':log.action==='LOGIN'?'badge-paid':'badge-confirmed'}" style="${log.action.includes('UNAUTHORIZED')?'background:rgba(255,82,82,0.15); color:#FF8A80':''}">${log.action}</span></td>
        <td>${log.module}</td>
        <td style="font-size:11px; font-family:monospace">${log.ip_address}</td>
        <td style="font-size:10px; max-width:200px; overflow:hidden; text-overflow:ellipsis">${JSON.stringify(log.meta).slice(0,100)}</td>
      </tr>
    `).join('');
  }catch(e){ showToast('Failed to load audit logs: '+e.message, 'error'); }
}

async function loadFinancialReports(){
  if(currentRole!=='super_admin') return;
  try{
    const data=await safeFetch('/api/superadmin/financial-reports', { headers: { 'Authorization': 'Bearer '+token } });
    const r=data.reports;
    document.getElementById('financialStats').innerHTML=`
      <div class="stat-card"><h4>Total Revenue</h4><div class="value">Rs. ${r.totalRevenue.toLocaleString()}</div><div class="sub">${r.totalOrders} orders • Avg Rs.${r.avgOrderValue.toLocaleString()}</div></div>
      <div class="stat-card"><h4>Wallet Liability</h4><div class="value">Rs. ${r.walletLiability.toLocaleString()}</div><div class="sub">User wallet balances</div></div>
      <div class="stat-card"><h4>Total Payments</h4><div class="value">${r.totalPayments}</div><div class="sub">${Object.keys(r.byMethod).length} methods</div></div>
      <div class="stat-card"><h4>Refunds</h4><div class="value">Rs. ${r.totalRefunds.toLocaleString()}</div><div class="sub">Pending refunds</div></div>
    `;
    document.getElementById('financialByMethod').innerHTML=Object.entries(r.byMethod).map(([method, amount])=>`<tr><td>${method}</td><td>Rs. ${amount.toLocaleString()}</td></tr>`).join('');
    document.getElementById('financialByStatus').innerHTML=Object.entries(r.byStatus).map(([status, count])=>`<tr><td><span class="badge badge-${status.toLowerCase()}">${status}</span></td><td>${count}</td></tr>`).join('');
    document.getElementById('financialOrders').innerHTML=r.recentOrders.map(o=>`<tr><td>${o.id}</td><td>${o.customer.name}</td><td>Rs. ${o.total.toLocaleString()}</td><td>${o.paymentMethod}</td><td><span class="badge badge-${o.status.toLowerCase()}">${o.status}</span></td><td>${new Date(o.createdAt).toLocaleDateString()}</td></tr>`).join('');
  }catch(e){ showToast('Failed to load financial reports: '+e.message, 'error'); }
}

async function loadSessions(){
  if(currentRole!=='super_admin') return;
  try{
    const data=await safeFetch('/api/superadmin/sessions', { headers: { 'Authorization': 'Bearer '+token } });
    document.getElementById('sessionsList').innerHTML=data.sessions.map(s=>`
      <div style="background:rgba(255,255,255,0.02); border:1px solid rgba(197,168,128,0.08); padding:10px; margin-bottom:8px; border-radius:6px; font-size:11px">
        <div style="display:flex; justify-content:space-between"><strong>User ${s.user_id} • ${s.role}</strong><span style="color:var(--gray)">${new Date(s.created_at).toLocaleString()}</span></div>
        <div style="font-family:monospace; color:var(--gray); margin-top:4px; word-break:break-all">${s.token.slice(0,40)}...</div>
        <div style="color:var(--gray); margin-top:4px">IP: ${s.ip} • Expires: ${new Date(s.expires_at).toLocaleString()}</div>
      </div>
    `).join('');
  }catch(e){ showToast(e.message, 'error'); }
}

async function saveSystemSettings(section){
  let payload={};
  if(section==='tax'){
    payload={ tax: { rate: parseInt(document.getElementById('sysTaxRate').value), inclusive: false }, commission: { platform_fee: parseFloat(document.getElementById('sysPlatformFee').value) }, currency: { code: document.getElementById('sysCurrency').value }, language: { multi_language: document.getElementById('sysMultiCurrency').value==='true' } };
  } else if(section==='shipping'){
    payload={ shipping: { free_above: parseInt(document.getElementById('sysFreeAbove').value), default_fee: parseInt(document.getElementById('sysDefaultFee').value), cod_fee: parseInt(document.getElementById('sysCodFee').value), international: document.getElementById('sysInternational').value==='true' } };
  } else if(section==='refund'){
    payload={ refund_policy: { days: parseInt(document.getElementById('sysReturnDays').value), restocking_fee: parseInt(document.getElementById('sysRestockingFee').value), wallet_refund: document.getElementById('sysWalletRefund').value==='true', original_payment_refund: document.getElementById('sysOriginalRefund').value==='true' } };
  } else if(section==='features'){
    payload={ features: { maintenance_mode: document.getElementById('sysMaintenance').value==='true', gdpr_enabled: document.getElementById('sysGdpr').value==='true', reviews: document.getElementById('sysReviews').value==='true', wallet: document.getElementById('sysWallet').value==='true' } };
  }
  try{
    const data=await safeFetch('/api/superadmin/system-settings', { method:'PUT', headers:{ 'Content-Type':'application/json', 'Authorization': 'Bearer '+token }, body: JSON.stringify(payload) });
    if(data.success) showToast(`System Settings (${section}) saved — Audit logged`, 'success');
  }catch(e){ showToast(e.message, 'error'); }
}

async function saveSecuritySettings(){
  const payload={
    twofa_enforced: document.getElementById('secTwofaEnforced').value==='true',
    session_timeout: parseInt(document.getElementById('secSessionTimeout').value),
    login_alerts: document.getElementById('secLoginAlerts').value==='true',
    ip_whitelist: document.getElementById('secIpWhitelist').value?document.getElementById('secIpWhitelist').value.split(',').map(s=>s.trim()):[]
  };
  try{
    const data=await safeFetch('/api/superadmin/security', { method:'PUT', headers:{ 'Content-Type':'application/json', 'Authorization': 'Bearer '+token }, body: JSON.stringify(payload) });
    if(data.success) showToast('Security settings saved — Audit logged', 'success');
  }catch(e){ showToast(e.message, 'error'); }
}

async function toggleMaintenance(){
  const enabled=document.getElementById('dangerMaintenance').value==='true';
  const message=document.getElementById('dangerMaintenanceMsg').value;
  try{
    const data=await safeFetch('/api/superadmin/danger/maintenance', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization': 'Bearer '+token }, body: JSON.stringify({ enabled, message }) });
    if(data.success) showToast(`Maintenance mode ${enabled?'ENABLED':'DISABLED'} — Audit logged`, enabled?'warning':'success');
  }catch(e){ showToast(e.message, 'error'); }
}

async function wipeData(){
  const target=document.getElementById('dangerWipeTarget').value;
  const confirm=document.getElementById('dangerWipeConfirm').value;
  if(confirm!=='DELETE_ALL_DATA'){ showToast('Type DELETE_ALL_DATA to confirm', 'warning'); return; }
  if(!confirm(`⚠️ DANGER: Wipe ${target}? This is irreversible and audit logged. Continue?`)) return;
  try{
    const data=await safeFetch('/api/superadmin/danger/wipe', { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization': 'Bearer '+token }, body: JSON.stringify({ target, confirm }) });
    if(data.success) showToast(data.message+' — Audit logged', 'warning');
  }catch(e){ showToast(e.message, 'error'); }
}

// Offers & Vouchers Management
let allOffers=[];
async function loadOffers(){
  const res=await fetch('/api/admin/offers');
  const data=await res.json();
  allOffers=data.offers;
  document.getElementById('offersStats').innerHTML=`
    <div class="stat-card"><h4>Active Offers</h4><div class="value">${allOffers.filter(o=>o.active).length}</div><div class="sub">${allOffers.length} total</div></div>
    <div class="stat-card"><h4>Total Usage</h4><div class="value">${allOffers.reduce((a,o)=>a+o.usedCount,0)}</div><div class="sub">codes used</div></div>
    <div class="stat-card"><h4>Featured</h4><div class="value">${allOffers.filter(o=>o.featured).length}</div><div class="sub">on homepage</div></div>
    <div class="stat-card"><h4>Expired</h4><div class="value">${allOffers.filter(o=>new Date(o.validTo)<new Date()).length}</div><div class="sub">need renewal</div></div>
  `;
  document.getElementById('offersBody').innerHTML=allOffers.map(o=>`
    <tr>
      <td><img src="${o.image}" style="width:40px; height:40px; object-fit:contain; background:rgba(255,255,255,0.05); border-radius:6px" onerror="this.src='/assets/bottle-black.png'"></td>
      <td><strong style="font-family:monospace; color:var(--gold)">${o.code}</strong><br><span style="font-size:11px">${o.title}</span><br><span style="font-size:10px; color:var(--gray)">${o.type}</span></td>
      <td><span class="badge" style="background:rgba(197,168,128,0.15); color:var(--gold)">${o.discountValue}${o.discountType==='percent'?'%':' Rs'}</span><br><span style="font-size:10px; color:var(--gray)">${o.discountType}</span></td>
      <td>Rs. ${o.minOrder}</td>
      <td>${new Date(o.validTo).toLocaleDateString()}<br><span style="font-size:10px; color:${new Date(o.validTo)<new Date()?'#ff5252':'var(--gray)'}">${new Date(o.validTo)<new Date()?'Expired':'Active'}</span></td>
      <td>${o.usedCount}/${o.usageLimit}</td>
      <td>${o.active?'<span class="badge badge-paid">Active</span>':'<span class="badge badge-pending">Inactive</span>'}<br>${o.featured?'<span style="font-size:9px; color:var(--gold)">★ Featured</span>':''}</td>
      <td><button class="btn-sm" onclick="editOffer(${o.id})">Edit</button><button class="btn-sm btn-danger" onclick="deleteOffer(${o.id})">Delete</button></td>
    </tr>
  `).join('');
  document.getElementById('offersGrid').innerHTML=allOffers.map(o=>`
    <div style="background:rgba(255,255,255,0.02); border:1px solid rgba(197,168,128,0.08); padding:16px; border-radius:12px">
      <div style="display:flex; justify-content:space-between; align-items:start"><img src="${o.image}" style="width:60px; height:60px; object-fit:contain" onerror="this.src='/assets/bottle-black.png'"><span class="badge" style="background:var(--gold); color:var(--black)">${o.code}</span></div>
      <div style="font-size:14px; font-weight:600; margin-top:12px">${o.title}</div>
      <div style="font-size:11px; color:var(--gray); margin-top:4px">${o.description.slice(0,80)}...</div>
      <div style="margin-top:12px; font-size:11px; color:var(--gold)">${o.discountValue}${o.discountType==='percent'?'% OFF':' Rs OFF'} • Min Rs.${o.minOrder} • ${o.usedCount}/${o.usageLimit} used</div>
    </div>
  `).join('');
  // Populate campaign offer select
  const offerSelect=document.getElementById('campaignOffer');
  if(offerSelect){
    offerSelect.innerHTML='<option value="">No Offer / Custom in message</option>'+allOffers.filter(o=>o.active).map(o=>`<option value="${o.code}">${o.code} — ${o.title} (${o.discountValue}${o.discountType==='percent'?'%':' Rs'})</option>`).join('');
  }
}

function toggleOfferAppliesTo(){
  const val=document.getElementById('offerAppliesTo').value;
  document.getElementById('offerCategoryGroup').style.display=val==='category'?'block':'none';
  document.getElementById('offerProductsGroup').style.display=val==='products'?'block':'none';
  if(val==='category' || val==='products'){
    loadCategoriesForOffer();
    loadProductsForOffer();
  }
}
async function loadCategoriesForOffer(){
  try{
    const data=await safeFetch('/api/categories');
    const cats=data.categories||[];
    document.getElementById('offerCategory').innerHTML=cats.map(c=>`<option value="${c.id}">${c.name} (${c.productCount||0} products)</option>`).join('');
  }catch(e){}
}
async function loadProductsForOffer(){
  try{
    const data=await safeFetch('/api/products');
    const prods=data.products||[];
    document.getElementById('offerProducts').innerHTML=prods.map(p=>`<option value="${p.id}">${p.name} — Rs. ${p.price}</option>`).join('');
  }catch(e){}
}

function openOfferModal(offer=null){
  document.getElementById('offerModal').classList.add('open');
  loadCategoriesForOffer();
  loadProductsForOffer();
  if(offer){
    document.getElementById('offerModalTitle').textContent='Edit Offer';
    document.getElementById('offerId').value=offer.id;
    document.getElementById('offerTitle').value=offer.title;
    document.getElementById('offerCode').value=offer.code;
    document.getElementById('offerType').value=offer.type;
    document.getElementById('offerDiscountType').value=offer.discountType;
    document.getElementById('offerDiscountValue').value=offer.discountValue;
    document.getElementById('offerMinOrder').value=offer.minOrder;
    document.getElementById('offerMaxDiscount').value=offer.maxDiscount||'';
    document.getElementById('offerValidFrom').value=offer.validFrom?offer.validFrom.split('T')[0]:'';
    document.getElementById('offerValidTo').value=offer.validTo?offer.validTo.split('T')[0]:'';
    document.getElementById('offerUsageLimit').value=offer.usageLimit;
    document.getElementById('offerFeatured').value=offer.featured?'true':'false';
    document.getElementById('offerDesc').value=offer.description;
    document.getElementById('offerImage').value=offer.image;
    document.getElementById('offerAppliesTo').value=offer.appliesTo||'all';
    toggleOfferAppliesTo();
    if(offer.categoryId) document.getElementById('offerCategory').value=offer.categoryId;
    if(offer.productIds && offer.productIds.length){
      const sel=document.getElementById('offerProducts');
      Array.from(sel.options).forEach(opt=>{ if(offer.productIds.includes(parseInt(opt.value))) opt.selected=true; });
    }
  } else {
    document.getElementById('offerModalTitle').textContent='Create Offer / Voucher';
    document.getElementById('offerId').value='';
    document.getElementById('offerTitle').value='';
    document.getElementById('offerCode').value='OFFER'+Math.floor(100+Math.random()*900);
    document.getElementById('offerType').value='general';
    document.getElementById('offerDiscountType').value='percent';
    document.getElementById('offerDiscountValue').value=15;
    document.getElementById('offerMinOrder').value=0;
    document.getElementById('offerMaxDiscount').value='';
    document.getElementById('offerValidFrom').value=new Date().toISOString().split('T')[0];
    document.getElementById('offerValidTo').value=new Date(Date.now()+30*24*60*60*1000).toISOString().split('T')[0];
    document.getElementById('offerUsageLimit').value=100;
    document.getElementById('offerFeatured').value='true';
    document.getElementById('offerDesc').value='';
    document.getElementById('offerImage').value='/assets/bottle-black.png';
    document.getElementById('offerAppliesTo').value='all';
    toggleOfferAppliesTo();
  }
}
function closeOfferModal(){document.getElementById('offerModal').classList.remove('open')}
function editOffer(id){const o=allOffers.find(x=>x.id===id); openOfferModal(o);}
async function saveOffer(){
  const title=document.getElementById('offerTitle').value.trim();
  const code=document.getElementById('offerCode').value.trim().toUpperCase();
  const discountValue=parseInt(document.getElementById('offerDiscountValue').value);
  if(!title){ showToast('Offer Title is required (e.g. Eid Special - 25% Off)', 'warning'); document.getElementById('offerTitle').focus(); return; }
  if(!code){ showToast('Voucher Code is required (e.g. EID25)', 'warning'); document.getElementById('offerCode').focus(); return; }
  if(!discountValue || discountValue<=0){ showToast('Discount Value must be >0', 'warning'); return; }
  if(document.getElementById('offerDiscountType').value==='percent' && discountValue>90){ showToast('Percent discount cannot exceed 90%', 'warning'); return; }
  const id=document.getElementById('offerId').value;
  const payload={
    title, code,
    type: document.getElementById('offerType').value,
    discountType: document.getElementById('offerDiscountType').value,
    discountValue,
    minOrder: parseInt(document.getElementById('offerMinOrder').value)||0,
    maxDiscount: document.getElementById('offerMaxDiscount').value?parseInt(document.getElementById('offerMaxDiscount').value):null,
    validFrom: document.getElementById('offerValidFrom').value?new Date(document.getElementById('offerValidFrom').value).toISOString():new Date().toISOString(),
    validTo: document.getElementById('offerValidTo').value?new Date(document.getElementById('offerValidTo').value).toISOString():new Date(Date.now()+30*24*60*60*1000).toISOString(),
    usageLimit: parseInt(document.getElementById('offerUsageLimit').value)||100,
    featured: document.getElementById('offerFeatured').value==='true',
    description: document.getElementById('offerDesc').value.trim(),
    image: document.getElementById('offerImage').value.trim()||'/assets/bottle-black.png',
    appliesTo: document.getElementById('offerAppliesTo').value,
    categoryId: document.getElementById('offerCategory').value?parseInt(document.getElementById('offerCategory').value):null,
    productIds: Array.from(document.getElementById('offerProducts').selectedOptions).map(o=>parseInt(o.value)),
    products: Array.from(document.getElementById('offerProducts').selectedOptions).map(o=>parseInt(o.value)),
    active: true
  };
  try{
    let data;
    if(id) data=await safeFetch('/api/admin/offers/'+id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    else data=await safeFetch('/api/admin/offers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(data.success){ showToast(`Offer Saved: ${payload.code} — ${payload.title} (${payload.discountValue}${payload.discountType==='percent'?'%':' Rs'} OFF)`, 'success'); closeOfferModal(); loadOffers(); }
  }catch(e){ showToast('Failed to save offer: '+e.message+' — Ensure server.js has /api/admin/offers route. Restart server: pkill -f \"node server.js\"; node server.js', 'error'); }
}
async function deleteOffer(id){if(!confirm('Delete offer '+id+'?'))return; await fetch('/api/admin/offers/'+id,{method:'DELETE'}); loadOffers();}

// Subscribers & Email Campaigns
let allSubscribers=[];
async function loadSubscribers(){
  const res=await fetch('/api/admin/subscribers');
  const data=await res.json();
  allSubscribers=data.subscribers;
  document.getElementById('subscribersStats').innerHTML=`
    <div class="stat-card"><h4>Total Subscribers</h4><div class="value">${data.total}</div><div class="sub">${data.active} active</div></div>
    <div class="stat-card"><h4>Active</h4><div class="value">${data.active}</div><div class="sub">${Math.round(data.active/data.total*100)||0}% active rate</div></div>
    <div class="stat-card"><h4>This Month</h4><div class="value">${allSubscribers.filter(s=>new Date(s.subscribedAt)>new Date(Date.now()-30*24*60*60*1000)).length}</div><div class="sub">new joins</div></div>
    <div class="stat-card"><h4>Sources</h4><div class="value">${[...new Set(allSubscribers.map(s=>s.source))].length}</div><div class="sub">homepage, checkout...</div></div>
  `;
  document.getElementById('subscribersBody').innerHTML=allSubscribers.map(s=>`
    <tr>
      <td><strong>${s.email}</strong></td>
      <td>${s.name||'-'}</td>
      <td>${new Date(s.subscribedAt).toLocaleDateString()}<br><span style="font-size:10px; color:var(--gray)">${new Date(s.subscribedAt).toLocaleTimeString()}</span></td>
      <td><span class="badge" style="background:rgba(197,168,128,0.15); color:var(--gold)">${s.source}</span></td>
      <td><span style="font-family:monospace; color:var(--gold); font-size:11px">${s.discountCode||'WELCOME500'}</span></td>
      <td>${s.active?'<span class="badge badge-paid">Active</span>':'<span class="badge badge-pending">Inactive</span>'}</td>
      <td><button class="btn-sm btn-danger" onclick="deleteSubscriber(${s.id})">Delete</button></td>
    </tr>
  `).join('');
  document.getElementById('campaignQuickStats').innerHTML=`
    Total: ${data.total} subscribers<br>
    Active: ${data.active}<br>
    Last 30 days: ${allSubscribers.filter(s=>new Date(s.subscribedAt)>new Date(Date.now()-30*24*60*60*1000)).length} new<br>
    Sources: ${[...new Set(allSubscribers.map(s=>s.source))].join(', ')}<br>
    <br>
    <strong>Products:</strong> ${allProducts.length} available<br>
    <strong>Offers:</strong> ${allOffers.length} voucher codes<br>
  `;
  document.getElementById('productsHelper').textContent='Available: '+allProducts.map(p=>`${p.id}:${p.name}`).join(', ');
}

async function deleteSubscriber(id){if(!confirm('Delete subscriber?'))return; await fetch('/api/admin/subscribers/'+id,{method:'DELETE'}); loadSubscribers();}

function exportSubscribers(){
  const csv=['Email,Name,SubscribedAt,Source,Active'].concat(allSubscribers.map(s=>`${s.email},${s.name||''},${s.subscribedAt},${s.source},${s.active}`)).join('\\n');
  const blob=new Blob([csv],{type:'text/csv'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download='subscribers.csv'; a.click();
}

async function loadCampaigns(){
  const res=await fetch('/api/admin/campaigns');
  const data=await res.json();
  document.getElementById('campaignsList').innerHTML=data.campaigns.length?data.campaigns.map(c=>`
    <div style="background:rgba(255,255,255,0.02); border:1px solid rgba(197,168,128,0.08); padding:10px; margin-bottom:8px; border-radius:6px">
      <div style="font-weight:600; font-size:11px">${c.subject}</div>
      <div style="font-size:10px; color:var(--gray); margin-top:4px">${new Date(c.sentAt).toLocaleString()} • ${c.recipients} recipients • Offer: ${c.offerCode||'None'}</div>
      <div style="font-size:10px; color:var(--gray); margin-top:4px">Products: ${c.productIds.join(', ')||'None'}</div>
    </div>
  `).join(''):'<div style="font-size:11px; color:var(--gray); text-align:center; padding:20px">No campaigns yet</div>';
}

async function sendCampaign(){
  const subject=document.getElementById('campaignSubject').value.trim();
  const message=document.getElementById('campaignMessage').value.trim();
  const productIds=document.getElementById('campaignProducts').value?document.getElementById('campaignProducts').value.split(',').map(s=>parseInt(s.trim())).filter(n=>!isNaN(n)):[];
  const offerCode=document.getElementById('campaignOffer').value;
  const recipients=document.getElementById('campaignRecipients').value;
  const customEmails=document.getElementById('campaignCustomEmails').value?document.getElementById('campaignCustomEmails').value.split(',').map(s=>s.trim()).filter(Boolean):[];
  
  if(!subject){ showToast('Email Subject is required (e.g. Eid Special: 25% Off)', 'warning'); document.getElementById('campaignSubject').focus(); return; }
  if(!message){ showToast('Email Message is required', 'warning'); document.getElementById('campaignMessage').focus(); return; }
  if(recipients==='custom' && customEmails.length===0){ showToast('Enter custom emails separated by comma', 'warning'); return; }
  
  document.getElementById('campaignResult').innerHTML='⏳ Sending campaign...';
  try{
    const data=await safeFetch('/api/admin/newsletter/send',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({subject, message, productIds, offerCode, selectedEmails: recipients==='custom'?customEmails:recipients})});
    if(data.success){
      showToast(`Campaign Sent to ${data.campaign.recipients} subscribers! Subject: ${subject}`, 'success');
      document.getElementById('campaignResult').innerHTML=`<div style="background:rgba(76,175,80,0.1); border:1px solid rgba(76,175,80,0.2); padding:12px; border-radius:8px; color:#4CAF50">✅ ${data.message}<br>Subject: ${subject}<br>Recipients: ${data.campaign.recipients}<br>Products: ${productIds.join(', ')||'None'}<br>Offer: ${offerCode||'None'}</div>`;
      loadCampaigns();
      loadSubscribers();
    }
  }catch(e){
    showToast('Failed to send campaign: '+e.message+' — Ensure /api/admin/newsletter/send exists and server restarted', 'error');
    document.getElementById('campaignResult').innerHTML=`<span style="color:#ff5252">❌ ${e.message}</span>`;
  }
}

function previewCampaign(){
  const subject=document.getElementById('campaignSubject').value||'Your Subject';
  const message=document.getElementById('campaignMessage').value||'Your message';
  const productIds=document.getElementById('campaignProducts').value?document.getElementById('campaignProducts').value.split(',').map(s=>parseInt(s.trim())):[];
  const offerCode=document.getElementById('campaignOffer').value;
  
  let productsHtml='';
  if(productIds.length){
    const prods=allProducts.filter(p=>productIds.includes(p.id));
    productsHtml=prods.map(p=>`<div style="display:flex; gap:12px; border:1px solid #eee; padding:12px; margin:8px 0"><img src="${p.image}" style="width:60px; height:60px; object-fit:contain"><div><strong>${p.name}</strong><br>Rs. ${p.price.toLocaleString()}<br><a href="/product?id=${p.id}" style="color:#C5A880">View →</a></div></div>`).join('');
  }
  
  const offerHtml=offerCode?`<div style="background:#C5A880; color:black; padding:16px; text-align:center; margin:16px 0"><strong>Use Code: ${offerCode}</strong><br>Apply at checkout for discount!</div>`:'';
  
  const previewWindow=window.open('','_blank');
  previewWindow.document.write(`
    <html><head><title>Preview: ${subject}</title><style>body{font-family:sans-serif; max-width:600px; margin:0 auto; padding:20px; line-height:1.6} h1{font-size:24px} .header{background:#0A0A0A; color:white; padding:20px; text-align:center} .content{padding:20px}</style></head>
    <body>
      <div class="header"><h2>LUXE NOIR</h2><p>Scent of Eternity</p></div>
      <div class="content">
        <h1>${subject}</h1>
        <div style="white-space:pre-wrap">${message}</div>
        ${offerHtml}
        ${productsHtml}
        <hr style="margin:20px 0">
        <p style="font-size:11px; color:#888">You received this because you subscribed at luxenoir.pk • <a href="#">Unsubscribe</a></p>
      </div>
    </body></html>
  `);
}

// Enhanced loadProducts to also populate barcode select and other
const originalLoadProducts = loadProducts;
async function loadProductsEnhanced(){
  await originalLoadProducts();
  populateBarcodeSelect();
  loadOffers();
  loadSubscribers();
  loadCampaigns();
  // Update cloudinary status
  const statusEl = document.getElementById('cloudinaryStatus');
  if(statusEl){
    fetch('/api/settings').then(r=>r.json()).then(d=>{
      const isCloudinary = d.settings?.cloudinary?.enabled || false;
      statusEl.innerHTML=`
        <div style="display:flex; gap:8px; flex-wrap:wrap">
          <span class="status-indicator"><span class="status-dot ${isCloudinary?'green':'red'}"></span>Cloudinary: ${isCloudinary?'Configured':'Not configured (using local)'}</span>
          <span class="status-indicator">Uploads: ${allProducts.length} products, ${allProducts.reduce((a,p)=>a+(p.images?.length||1),0)} images</span>
        </div>
      `;
    });
  }
}
// Override
loadProducts = loadProductsEnhanced;
