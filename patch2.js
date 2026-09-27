const fs = require('fs');

try {
  let indexHtml = fs.readFileSync('public/index.html', 'utf8');
  let adminHtml = fs.readFileSync('public/admin.html', 'utf8');

  // 1. Theme CSS
  const newCss = `:root {
    --color-bg: #FAF6F0;
    --color-text: #2B2B2B;
    --color-accent: #C9A961;
    --color-secondary: #B8A48E;
    --color-bg-alt: #F2ECE2;
    --color-border: #E5DCCB;
    --color-text-muted: #6E6659;
    --font-heading: 'Playfair Display', serif;
    --font-body: 'Inter', sans-serif;
    
    --black:#0A0A0A;
    --gold:#C5A880;
    --cream:#F9F6F0;
    --charcoal:#1A1A1A;
    --gray:#8A8A8A;
  }

  [data-theme='blush'] {
    --color-bg: #F7EDE7; --color-text: #3A2331; --color-accent: #C89A8E;
    --color-secondary: #A9808A; --color-bg-alt: #F2E3DB; --color-border: #E8D5CE; --color-text-muted: #826674;
  }
  [data-theme='sage'] {
    --color-bg: #F6F3EB; --color-text: #28372B; --color-accent: #9CAF88;
    --color-secondary: #D4B978; --color-bg-alt: #EBE7DB; --color-border: #D8D2C1; --color-text-muted: #606F63;
  }
  [data-theme='pearl'] {
    --color-bg: #F9F7F4; --color-text: #1A1A1A; --color-accent: #9C7A4A;
    --color-secondary: #D9D4CC; --color-bg-alt: #F0EBE1; --color-border: #E3DCD1; --color-text-muted: #737373;
  }

  body { background: var(--color-bg); color: var(--color-text); }
  h1, h2, h3 { color: var(--color-text); }
  .btn-gold { background: var(--color-accent); color: var(--color-bg); }

  /* Mobile Sidebar */
  .mobile-sidebar { position: fixed; top: 0; left: -100%; width: 280px; height: 100vh; background: var(--color-bg); z-index: 9999; transition: 0.3s; padding: 20px; border-right: 1px solid var(--color-border); }
  .mobile-sidebar.open { left: 0; }
  .sidebar-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 9998; }
  .sidebar-overlay.open { display: block; }
  @media (max-width: 768px) {
    .hero, .hero-section { width: 100% !important; max-width: 100vw; overflow-x: hidden; padding: 2rem 1rem !important; }
    .about-text-block, .lengthy-description, .story-section { display: none !important; }
    .product-grid, .products-grid { display: grid !important; grid-template-columns: 1fr 1fr !important; gap: 10px; }
    footer { width: 100% !important; overflow-x: hidden; }
    .nav-links { display: none !important; }
  }
  `;

  indexHtml = indexHtml.replace(/:root\s*\{[^}]+\}/, newCss);
  adminHtml = adminHtml.replace(/:root\s*\{[^}]+\}/, newCss);

  // 2. Add Theme Loader Script
  const themeLoader = `<script>
    const savedTheme = localStorage.getItem('lux_theme') || 'default';
    if(savedTheme !== 'default') document.documentElement.setAttribute('data-theme', savedTheme);
  <\/script>`;
  if(!indexHtml.includes('lux_theme')) indexHtml = indexHtml.replace('</head>', themeLoader + '\n</head>');
  if(!adminHtml.includes('lux_theme')) adminHtml = adminHtml.replace('</head>', themeLoader + '\n</head>');

  // 3. Add Sidebar to Index (replace FIRST <body>)
  const sidebarHtml = `
  <button style='position:fixed; top:20px; left:20px; z-index:101; background:transparent; border:none; color:var(--color-text); font-size:24px; cursor:pointer' onclick="document.querySelector('.mobile-sidebar').classList.add('open'); document.querySelector('.sidebar-overlay').classList.add('open');" class='mobile-menu-btn'>☰</button>
  <div class='sidebar-overlay' onclick="this.classList.remove('open'); document.querySelector('.mobile-sidebar').classList.remove('open');"></div>
  <aside class='mobile-sidebar'>
    <button onclick="document.querySelector('.mobile-sidebar').classList.remove('open'); document.querySelector('.sidebar-overlay').classList.remove('open');" style='background:transparent; border:none; color:var(--color-text); font-size:20px; margin-bottom:20px'>✕ Close</button>
    <nav style='display:flex; flex-direction:column; gap:15px'>
      <a href='/' style='color:var(--color-text); text-decoration:none'>Home</a>
      <a href='/shop' style='color:var(--color-text); text-decoration:none'>Shop</a>
      <a href='/collection' style='color:var(--color-text); text-decoration:none'>Collections</a>
    </nav>
  </aside>
  `;
  if(!indexHtml.includes('mobile-sidebar')) {
    indexHtml = indexHtml.replace('<body>', '<body>\n' + sidebarHtml);
    indexHtml = indexHtml.replace(/@media\s*\(\s*max-width:\s*768px\s*\)\s*\{[\s\S]*?\}/g, ''); 
  }

  // 4. Admin Theme Selector
  const adminSelector = `
  <div class='card' id='theme-settings-card' style='margin: 20px; max-width: 600px;'>
    <h3>Site Theme</h3>
    <div style='display:flex; gap:15px; margin-bottom:20px'>
      <label style='cursor:pointer; text-align:center'>
        <input type='radio' name='site_theme' value='default'>
        <div style='width:40px; height:40px; background:#FAF6F0; border:2px solid #C9A961; border-radius:50%'></div>
        Ivory
      </label>
      <label style='cursor:pointer; text-align:center'>
        <input type='radio' name='site_theme' value='blush'>
        <div style='width:40px; height:40px; background:#F7EDE7; border:2px solid #C89A8E; border-radius:50%'></div>
        Blush
      </label>
      <label style='cursor:pointer; text-align:center'>
        <input type='radio' name='site_theme' value='sage'>
        <div style='width:40px; height:40px; background:#F6F3EB; border:2px solid #9CAF88; border-radius:50%'></div>
        Sage
      </label>
      <label style='cursor:pointer; text-align:center'>
        <input type='radio' name='site_theme' value='pearl'>
        <div style='width:40px; height:40px; background:#F9F7F4; border:2px solid #9C7A4A; border-radius:50%'></div>
        Pearl
      </label>
    </div>
  </div>
  <script>
    setTimeout(()=>{
      const main = document.querySelector('.main') || document.body;
      const card = document.getElementById('theme-settings-card');
      if(main && card){
        main.insertBefore(card, main.firstChild);
      }
      document.querySelectorAll('input[name="site_theme"]').forEach(r=>{
        r.addEventListener('change', e=>{
          document.documentElement.setAttribute('data-theme', e.target.value);
          localStorage.setItem('lux_theme', e.target.value);
        });
        if(localStorage.getItem('lux_theme')===r.value) r.checked = true;
      });
    }, 1000);
  <\/script>
  `;
  if(!adminHtml.includes('theme-settings-card')) {
    // Find last body tag
    const lastBodyIdx = adminHtml.lastIndexOf('</body>');
    if (lastBodyIdx !== -1) {
       adminHtml = adminHtml.slice(0, lastBodyIdx) + adminSelector + '\n</body>' + adminHtml.slice(lastBodyIdx + 7);
    }
  }

  fs.writeFileSync('public/index.html', indexHtml);
  fs.writeFileSync('public/admin.html', adminHtml);
  console.log('Successfully injected themes, sidebar, and admin UI.');
} catch (e) {
  console.error(e);
}
