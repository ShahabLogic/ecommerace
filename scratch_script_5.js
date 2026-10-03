window.print()<\/script></body></html>`);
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
    <html><head><title>Preview: ${subject}</title><style>body{font-family:sans-serif; max-width:600px; margin:0 auto; padding:20px; line-height:1.6} h1{font-size:24px} .header{background:#0A0A0A; color:white; padding:20px; text-align:center} .content{padding:20px}
