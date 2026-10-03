// LUXE NOIR — Premium Toaster System v1 — Universal for orders, cart, notifications, etc.
// Usage: LUXE_TOAST.success('Added to cart'), LUXE_TOAST.error('Failed'), LUXE_TOAST.info(), LUXE_TOAST.warning()
// Features: Stacking, auto-dismiss, progress bar, icons, premium design, theme-aware, accessible
(function(){
  const STYLE_ID = 'luxe-toaster-styles';
  if(!document.getElementById(STYLE_ID)){
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #luxeToastContainer{
        position:fixed; top:20px; right:20px; z-index:100000; display:flex; flex-direction:column; gap:12px; pointer-events:none; max-width:420px; width:calc(100vw - 40px);
      }
      @media(max-width:768px){ #luxeToastContainer{ top:16px; right:12px; left:12px; width:auto; max-width:none; } }
      .luxe-toast{
        pointer-events:auto; background:var(--color-bg-card, #FFFFFF); color:var(--color-text, #1A1A1A);
        border:1.5px solid var(--color-border, #E5DCCB); border-radius:16px; padding:16px 18px;
        box-shadow:0 20px 60px rgba(0,0,0,0.12), 0 8px 20px rgba(0,0,0,0.06);
        display:flex; gap:14px; align-items:flex-start; position:relative; overflow:hidden;
        transform:translateX(120%); opacity:0; transition:all 0.5s cubic-bezier(0.4,0,0.2,1);
        backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px);
      }
      .luxe-toast.show{ transform:translateX(0); opacity:1; }
      .luxe-toast.hide{ transform:translateX(120%); opacity:0; }
      .luxe-toast-icon{
        width:36px; height:36px; border-radius:10px; display:grid; place-items:center; font-size:18px; flex-shrink:0;
      }
      .luxe-toast.success .luxe-toast-icon{ background:rgba(13,115,119,0.12); color:#0D7377; border:1px solid rgba(13,115,119,0.15); }
      .luxe-toast.error .luxe-toast-icon{ background:rgba(139,26,26,0.10); color:#8B1A1A; border:1px solid rgba(139,26,26,0.15); }
      .luxe-toast.info .luxe-toast-icon{ background:rgba(42,91,219,0.10); color:#2A5BDB; border:1px solid rgba(42,91,219,0.15); }
      .luxe-toast.warning .luxe-toast-icon{ background:rgba(201,169,97,0.15); color:#9C7A4A; border:1px solid rgba(201,169,97,0.2); }
      .luxe-toast.cart .luxe-toast-icon{ background:linear-gradient(135deg, #0D7377, #14B8A6); color:white; border:none; }
      .luxe-toast.order .luxe-toast-icon{ background:linear-gradient(135deg, #1E40AF, #2A5BDB); color:white; border:none; }
      .luxe-toast-content{ flex:1; min-width:0; }
      .luxe-toast-title{ font-size:13px; font-weight:700; letter-spacing:0.02em; color:var(--color-text); line-height:1.3; margin-bottom:4px; font-family:'Inter',sans-serif; }
      .luxe-toast-message{ font-size:12px; color:var(--color-text-muted, #6E6659); line-height:1.5; }
      .luxe-toast-close{
        width:24px; height:24px; border-radius:50%; border:1px solid var(--color-border); background:transparent;
        display:grid; place-items:center; cursor:pointer; font-size:12px; color:var(--color-text-muted);
        flex-shrink:0; transition:0.2s;
      }
      .luxe-toast-close:hover{ background:var(--color-bg-alt); color:var(--color-text); border-color:var(--color-text-muted); }
      .luxe-toast-progress{
        position:absolute; bottom:0; left:0; height:3px; background:var(--color-accent, #0D7377);
        width:100%; transform-origin:left; transition:transform linear;
      }
      .luxe-toast.success .luxe-toast-progress{ background:#0D7377; }
      .luxe-toast.error .luxe-toast-progress{ background:#8B1A1A; }
      .luxe-toast.info .luxe-toast-progress{ background:#2A5BDB; }
      .luxe-toast.warning .luxe-toast-progress{ background:#C9A961; }
      .luxe-toast.cart .luxe-toast-progress{ background:linear-gradient(90deg, #0D7377, #14B8A6); }
      .luxe-toast.order .luxe-toast-progress{ background:linear-gradient(90deg, #1E40AF, #2A5BDB); }
      .luxe-toast-actions{ display:flex; gap:8px; margin-top:10px; }
      .luxe-toast-action{
        padding:6px 12px; border-radius:20px; font-size:10px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase;
        cursor:pointer; border:1.5px solid var(--color-border); background:var(--color-bg-card); color:var(--color-text); transition:0.2s;
      }
      .luxe-toast-action.primary{ background:var(--color-text); color:var(--color-bg-card); border-color:var(--color-text); }
      .luxe-toast-action:hover{ transform:translateY(-1px); box-shadow:0 4px 12px rgba(0,0,0,0.08); }
      .luxe-toast-action.primary:hover{ background:var(--color-accent); border-color:var(--color-accent); }
    `;
    document.head.appendChild(style);
  }

  let container = document.getElementById('luxeToastContainer');
  function ensureContainer(){
    let c = document.getElementById('luxeToastContainer');
    if(c) return c;
    c = document.createElement('div');
    c.id = 'luxeToastContainer';
    c.setAttribute('aria-live','polite');
    c.setAttribute('aria-atomic','false');
    if(document.body) document.body.appendChild(c);
    else {
      // body not ready yet (script in <head>), wait for DOMContentLoaded
      document.addEventListener('DOMContentLoaded', ()=>{
        if(!document.getElementById('luxeToastContainer')){
          document.body.appendChild(c);
        }
      });
    }
    return c;
  }
  container = ensureContainer();
  // Re-ensure on DOMContentLoaded (in case body was null at first)
  if(!document.body || !document.getElementById('luxeToastContainer')){
    document.addEventListener('DOMContentLoaded', ()=>{
      container = ensureContainer();
    });
  }

  const ICONS = {
    success: '✓',
    error: '✕',
    info: 'ℹ',
    warning: '⚠',
    cart: '👜',
    order: '📦'
  };

  function createToast(type, title, message, options={}){
    const duration = options.duration ?? (type==='error' ? 5000 : 3500);
    const showProgress = options.progress !== false;
    const actions = options.actions || [];

    const toast = document.createElement('div');
    toast.className = `luxe-toast ${type}`;
    toast.setAttribute('role','alert');

    const icon = document.createElement('div');
    icon.className = 'luxe-toast-icon';
    icon.textContent = ICONS[type] || ICONS.info;

    const content = document.createElement('div');
    content.className = 'luxe-toast-content';
    const titleEl = document.createElement('div');
    titleEl.className = 'luxe-toast-title';
    titleEl.textContent = title;
    const msgEl = document.createElement('div');
    msgEl.className = 'luxe-toast-message';
    msgEl.textContent = message;
    content.appendChild(titleEl);
    content.appendChild(msgEl);

    if(actions.length){
      const actionsEl = document.createElement('div');
      actionsEl.className = 'luxe-toast-actions';
      actions.forEach(act=>{
        const btn = document.createElement('button');
        btn.className = `luxe-toast-action ${act.primary?'primary':''}`;
        btn.textContent = act.label;
        btn.onclick = ()=>{
          if(act.onClick) act.onClick();
          if(act.dismissOnClick !== false) dismissToast(toast);
        };
        actionsEl.appendChild(btn);
      });
      content.appendChild(actionsEl);
    }

    const close = document.createElement('button');
    close.className = 'luxe-toast-close';
    close.textContent = '✕';
    close.setAttribute('aria-label','Close notification');
    close.onclick = ()=> dismissToast(toast);

    toast.appendChild(icon);
    toast.appendChild(content);
    toast.appendChild(close);

    if(showProgress){
      const progress = document.createElement('div');
      progress.className = 'luxe-toast-progress';
      progress.style.transform = 'scaleX(1)';
      toast.appendChild(progress);
      // Animate progress
      requestAnimationFrame(()=>{
        progress.style.transitionDuration = duration+'ms';
        progress.style.transform = 'scaleX(0)';
      });
    }

    container.appendChild(toast);
    requestAnimationFrame(()=> requestAnimationFrame(()=> toast.classList.add('show')));

    let timeout;
    if(duration>0){
      timeout = setTimeout(()=> dismissToast(toast), duration);
      toast.addEventListener('mouseenter', ()=> clearTimeout(timeout));
      toast.addEventListener('mouseleave', ()=>{
        timeout = setTimeout(()=> dismissToast(toast), 1000);
      });
    }

    return toast;
  }

  function dismissToast(toast){
    if(!toast || toast._dismissed) return;
    toast._dismissed = true;
    toast.classList.remove('show');
    toast.classList.add('hide');
    setTimeout(()=> toast.remove(), 500);
  }

  const TOAST = {
    success: (title, opts={})=>{
      if(typeof title === 'string' && !opts.message){
        // If called as success('message'), treat as message with default title
        return createToast('success', 'Success', title, typeof opts==='object'?opts:{});
      }
      const msg = opts.message || opts.msg || '';
      const t = typeof title === 'string' ? title : (title.title || 'Success');
      const m = typeof title === 'string' ? (opts.message || '') : (title.message || '');
      return createToast('success', t, m || msg, opts);
    },
    error: (title, opts={})=>{
      if(typeof title === 'string' && !opts.message){
        return createToast('error', 'Error', title, opts);
      }
      const t = typeof title === 'string' ? title : (title.title || 'Error');
      const m = typeof title === 'string' ? (opts.message || '') : (title.message || '');
      return createToast('error', t, m, opts);
    },
    info: (title, opts={})=>{
      if(typeof title === 'string' && !opts.message){
        return createToast('info', 'Info', title, opts);
      }
      const t = typeof title === 'string' ? title : (title.title || 'Info');
      const m = typeof title === 'string' ? (opts.message || '') : (title.message || '');
      return createToast('info', t, m, opts);
    },
    warning: (title, opts={})=>{
      if(typeof title === 'string' && !opts.message){
        return createToast('warning', 'Warning', title, opts);
      }
      const t = typeof title === 'string' ? title : (title.title || 'Warning');
      const m = typeof title === 'string' ? (opts.message || '') : (title.message || '');
      return createToast('warning', t, m, opts);
    },
    cart: (title, message, opts={})=>{
      // Special cart toaster
      const t = title || 'Added to Cart';
      const m = message || '';
      return createToast('cart', t, m, {duration:3000, ...opts, actions: opts.actions || [{label:'View Cart', primary:true, onClick:()=>location.href='/checkout'}]});
    },
    order: (title, message, opts={})=>{
      const t = title || 'Order Placed';
      const m = message || '';
      return createToast('order', t, m, {duration:4000, ...opts});
    },
    // Generic
    show: (type, title, message, opts={})=>{
      return createToast(type, title, message, opts);
    },
    dismissAll: ()=>{
      document.querySelectorAll('.luxe-toast').forEach(t=> dismissToast(t));
    }
  };

  // Backward compat: window.showToast
  window.showToast = function(msg, type='info'){
    if(type==='success') return TOAST.success(msg);
    if(type==='error') return TOAST.error(msg);
    if(type==='warning') return TOAST.warning(msg);
    if(type==='cart') return TOAST.cart('Added to Cart', msg);
    if(type==='order') return TOAST.order('Order Update', msg);
    return TOAST.info(msg);
  };

  window.LUXE_TOAST = TOAST;

  // Auto-hook common actions
  document.addEventListener('DOMContentLoaded', ()=>{
    // Ensure container exists
    if(!document.getElementById('luxeToastContainer')){
      const c = document.createElement('div');
      c.id = 'luxeToastContainer';
      document.body.appendChild(c);
      container = c;
    }
  });

  console.log('🍞 Premium Toaster ready — LUXE_TOAST.success/error/info/warning/cart/order');
})();
