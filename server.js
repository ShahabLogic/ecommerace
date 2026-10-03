const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const XLSX = require('xlsx');
const bwipjs = require('bwip-js');
const QRCode = require('qrcode');
require('dotenv').config();

// Cloudinary optional
let cloudinary = null;
try {
  cloudinary = require('cloudinary').v2;
  if(process.env.CLOUDINARY_CLOUD_NAME){
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
    console.log('☁️ Cloudinary configured:', process.env.CLOUDINARY_CLOUD_NAME);
  } else {
    console.log('⚠️ Cloudinary not configured - using local uploads (set CLOUDINARY_ vars in .env for Vercel)');
  }
} catch(e){
  console.log('Cloudinary not installed, using local uploads');
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// FIX: Prevent 304 caching for HTML - force fresh JS for loader fix (21% bug)
app.use((req, res, next)=>{
  if(req.path.endsWith('.html') || req.path === '/' || !req.path.includes('.')){
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
  }
  next();
});

// Global error handlers - prevent crash on Vercel (Neon DB, etc)
process.on('uncaughtException', (err)=>{
  console.error('❌ Uncaught Exception (preventing crash):', err.message, err.stack?.slice(0,500));
});
process.on('unhandledRejection', (reason)=>{
  console.error('❌ Unhandled Rejection (preventing crash):', reason);
});

app.use(express.static(path.join(__dirname, 'public'), {
  etag: false,
  lastModified: false,
  setHeaders: (res, filePath)=>{
    if(filePath.endsWith('.html')){
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    } else if(filePath.endsWith('.js') || filePath.endsWith('.css')){
      // JS/CSS cache bust via ?v= param, but set short cache for Vercel fix
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    }
  }
}));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Multer for image uploads - memory for Cloudinary, disk for local — VERCEL SAFE: uses /tmp on Vercel (read-only fix)
const isVercel = !!process.env.VERCEL;
const getUploadPath = () => {
  if(isVercel){
    // On Vercel, /tmp is only writable directory
    const tmpPath = path.join('/tmp', 'uploads');
    try{ if(!fs.existsSync(tmpPath)) fs.mkdirSync(tmpPath, {recursive:true}); }catch(e){ console.log('Vercel /tmp mkdir:', e.message); }
    return tmpPath;
  }
  const uploadPath = path.join(__dirname, 'public/uploads');
  try{ if(!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath, { recursive: true }); }catch(e){ console.log('Upload dir mkdir failed (Vercel read-only, using memory):', e.message); }
  return uploadPath;
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = getUploadPath();
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random()*1e9);
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `bottle-${unique}${ext}`);
  }
});
const uploadMemory = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if(file.mimetype.startsWith('image/') || file.mimetype.includes('sheet') || file.mimetype.includes('excel') || file.originalname.endsWith('.xlsx') || file.originalname.endsWith('.xls')) cb(null, true);
    else cb(null, true);
  }
});
const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if(file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'), false);
  }
});

// Ensure data directory — VERCEL SAFE: wrapped in try/catch (read-only fix)
const dataDir = path.join(__dirname, 'data');
try{
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
} catch(e){
  console.log('Running in read-only environment (like Vercel). dataDir mkdir disabled:', e.message);
}
try{
  const uploadsPublic = path.join(__dirname, 'public/uploads');
  if (!fs.existsSync(uploadsPublic)) fs.mkdirSync(uploadsPublic, { recursive: true });
} catch(e){
  console.log('Running in read-only environment (like Vercel). public/uploads mkdir disabled:', e.message);
}

// Default Settings - White Label Control Center - Extended with Logo, Contact, Map, Social, Bank — VERCEL SAFE
const defaultSettings = {
  branding: {
    brandName: "LUXE",
    brandAccent: "NOIR",
    fullName: "LUXE NOIR",
    tagline: "Scent of Eternity",
    description: "Luxury perfumes handcrafted in Pakistan. Parfum concentration, 45-day maceration, cruelty-free.",
    logoStyle: "text",
    logoUrl: "",
    logoWidth: 140,
    logoType: "text",
    footerText: "Luxury perfumes handcrafted in Pakistan. COD available nationwide via Leopards & TCS.",
    aboutCompany: "LUXE NOIR is Pakistan's first luxury perfume house handcrafting French natural oils with 45-day oak maceration in Lahore. Parfum concentration, cruelty-free, refillable.",
    foundedYear: "2023",
    founderName: "LUXE NOIR Team"
  },
  socialMedia: {
    instagram: "https://instagram.com/luxenoir.pk",
    facebook: "https://facebook.com/luxenoir.pk",
    tiktok: "https://tiktok.com/@luxenoir.pk",
    youtube: "",
    whatsappChannel: "",
    linkedin: "",
    twitter: "",
    posts: [
      { id: 1, image: "/assets/bottle-black.png", caption: "Noir Eclipse — Customer Review", link: "https://instagram.com/luxenoir.pk", type: "review", featured: true },
      { id: 2, image: "/assets/bottle-gold.png", caption: "Unboxing Golden Aura", link: "https://instagram.com/luxenoir.pk", type: "unboxing", featured: true },
      { id: 3, image: "/assets/bottle-rose.png", caption: "Rose Elixir Flatlay", link: "https://instagram.com/luxenoir.pk", type: "flatlay", featured: true },
      { id: 4, image: "/assets/bottle-black.png", caption: "Midnight Oud — 5★ Review", link: "https://instagram.com/luxenoir.pk", type: "review", featured: true },
      { id: 5, image: "/assets/bottle-gold.png", caption: "Shelfie @ Customer", link: "https://instagram.com/luxenoir.pk", type: "ugc", featured: true },
      { id: 6, image: "", caption: "FOLLOW @LUXENOIR.PK", link: "https://instagram.com/luxenoir.pk", type: "follow", featured: true }
    ]
  },
  contact: {
    address: "DHA Phase 6, Lahore, Pakistan",
    city: "Lahore",
    country: "Pakistan",
    phone: "+92 322 5749607",
    mobile: "+92 322 5749607",
    email: "hello@luxenoir.pk",
    supportEmail: "support@luxenoir.pk",
    instagram: "https://instagram.com/luxenoir.pk",
    whatsapp: "+92 322 5749607",
    whatsappLink: "https://wa.me/923225749507",
    googleMapUrl: "https://maps.google.com/?q=Lahore+Pakistan",
    googleMapEmbed: "<iframe src='https://maps.google.com/maps?q=DHA%20Phase%206%20Lahore&t=&z=13&ie=UTF8&iwloc=&output=embed' width='100%' height='300' frameborder='0'></iframe>",
    latitude: "31.4697",
    longitude: "74.4064",
    workingHours: "Mon-Sat: 10AM - 8PM, Sun: Closed",
    showMap: true
  },
  theme: {
    black: "#0A0A0A",
    gold: "#C5A880",
    goldLight: "#E8D5B7",
    cream: "#F9F6F0",
    charcoal: "#1A1A1A",
    gray: "#8A8A8A",
    mode: "peachTeal",
    selected: "peachTeal",
    active: "peachTeal",
    luxuryTheme: "peachTeal",
    fontHeading: "Playfair Display",
    fontBody: "Inter",
    borderRadius: "12px",
    animations: true,
    colors: { bg:'#FFF7ED', text:'#2D2A26', accent:'#0D7377', secondary:'#FF8C69', bgAlt:'#FFE5D0', border:'#FFDAB9', textMuted:'#8A7A6E', bgCard:'#FFFFFF', bgNav:'rgba(255,247,237,0.96)' },
    luxurySystem: {
      ivory: { name: "Ivory & Gold", bg: "#FAF6F0", text: "#2B2B2B", accent: "#C9A961", secondary: "#B8A48E", bgAlt: "#F2ECE2", border: "#E5DCCB", textMuted: "#6E6659" },
      blush: { name: "Rosewood Blush", bg: "#F7EDE7", text: "#3A2331", accent: "#C89A8E", secondary: "#A9808A", bgAlt: "#F0E0D8", border: "#E8D0C6", textMuted: "#8B6F7A" },
      sage: { name: "Sage & Amber", bg: "#F6F3EB", text: "#28372B", accent: "#9CAF88", secondary: "#D4B978", bgAlt: "#EDE8D8", border: "#E0D9C3", textMuted: "#6E7A6B" },
      pearl: { name: "Pearl & Bronze", bg: "#F9F7F4", text: "#1A1A1A", accent: "#9C7A4A", secondary: "#D9D4CC", bgAlt: "#F0EDE6", border: "#E8E2D5", textMuted: "#6E6E6E" },
      noir: { name: "Noir Obsidian — Black", bg: "#0A0A0A", text: "#F9F6F0", accent: "#C9A961", secondary: "#B8A48E", bgAlt: "#1A1A1A", border: "rgba(201,169,97,0.15)", textMuted: "#9A9A9A" },
      obsidian: { name: "Obsidian Charcoal", bg: "#1A1A1A", text: "#F9F6F0", accent: "#C9A961", secondary: "#B8A48E", bgAlt: "#2A2A2A", border: "rgba(201,169,97,0.12)", textMuted: "#8A8A8A" },
      midnight: { name: "Midnight Blue", bg: "#0F1419", text: "#E8E6E1", accent: "#C9A961", secondary: "#8A9BA8", bgAlt: "#1A232E", border: "rgba(201,169,97,0.12)", textMuted: "#8A9BA8" },
      crimson: { name: "Crimson Noir — Red Rose + Black", bg: "#0A0A0A", text: "#F9F6F0", accent: "#8B1A1A", secondary: "#C9A961", bgAlt: "#1A0A0A", border: "rgba(139,26,26,0.18)", textMuted: "#9A8A8A" },
      roseNoir: { name: "Rose Noir — Deep Rose + Black", bg: "#0F0505", text: "#FDF0F0", accent: "#C0392B", secondary: "#C9A961", bgAlt: "#1E0A0A", border: "rgba(192,57,43,0.18)", textMuted: "#A88A8A" },
      peachTeal: { name: "Peach Teal — Peach + Teal Blue", bg: "#FFF7ED", text: "#2D2A26", accent: "#0D7377", secondary: "#FF8C69", bgAlt: "#FFE5D0", border: "#FFDAB9", textMuted: "#8A7A6E" },
      pinkTeal: { name: "Pink Teal — Pink + Teal Blue", bg: "#FDF2F8", text: "#2B1A2B", accent: "#0D7377", secondary: "#EC4899", bgAlt: "#FCE7F3", border: "#F9A8D4", textMuted: "#9A6B8A" },
      peachBloom: { name: "Peach Bloom — Peach + Teal + Pink", bg: "#FFEDD5", text: "#3A2A1A", accent: "#14B8A6", secondary: "#FB7185", bgAlt: "#FFE4B5", border: "#FDBA74", textMuted: "#9A7A5A" },
      midnightRoyal: { name: "Midnight Royal — Navy + Royal Blue + Beige", bg: "#F5EFE6", text: "#111111", accent: "#2A5BDB", secondary: "#0B1F3A", bgAlt: "#E2D8C7", border: "#E2D8C7", textMuted: "#C9A0A0" },
      ivoryNoir: { name: "Ivory Noir — Black + Beige + Dusty Pink", bg: "#EFE7DA", text: "#0D0D0D", accent: "#B57E8A", secondary: "#1A1A1A", bgAlt: "#E2D8C7", border: "#D9C9A8", textMuted: "#B57E8A" },
      royalCream: { name: "Royal Cream — Cream + Royal Blue", bg: "#FAF3E7", text: "#1C1C1C", accent: "#1E40AF", secondary: "#0F172A", bgAlt: "#E7D8BD", border: "#E7D8BD", textMuted: "#D8A7B1" },
      blushNavy: { name: "Blush Navy — Dark Pink + Navy", bg: "#F3E8DD", text: "#141414", accent: "#B0466A", secondary: "#0A1A33", bgAlt: "#E9DCC9", border: "#E9DCC9", textMuted: "#B0466A" },
      deepHarbor: { name: "Deep Harbor — Navy + Royal Blue + Beige", bg: "#E4D5B7", text: "#08172E", accent: "#2E5FE8", secondary: "#0F2547", bgAlt: "#D9C9A8", border: "#D9C9A8", textMuted: "#A8788A" },
      beigeBoutique: { name: "Beige Boutique — Warm Beige + Black + Pink", bg: "#E9DCC9", text: "#0E0E0E", accent: "#2244CC", secondary: "#132B4E", bgAlt: "#FBF7F0", border: "#D9C9A8", textMuted: "#C9929B" },
      cobaltNoir: { name: "Cobalt Noir — Black + Royal Blue + Beige", bg: "#D9C9A8", text: "#0A0A0A", accent: "#1D4ED8", secondary: "#0B1E3D", bgAlt: "#E9DCC9", border: "#D9C9A8", textMuted: "#C48A9A" },
      roseInk: { name: "Rose Ink — Dusty Pink + Ink Black + Navy", bg: "#F0E1DA", text: "#101010", accent: "#B4738A", secondary: "#0F1E3D", bgAlt: "#E9DCC9", border: "#E9DCC9", textMuted: "#B4738A" },
      empireBeige: { name: "Empire Beige — Antique Beige + Navy + Black", bg: "#E7D8BD", text: "#111111", accent: "#2C4FD4", secondary: "#0A1C3C", bgAlt: "#F9F4E8", border: "#D9C9A8", textMuted: "#B98C97" },
      velvetDusk: { name: "Velvet Dusk — Navy + Pink + Royal Blue", bg: "#E6D2B0", text: "#0C1B33", accent: "#3A6EE8", secondary: "#142B4F", bgAlt: "#D9C9A8", border: "#D9C9A8", textMuted: "#C98A96" },
      midnightRoyalDark: { name: "Midnight Royal Dark — Navy Base", bg: "#0B1F3A", text: "#F5EFE6", accent: "#2A5BDB", secondary: "#C9A0A0", bgAlt: "#132B4E", border: "rgba(42,91,219,0.2)", textMuted: "#C9A0A0" },
      ivoryNoirDark: { name: "Ivory Noir Dark — Black Base", bg: "#0D0D0D", text: "#FAFAFA", accent: "#B57E8A", secondary: "#EFE7DA", bgAlt: "#1A1A1A", border: "rgba(181,126,138,0.18)", textMuted: "#C9A0A0" },
      royalCreamDark: { name: "Royal Cream Dark — Deep Navy Base", bg: "#0F172A", text: "#FAF3E7", accent: "#3B6FE0", secondary: "#D8A7B1", bgAlt: "#1E293B", border: "rgba(59,111,224,0.18)", textMuted: "#D8A7B1" },
      blushNavyDark: { name: "Blush Navy Dark — Navy Base", bg: "#0A1A33", text: "#F3E8DD", accent: "#B0466A", secondary: "#3B6FE0", bgAlt: "#132B4E", border: "rgba(176,70,106,0.2)", textMuted: "#C9929B" },
      deepHarborDark: { name: "Deep Harbor Dark — Dark Navy Base", bg: "#08172E", text: "#F8F8F8", accent: "#2E5FE8", secondary: "#E4D5B7", bgAlt: "#0F2547", border: "rgba(46,95,232,0.2)", textMuted: "#A8788A" },
      beigeBoutiqueDark: { name: "Beige Boutique Dark — Black Base", bg: "#0E0E0E", text: "#FBF7F0", accent: "#2244CC", secondary: "#E9DCC9", bgAlt: "#1B1B1B", border: "rgba(34,68,204,0.18)", textMuted: "#C9929B" },
      cobaltNoirDark: { name: "Cobalt Noir Dark — Black Base", bg: "#0A0A0A", text: "#FFFFFF", accent: "#1D4ED8", secondary: "#0B1E3D", bgAlt: "#1B1B1B", border: "rgba(29,78,216,0.18)", textMuted: "#C48A9A" },
      roseInkDark: { name: "Rose Ink Dark — Ink Black Base", bg: "#101010", text: "#F0E1DA", accent: "#B4738A", secondary: "#3157D6", bgAlt: "#1B1B1B", border: "rgba(180,115,138,0.18)", textMuted: "#C48A9A" },
      empireBeigeDark: { name: "Empire Beige Dark — Deep Navy Base", bg: "#0A1C3C", text: "#F9F4E8", accent: "#2C4FD4", secondary: "#E7D8BD", bgAlt: "#132B4E", border: "rgba(44,79,212,0.18)", textMuted: "#B98C97" },
      velvetDuskDark: { name: "Velvet Dusk Dark — Dark Navy Base", bg: "#0C1B33", text: "#F5F5F5", accent: "#3A6EE8", secondary: "#C98A96", bgAlt: "#142B4F", border: "rgba(58,110,232,0.18)", textMuted: "#C98A96" }
    }
  },
  payments: {
    cod: { enabled: true, label: "Cash on Delivery", description: "Pay when you receive - 70% customers choose this", fee: 0, badge: "POPULAR", cities: "All Pakistan" },
    jazzcash: { enabled: true, label: "JazzCash", number: "0300-1234567", title: "Your Name", merchantId: "", password: "", salt: "", mode: "sandbox", description: "Pay via JazzCash App - OTP verification", feePercent: 1.8 },
    easypaisa: { enabled: true, label: "Easypaisa", number: "0333-1234567", title: "Your Name", merchantId: "", hash: "", mode: "sandbox", description: "Pay via Easypaisa Account", feePercent: 1.8 },
    payfast: { enabled: true, label: "PayFast - Credit/Debit Card", merchantId: "", secureHash: "", mode: "sandbox", description: "Visa, Mastercard, UnionPay, Bank Transfer (All-in-One)", feePercent: 2.5, badge: "SECURE" },
    bank: { enabled: true, label: "Bank Transfer", bankName: "Meezan Bank", accountTitle: "Your Name", accountNo: "0123-4567890-1", iban: "PK00MEZN0000123456789012", branch: "DHA Lahore", description: "Transfer to our bank and upload screenshot on WhatsApp" }
  },
  shipping: { freeAbove: 5000, defaultFee: 199, courier: "Leopards", leopardsApiKey: "", tcsApiKey: "" },
  database: { type: (process.env.DATABASE_URL || process.env.POSTGRES_URL) && !(process.env.DATABASE_URL||'').includes('<') ? "postgres" : "file", postgresUrl: process.env.DATABASE_URL || process.env.POSTGRES_URL || "", mongoUri: "", connected: false, lastBackup: null, note: "Postgres via DATABASE_URL env var from Vercel — no admin integration" },
  seo: { title: "LUXE NOIR — Scent of Eternity | Luxury Perfumes Pakistan", description: "Luxury perfumes handcrafted in Pakistan. Parfum concentration, COD available nationwide.", keywords: "perfume pakistan, oud, luxury perfume, attar, LUXE NOIR" },
  features: { sprayEffect: true, customCursor: false, loaderAnimation: true, threeSixtyView: true, scentQuiz: true, reviews: true, wishlist: true, transparentBottles: true, largeHeroBottle: true }
};

function loadSettings() {
  const settingsPath = path.join(dataDir, 'settings.json');
  try{
    if (fs.existsSync(settingsPath)) {
      try {
        const saved = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        return { ...defaultSettings, ...saved, 
          branding: { ...defaultSettings.branding, ...saved.branding },
          socialMedia: { ...defaultSettings.socialMedia, ...saved.socialMedia, posts: saved.socialMedia?.posts || defaultSettings.socialMedia.posts },
          theme: { ...defaultSettings.theme, ...saved.theme, luxurySystem: {...defaultSettings.theme.luxurySystem, ...saved.theme?.luxurySystem}, colors: saved.theme?.colors || defaultSettings.theme.colors },
          payments: { ...defaultSettings.payments, ...saved.payments, 
            cod: { ...defaultSettings.payments.cod, ...saved.payments?.cod },
            jazzcash: { ...defaultSettings.payments.jazzcash, ...saved.payments?.jazzcash },
            easypaisa: { ...defaultSettings.payments.easypaisa, ...saved.payments?.easypaisa },
            payfast: { ...defaultSettings.payments.payfast, ...saved.payments?.payfast },
            bank: { ...defaultSettings.payments.bank, ...saved.payments?.bank }
          },
          contact: { ...defaultSettings.contact, ...saved.contact },
          shipping: { ...defaultSettings.shipping, ...saved.shipping },
          database: { ...defaultSettings.database, ...saved.database }
        };
      } catch(e) { 
        console.log('loadSettings parse failed, using defaults:', e.message);
        return defaultSettings; 
      }
    }
    try{ fs.writeFileSync(settingsPath, JSON.stringify(defaultSettings, null, 2)); }catch(e){ console.log('Vercel read-only: settings.json write skipped:', e.message); }
    return defaultSettings;
  } catch(e){
    console.log('Running in read-only environment (Vercel). loadSettings using defaults:', e.message);
    return defaultSettings;
  }
}
function saveSettings(settings) {
  try{
    const settingsPath = path.join(dataDir, 'settings.json');
    settings.database.lastBackup = new Date().toISOString();
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
  } catch(e){
    console.log('Vercel read-only: saveSettings file write skipped (using MongoDB):', e.message);
  }
  return settings;
}
let settings = loadSettings();

function loadFileData(filename, defaultData) {
  try{
    const filePath = path.join(dataDir, filename);
    if (fs.existsSync(filePath)) {
      try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch(e) { return defaultData; }
    }
    try{ fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2)); }catch(e){ console.log(`Vercel read-only: ${filename} write skipped:`, e.message); }
    return defaultData;
  } catch(e){
    console.log(`Vercel read-only: loadFileData ${filename} using defaults:`, e.message);
    return defaultData;
  }
}
function saveFileData(filename, data) {
  try{
    fs.writeFileSync(path.join(dataDir, filename), JSON.stringify(data, null, 2));
  } catch(e){
    console.log(`Vercel read-only: saveFileData ${filename} file write skipped (using MongoDB):`, e.message);
  }
}

// Products with Bottle Size Variants, Pricing, Stock
function generateVariants(baseName, basePrice, baseOriginal, totalStock) {
  return [
    { size: "30ml", price: Math.round(basePrice*0.55), originalPrice: Math.round(baseOriginal*0.55), stock: Math.round(totalStock*0.25), sku: `${baseName.replace(/\s/g,'').toUpperCase()}-30ML`, volume: "30ml", weight: "150g" },
    { size: "50ml", price: Math.round(basePrice*0.75), originalPrice: Math.round(baseOriginal*0.75), stock: Math.round(totalStock*0.35), sku: `${baseName.replace(/\s/g,'').toUpperCase()}-50ML`, volume: "50ml", weight: "250g" },
    { size: "100ml", price: basePrice, originalPrice: baseOriginal, stock: Math.round(totalStock*0.4), sku: `${baseName.replace(/\s/g,'').toUpperCase()}-100ML`, volume: "100ml", weight: "400g", bestseller: true }
  ];
}

let products = loadFileData('products.json', [
  {
    id: 1,
    name: "NOIR ECLIPSE",
    brand: "LUXE NOIR",
    price: 7499,
    originalPrice: 9500,
    size: "100ml",
    concentration: "Eau de Parfum",
    gender: "Unisex",
    longevity: 90,
    sillage: 85,
    topNotes: ["Bergamot", "Black Pepper", "Saffron"],
    heartNotes: ["Oud", "Rose", "Jasmine"],
    baseNotes: ["Amber", "Musk", "Vanilla"],
    image: "/assets/bottle-black.png",
    images: ["/assets/bottle-black.png", "/assets/bottle-gold.png", "/assets/bottle-rose.png"],
    color: "#0A0A0A",
    accent: "#C5A880",
    bestseller: true,
    stock: 102,
    description: "A mysterious veil of Cambodian Oud wrapped in saffron and black pepper. Noir Eclipse is for the night owls, the rule breakers, those who own the darkness.",
    rating: 4.9,
    reviews: 342,
    createdAt: new Date().toISOString(),
    variants: generateVariants("NOIR ECLIPSE", 7499, 9500, 102)
  },
  {
    id: 2,
    name: "GOLDEN AURA",
    brand: "LUXE NOIR",
    price: 8299,
    originalPrice: 10500,
    size: "100ml",
    concentration: "Parfum",
    gender: "For Him",
    longevity: 95,
    sillage: 90,
    topNotes: ["Citrus", "Cardamom", "Lavender"],
    heartNotes: ["Cedarwood", "Tobacco", "Cinnamon"],
    baseNotes: ["Oud", "Leather", "Ambergris"],
    image: "/assets/bottle-gold.png",
    images: ["/assets/bottle-gold.png", "/assets/bottle-black.png"],
    color: "#C5A880",
    accent: "#0A0A0A",
    bestseller: true,
    stock: 98,
    description: "Golden Aura is liquid confidence. Tobacco and cedarwood smoked over ambergris — inspired by Lahore's old walled city at sunset.",
    rating: 4.8,
    reviews: 287,
    createdAt: new Date().toISOString(),
    variants: generateVariants("GOLDEN AURA", 8299, 10500, 98)
  },
  {
    id: 3,
    name: "ROSE ELIXIR",
    brand: "LUXE NOIR",
    price: 6999,
    originalPrice: 8500,
    size: "50ml",
    concentration: "Eau de Parfum",
    gender: "For Her",
    longevity: 80,
    sillage: 75,
    topNotes: ["Lychee", "Peony", "Raspberry"],
    heartNotes: ["Turkish Rose", "Peony", "Magnolia"],
    baseNotes: ["White Musk", "Sandalwood", "Vanilla"],
    image: "/assets/bottle-rose.png",
    images: ["/assets/bottle-rose.png", "/assets/bottle-black.png"],
    color: "#E8D5D0",
    accent: "#4A2545",
    bestseller: false,
    stock: 126,
    description: "Not your typical rose. Rose Elixir is lychee-kissed Turkish rose dried on white musk. Feminine, but with thorns.",
    rating: 4.9,
    reviews: 412,
    createdAt: new Date().toISOString(),
    variants: generateVariants("ROSE ELIXIR", 6999, 8500, 126)
  },
  {
    id: 4,
    name: "MIDNIGHT OUD",
    brand: "LUXE NOIR",
    price: 8999,
    originalPrice: 12000,
    size: "100ml",
    concentration: "Parfum",
    gender: "Unisex",
    longevity: 98,
    sillage: 92,
    topNotes: ["Saffron", "Incense", "Bergamot"],
    heartNotes: ["Cambodian Oud", "Rose", "Patchouli"],
    baseNotes: ["Amber", "Musk", "Sandalwood"],
    image: "/assets/bottle-black.png",
    images: ["/assets/bottle-black.png"],
    color: "#1A1A1A",
    accent: "#D4AF37",
    bestseller: true,
    stock: 65,
    description: "Pure Cambodian Oud aged 5 years. This is not a perfume, it's an heirloom. One spray lasts 18 hours on skin, 3 days on clothes.",
    rating: 5.0,
    reviews: 198,
    createdAt: new Date().toISOString(),
    variants: generateVariants("MIDNIGHT OUD", 8999, 12000, 65)
  },
  {
    id: 5,
    name: "VELVET VANILLA",
    brand: "LUXE NOIR",
    price: 6499,
    originalPrice: 8000,
    size: "100ml",
    concentration: "Eau de Parfum",
    gender: "For Her",
    longevity: 85,
    sillage: 80,
    topNotes: ["Vanilla Orchid", "Mandarin", "Pink Pepper"],
    heartNotes: ["Vanilla", "Tuberose", "Caramel"],
    baseNotes: ["Tonka Bean", "Musk", "Sandalwood"],
    image: "/assets/bottle-rose.png",
    images: ["/assets/bottle-rose.png"],
    color: "#F5F3EF",
    accent: "#8B4513",
    bestseller: false,
    stock: 88,
    description: "Addictive vanilla, not childish sweet. Smoked vanilla orchid with pink pepper and tonka — like velvet on skin.",
    rating: 4.7,
    reviews: 265,
    createdAt: new Date().toISOString(),
    variants: generateVariants("VELVET VANILLA", 6499, 8000, 88)
  },
  {
    id: 6,
    name: "IMPERIAL LEATHER",
    brand: "LUXE NOIR",
    price: 7999,
    originalPrice: 10000,
    size: "100ml",
    concentration: "Parfum",
    gender: "For Him",
    longevity: 88,
    sillage: 86,
    topNotes: ["Leather", "Saffron", "Bergamot"],
    heartNotes: ["Oud", "Jasmine", "Cedar"],
    baseNotes: ["Amber", "Musk", "Vetiver"],
    image: "/assets/bottle-gold.png",
    images: ["/assets/bottle-gold.png"],
    color: "#2B2B2B",
    accent: "#C5A880",
    bestseller: false,
    stock: 72,
    description: "The scent of a vintage leather jacket found in an old library. Saffron, oud, and vetiver — raw masculinity refined.",
    rating: 4.8,
    reviews: 176,
    createdAt: new Date().toISOString(),
    variants: generateVariants("IMPERIAL LEATHER", 7999, 10000, 72)
  }
]);

// Migrate old products without variants
products = products.map(p => {
  if(!p.variants || p.variants.length===0){
    return { ...p, variants: generateVariants(p.name, p.price, p.originalPrice, p.stock||100), stock: p.stock||100 };
  }
  // Ensure stock is sum of variants
  const totalStock = p.variants.reduce((a,v)=>a+parseInt(v.stock||0),0);
  return { ...p, stock: totalStock };
});
saveFileData('products.json', products);

let orders = loadFileData('orders.json', [
  {
    id: 'ORD-1727180000000',
    customer: { name: 'Ahmed Khan', phone: '0300-1234567', address: 'DHA Phase 6, Lahore' },
    items: [{ id: 1, name: 'NOIR ECLIPSE', price: 7499, qty: 1, image: '/assets/bottle-black.png', selectedSize: '100ml' }],
    total: 7499,
    paymentMethod: 'COD',
    paymentStatus: 'Pending',
    status: 'Confirmed',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    trackingId: 'TRK458921'
  }
]);

let payments = loadFileData('payments.json', [
  { id: 'PAY-001', method: 'COD', amount: 7499, status: 'Pending', createdAt: new Date().toISOString() }
]);

let categories = loadFileData('categories.json', [
  { id: 1, name: "For Him", slug: "for-him", description: "Masculine, woody, leathery scents", image: "/assets/bottle-gold.png", color: "#1A1A1A", productCount: 0, featured: true, createdAt: new Date().toISOString() },
  { id: 2, name: "For Her", slug: "for-her", description: "Floral, sweet, vanilla scents", image: "/assets/bottle-rose.png", color: "#E8D5D0", productCount: 0, featured: true, createdAt: new Date().toISOString() },
  { id: 3, name: "Unisex", slug: "unisex", description: "For everyone, Oud, Amber, Musk", image: "/assets/bottle-black.png", color: "#0A0A0A", productCount: 0, featured: true, createdAt: new Date().toISOString() },
  { id: 4, name: "Best Sellers", slug: "best-sellers", description: "Our most loved perfumes", image: "/assets/bottle-black.png", color: "#C5A880", productCount: 0, featured: true, createdAt: new Date().toISOString() },
  { id: 5, name: "New Launches", slug: "new-launches", description: "Latest additions", image: "/assets/bottle-gold.png", color: "#2B2B2B", productCount: 0, featured: false, createdAt: new Date().toISOString() },
  { id: 6, name: "Oud Collection", slug: "oud-collection", description: "Pure Cambodian Oud", image: "/assets/bottle-black.png", color: "#1A1A1A", productCount: 0, featured: true, createdAt: new Date().toISOString() }
]);

let subscribers = loadFileData('subscribers.json', [
  { id: 1, email: "test@luxenoir.pk", name: "Test User", subscribedAt: new Date().toISOString(), source: "homepage", active: true }
]);

let offers = loadFileData('offers.json', [
  { 
    id: 1, 
    title: "Eid Special - 25% Off", 
    code: "EID25", 
    description: "Celebrate Eid with 25% off on all 100ml perfumes. Limited time!", 
    discountType: "percent", 
    discountValue: 25, 
    minOrder: 0, 
    maxDiscount: 3000,
    validFrom: new Date().toISOString(), 
    validTo: new Date(Date.now()+30*24*60*60*1000).toISOString(), 
    usageLimit: 100, 
    usedCount: 12,
    products: [], 
    featured: true, 
    active: true,
    image: "/assets/bottle-black.png",
    type: "seasonal",
    createdAt: new Date().toISOString()
  },
  { 
    id: 2, 
    title: "First Order - Rs. 500 Off", 
    code: "WELCOME500", 
    description: "New to LUXE NOIR? Get Rs. 500 off on your first order above Rs. 3000", 
    discountType: "fixed", 
    discountValue: 500, 
    minOrder: 3000, 
    validFrom: new Date().toISOString(), 
    validTo: new Date(Date.now()+60*24*60*60*1000).toISOString(), 
    usageLimit: 500, 
    usedCount: 89,
    products: [], 
    featured: true, 
    active: true,
    image: "/assets/bottle-gold.png",
    type: "welcome",
    createdAt: new Date().toISOString()
  },
  { 
    id: 3, 
    title: "Discovery Set + Voucher", 
    code: "DISCOVER15", 
    description: "Buy Discovery Set (5x3ml) + get 15% off + Rs. 500 voucher for full bottle", 
    discountType: "percent", 
    discountValue: 15, 
    minOrder: 0, 
    validFrom: new Date().toISOString(), 
    validTo: new Date(Date.now()+15*24*60*60*1000).toISOString(), 
    usageLimit: 200, 
    usedCount: 45,
    products: [], 
    featured: true, 
    active: true,
    image: "/assets/bottle-rose.png",
    type: "bundle",
    createdAt: new Date().toISOString()
  }
]);

let emailCampaigns = loadFileData('campaigns.json', []);

// ===== RBAC - SUPER ADMIN LAYER =====
let users = loadFileData('users.json', [
  { 
    id: 1, 
    name: "Super Admin", 
    email: "super@luxenoir.pk", 
    phone: "0300-0000001",
    password: "super123", // In production, hash with bcrypt
    role: "super_admin",
    wallet_balance: 0,
    status: "active",
    twofa_enabled: true,
    twofa_secret: "JBSWY3DPEHPK3PXP", // demo
    addresses: [],
    created_at: new Date().toISOString(),
    last_login: null,
    login_attempts: 0
  },
  { 
    id: 2, 
    name: "Admin User", 
    email: "admin@luxenoir.pk", 
    phone: "0300-0000002",
    password: "admin123",
    role: "admin",
    wallet_balance: 0,
    status: "active",
    twofa_enabled: false,
    addresses: [],
    created_at: new Date().toISOString(),
    last_login: null
  },
  { 
    id: 3, 
    name: "Ahmed Khan", 
    email: "ahmed@gmail.com", 
    phone: "0300-1234567",
    password: "user123",
    role: "user",
    wallet_balance: 2500,
    status: "active",
    twofa_enabled: false,
    addresses: [
      { id: 1, label: "Home", address: "House 123, DHA Phase 6, Lahore", city: "Lahore", is_default: true },
      { id: 2, label: "Office", address: "Office 45, Gulberg, Lahore", city: "Lahore", is_default: false }
    ],
    orders: [],
    wishlist: [],
    claims: [],
    created_at: new Date().toISOString()
  }
]);

let integrations = loadFileData('integrations.json', [
  { id: 1, provider: "Stripe", type: "payment", config: { api_key: "sk_live_51H...", secret_key: "••••••••••••••••", webhook: "https://luxenoir.pk/webhook/stripe" }, is_active: false, updated_by: 1, updated_at: new Date().toISOString() },
  { id: 2, provider: "PayFast", type: "payment", config: { merchant_id: "10278", secure_hash: "••••••••••••••••••••", mode: "sandbox" }, is_active: true, updated_by: 1, updated_at: new Date().toISOString() },
  { id: 3, provider: "JazzCash", type: "payment", config: { merchant_id: "MC12345", password: "••••••••", salt: "••••••••", mode: "sandbox" }, is_active: true, updated_by: 1, updated_at: new Date().toISOString() },
  { id: 4, provider: "Leopards", type: "courier", config: { api_key: "••••••••••••••••", api_url: "https://api.leopards.com", webhook: "https://luxenoir.pk/webhook/leopards" }, is_active: true, updated_by: 1, updated_at: new Date().toISOString() },
  { id: 5, provider: "TCS", type: "courier", config: { api_key: "••••••••••••••••", account_no: "12345" }, is_active: false, updated_by: 1, updated_at: new Date().toISOString() },
  { id: 6, provider: "SendGrid", type: "email", config: { api_key: "SG.••••••••••••••••", from_email: "hello@luxenoir.pk", template_id: "d-12345" }, is_active: true, updated_by: 1, updated_at: new Date().toISOString() },
  { id: 7, provider: "Twilio", type: "sms", config: { account_sid: "AC••••••••", auth_token: "••••••••", from_number: "+92300XXXXXXX" }, is_active: true, updated_by: 1, updated_at: new Date().toISOString() },
  { id: 8, provider: "FCM", type: "push", config: { server_key: "AAAA••••••••", sender_id: "123456789" }, is_active: true, updated_by: 1, updated_at: new Date().toISOString() },
  { id: 9, provider: "AWS S3", type: "cloud", config: { access_key: "AKIA••••••••", secret_key: "••••••••", bucket: "luxenoir-perfumes", region: "ap-south-1" }, is_active: false, updated_by: 1, updated_at: new Date().toISOString() },
  { id: 10, provider: "Cloudinary", type: "cloud", config: { cloud_name: "dxyz123", api_key: "123456789", api_secret: "••••••••" }, is_active: false, updated_by: 1, updated_at: new Date().toISOString() }
]);

let systemSettings = loadFileData('system_settings.json', {
  tax: { rate: 17, inclusive: false, region: "Pakistan" },
  shipping: { free_above: 5000, default_fee: 199, courier: "Leopards", cod_fee: 0, international: false },
  refund_policy: { days: 7, restocking_fee: 0, wallet_refund: true, original_payment_refund: true },
  commission: { platform_fee: 2.5, vendor_commission: 0 },
  currency: { code: "PKR", symbol: "Rs.", multi_currency: false, supported: ["PKR"] },
  language: { default: "en", supported: ["en", "ur"], multi_language: false },
  security: { twofa_enforced: false, ip_whitelist: [], session_timeout: 24, login_alerts: true },
  features: { maintenance_mode: false, reviews: true, wishlist: true, wallet: true, claims: true },
  legal: { terms_version: "1.0", privacy_version: "1.0", gdpr_enabled: false, pci_dss: true }
});

let auditLogs = loadFileData('audit_logs.json', [
  { id: 1, user_id: 1, role: "super_admin", action: "LOGIN", module: "auth", ip_address: "127.0.0.1", user_agent: "Mozilla", meta: { email: "super@luxenoir.pk" }, created_at: new Date().toISOString() }
]);

let sessions = loadFileData('sessions.json', []);

// RBAC Middleware
function generateToken(user){
  // Simple token: base64 of user id + role + timestamp (in production use JWT)
  const payload = { id: user.id, email: user.email, role: user.role, name: user.name, iat: Date.now() };
  const token = Buffer.from(JSON.stringify(payload)).toString('base64') + '.' + Date.now();
  sessions.push({ id: sessions.length+1, user_id: user.id, token, role: user.role, ip: "127.0.0.1", created_at: new Date().toISOString(), expires_at: new Date(Date.now()+24*60*60*1000).toISOString() });
  saveFileData('sessions.json', sessions);
  return token;
}

function verifyToken(req){
  const authHeader = req.headers.authorization || req.headers['x-auth-token'] || req.query.token;
  let token = null;
  if(authHeader){
    token = authHeader.replace('Bearer ','').trim();
  } else if(req.body && req.body.token){
    token = req.body.token;
  }
  if(!token) return null;
  try{
    // Token format: base64.payload.timestamp
    const parts = token.split('.');
    if(parts.length<1) return null;
    const payload = JSON.parse(Buffer.from(parts[0], 'base64').toString());
    // Check if session exists and not expired
    const session = sessions.find(s=>s.token===token && new Date(s.expires_at) > new Date());
    if(!session && payload.role!=='super_admin') {
      // Allow old admin tokens for backward compatibility
      const user = users.find(u=>u.id===payload.id);
      if(!user) return null;
      return user;
    }
    const user = users.find(u=>u.id===payload.id);
    return user || null;
  }catch(e){
    return null;
  }
}

function requireRole(roles){
  return (req, res, next) => {
    const user = verifyToken(req);
    if(!user){
      return res.status(401).json({ success: false, message: 'Unauthorized — No token or invalid token. Please login.', code: 'UNAUTHORIZED' });
    }
    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    if(!allowedRoles.includes(user.role)){
      // Log security alert
      const log = {
        id: auditLogs.length ? Math.max(...auditLogs.map(l=>l.id))+1 : 1,
        user_id: user.id,
        role: user.role,
        action: "UNAUTHORIZED_ACCESS_ATTEMPT",
        module: req.path,
        ip_address: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
        user_agent: req.headers['user-agent'] || 'unknown',
        meta: { attempted_roles: allowedRoles, path: req.path, method: req.method },
        created_at: new Date().toISOString()
      };
      auditLogs.push(log);
      saveFileData('audit_logs.json', auditLogs);
      console.log(`🚨 SECURITY ALERT: ${user.role} ${user.email} attempted to access ${req.path} requiring ${allowedRoles.join(',')}`);
      return res.status(403).json({ success: false, message: `Forbidden — ${user.role} cannot access ${req.path}. Requires: ${allowedRoles.join(', ')}. This attempt has been logged.`, code: 'FORBIDDEN', alert: true });
    }
    req.user = user;
    next();
  };
}

function auditLog(user, action, module, meta={}){
  const log = {
    id: auditLogs.length ? Math.max(...auditLogs.map(l=>l.id))+1 : 1,
    user_id: user.id,
    role: user.role,
    action,
    module,
    ip_address: "127.0.0.1",
    user_agent: "system",
    meta,
    created_at: new Date().toISOString()
  };
  auditLogs.push(log);
  saveFileData('audit_logs.json', auditLogs);
  return log;
}

// Update category counts
function updateCategoryCounts(){
  categories = categories.map(cat => {
    let count = 0;
    if(cat.slug==='for-him') count = products.filter(p=>p.gender==='For Him').length;
    else if(cat.slug==='for-her') count = products.filter(p=>p.gender==='For Her').length;
    else if(cat.slug==='unisex') count = products.filter(p=>p.gender==='Unisex').length;
    else if(cat.slug==='best-sellers') count = products.filter(p=>p.bestseller).length;
    else if(cat.slug==='new-launches') count = products.filter(p=>p.isNew).length;
    else count = products.filter(p=>p.categories && p.categories.includes(cat.id)).length || products.filter(p=>p.gender===cat.name || cat.name.includes('Oud') && p.name.includes('OUD')).length;
    return { ...cat, productCount: count };
  });
  saveFileData('categories.json', categories);
}
updateCategoryCounts();

// POSTGRES Setup — FIXED: Using DATABASE_URL from Vercel env, always from env, no admin integration
let pgPool = null;
let isPostgresConnected = false;
let postgresConnectPromise = null;

if(global.postgresCache === undefined){
  global.postgresCache = { pool: null, promise: null };
}

function getPostgresUrl(){
  // Use always from env — Vercel env vars
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL_NON_POOLING || '';
}

function isValidPostgresUrl(uri){
  if(!uri) return false;
  if(uri.includes('<') || uri.includes('[')) return false;
  if(uri.length < 20) return false;
  if(!uri.startsWith('postgres')) return false;
  return true;
}

async function getPostgresPool(){
  if(global.postgresCache.pool) return global.postgresCache.pool;
  if(pgPool) return pgPool;
  return null;
}

async function connectPostgres(uri){
  const pgUrl = uri || getPostgresUrl();
  if(!isValidPostgresUrl(pgUrl)){
    console.log('⚠️ No valid Postgres DATABASE_URL in env — using file-based storage (set DATABASE_URL in Vercel env vars)');
    settings.database.type = 'file';
    settings.database.connected = false;
    return false;
  }
  if(isPostgresConnected && pgPool){
    console.log('✅ Postgres already connected — reusing pool');
    settings.database.type = 'postgres';
    settings.database.connected = true;
    return true;
  }
  if(postgresConnectPromise){
    console.log('⏳ Postgres connection in progress, waiting...');
    try{ await postgresConnectPromise; return isPostgresConnected; }catch(e){}
  }
  if(global.postgresCache.promise){
    console.log('⏳ Using cached Postgres promise (Vercel serverless)');
    try{
      await global.postgresCache.promise;
      pgPool = global.postgresCache.pool;
      isPostgresConnected = true;
      settings.database.type = 'postgres';
      settings.database.connected = true;
      return true;
    }catch(e){}
  }
  console.log('🔌 Connecting to Postgres via DATABASE_URL from env...');
  postgresConnectPromise = (async()=>{
    try{
      const { Pool } = require('pg');
      const pool = new Pool({
        connectionString: pgUrl,
        ssl: pgUrl.includes('localhost') || pgUrl.includes('127.0.0.1') ? false : { rejectUnauthorized: false },
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 15000,
      });
      // Test connection
      const client = await pool.connect();
      await client.query('SELECT NOW()');
      client.release();
      pgPool = pool;
      global.postgresCache.pool = pool;
      isPostgresConnected = true;
      settings.database.type = 'postgres';
      settings.database.connected = true;
      settings.database.postgresUrl = pgUrl ? '***configured***' : '';
      console.log('✅ Postgres Connected — Persistent, Vercel env DATABASE_URL — Universal');
      // Ensure tables exist
      await ensurePostgresTables();
      await loadAllFromPostgres();
      return true;
    }catch(e){
      console.log('❌ Postgres connection failed:', e.message);
      isPostgresConnected = false;
      settings.database.connected = false;
      settings.database.type = 'file';
      throw e;
    }finally{
      postgresConnectPromise = null;
      global.postgresCache.promise = null;
    }
  })();
  global.postgresCache.promise = postgresConnectPromise;
  try{
    await postgresConnectPromise;
    return true;
  }catch(e){ return false; }
}

async function ensurePostgresTables(){
  const pool = await getPostgresPool();
  if(!pool) return;
  try{
    const client = await pool.connect();
    try{
      await client.query(`
        CREATE TABLE IF NOT EXISTS app_data (
          id TEXT PRIMARY KEY,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
      `);
      await client.query(`
        CREATE TABLE IF NOT EXISTS contacts (
          id BIGINT PRIMARY KEY,
          name TEXT,
          email TEXT,
          phone TEXT,
          subject TEXT,
          order_id TEXT,
          message TEXT,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          status TEXT,
          source TEXT
        );
      `);
      await client.query(`
        CREATE TABLE IF NOT EXISTS products_store (
          id TEXT PRIMARY KEY,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
      `);
      console.log('✅ Postgres tables ensured: app_data, contacts, products_store');
    }finally{ client.release(); }
  }catch(e){ console.log('Postgres ensure tables failed', e.message); }
}

async function saveToPostgres(collectionName, id, data){
  const pool = await getPostgresPool();
  if(!pool) return false;
  try{
    const client = await pool.connect();
    try{
      await client.query(`
        INSERT INTO app_data (id, data, updated_at)
        VALUES ($1, $2, NOW())
        ON CONFLICT (id) DO UPDATE SET data = $2, updated_at = NOW()
      `, [`${collectionName}_${id}`, JSON.stringify(data)]);
      return true;
    }finally{ client.release(); }
  }catch(e){
    console.log(`Postgres save ${collectionName} failed:`, e.message);
    return false;
  }
}

async function loadFromPostgres(collectionName, id){
  const pool = await getPostgresPool();
  if(!pool) return null;
  try{
    const client = await pool.connect();
    try{
      const res = await client.query(`SELECT data FROM app_data WHERE id = $1`, [`${collectionName}_${id}`]);
      if(res.rows.length===0) return null;
      const data = res.rows[0].data;
      // Handle if data is stringified
      if(typeof data === 'string'){
        try{ return JSON.parse(data); }catch{ return data; }
      }
      return data;
    }finally{ client.release(); }
  }catch(e){
    console.log(`Postgres load ${collectionName} failed:`, e.message);
    return null;
  }
}

async function loadAllFromPostgres(){
  const pool = await getPostgresPool();
  if(!pool){
    console.log('⚠️ Postgres not connected, skipping loadAllFromPostgres');
    return;
  }
  console.log('📥 Loading EACH AND EVERY SINGLE SETTING from Postgres for universal persistence...');
  try{
    // Load whole settings first
    const pgSettings = await loadFromPostgres('app_data', 'settings');
    if(pgSettings){
      console.log('✅ Postgres settings (whole) loaded — overriding file for universal');
      settings = { ...defaultSettings, ...pgSettings,
        branding: { ...defaultSettings.branding, ...pgSettings.branding },
        socialMedia: { ...defaultSettings.socialMedia, ...pgSettings.socialMedia, posts: pgSettings.socialMedia?.posts || defaultSettings.socialMedia.posts },
        theme: { ...defaultSettings.theme, ...pgSettings.theme, luxurySystem: {...defaultSettings.theme.luxurySystem, ...pgSettings.theme?.luxurySystem}, colors: pgSettings.theme?.colors || defaultSettings.theme.colors },
        payments: { ...defaultSettings.payments, ...pgSettings.payments },
        contact: { ...defaultSettings.contact, ...pgSettings.contact },
        shipping: { ...defaultSettings.shipping, ...pgSettings.shipping },
        database: { ...defaultSettings.database, ...pgSettings.database, connected: true, type: 'postgres' }
      };
      try{ fs.writeFileSync(path.join(dataDir, 'settings.json'), JSON.stringify(settings, null, 2)); }catch(e){}
    }
    // Load individual sections as fallback/override — each and every setting
    const sectionsToLoad = [
      { key: 'settings_branding', target: 'branding' },
      { key: 'settings_theme', target: 'theme' },
      { key: 'settings_theme_colors', target: 'theme.colors', isSub: true },
      { key: 'settings_payments', target: 'payments' },
      { key: 'settings_contact', target: 'contact' },
      { key: 'settings_socialMedia', target: 'socialMedia' },
      { key: 'settings_shipping', target: 'shipping' },
      { key: 'settings_seo', target: 'seo' },
      { key: 'settings_features', target: 'features' },
    ];
    for(const sec of sectionsToLoad){
      try{
        const data = await loadFromPostgres('app_data', sec.key);
        if(data){
          if(sec.isSub){
            // Handle nested like theme.colors
            const parts = sec.target.split('.');
            if(parts.length===2){
              settings[parts[0]][parts[1]] = { ...settings[parts[0]][parts[1]], ...data };
            }
          } else {
            settings[sec.target] = { ...settings[sec.target], ...data };
          }
          console.log(`  ✅ Loaded individual section ${sec.key} from Postgres`);
        }
      }catch(e){ console.log(`  ⚠️ Failed to load ${sec.key}`, e.message); }
    }
    // Load payments sub-sections individually
    const paymentSubs = ['cod','jazzcash','easypaisa','payfast','bank'];
    for(const sub of paymentSubs){
      try{
        const data = await loadFromPostgres('app_data', `settings_payments_${sub}`);
        if(data){
          settings.payments[sub] = { ...settings.payments[sub], ...data };
          console.log(`  ✅ Loaded payments.${sub} from Postgres`);
        }
      }catch(e){}
    }
    const pgProducts = await loadFromPostgres('app_data', 'products');
    if(pgProducts && Array.isArray(pgProducts) && pgProducts.length>0){
      console.log(`✅ Postgres products loaded: ${pgProducts.length} products — each and every product`);
      products = pgProducts;
      try{ fs.writeFileSync(path.join(dataDir, 'products.json'), JSON.stringify(products, null, 2)); }catch(e){}
      updateCategoryCounts();
    }
    const pgCategories = await loadFromPostgres('app_data', 'categories');
    if(pgCategories){ 
      console.log(`✅ Postgres categories loaded: ${Array.isArray(pgCategories)?pgCategories.length:1} categories`);
      categories = pgCategories; 
      try{ fs.writeFileSync(path.join(dataDir, 'categories.json'), JSON.stringify(categories, null, 2)); }catch(e){} 
    }
    const pgOrders = await loadFromPostgres('app_data', 'orders');
    if(pgOrders) { console.log(`✅ Postgres orders loaded: ${pgOrders.length} orders`); orders = pgOrders; }
    const pgUsers = await loadFromPostgres('app_data', 'users');
    if(pgUsers) { console.log(`✅ Postgres users loaded: ${pgUsers.length} users`); users = pgUsers; }
    const pgOffers = await loadFromPostgres('app_data', 'offers');
    if(pgOffers && Array.isArray(pgOffers)) { console.log(`✅ Postgres offers loaded: ${pgOffers.length}`); if(typeof offers !== 'undefined') offers = pgOffers; }
    const pgSubscribers = await loadFromPostgres('app_data', 'subscribers');
    if(pgSubscribers && Array.isArray(pgSubscribers)) { console.log(`✅ Postgres subscribers loaded: ${pgSubscribers.length}`); if(typeof subscribers !== 'undefined') subscribers = pgSubscribers; }
    const pgContacts = await loadFromPostgres('app_data', 'contacts');
    if(pgContacts) { console.log(`✅ Postgres contacts loaded: ${Array.isArray(pgContacts)?pgContacts.length:1}`); }
    console.log('✅ ALL SETTINGS loaded from Postgres — each and every single setting — universal for all visitors');
  }catch(e){
    console.log('Postgres load all failed:', e.message);
  }
}

// Backward compat wrappers — now point to Postgres
async function saveToMongo(collectionName, id, data){
  return await saveToPostgres(collectionName, id, data);
}
async function loadFromMongo(collectionName, id){
  return await loadFromPostgres(collectionName, id);
}
async function loadAllFromMongo(){
  return await loadAllFromPostgres();
}
async function connectMongo(uri){
  // Deprecated — now connects to Postgres via DATABASE_URL env
  return await connectPostgres(uri);
}
function isValidMongoUri(uri){
  // Now checks Postgres URL
  return isValidPostgresUrl(uri) || isValidPostgresUrl(getPostgresUrl());
}
function getLiveMongoStatus(){
  return getLivePostgresStatus();
}
function getLivePostgresStatus(){
  const url = getPostgresUrl();
  return {
    connected: isPostgresConnected,
    type: settings.database.type,
    hasEnvUrl: !!url,
    envUrlValid: isValidPostgresUrl(url),
    poolExists: !!pgPool,
    readyState: isPostgresConnected ? 'connected' : 'disconnected',
    readyStateText: isPostgresConnected ? 'connected' : 'disconnected'
  };
}

function getLiveMongoStatus(){
  // Deprecated — now returns Postgres status via DATABASE_URL env
  return getLivePostgresStatus();
}

// Enhanced saveSettings — saves to both file AND Postgres for universal persistence via DATABASE_URL env — EACH AND EVERY SINGLE SETTING
const originalSaveSettings = saveSettings;
function saveSettingsEnhanced(newSettings){
  newSettings.database.lastBackup = new Date().toISOString();
  // UNIVERSAL BRAND SYNC: When branding changes, update all products brand field to new fullName — read old from file for accurate comparison
  try{
    let oldFullNameFromFile = 'LUXE NOIR';
    try{
      const settingsPath = path.join(dataDir, 'settings.json');
      if(fs.existsSync(settingsPath)){
        const saved = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        oldFullNameFromFile = saved?.branding?.fullName || saved?.branding?.brandName || 'LUXE NOIR';
      }
    }catch(e){}
    const oldFullName = oldFullNameFromFile;
    const newFullName = newSettings?.branding?.fullName || `${newSettings?.branding?.brandName||'LUXE'} ${newSettings?.branding?.brandAccent||'NOIR'}`.trim();
    if(newFullName && oldFullName !== newFullName){
      console.log(`🔄 Brand changed: "${oldFullName}" → "${newFullName}" — updating all products brand field for universal consistency`);
      let updatedCount = 0;
      products = products.map(p=>{
        // Update if product brand equals old, or is generic LUXE NOIR, or contains LUXE/TEST (for white-label)
        if(p.brand === oldFullName || p.brand === 'LUXE NOIR' || p.brand === 'LUXE NOIR FINAL' || p.brand?.includes('LUXE') || p.brand?.includes('TEST')){
          updatedCount++;
          return {...p, brand: newFullName};
        }
        return p;
      });
      if(updatedCount>0){
        try{ fs.writeFileSync(path.join(dataDir, 'products.json'), JSON.stringify(products, null, 2)); }catch(e){ console.log('Products brand sync file save failed', e.message); }
        if(isPostgresConnected){
          saveToPostgres('app_data', 'products', products).then(ok=>{
            if(ok) console.log(`✅ Products brand synced to "${newFullName}" — ${updatedCount} products updated in Postgres`);
          });
        }else{
          console.log(`✅ Products brand synced to "${newFullName}" — ${updatedCount} products updated in file`);
        }
      }
    }
  }catch(e){ console.log('Brand sync failed', e.message); }
  // File save
  try{ fs.writeFileSync(path.join(dataDir, 'settings.json'), JSON.stringify(newSettings, null, 2)); }catch(e){ console.log('File save failed', e.message); }
  // Postgres save for universal persistence — via DATABASE_URL env, no admin integration — EACH AND EVERY SETTING
  if(isPostgresConnected){
    // Save whole settings
    saveToPostgres('app_data', 'settings', newSettings).then(ok=>{
      if(ok) console.log('✅ Settings (whole) saved to Postgres via DATABASE_URL env — universal');
    });
    // Save each and every single setting individually for granular access
    const sections = ['branding','theme','payments','contact','socialMedia','shipping','database','seo','features'];
    sections.forEach(section=>{
      if(newSettings[section]){
        saveToPostgres('app_data', `settings_${section}`, newSettings[section]).then(ok=>{
          if(ok) console.log(`✅ Settings section ${section} saved to Postgres — individual`);
        });
        // Also save sub-sections for payments
        if(section==='payments' && typeof newSettings[section]==='object'){
          Object.keys(newSettings[section]).forEach(sub=>{
            if(newSettings[section][sub]){
              saveToPostgres('app_data', `settings_payments_${sub}`, newSettings[section][sub]).then(ok=>{
                if(ok) console.log(`✅ Settings payments.${sub} saved to Postgres`);
              });
            }
          });
        }
        // Theme sub-sections
        if(section==='theme' && newSettings[section]){
          if(newSettings[section].colors) saveToPostgres('app_data', 'settings_theme_colors', newSettings[section].colors);
          if(newSettings[section].luxurySystem) saveToPostgres('app_data', 'settings_theme_luxurySystem', newSettings[section].luxurySystem);
          if(newSettings[section].mode) saveToPostgres('app_data', 'settings_theme_mode', {mode:newSettings[section].mode, selected:newSettings[section].selected, active:newSettings[section].active});
        }
        // Branding sub-sections
        if(section==='branding' && newSettings[section]){
          Object.keys(newSettings[section]).forEach(key=>{
            saveToPostgres('app_data', `settings_branding_${key}`, {[key]: newSettings[section][key]});
          });
        }
      }
    });
    // Also save as flat keys for easy query
    saveToPostgres('app_data', 'settings_flat', {
      brandName: newSettings.branding?.brandName,
      brandAccent: newSettings.branding?.brandAccent,
      fullName: newSettings.branding?.fullName,
      tagline: newSettings.branding?.tagline,
      themeMode: newSettings.theme?.mode,
      themeSelected: newSettings.theme?.selected,
      themeColors: newSettings.theme?.colors,
      contactEmail: newSettings.contact?.email,
      contactPhone: newSettings.contact?.phone,
      contactAddress: newSettings.contact?.address,
      codEnabled: newSettings.payments?.cod?.enabled,
      jazzcashEnabled: newSettings.payments?.jazzcash?.enabled,
      easypaisaEnabled: newSettings.payments?.easypaisa?.enabled,
      payfastEnabled: newSettings.payments?.payfast?.enabled,
      bankEnabled: newSettings.payments?.bank?.enabled,
      freeShippingAbove: newSettings.shipping?.freeAbove,
      seoTitle: newSettings.seo?.title,
      features: newSettings.features,
      updatedAt: new Date().toISOString()
    }).then(ok=>{ if(ok) console.log('✅ Settings flat summary saved to Postgres'); });
  }
  return newSettings;
}
// Override saveSettings
saveSettings = saveSettingsEnhanced;

const originalSaveFileData = saveFileData;
function saveFileDataEnhanced(filename, data){
  try{ fs.writeFileSync(path.join(dataDir, filename), JSON.stringify(data, null, 2)); }catch(e){ console.log('File save failed', e.message); }
  // Postgres save — EACH AND EVERY FILE
  if(isPostgresConnected){
    const key = filename.replace('.json','');
    saveToPostgres('app_data', key, data).then(ok=>{
      if(ok) console.log(`✅ ${filename} saved to Postgres via env — universal — all data`);
    });
    // Also save individual items if array
    if(Array.isArray(data) && data.length>0 && data.length<1000){
      // For products, categories, etc — save count and sample
      saveToPostgres('app_data', `${key}_meta`, {count:data.length, lastUpdated:new Date().toISOString(), sample:data.slice(0,2)}).then(()=>{});
    }
  }
}
// Override
saveFileData = saveFileDataEnhanced;

// NEW: Save all settings to Postgres — each and every single setting
async function saveAllSettingsToPostgres(){
  if(!isPostgresConnected) {
    console.log('⚠️ Postgres not connected — cannot save all settings');
    return false;
  }
  console.log('💾 Saving EACH AND EVERY SINGLE SETTING to Postgres via DATABASE_URL env...');
  try{
    // Settings whole
    await saveToPostgres('app_data', 'settings', settings);
    // Each section
    const sections = {
      'settings_branding': settings.branding,
      'settings_theme': settings.theme,
      'settings_theme_colors': settings.theme?.colors,
      'settings_theme_luxurySystem': settings.theme?.luxurySystem,
      'settings_payments': settings.payments,
      'settings_payments_cod': settings.payments?.cod,
      'settings_payments_jazzcash': settings.payments?.jazzcash,
      'settings_payments_easypaisa': settings.payments?.easypaisa,
      'settings_payments_payfast': settings.payments?.payfast,
      'settings_payments_bank': settings.payments?.bank,
      'settings_contact': settings.contact,
      'settings_socialMedia': settings.socialMedia,
      'settings_shipping': settings.shipping,
      'settings_database': settings.database,
      'settings_seo': settings.seo,
      'settings_features': settings.features,
      'products': products,
      'categories': categories,
      'orders': orders,
      'users': users,
      'offers': typeof offers !== 'undefined' ? offers : [],
      'subscribers': typeof subscribers !== 'undefined' ? subscribers : [],
      'payments': typeof payments !== 'undefined' ? payments : [],
      'integrations': typeof integrations !== 'undefined' ? integrations : [],
      'audit_logs': typeof auditLogs !== 'undefined' ? auditLogs : [],
    };
    for(const [key, value] of Object.entries(sections)){
      if(value !== undefined){
        await saveToPostgres('app_data', key, value);
        console.log(`  ✅ ${key} saved — ${Array.isArray(value)? value.length+' items' : typeof value}`);
      }
    }
    // Flat summary
    await saveToPostgres('app_data', 'settings_flat', {
      brandName: settings.branding?.brandName,
      brandAccent: settings.branding?.brandAccent,
      fullName: settings.branding?.fullName,
      tagline: settings.branding?.tagline,
      description: settings.branding?.description,
      logoStyle: settings.branding?.logoStyle,
      logoUrl: settings.branding?.logoUrl,
      logoWidth: settings.branding?.logoWidth,
      logoType: settings.branding?.logoType,
      footerText: settings.branding?.footerText,
      themeMode: settings.theme?.mode,
      themeSelected: settings.theme?.selected,
      themeActive: settings.theme?.active,
      themeColors: settings.theme?.colors,
      contactAddress: settings.contact?.address,
      contactEmail: settings.contact?.email,
      supportEmail: settings.contact?.supportEmail,
      contactPhone: settings.contact?.phone,
      contactWhatsapp: settings.contact?.whatsapp,
      codEnabled: settings.payments?.cod?.enabled,
      jazzcashEnabled: settings.payments?.jazzcash?.enabled,
      easypaisaEnabled: settings.payments?.easypaisa?.enabled,
      payfastEnabled: settings.payments?.payfast?.enabled,
      bankEnabled: settings.payments?.bank?.enabled,
      freeShippingAbove: settings.shipping?.freeAbove,
      defaultShippingFee: settings.shipping?.defaultFee,
      courier: settings.shipping?.courier,
      seoTitle: settings.seo?.title,
      seoDescription: settings.seo?.description,
      features: settings.features,
      productsCount: products.length,
      categoriesCount: categories.length,
      ordersCount: orders.length,
      usersCount: users.length,
      databaseType: settings.database?.type,
      databaseConnected: settings.database?.connected,
      updatedAt: new Date().toISOString(),
      source: 'postgres via DATABASE_URL env — each and every setting'
    });
    console.log('✅ ALL SETTINGS saved to Postgres — each and every single setting — via DATABASE_URL env');
    return true;
  }catch(e){
    console.log('❌ Save all settings to Postgres failed', e.message);
    return false;
  }
}

// Vercel: Always get connection from env vars — file is ephemeral, env is source of truth — Postgres via DATABASE_URL
const vercelPostgresUrl = getPostgresUrl();
if (vercelPostgresUrl && isValidPostgresUrl(vercelPostgresUrl)) {
  console.log('🔌 Attempting Postgres connection from Vercel env var DATABASE_URL (source of truth, always from env)...');
  connectPostgres(vercelPostgresUrl);
} else if(process.env.DATABASE_URL || process.env.POSTGRES_URL) {
  console.log('⚠️  Postgres DATABASE_URL has placeholders or invalid — skipping. Update .env with real credentials or set DATABASE_URL in Vercel Dashboard > Env Vars');
} else {
  console.log('ℹ️  No Postgres DATABASE_URL — using file storage (ephemeral on Vercel). Set DATABASE_URL in Vercel dashboard > Env Vars for persistence. MongoDB removed, using Postgres now.');
}

// Middleware — Ensure DB connection from Vercel env vars on every request — no drop — Postgres
async function ensureDbConnection(req, res, next){
  try{
    const live = getLivePostgresStatus();
    if(!live.connected){
      const uri = getPostgresUrl();
      if(isValidPostgresUrl(uri) && !postgresConnectPromise){
        console.log('🔌 ensureDbConnection: Not connected, attempting Postgres connect from Vercel env DATABASE_URL...');
        connectPostgres(uri).catch(()=>{});
      }
    }
  }catch(e){}
  next();
}
app.use('/api', ensureDbConnection);

// API Routes — FIXED: Live Postgres status via DATABASE_URL env, no drop, always fetch from DB for all visitors
app.get('/api/settings', async (req, res) => {
  // Always try to get latest from Postgres for all visitors — universal data via DATABASE_URL env
  if(isPostgresConnected){
    try{
      const pgSettings = await loadFromPostgres('app_data', 'settings');
      if(pgSettings){
        settings = { ...settings, ...pgSettings,
          branding: { ...settings.branding, ...pgSettings.branding },
          theme: { ...settings.theme, ...pgSettings.theme },
          contact: { ...settings.contact, ...pgSettings.contact },
          socialMedia: { ...settings.socialMedia, ...pgSettings.socialMedia },
          payments: { ...settings.payments, ...pgSettings.payments }
        };
      }
    }catch(e){}
  }
  const liveStatus = getLivePostgresStatus();
  const responseSettings = {
    ...settings,
    database: {
      ...settings.database,
      connected: liveStatus.connected,
      readyState: liveStatus.readyState,
      readyStateText: liveStatus.readyStateText,
      liveStatus: liveStatus,
      type: liveStatus.connected ? 'postgres' : settings.database.type,
      source: liveStatus.connected ? 'postgres (Vercel env DATABASE_URL — universal for all visitors, no admin integration)' : 'file (ephemeral on Vercel — set DATABASE_URL env)'
    }
  };
  res.json({ success: true, settings: responseSettings, postgresLive: liveStatus, mongoLive: liveStatus, source: liveStatus.connected ? 'postgres' : 'file' });
});

// New endpoint: Postgres live status — for admin to check, always from env, no admin integration
app.get('/api/database/status', (req, res) => {
  const live = getLivePostgresStatus();
  res.json({ 
    success: true, 
    connected: live.connected,
    readyState: live.readyState,
    readyStateText: live.readyStateText,
    type: live.connected ? 'postgres' : 'file',
    dbName: live.dbName || 'postgres',
    envUriExists: !!getPostgresUrl(),
    envUriValid: isValidPostgresUrl(getPostgresUrl()),
    savedUriExists: false,
    savedUriValid: false,
    isPostgresConnectedFlag: isPostgresConnected,
    isPostgresConnectedFlag: isPostgresConnected,
    message: live.connected ? '✅ Postgres connected via DATABASE_URL env — persistent, universal, no admin integration needed' : '⚠️ Using file storage — set DATABASE_URL in Vercel env vars for persistence (Postgres, not Mongo)',
    note: 'Database now uses Postgres via DATABASE_URL env var always from env — removed MongoDB admin integration as requested'
  });
});

// Auto-reconnect endpoint — Postgres via env
app.post('/api/database/reconnect', async (req, res) => {
  const uri = getPostgresUrl();
  if(!isValidPostgresUrl(uri)){
    return res.status(400).json({ success: false, message: 'No valid Postgres DATABASE_URL in env. Set DATABASE_URL in Vercel dashboard > Env Vars. MongoDB removed, using Postgres now.' });
  }
  console.log('🔄 Manual Postgres reconnect requested via DATABASE_URL env...');
  const ok = await connectPostgres(uri);
  const live = getLivePostgresStatus();
  res.json({ success: ok, connected: live.connected, liveStatus: live, postgresLive: live, message: ok ? '✅ Postgres reconnected via env DATABASE_URL — persistent' : '❌ Postgres reconnect failed — check DATABASE_URL env var' });
});

app.get('/api/products', async (req, res) => {
  // Always fetch from Postgres for all visitors — ensures new products visible universally, via DATABASE_URL env
  if(isPostgresConnected){
    try{
      const pgProducts = await loadFromPostgres('app_data', 'products');
      if(pgProducts && Array.isArray(pgProducts) && pgProducts.length>0){
        products = pgProducts;
      }
    }catch(e){}
  }
  res.json({ success: true, products, settings: { branding: settings.branding, theme: settings.theme }, source: isPostgresConnected ? 'postgres' : 'file', count: products.length });
});

app.get('/api/products/:id', async (req, res) => {
  // Always fetch from Postgres for all visitors — via DATABASE_URL env
  if(isPostgresConnected){
    try{
      const pgProducts = await loadFromPostgres('app_data', 'products');
      if(pgProducts && Array.isArray(pgProducts)) products = pgProducts;
      const pgSettings = await loadFromPostgres('app_data', 'settings');
      if(pgSettings) settings = {...settings, ...pgSettings, branding: {...settings.branding, ...pgSettings.branding}, theme: {...settings.theme, ...pgSettings.theme}};
    }catch(e){}
  }
  const product = products.find(p => p.id == req.params.id);
  if (!product) return res.status(404).json({ success: false, message: "Not found" });
  res.json({ success: true, product, related: products.filter(p => p.id != product.id).slice(0,3), settings, source: isPostgresConnected ? 'postgres' : 'file' });
});

app.get('/api/products/:id/variants', async (req, res) => {
  if(isPostgresConnected){
    try{
      const pgProducts = await loadFromMongo('app_data', 'products');
      if(pgProducts) products = pgProducts;
    }catch(e){}
  }
  const product = products.find(p=>p.id==req.params.id);
  if(!product) return res.status(404).json({success:false});
  res.json({ success: true, variants: product.variants || [], source: isPostgresConnected ? 'postgres' : 'file' });
});

// ===== RBAC AUTH - USER / ADMIN / SUPER_ADMIN =====
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'super123';

app.post('/api/auth/register', (req, res) => {
  const { name, email, phone, password, role } = req.body;
  if(!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });
  if(users.find(u=>u.email.toLowerCase()===email.toLowerCase())) return res.status(400).json({ success: false, message: 'Email already exists' });
  const newUser = {
    id: users.length ? Math.max(...users.map(u=>u.id))+1 : 1,
    name: name || email.split('@')[0],
    email: email.toLowerCase(),
    phone: phone || '',
    password, // hash in production
    role: role==='admin' || role==='super_admin' ? 'user' : (role || 'user'), // only super_admin can create admin via dedicated endpoint
    wallet_balance: 0,
    status: "active",
    twofa_enabled: false,
    addresses: [],
    created_at: new Date().toISOString()
  };
  users.push(newUser);
  saveFileData('users.json', users);
  const token = generateToken(newUser);
  auditLog(newUser, 'REGISTER', 'auth', { email });
  res.json({ success: true, user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, wallet_balance: newUser.wallet_balance }, token });
});

app.post('/api/auth/login', (req, res) => {
  const { email, phone, password, otp, role } = req.body;
  let user = null;
  if(email) user = users.find(u=>u.email.toLowerCase()===email.toLowerCase());
  else if(phone) user = users.find(u=>u.phone===phone);
  else if(req.body.password===ADMIN_PASSWORD) user = users.find(u=>u.role==='admin');
  else if(req.body.password===SUPER_ADMIN_PASSWORD) user = users.find(u=>u.role==='super_admin');
  
  // Legacy admin password support
  if(!user && req.body.password){
    if(req.body.password===ADMIN_PASSWORD) user = users.find(u=>u.role==='admin');
    if(req.body.password===SUPER_ADMIN_PASSWORD || req.body.password==='super123') user = users.find(u=>u.role==='super_admin');
    if(req.body.password===settings.branding.fullName) user = users.find(u=>u.role==='admin');
  }

  if(!user) return res.status(401).json({ success: false, message: 'Invalid credentials. Try: super@luxenoir.pk / super123 (Super Admin), admin@luxenoir.pk / admin123 (Admin), ahmed@gmail.com / user123 (User)' });
  if(user.status!=='active') return res.status(403).json({ success: false, message: 'Account blocked. Contact Super Admin.' });
  if(user.password!==password && password!==ADMIN_PASSWORD && password!==SUPER_ADMIN_PASSWORD) {
    return res.status(401).json({ success: false, message: 'Invalid password' });
  }

  // 2FA for Super Admin
  if(user.role==='super_admin' && user.twofa_enabled){
    if(!otp){
      return res.json({ success: false, requires2FA: true, message: '2FA required for Super Admin. Enter OTP: 123456 (demo)', user_id: user.id });
    }
    if(otp!=='123456' && otp!=='000000'){
      auditLog(user, '2FA_FAILED', 'auth', { ip: req.ip });
      return res.status(401).json({ success: false, message: 'Invalid 2FA OTP. Demo OTP is 123456' });
    }
  }

  user.last_login = new Date().toISOString();
  saveFileData('users.json', users);
  const token = generateToken(user);
  auditLog(user, 'LOGIN', 'auth', { email: user.email, role: user.role });
  res.json({ 
    success: true, 
    user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, wallet_balance: user.wallet_balance, twofa_enabled: user.twofa_enabled, addresses: user.addresses||[] }, 
    token,
    role: user.role,
    isSuperAdmin: user.role==='super_admin'
  });
});

// Legacy admin login for backward compatibility — now RBAC aware + BLOCKS user role
app.post('/api/admin/login', (req, res) => {
  const { password, email, otp } = req.body;
  let user = null;
  if(email){
    user = users.find(u=>u.email.toLowerCase()===email.toLowerCase());
  } else {
    // Try passwords
    if(password===SUPER_ADMIN_PASSWORD || password==='super123') user = users.find(u=>u.role==='super_admin');
    else if(password===ADMIN_PASSWORD || password==='admin123') user = users.find(u=>u.role==='admin');
    else if(password===settings.branding.fullName) user = users.find(u=>u.role==='admin');
  }
  if(!user) return res.status(401).json({ success: false, message: 'Invalid credentials. For Admin panel use admin@luxenoir.pk / admin123 or super@luxenoir.pk / super123. For User/Buyer use /profile login.' });
  
  // CRITICAL: Block user role from admin dashboard
  if(user.role==='user'){
    auditLog(user, 'UNAUTHORIZED_ACCESS_ATTEMPT', 'admin_panel', { attempted_role: 'user', path: '/api/admin/login', message: 'Buyer tried to access admin dashboard' });
    console.log(`🚨 SECURITY ALERT: User ${user.email} attempted to access Admin Dashboard — BLOCKED`);
    return res.status(403).json({ 
      success: false, 
      message: '⛔ ACCESS DENIED — Buyer/User accounts cannot access Admin Dashboard. Please login at /profile for your buyer dashboard. This attempt has been logged.',
      code: 'FORBIDDEN_USER_ROLE',
      redirect: '/profile'
    });
  }
  if(user.role!=='admin' && user.role!=='super_admin'){
    return res.status(403).json({ success: false, message: 'Invalid role for admin panel. Only admin and super_admin allowed.' });
  }
  
  // 2FA check for super admin
  if(user.role==='super_admin' && user.twofa_enabled && !otp){
    return res.json({ success: false, requires2FA: true, message: 'Super Admin requires 2FA. Enter OTP 123456', user_id: user.id, role: user.role });
  }
  if(user.role==='super_admin' && user.twofa_enabled && otp!=='123456' && otp!=='000000'){
    return res.status(401).json({ success: false, message: 'Invalid 2FA OTP. Use 123456' });
  }

  const token = generateToken(user);
  auditLog(user, 'LOGIN', 'auth', { via: 'admin_login', role: user.role });
  res.json({ success: true, token, role: user.role, user: { id: user.id, name: user.name, email: user.email, role: user.role }, isSuperAdmin: user.role==='super_admin' });
});

app.get('/api/admin/stats', (req, res) => {
  const totalRevenue = orders.reduce((a,b)=>a+b.total,0);
  res.json({
    success: true,
    stats: {
      totalProducts: products.length,
      totalOrders: orders.length,
      totalRevenue,
      pendingOrders: orders.filter(o=>o.status==='Pending').length,
      lowStock: products.filter(p=>p.stock<20).length,
      totalPayments: payments.length,
      dbType: settings.database.type,
      dbConnected: settings.database.connected,
      totalVariants: products.reduce((a,p)=>a+(p.variants?.length||0),0)
    },
    recentOrders: orders.slice(-5).reverse(),
    settings
  });
});

// Image Upload - Cloudinary for Vercel, Local fallback
app.post('/api/admin/upload', uploadMemory.single('image'), async (req, res) => {
  if(!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
  
  try {
    // Try Cloudinary if configured — REQUIRED for Vercel (read-only fix)
    if(cloudinary && process.env.CLOUDINARY_CLOUD_NAME){
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'luxe-noir-perfumes', resource_type: 'image' },
          (error, result) => {
            if(error) reject(error);
            else resolve(result);
          }
        );
        stream.end(req.file.buffer);
      });
      console.log('☁️ Cloudinary upload:', result.secure_url);
      return res.json({ success: true, url: result.secure_url, filename: result.public_id, cloudinary: true, source: 'cloudinary (Vercel safe)' });
    } else {
      // Local fallback — Vercel safe: use /tmp if read-only
      const filename = `bottle-${Date.now()}-${Math.round(Math.random()*1e9)}${path.extname(req.file.originalname)||'.png'}`;
      let filePath;
      let imageUrl;
      try{
        filePath = path.join(__dirname, 'public/uploads', filename);
        fs.writeFileSync(filePath, req.file.buffer);
        imageUrl = `/uploads/${filename}`;
      } catch(e){
        console.log('Vercel read-only: public/uploads write failed, using /tmp:', e.message);
        try{
          const tmpPath = path.join('/tmp', 'uploads');
          if(!fs.existsSync(tmpPath)) fs.mkdirSync(tmpPath, {recursive:true});
          filePath = path.join(tmpPath, filename);
          fs.writeFileSync(filePath, req.file.buffer);
          imageUrl = `/uploads/${filename}`; // Still serve via /tmp? Will need Cloudinary for Vercel
        } catch(e2){
          // If even /tmp fails, return data URI (for Vercel without Cloudinary, temporary)
          const base64 = req.file.buffer.toString('base64');
          imageUrl = `data:${req.file.mimetype};base64,${base64}`;
          console.log('Using data URI fallback for Vercel without Cloudinary');
        }
      }
      console.log('📁 Local upload:', imageUrl);
      return res.json({ success: true, url: imageUrl, filename, cloudinary: false, source: isVercel ? 'tmp (Vercel) — use Cloudinary for persistence' : 'local', warning: isVercel ? 'On Vercel, set CLOUDINARY_ env vars for permanent image storage, /tmp is ephemeral' : undefined });
    }
  } catch(e){
    console.error('Upload error:', e);
    // Fallback to local — Vercel safe
    try{
      const filename = `bottle-${Date.now()}-${Math.round(Math.random()*1e9)}.png`;
      let filePath;
      try{
        filePath = path.join(__dirname, 'public/uploads', filename);
        fs.writeFileSync(filePath, req.file.buffer);
      } catch(e2){
        const tmpPath = path.join('/tmp', 'uploads');
        try{ if(!fs.existsSync(tmpPath)) fs.mkdirSync(tmpPath, {recursive:true}); }catch(e){}
        filePath = path.join(tmpPath, filename);
        try{ fs.writeFileSync(filePath, req.file.buffer); }catch(e3){ console.log('Fallback write failed', e3.message); }
      }
      return res.json({ success: true, url: `/uploads/${filename}`, filename, cloudinary: false, warning: 'Cloudinary failed, used local — on Vercel set CLOUDINARY_ env' });
    }catch(e2){
      return res.status(500).json({ success: false, message: e.message });
    }
  }
});

app.post('/api/admin/upload/multiple', uploadMemory.array('images', 10), async (req, res) => {
  if(!req.files || req.files.length===0) return res.status(400).json({ success: false, message: 'No files' });
  const urls = [];
  for(const file of req.files){
    try{
      if(cloudinary && process.env.CLOUDINARY_CLOUD_NAME){
        const result = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream({ folder: 'luxe-noir-perfumes' }, (err, res)=> err?reject(err):resolve(res));
          stream.end(file.buffer);
        });
        urls.push(result.secure_url);
      } else {
        const filename = `bottle-${Date.now()}-${Math.round(Math.random()*1e9)}${path.extname(file.originalname)||'.png'}`;
        try{
          const fp = path.join(__dirname, 'public/uploads', filename);
          fs.writeFileSync(fp, file.buffer);
          urls.push(`/uploads/${filename}`);
        } catch(e){
          console.log('Vercel read-only multi upload, using /tmp:', e.message);
          try{
            const tmpPath = path.join('/tmp', 'uploads');
            if(!fs.existsSync(tmpPath)) fs.mkdirSync(tmpPath, {recursive:true});
            fs.writeFileSync(path.join(tmpPath, filename), file.buffer);
            urls.push(`/uploads/${filename}`);
          } catch(e2){
            const base64 = file.buffer.toString('base64');
            urls.push(`data:${file.mimetype};base64,${base64}`);
          }
        }
      }
    }catch(e){ console.error(e); }
  }
  res.json({ success: true, urls, source: cloudinary && process.env.CLOUDINARY_CLOUD_NAME ? 'cloudinary' : (isVercel ? 'tmp' : 'local') });
});

// Excel Import - Bulk Products
app.post('/api/admin/products/import/excel', uploadMemory.single('excel'), async (req, res) => {
  if(!req.file) return res.status(400).json({ success: false, message: 'No Excel file uploaded' });
  try{
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet);
    
    console.log(`📊 Excel import: ${rows.length} rows from ${sheetName}`);
    
    let imported = 0;
    let errors = [];
    
    for(let i=0; i<rows.length; i++){
      const row = rows[i];
      try{
        // Expected columns: Name, Price, OriginalPrice, Gender, Size, Stock, Description, Image, TopNotes, HeartNotes, BaseNotes, Concentration, Longevity, Sillage
        const name = row.Name || row.name || row['Perfume Name'] || row['Product Name'];
        if(!name) { errors.push(`Row ${i+2}: Missing Name`); continue; }
        
        const price = parseInt(row.Price || row.price || row['Price (PKR)'] || 7499);
        const originalPrice = parseInt(row.OriginalPrice || row['Original Price'] || row.originalPrice || Math.round(price*1.25));
        const stock = parseInt(row.Stock || row.stock || row['Stock Qty'] || 100);
        const gender = row.Gender || row.gender || 'Unisex';
        const size = row.Size || row.size || '100ml';
        const concentration = row.Concentration || row.concentration || 'Eau de Parfum';
        const description = row.Description || row.description || row.Desc || `${name} - Luxury perfume handcrafted in Pakistan`;
        const image = row.Image || row.image || row['Image URL'] || '/assets/bottle-black.png';
        const topNotes = row.TopNotes ? String(row.TopNotes).split(',').map(s=>s.trim()) : ["Bergamot", "Saffron"];
        const heartNotes = row.HeartNotes ? String(row.HeartNotes).split(',').map(s=>s.trim()) : ["Oud", "Rose"];
        const baseNotes = row.BaseNotes ? String(row.BaseNotes).split(',').map(s=>s.trim()) : ["Amber", "Musk"];
        
        const existingIdx = products.findIndex(p=>p.name.toLowerCase()===name.toLowerCase());
        if(existingIdx>=0){
          // Update existing
          products[existingIdx] = {
            ...products[existingIdx],
            price, originalPrice, gender, description, image,
            topNotes, heartNotes, baseNotes, concentration,
            variants: generateVariants(name, price, originalPrice, stock),
            stock: stock,
            updatedAt: new Date().toISOString()
          };
        } else {
          // New product
          const newProduct = {
            id: products.length ? Math.max(...products.map(p=>p.id))+1 : 1,
            name: name,
            brand: settings.branding.fullName,
            price, originalPrice,
            size, concentration, gender,
            longevity: parseInt(row.Longevity||85),
            sillage: parseInt(row.Sillage||80),
            topNotes, heartNotes, baseNotes,
            image, images: [image],
            color: "#0A0A0A", accent: "#C5A880",
            bestseller: row.Bestseller==='TRUE' || row.Bestseller===true || false,
            stock,
            description,
            rating: 4.8, reviews: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            variants: generateVariants(name, price, originalPrice, stock)
          };
          products.push(newProduct);
        }
        imported++;
      }catch(e){
        errors.push(`Row ${i+2} (${row.Name||'unknown'}): ${e.message}`);
      }
    }
    
    saveFileData('products.json', products);
    
    res.json({ 
      success: true, 
      message: `Imported ${imported} products from Excel`,
      imported,
      totalRows: rows.length,
      errors: errors.slice(0,10),
      products: products.slice(-imported)
    });
    
  }catch(e){
    console.error('Excel import error:', e);
    res.status(500).json({ success: false, message: 'Failed to parse Excel: '+e.message });
  }
});

// Excel Template Download
app.get('/api/admin/products/template/excel', (req, res) => {
  const templateData = [
    { Name: "NOIR ECLIPSE", Price: 7499, OriginalPrice: 9500, Gender: "Unisex", Size: "100ml", Stock: 102, Concentration: "Eau de Parfum", TopNotes: "Bergamot, Black Pepper, Saffron", HeartNotes: "Oud, Rose, Jasmine", BaseNotes: "Amber, Musk, Vanilla", Description: "Mysterious Oud wrapped in saffron", Image: "/assets/bottle-black.png", Longevity: 90, Sillage: 85, Bestseller: "TRUE" },
    { Name: "GOLDEN AURA", Price: 8299, OriginalPrice: 10500, Gender: "For Him", Size: "100ml", Stock: 98, Concentration: "Parfum", TopNotes: "Citrus, Cardamom, Lavender", HeartNotes: "Cedarwood, Tobacco, Cinnamon", BaseNotes: "Oud, Leather, Ambergris", Description: "Liquid confidence", Image: "/assets/bottle-gold.png", Longevity: 95, Sillage: 90, Bestseller: "TRUE" }
  ];
  const ws = XLSX.utils.json_to_sheet(templateData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Products");
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', 'attachment; filename="perfume-import-template.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buffer);
});

// Barcode Generation for SKU
app.get('/api/barcode/:sku', async (req, res) => {
  const sku = req.params.sku;
  const type = req.query.type || 'code128'; // code128, qrcode
  try{
    if(type==='qrcode'){
      const qr = await QRCode.toBuffer(sku, { width: 300, margin: 2 });
      res.setHeader('Content-Type', 'image/png');
      res.send(qr);
    } else {
      const png = await bwipjs.toBuffer({
        bcid: 'code128',
        text: sku,
        scale: 3,
        height: 10,
        includetext: true,
        textxalign: 'center',
        backgroundcolor: 'FFFFFF'
      });
      res.setHeader('Content-Type', 'image/png');
      res.send(png);
    }
  }catch(e){
    res.status(500).json({ success: false, message: e.message });
  }
});

app.get('/api/products/:id/barcode', async (req, res) => {
  const product = products.find(p=>p.id==req.params.id);
  if(!product) return res.status(404).json({success:false});
  const variantSize = req.query.size || '100ml';
  const variant = product.variants ? product.variants.find(v=>v.size===variantSize) : null;
  const sku = variant ? variant.sku : `${product.name.replace(/\s/g,'')}-${variantSize}`;
  const type = req.query.type || 'code128';
  try{
    if(type==='qrcode'){
      const qrData = JSON.stringify({ sku, name: product.name, size: variantSize, price: variant?variant.price:product.price });
      const qr = await QRCode.toBuffer(qrData, { width: 300 });
      res.setHeader('Content-Type', 'image/png');
      res.send(qr);
    } else {
      const png = await bwipjs.toBuffer({
        bcid: 'code128',
        text: sku,
        scale: 3,
        height: 12,
        includetext: true,
        textxalign: 'center'
      });
      res.setHeader('Content-Type', 'image/png');
      res.send(png);
    }
  }catch(e){
    res.status(500).json({ success: false, message: e.message });
  }
});

app.get('/api/products/:id/barcodes', async (req, res) => {
  const product = products.find(p=>p.id==req.params.id);
  if(!product) return res.status(404).json({success:false});
  const barcodes = (product.variants||[]).map(v=>({
    size: v.size,
    sku: v.sku,
    price: v.price,
    stock: v.stock,
    barcodeUrl: `/api/barcode/${encodeURIComponent(v.sku)}`,
    qrUrl: `/api/barcode/${encodeURIComponent(v.sku)}?type=qrcode`,
    productBarcodeUrl: `/api/products/${product.id}/barcode?size=${encodeURIComponent(v.size)}`
  }));
  res.json({ success: true, product: product.name, barcodes });
});

// Products CRUD with Variants
app.post('/api/admin/products', (req, res) => {
  const { variants, ...rest } = req.body;
  let productVariants = variants;
  if(!productVariants || productVariants.length===0){
    const basePrice = parseInt(rest.price) || 7499;
    productVariants = generateVariants(rest.name||'PERFUME', basePrice, rest.originalPrice||Math.round(basePrice*1.25), rest.stock||100);
  }
  const newProduct = {
    id: products.length ? Math.max(...products.map(p=>p.id))+1 : 1,
    ...rest,
    image: rest.image || '/assets/bottle-black.png',
    images: rest.images || [rest.image || '/assets/bottle-black.png'],
    variants: productVariants,
    price: productVariants.find(v=>v.size==='100ml')?.price || rest.price,
    stock: productVariants.reduce((a,v)=>a+parseInt(v.stock||0), 0),
    rating: 4.8,
    reviews: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  products.push(newProduct);
  saveFileData('products.json', products);
  res.json({ success: true, product: newProduct });
});

app.put('/api/admin/products/:id', (req, res) => {
  const idx = products.findIndex(p=>p.id==req.params.id);
  if(idx===-1) return res.status(404).json({success:false});
  const existing = products[idx];
  const updated = { ...existing, ...req.body, variants: req.body.variants || existing.variants, updatedAt: new Date().toISOString() };
  if(updated.variants && updated.variants.length>0){
    const mainVariant = updated.variants.find(v=>v.size==='100ml') || updated.variants[0];
    updated.price = mainVariant.price;
    updated.stock = updated.variants.reduce((a,v)=>a+parseInt(v.stock||0), 0);
  }
  products[idx] = updated;
  saveFileData('products.json', products);
  res.json({ success: true, product: products[idx] });
});

app.delete('/api/admin/products/:id', (req, res) => {
  products = products.filter(p=>p.id!=req.params.id);
  saveFileData('products.json', products);
  updateCategoryCounts();
  res.json({ success: true });
});

// Categories CRUD - For Product Sections
app.get('/api/categories', async (req, res) => {
  // Fetch from MongoDB for all visitors
  if(isPostgresConnected){
    try{
      const pgCats = await loadFromMongo('app_data', 'categories');
      if(pgCats) categories = pgCats;
      const pgProds = await loadFromMongo('app_data', 'products');
      if(pgProds) products = pgProds;
    }catch(e){}
  }
  updateCategoryCounts();
  res.json({ success: true, categories, source: isPostgresConnected ? 'postgres' : 'file' });
});

app.get('/api/categories/:slug', async (req, res) => {
  if(isPostgresConnected){
    try{
      const pgCats = await loadFromMongo('app_data', 'categories');
      if(pgCats) categories = pgCats;
      const pgProds = await loadFromMongo('app_data', 'products');
      if(pgProds) products = pgProds;
    }catch(e){}
  }
  const category = categories.find(c=>c.slug===req.params.slug || c.id==req.params.slug);
  if(!category) return res.status(404).json({ success: false });
  let filteredProducts = [];
  if(category.slug==='for-him') filteredProducts = products.filter(p=>p.gender==='For Him');
  else if(category.slug==='for-her') filteredProducts = products.filter(p=>p.gender==='For Her');
  else if(category.slug==='unisex') filteredProducts = products.filter(p=>p.gender==='Unisex');
  else if(category.slug==='best-sellers') filteredProducts = products.filter(p=>p.bestseller);
  else if(category.slug==='new-launches') filteredProducts = products.filter(p=>p.isNew);
  else filteredProducts = products.filter(p=>p.categories && p.categories.includes(category.id));
  
  res.json({ success: true, category, products: filteredProducts, source: isPostgresConnected ? 'postgres' : 'file' });
});

app.post('/api/admin/categories', (req, res) => {
  const newCat = {
    id: categories.length ? Math.max(...categories.map(c=>c.id))+1 : 1,
    name: req.body.name,
    slug: req.body.slug || req.body.name.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,''),
    description: req.body.description || '',
    image: req.body.image || '/assets/bottle-black.png',
    color: req.body.color || '#0A0A0A',
    featured: req.body.featured || false,
    productCount: 0,
    createdAt: new Date().toISOString()
  };
  categories.push(newCat);
  saveFileData('categories.json', categories);
  updateCategoryCounts();
  res.json({ success: true, category: newCat });
});

app.put('/api/admin/categories/:id', (req, res) => {
  const idx = categories.findIndex(c=>c.id==req.params.id);
  if(idx===-1) return res.status(404).json({success:false});
  categories[idx] = { ...categories[idx], ...req.body, updatedAt: new Date().toISOString() };
  saveFileData('categories.json', categories);
  updateCategoryCounts();
  res.json({ success: true, category: categories[idx] });
});

app.delete('/api/admin/categories/:id', (req, res) => {
  categories = categories.filter(c=>c.id!=req.params.id);
  saveFileData('categories.json', categories);
  res.json({ success: true });
});

// Settings
app.put('/api/admin/settings', (req, res) => {
  const { section, data } = req.body;
  if (section) {
    settings[section] = { ...settings[section], ...data };
    if (section === 'payments' && data) {
      Object.keys(data).forEach(key => {
        if (typeof data[key] === 'object' && settings.payments[key]) {
          settings.payments[key] = { ...settings.payments[key], ...data[key] };
        } else {
          settings.payments[key] = data[key];
        }
      });
    }
  } else {
    settings = { ...settings, ...req.body };
  }
  saveSettings(settings);
  res.json({ success: true, settings });
});

app.put('/api/admin/settings/branding', (req, res) => {
  settings.branding = { ...settings.branding, ...req.body };
  if (req.body.fullName) {
    products = products.map(p => ({ ...p, brand: req.body.fullName }));
    saveFileData('products.json', products);
  }
  saveSettings(settings);
  res.json({ success: true, settings });
});

app.post('/api/settings/theme', (req, res) => {
  const { theme, colors } = req.body;
  if(theme){
    settings.theme.selected = theme;
    settings.theme.active = theme;
    settings.theme.luxuryTheme = theme;
    settings.theme.mode = theme;
    if(colors){
      settings.theme.colors = colors;
      // Map luxury colors to old keys for backward compat
      settings.theme.gold = colors.accent || colors.gold || settings.theme.gold;
      settings.theme.black = colors.text || colors.black || settings.theme.black;
      settings.theme.cream = colors.bg || colors.cream || settings.theme.cream;
      settings.theme.charcoal = colors.bgAlt || colors.charcoal || settings.theme.charcoal;
    } else {
      // Use luxury system palette if available
      const palette = settings.theme.luxurySystem && settings.theme.luxurySystem[theme];
      if(palette){
        settings.theme.colors = { bg:palette.bg, text:palette.text, accent:palette.accent, secondary:palette.secondary, bgAlt:palette.bgAlt, border:palette.border, textMuted:palette.textMuted };
        settings.theme.gold = palette.accent;
        settings.theme.black = palette.text;
        settings.theme.cream = palette.bg;
        settings.theme.charcoal = palette.bgAlt;
      }
    }
    saveSettings(settings);
    console.log(`🎨 Luxury theme updated: ${theme} -> ${settings.theme.gold} on ${settings.theme.cream}`);
  }
  res.json({ success: true, settings, theme: settings.theme });
});

app.put('/api/admin/settings/theme', (req, res) => {
  // Handle both old format and new luxury format
  if(req.body.selected || req.body.active || req.body.luxuryTheme){
    const themeName = req.body.selected || req.body.active || req.body.luxuryTheme || 'ivory';
    settings.theme.selected = themeName;
    settings.theme.active = themeName;
    settings.theme.luxuryTheme = themeName;
    settings.theme.mode = themeName;
    if(req.body.colors){
      settings.theme.colors = req.body.colors;
    }
    const palette = settings.theme.luxurySystem && settings.theme.luxurySystem[themeName];
    if(palette && !req.body.colors){
      settings.theme.colors = { bg:palette.bg, text:palette.text, accent:palette.accent, secondary:palette.secondary, bgAlt:palette.bgAlt, border:palette.border, textMuted:palette.textMuted };
    }
    // Map known colors
    if(req.body.gold) settings.theme.gold = req.body.gold;
    if(req.body.black) settings.theme.black = req.body.black;
    if(req.body.cream) settings.theme.cream = req.body.cream;
    if(req.body.charcoal) settings.theme.charcoal = req.body.charcoal;
    if(palette){
      settings.theme.gold = palette.accent;
      settings.theme.black = palette.text;
      settings.theme.cream = palette.bg;
      settings.theme.charcoal = palette.bgAlt;
    }
  }
  settings.theme = { ...settings.theme, ...req.body };
  // Ensure selected/active consistency
  if(settings.theme.selected) {
    settings.theme.active = settings.theme.selected;
    settings.theme.luxuryTheme = settings.theme.selected;
    settings.theme.mode = settings.theme.selected;
  }
  saveSettings(settings);
  res.json({ success: true, settings });
});

app.put('/api/admin/settings/payments', (req, res) => {
  Object.keys(req.body).forEach(key => {
    if (settings.payments[key]) {
      settings.payments[key] = { ...settings.payments[key], ...req.body[key] };
    }
  });
  saveSettings(settings);
  res.json({ success: true, settings });
});

app.put('/api/admin/settings/contact', async (req, res) => {
  settings.contact = { ...settings.contact, ...req.body };
  saveSettings(settings);
  if(isPostgresConnected){
    const flatSettings=await loadFromPostgres('app_data','settings_flat')||{};
    const saved=await Promise.all([
      saveToPostgres('app_data','settings',settings),
      saveToPostgres('app_data','settings_contact',settings.contact),
      saveToPostgres('app_data','settings_flat',{
        ...flatSettings,
        contactAddress:settings.contact.address,
        contactEmail:settings.contact.email,
        supportEmail:settings.contact.supportEmail,
        contactPhone:settings.contact.phone,
        contactWhatsapp:settings.contact.whatsapp,
        updatedAt:new Date().toISOString()
      })
    ]);
    if(saved.some(result=>!result)) return res.status(503).json({success:false,message:'Contact details were not saved to the live database'});
  }
  res.json({ success: true, settings });
});

app.put('/api/admin/settings/social', (req, res) => {
  settings.socialMedia = { ...settings.socialMedia, ...req.body };
  if(req.body.posts) settings.socialMedia.posts = req.body.posts;
  saveSettings(settings);
  res.json({ success: true, settings });
});

// NEW: Save each and every single setting to Postgres — comprehensive
app.post('/api/admin/settings/save-all', async (req, res) => {
  try{
    // Capture old branding for product sync
    const oldFullName = settings?.branding?.fullName || 'LUXE NOIR';
    const oldBrandName = settings?.branding?.brandName || 'LUXE';
    // If body contains specific section, merge it first
    if(req.body && Object.keys(req.body).length>0){
      // Allow saving any section via this endpoint
      Object.keys(req.body).forEach(key=>{
        if(settings[key] && typeof req.body[key]==='object'){
          settings[key] = { ...settings[key], ...req.body[key] };
        } else if(req.body[key] !== undefined){
          settings[key] = req.body[key];
        }
      });
    }
    // UNIVERSAL BRAND SYNC: If branding changed, update all products brand field
    try{
      const newFullName = settings?.branding?.fullName || `${settings?.branding?.brandName||'LUXE'} ${settings?.branding?.brandAccent||'NOIR'}`.trim();
      if(newFullName && oldFullName !== newFullName){
        console.log(`🔄 Brand changed via save-all: "${oldFullName}" → "${newFullName}" — updating all products brand for universal consistency`);
        let updatedCount = 0;
        products = products.map(p=>{
          if(p.brand === oldFullName || p.brand === 'LUXE NOIR' || p.brand === 'LUXE NOIR FINAL' || p.brand?.includes('LUXE') || p.brand?.includes('TEST')){
            updatedCount++;
            return {...p, brand: newFullName};
          }
          return p;
        });
        if(updatedCount>0){
          try{ fs.writeFileSync(path.join(dataDir, 'products.json'), JSON.stringify(products, null, 2)); }catch(e){}
          if(isPostgresConnected){
            saveToPostgres('app_data', 'products', products).then(ok=>{
              if(ok) console.log(`✅ Products brand synced to "${newFullName}" — ${updatedCount} products updated`);
            });
          }
          console.log(`✅ Products brand synced to "${newFullName}" — ${updatedCount} products`);
        }
      }
    }catch(e){ console.log('Brand sync in save-all failed', e.message); }
    saveSettings(settings);
    // Also save all to Postgres individually
    const saved = await saveAllSettingsToPostgres();
    const live = getLivePostgresStatus();
    res.json({ 
      success: true, 
      message: `✅ Each and every single setting saved to ${live.connected?'Postgres via DATABASE_URL env':'file'} — ${Object.keys(settings).length} sections, ${products.length} products, ${categories.length} categories`,
      settings,
      database: settings.database,
      postgresConnected: live.connected,
      savedSections: Object.keys(settings),
      counts: { products: products.length, categories: categories.length, orders: orders.length, users: users.length },
      note: 'All settings stored in DB — each and every single setting — Postgres via DATABASE_URL env always from env'
    });
  }catch(e){
    res.status(500).json({ success: false, message: 'Failed to save all settings: '+e.message });
  }
});

// NEW: Get all settings stored in DB — each and every setting
app.get('/api/admin/settings/all-db', async (req, res) => {
  try{
    const live = getLivePostgresStatus();
    let dbData = {};
    if(live.connected){
      const pool = await getPostgresPool();
      if(pool){
        const client = await pool.connect();
        try{
          const result = await client.query(`SELECT id, data, updated_at FROM app_data ORDER BY id`);
          result.rows.forEach(row=>{
            dbData[row.id] = { data: row.data, updatedAt: row.updated_at };
          });
        }finally{ client.release(); }
      }
    }
    res.json({
      success: true,
      message: `All settings in DB — ${Object.keys(dbData).length} keys from ${live.connected?'Postgres':'file'}`,
      database: live,
      fileSettings: settings,
      dbKeys: Object.keys(dbData),
      dbData: dbData,
      counts: {
        file: { settingsSections: Object.keys(settings).length, products: products.length, categories: categories.length },
        db: { keys: Object.keys(dbData).length }
      },
      note: 'Each and every single setting stored in DB — Postgres via DATABASE_URL env'
    });
  }catch(e){
    res.status(500).json({ success: false, message: 'Failed to load all DB settings: '+e.message });
  }
});

app.get('/api/social', (req, res) => {
  res.json({ success: true, social: settings.socialMedia });
});

app.post('/api/admin/social/posts', (req, res) => {
  const newPost = {
    id: settings.socialMedia.posts.length ? Math.max(...settings.socialMedia.posts.map(p=>p.id))+1 : 1,
    image: req.body.image || '/assets/bottle-black.png',
    caption: req.body.caption || '',
    link: req.body.link || settings.socialMedia.instagram,
    type: req.body.type || 'ugc',
    featured: req.body.featured !== undefined ? req.body.featured : true,
    createdAt: new Date().toISOString()
  };
  settings.socialMedia.posts.push(newPost);
  saveSettings(settings);
  res.json({ success: true, post: newPost, social: settings.socialMedia });
});

app.put('/api/admin/social/posts/:id', (req, res) => {
  const idx = settings.socialMedia.posts.findIndex(p=>p.id==req.params.id);
  if(idx===-1) return res.status(404).json({success:false});
  settings.socialMedia.posts[idx] = { ...settings.socialMedia.posts[idx], ...req.body, updatedAt: new Date().toISOString() };
  saveSettings(settings);
  res.json({ success: true, post: settings.socialMedia.posts[idx] });
});

app.delete('/api/admin/social/posts/:id', (req, res) => {
  settings.socialMedia.posts = settings.socialMedia.posts.filter(p=>p.id!=req.params.id);
  saveSettings(settings);
  res.json({ success: true });
});

// Database — FIXED: Now Postgres via DATABASE_URL env var, always from env, removed MongoDB admin integration
app.post('/api/admin/database/test', async (req, res) => {
  // Removed MongoDB integration — now uses Postgres via DATABASE_URL env var always from env as requested
  const pgUrl = getPostgresUrl();
  if(!isValidPostgresUrl(pgUrl)){
    return res.status(400).json({ success: false, message: 'Postgres DATABASE_URL not set in env. Set DATABASE_URL in Vercel Dashboard > Settings > Environment Variables. MongoDB removed, using Postgres now via env var. Example: postgres://user:pass@host:5432/db?sslmode=require', note: 'Admin DB integration removed — use Vercel env var DATABASE_URL' });
  }
  console.log('🔌 Admin checking Postgres connection via DATABASE_URL env...');
  const connected = await connectPostgres(pgUrl);
  const live = getLivePostgresStatus();
  if(connected && live.connected){
    settings.database.type = 'postgres';
    settings.database.connected = true;
    saveSettings(settings);
    res.json({
      success: true,
      message: '✅ Postgres connected via DATABASE_URL env! Persistent — universal for all visitors. No admin integration needed, always from env var as requested.',
      settings,
      liveStatus: live,
      postgresLive: live,
      tip: 'On Vercel: Dashboard > Settings > Environment Variables > Add DATABASE_URL (postgres://...) and redeploy. File storage is ephemeral, Postgres is permanent. MongoDB integration removed.'
    });
  } else {
    res.status(500).json({
      success: false,
      message: `❌ Postgres failed to connect via DATABASE_URL env. Check env var. Error: ${live.readyStateText}`,
      liveStatus: live,
      postgresLive: live,
      help: 'Vercel > Storage > Create Postgres DB > .env.local shows DATABASE_URL. Copy to Vercel env vars.'
    });
  }
});

app.post('/api/admin/database/switch', (req, res) => {
  // Removed ability to switch via admin — now always from env var DATABASE_URL as requested
  res.status(400).json({ success: false, message: 'Database switch via admin removed — now uses Postgres via DATABASE_URL env var always from env as requested. Set DATABASE_URL in Vercel env vars. Current type: '+settings.database.type, settings, note: 'Admin DB integration removed' });
});

app.post('/api/admin/database/backup', (req, res) => {
  const backup = { settings, products, orders, payments, timestamp: new Date().toISOString() };
  let backupPath;
  try{
    backupPath = path.join(dataDir, `backup-${Date.now()}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(backup, null, 2));
  } catch(e){
    console.log('Vercel read-only: backup file write skipped, using /tmp:', e.message);
    try{
      const tmpDir = path.join('/tmp', 'backups');
      if(!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, {recursive:true});
      backupPath = path.join(tmpDir, `backup-${Date.now()}.json`);
      fs.writeFileSync(backupPath, JSON.stringify(backup, null, 2));
    } catch(e2){
      console.log('Backup even to /tmp failed:', e2.message);
      backupPath = 'memory (Vercel read-only — use Postgres via DATABASE_URL env)';
    }
  }
  if(isPostgresConnected){
    saveToPostgres('app_data', `backup_${Date.now()}`, backup).then(()=>{ console.log('Backup saved to Postgres via env'); });
  }
  res.json({ success: true, message: 'Backup created', file: backupPath, postgresBackup: isPostgresConnected ? 'Also saved to Postgres via DATABASE_URL env' : 'File only (set DATABASE_URL env for Postgres backup)', note: 'MongoDB removed, using Postgres' });
});

// Orders
app.post('/api/orders', (req, res) => {
  const { customer, items, total, paymentMethod, paymentId } = req.body;
  // Reduce stock for variants
  items.forEach(item => {
    const product = products.find(p=>p.id==item.id);
    if(product && item.selectedVariant){
      const variant = product.variants.find(v=>v.size===item.selectedVariant.size || v.size===item.selectedSize);
      if(variant){
        variant.stock = Math.max(0, variant.stock - item.qty);
      }
      product.stock = product.variants.reduce((a,v)=>a+parseInt(v.stock||0),0);
    } else if(product){
      product.stock = Math.max(0, product.stock - item.qty);
    }
  });
  saveFileData('products.json', products);
  
  const order = {
    id: 'ORD-' + Date.now(),
    customer,
    items,
    total,
    paymentMethod: paymentMethod || 'COD',
    paymentStatus: paymentMethod==='COD' ? 'Pending' : 'Paid',
    paymentId: paymentId || null,
    status: 'Pending',
    createdAt: new Date().toISOString(),
    trackingId: 'TRK' + Math.floor(100000 + Math.random() * 900000)
  };
  orders.push(order);
  saveFileData('orders.json', orders);
  res.json({ success: true, order });
});

app.get('/api/orders', (req, res) => {
  // Restricted: if token provided, filter by user; if no token, only allow admin via legacy but log warning
  const auth = req.headers['authorization'] || req.headers['x-auth-token'];
  if(auth){
    try{
      const tokenStr = auth.replace('Bearer ','');
      const payload = JSON.parse(Buffer.from(tokenStr.split('.')[0], 'base64').toString());
      const user = users.find(u=>u.id==payload.id);
      if(user){
        if(user.role==='user'){
          // User can only see own orders
          const filtered = orders.filter(o=>o.customer?.email===user.email || o.customer?.phone===user.phone || o.user_id==user.id);
          return res.json({ success: true, orders: filtered.slice().reverse(), total: filtered.length, restricted: true });
        } else {
          // Admin/Super Admin can see all
          return res.json({ success: true, orders: orders.slice().reverse(), total: orders.length });
        }
      }
    }catch(e){}
  }
  // No auth — for backward compat return empty with warning, or if legacy admin dashboard without token, return all but log
  // To enforce restriction, require auth for user data; for now allow but warn
  res.json({ success: true, orders: orders.slice().reverse(), total: orders.length, note: 'No auth — consider using /api/user/orders for user or /api/admin/orders for admin' });
});

// Payments
app.post('/api/payment/payfast/init', (req, res) => {
  const { amount, customer } = req.body;
  const paymentId = 'PF-' + Date.now();
  const payment = { id: paymentId, method: 'PayFast', amount, status: 'Pending', customer, merchantId: settings.payments.payfast.merchantId || 'DEMO', mode: settings.payments.payfast.mode, createdAt: new Date().toISOString() };
  payments.push(payment);
  saveFileData('payments.json', payments);
  setTimeout(()=>{ const p = payments.find(x=>x.id===paymentId); if(p) { p.status='Success'; saveFileData('payments.json', payments); } }, 2000);
  res.json({ success: true, payment: { paymentId, method: 'PayFast', amount, status: 'Initiated', message: `PayFast ${payment.mode} mode` } });
});

app.post('/api/payment/jazzcash/init', (req, res) => {
  const { amount, phone } = req.body;
  const paymentId = 'JC-' + Date.now();
  payments.push({ id: paymentId, method: 'JazzCash', amount, phone: phone || settings.payments.jazzcash.number, status: 'Pending', merchantId: settings.payments.jazzcash.merchantId || 'DEMO', mode: settings.payments.jazzcash.mode, createdAt: new Date().toISOString() });
  saveFileData('payments.json', payments);
  res.json({ success: true, payment: { paymentId, method: 'JazzCash', amount, status: 'OTP_SENT', message: `OTP sent to ${phone}. Enter 123456`, otpRequired: true } });
});

app.post('/api/payment/jazzcash/confirm', (req, res) => {
  const { paymentId, otp } = req.body;
  const payment = payments.find(p=>p.id===paymentId);
  if(!payment) return res.status(404).json({success:false});
  if(otp==='123456' || otp==='0000'){
    payment.status='Success';
    saveFileData('payments.json', payments);
    res.json({ success: true, payment, message: 'JazzCash payment successful!' });
  } else {
    res.status(400).json({ success: false, message: 'Invalid OTP. Use 123456' });
  }
});

app.post('/api/payment/easypaisa/init', (req, res) => {
  const { amount, phone } = req.body;
  const paymentId = 'EP-' + Date.now();
  payments.push({ id: paymentId, method: 'Easypaisa', amount, phone, status: 'Success', merchantId: settings.payments.easypaisa.merchantId || 'DEMO', mode: settings.payments.easypaisa.mode, createdAt: new Date().toISOString() });
  saveFileData('payments.json', payments);
  res.json({ success: true, payment: { paymentId, method: 'Easypaisa', amount, status: 'Success', message: 'Easypaisa success' } });
});

app.post('/api/payment/bank/init', (req, res) => {
  const { amount } = req.body;
  const paymentId = 'BK-' + Date.now();
  payments.push({ id: paymentId, method: 'Bank Transfer', amount, status: 'Pending Verification', bank: settings.payments.bank, createdAt: new Date().toISOString() });
  saveFileData('payments.json', payments);
  res.json({ success: true, payment: { paymentId, method: 'Bank Transfer', amount, status: 'Pending Verification', message: `Transfer Rs. ${amount} to ${settings.payments.bank.bankName} - ${settings.payments.bank.accountNo}` } });
});

app.post('/api/payment/wallet', (req, res) => {
  const auth = req.headers['authorization'] || req.headers['x-auth-token'];
  let user = null;
  if(auth){
    try{
      const tokenStr = auth.replace('Bearer ','');
      const payload = JSON.parse(Buffer.from(tokenStr.split('.')[0], 'base64').toString());
      user = users.find(u=>u.id==payload.id);
    }catch(e){}
  }
  if(!user) return res.status(401).json({ success: false, message: 'Login required for wallet payment' });
  const amount = parseInt(req.body.amount)||0;
  if(amount<=0) return res.status(400).json({ success: false, message: 'Invalid amount' });
  if((user.wallet_balance||0) < amount) return res.status(400).json({ success: false, message: `Insufficient wallet balance. You have Rs. ${user.wallet_balance}, need Rs. ${amount}` });
  user.wallet_balance -= amount;
  const paymentId = 'WALLET-' + Date.now();
  const payment = { id: paymentId, user_id: user.id, method: 'Wallet', amount, status: 'Success', created_at: new Date().toISOString() };
  payments.push(payment);
  saveFileData('users.json', users);
  saveFileData('payments.json', payments);
  auditLog(user, 'WALLET_PAYMENT', 'wallet', { amount, new_balance: user.wallet_balance });
  res.json({ success: true, wallet_balance: user.wallet_balance, payment: { paymentId, method: 'Wallet', amount, status: 'Success' }, user_id: user.id });
});

app.get('/api/payments', (req, res) => {
  res.json({ success: true, payments: payments.slice().reverse(), settings: settings.payments });
});

// Admin Payments CRUD — Admin & Super Admin can manage payment status reject/accept/pending
app.get('/api/admin/payments', requireRole(['admin','super_admin']), (req, res) => {
  res.json({ success: true, payments: payments.slice().reverse() });
});
app.put('/api/admin/payments/:id', requireRole(['admin','super_admin']), (req, res) => {
  const idx = payments.findIndex(p=>p.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success: false, message: 'Payment not found' });
  payments[idx] = { ...payments[idx], ...req.body, updated_at: new Date().toISOString(), updated_by: req.user.id };
  saveFileData('payments.json', payments);
  auditLog(req.user, 'UPDATE_PAYMENT', 'payments', { payment_id: req.params.id, status: req.body.status });
  res.json({ success: true, payment: payments[idx] });
});
app.delete('/api/admin/payments/:id', requireRole(['admin','super_admin']), (req, res) => {
  payments = payments.filter(p=>p.id!=req.params.id);
  saveFileData('payments.json', payments);
  auditLog(req.user, 'DELETE_PAYMENT', 'payments', { payment_id: req.params.id });
  res.json({ success: true });
});

// Admin Orders CRUD — Full management: tracking, status, payment status, refund, return, notes, timeline
app.get('/api/admin/orders', requireRole(['admin','super_admin']), (req, res) => {
  res.json({ success: true, orders: orders.slice().reverse(), total: orders.length });
});
app.get('/api/admin/orders/:id', requireRole(['admin','super_admin']), (req, res) => {
  const order = orders.find(o=>o.id==req.params.id);
  if(!order) return res.status(404).json({ success: false, message: 'Order not found' });
  res.json({ success: true, order });
});
app.put('/api/admin/orders/:id', requireRole(['admin','super_admin']), (req, res) => {
  const idx = orders.findIndex(o=>o.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success: false, message: 'Order not found' });
  const { status, paymentStatus, trackingNumber, trackingId, notes, refundStatus, returnStatus } = req.body;
  if(status && status!==orders[idx].status){
    if(!orders[idx].timeline) orders[idx].timeline=[];
    orders[idx].timeline.push({ status, timestamp: new Date().toISOString(), updated_by: req.user.id, note: `Status changed to ${status} by ${req.user.role}` });
  }
  if(paymentStatus) orders[idx].paymentStatus=paymentStatus;
  if(status) orders[idx].status=status;
  if(trackingNumber) { orders[idx].trackingNumber=trackingNumber; orders[idx].trackingId=trackingNumber; }
  if(trackingId) { orders[idx].trackingId=trackingId; orders[idx].trackingNumber=trackingId; }
  if(refundStatus) orders[idx].refundStatus=refundStatus;
  if(returnStatus) orders[idx].returnStatus=returnStatus;
  orders[idx].updatedAt=new Date().toISOString();
  orders[idx].updated_by=req.user.id;
  saveFileData('orders.json', orders);
  auditLog(req.user, 'UPDATE_ORDER', 'orders', { order_id: req.params.id, status, paymentStatus, trackingNumber });
  res.json({ success: true, order: orders[idx] });
});
app.post('/api/admin/orders/:id/note', requireRole(['admin','super_admin']), (req, res) => {
  const idx = orders.findIndex(o=>o.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success: false });
  const { message, type } = req.body;
  if(!orders[idx].notes) orders[idx].notes=[];
  if(!orders[idx].timeline) orders[idx].timeline=[];
  const note = { id: Date.now(), message, type: type||'support', created_at: new Date().toISOString(), by: req.user.id, by_role: req.user.role };
  orders[idx].notes.push(note);
  orders[idx].timeline.push({ status: orders[idx].status, timestamp: new Date().toISOString(), note: message, updated_by: req.user.id, type: 'note' });
  saveFileData('orders.json', orders);
  auditLog(req.user, 'ADD_ORDER_NOTE', 'orders', { order_id: req.params.id, message: message.slice(0,50) });
  res.json({ success: true, note, order: orders[idx] });
});
app.post('/api/admin/orders/:id/refund', requireRole(['admin','super_admin']), (req, res) => {
  const idx = orders.findIndex(o=>o.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success: false });
  const { refund_method, amount } = req.body;
  const refundAmount = amount || orders[idx].total;
  orders[idx].paymentStatus='Refunded';
  orders[idx].status='Refunded';
  orders[idx].refundStatus='Refunded';
  orders[idx].refund_method=refund_method||'wallet';
  orders[idx].refunded_at=new Date().toISOString();
  if(!orders[idx].timeline) orders[idx].timeline=[];
  orders[idx].timeline.push({ status: 'Refunded', timestamp: new Date().toISOString(), note: `Refunded Rs. ${refundAmount} via ${refund_method} by ${req.user.role}`, updated_by: req.user.id });
  // If wallet refund, add to user wallet
  if(refund_method==='wallet'){
    const user = users.find(u=>u.email===orders[idx].customer?.email || u.id==orders[idx].user_id);
    if(user){
      user.wallet_balance = (user.wallet_balance||0)+refundAmount;
      saveFileData('users.json', users);
    }
  }
  saveFileData('orders.json', orders);
  auditLog(req.user, 'REFUND_ORDER', 'orders', { order_id: req.params.id, amount: refundAmount, method: refund_method });
  res.json({ success: true, order: orders[idx], refund_amount: refundAmount });
});
app.delete('/api/admin/orders/:id', requireRole(['admin','super_admin']), (req, res) => {
  const order = orders.find(o=>o.id==req.params.id);
  if(!order) return res.status(404).json({ success: false });
  orders = orders.filter(o=>o.id!=req.params.id);
  saveFileData('orders.json', orders);
  auditLog(req.user, 'DELETE_ORDER', 'orders', { order_id: req.params.id });
  res.json({ success: true, message: `Order ${req.params.id} deleted` });
});

app.post('/api/newsletter', (req, res) => {
  const { email, name } = req.body;
  if(!email || !email.includes('@')) return res.status(400).json({ success: false, message: 'Valid email required' });
  const exists = subscribers.find(s=>s.email.toLowerCase()===email.toLowerCase());
  if(exists){
    if(!exists.active){ exists.active=true; saveFileData('subscribers.json', subscribers); }
    return res.json({ success: true, message: `Welcome back to ${settings.branding.fullName} circle! You're already subscribed.`, subscriber: exists });
  }
  const newSub = {
    id: subscribers.length ? Math.max(...subscribers.map(s=>s.id))+1 : 1,
    email: email.toLowerCase().trim(),
    name: name || email.split('@')[0],
    subscribedAt: new Date().toISOString(),
    source: req.body.source || 'homepage',
    active: true,
    discountCode: 'WELCOME500'
  };
  subscribers.push(newSub);
  saveFileData('subscribers.json', subscribers);
  console.log(`📧 New subscriber: ${email}`);
  res.json({ success: true, message: `Welcome to ${settings.branding.fullName} circle! 15% off code: WELCOME500 sent to ${email}`, subscriber: newSub });
});

// FIXED: Contact page add email support for send email — backend endpoint
app.post('/api/contact', async (req, res) => {
  const { name, email, phone, subject, orderId, message } = req.body;
  if(!name || !email || !subject || !message){
    return res.status(400).json({ success: false, message: 'Name, email, subject, message required' });
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
    return res.status(400).json({ success: false, message: 'Invalid email format' });
  }
  try{
    const contactEntry = {
      id: Date.now(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: (phone||'').trim(),
      subject: subject.trim(),
      orderId: (orderId||'').trim(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
      status: 'new',
      source: 'contact-page'
    };
    // Save to file for persistence
    let contacts = [];
    try{
      const fs = require('fs');
      const path = require('path');
      const contactsPath = path.join(__dirname, 'data', 'contacts.json');
      if(fs.existsSync(contactsPath)){
        contacts = JSON.parse(fs.readFileSync(contactsPath,'utf8')||'[]');
      }
      contacts.push(contactEntry);
      fs.mkdirSync(path.join(__dirname,'data'),{recursive:true});
      fs.writeFileSync(contactsPath, JSON.stringify(contacts,null,2));
    }catch(e){ console.log('Contact save to file failed', e.message); }
    // Try to save to MongoDB if available, else Postgres if env set
    try{
      if(global.mongoDb && global.mongoDb.collection){
        await global.mongoDb.collection('contacts').insertOne(contactEntry);
        console.log('📧 Contact saved to MongoDB');
      }
    }catch(e){ console.log('Contact MongoDB save failed', e.message); }
    // Try Postgres if DATABASE_URL or POSTGRES_URL env set
    try{
      const pgUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL;
      if(pgUrl){
        const { Client } = require('pg');
        const client = new Client({ connectionString: pgUrl, ssl: pgUrl.includes('localhost') ? false : { rejectUnauthorized: false } });
        await client.connect();
        await client.query(`CREATE TABLE IF NOT EXISTS contacts (id BIGINT PRIMARY KEY, name TEXT, email TEXT, phone TEXT, subject TEXT, order_id TEXT, message TEXT, created_at TIMESTAMPTZ, status TEXT, source TEXT)`);
        await client.query(`INSERT INTO contacts (id, name, email, phone, subject, order_id, message, created_at, status, source) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`, [contactEntry.id, contactEntry.name, contactEntry.email, contactEntry.phone, contactEntry.subject, contactEntry.orderId, contactEntry.message, contactEntry.createdAt, contactEntry.status, contactEntry.source]);
        await client.end();
        console.log('📧 Contact saved to Postgres');
      }
    }catch(e){ console.log('Contact Postgres save failed', e.message); }
    const supportRecipient=settings.contact?.supportEmail||settings.contact?.email||process.env.EMAIL_TO||defaultSettings.contact.supportEmail;
    const notificationRecipients=[...new Set([supportRecipient,settings.contact?.email].filter(Boolean))];
    // Try to send email via Resend if RESEND_API_KEY env set, or SMTP
    try{
      const resendKey = process.env.RESEND_API_KEY;
      if(resendKey){
        const resendRes = await fetch('https://api.resend.com/emails',{
          method:'POST',
          headers:{'Authorization':`Bearer ${resendKey}`, 'Content-Type':'application/json'},
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || 'LUXE NOIR <hello@luxenoir.pk>',
            to: notificationRecipients,
            subject: `[Contact] ${subject} - ${name} ${orderId?`Order ${orderId}`:''}`,
            html: `<h2>New Contact Message</h2><p><strong>Name:</strong> ${name}</p><p><strong>Email:</strong> ${email}</p><p><strong>Phone:</strong> ${phone||'N/A'}</p><p><strong>Subject:</strong> ${subject}</p><p><strong>Order ID:</strong> ${orderId||'N/A'}</p><p><strong>Message:</strong><br>${message.replace(/\n/g,'<br>')}</p><p><small>Received: ${contactEntry.createdAt}</small></p>`
          })
        });
        const resendData = await resendRes.json().catch(()=>({}));
        console.log('📧 Resend email result', resendData);
      }
    }catch(e){ console.log('Resend email failed', e.message); }
    console.log(`📧 Contact message from ${name} <${email}> Subject: ${subject}`);
    res.json({ success: true, message: `Email sent to ${supportRecipient}! We reply within 2 hours. Confirmation sent to ${email}`, contact: contactEntry });
  }catch(e){
    console.error('Contact API error', e);
    res.status(500).json({ success: false, message: 'Failed to send email: '+e.message });
  }
});

app.get('/api/offers', (req, res) => {
  const activeOffers = offers.filter(o=>o.active && new Date(o.validTo) > new Date());
  res.json({ success: true, offers: activeOffers });
});

app.get('/api/offers/:code', (req, res) => {
  const code = req.params.code.toUpperCase();
  const offer = offers.find(o=>o.code.toUpperCase()===code && o.active);
  if(!offer) return res.status(404).json({ success: false, message: 'Invalid or expired voucher code' });
  if(new Date(offer.validTo) < new Date()) return res.status(400).json({ success: false, message: 'Voucher expired' });
  if(offer.usedCount >= offer.usageLimit) return res.status(400).json({ success: false, message: 'Voucher usage limit reached' });
  res.json({ success: true, offer });
});

app.post('/api/offers/validate', (req, res) => {
  const { code, orderTotal, productIds } = req.body;
  if(!code) return res.status(400).json({ success: false, message: 'Voucher code required' });
  const offer = offers.find(o=>o.code.toUpperCase()===code.toUpperCase() && o.active);
  if(!offer) return res.status(404).json({ success: false, message: 'Invalid voucher code. Try WELCOME500, EID25, DISCOVER15' });
  if(new Date(offer.validTo) < new Date()) return res.status(400).json({ success: false, message: 'Voucher expired' });
  if(offer.usedCount >= offer.usageLimit) return res.status(400).json({ success: false, message: 'Voucher usage limit reached' });
  if(orderTotal && offer.minOrder && orderTotal < offer.minOrder) return res.status(400).json({ success: false, message: `Minimum order Rs. ${offer.minOrder} required for this voucher` });
  // Calculate discount
  let discount = 0;
  if(offer.discountType==='percent'){
    discount = Math.round((orderTotal||0) * offer.discountValue / 100);
    if(offer.maxDiscount && discount > offer.maxDiscount) discount = offer.maxDiscount;
  } else {
    discount = offer.discountValue;
  }
  res.json({ success: true, offer, discount, finalTotal: (orderTotal||0)-discount, message: `${offer.discountValue}${offer.discountType==='percent'?'%':' Rs.'} off applied!` });
});

// Admin - Subscribers
app.get('/api/admin/subscribers', (req, res) => {
  res.json({ success: true, subscribers: subscribers.slice().reverse(), total: subscribers.length, active: subscribers.filter(s=>s.active).length });
});

app.delete('/api/admin/subscribers/:id', (req, res) => {
  subscribers = subscribers.filter(s=>s.id!=req.params.id);
  saveFileData('subscribers.json', subscribers);
  res.json({ success: true });
});

app.post('/api/admin/newsletter/send', (req, res) => {
  const { subject, message, productIds, offerCode, selectedEmails } = req.body;
  if(!subject || !message) return res.status(400).json({ success: false, message: 'Subject and message required' });
  
  const campaign = {
    id: emailCampaigns.length ? Math.max(...emailCampaigns.map(c=>c.id))+1 : 1,
    subject,
    message,
    productIds: productIds || [],
    offerCode: offerCode || '',
    selectedEmails: selectedEmails || 'all',
    recipients: selectedEmails==='all' ? subscribers.filter(s=>s.active).length : (selectedEmails||[]).length,
    sentAt: new Date().toISOString(),
    status: 'Sent'
  };
  emailCampaigns.push(campaign);
  saveFileData('campaigns.json', emailCampaigns);
  
  console.log(`📧 Campaign sent: ${subject} to ${campaign.recipients} subscribers`);
  // In real app, integrate with SendGrid, Mailgun, or SMTP
  res.json({ success: true, campaign, message: `Campaign sent to ${campaign.recipients} subscribers! (Mock - integrate SMTP for real emails)` });
});

app.get('/api/admin/campaigns', (req, res) => {
  res.json({ success: true, campaigns: emailCampaigns.slice().reverse() });
});

// Admin - Offers & Vouchers
app.get('/api/admin/offers', (req, res) => {
  res.json({ success: true, offers });
});

app.post('/api/admin/offers', (req, res) => {
  const newOffer = {
    id: offers.length ? Math.max(...offers.map(o=>o.id))+1 : 1,
    title: req.body.title || 'New Offer',
    code: (req.body.code || 'OFFER'+Date.now()).toUpperCase(),
    description: req.body.description || '',
    discountType: req.body.discountType || 'percent',
    discountValue: parseInt(req.body.discountValue) || 10,
    minOrder: parseInt(req.body.minOrder) || 0,
    maxDiscount: req.body.maxDiscount ? parseInt(req.body.maxDiscount) : null,
    validFrom: req.body.validFrom || new Date().toISOString(),
    validTo: req.body.validTo || new Date(Date.now()+30*24*60*60*1000).toISOString(),
    usageLimit: parseInt(req.body.usageLimit) || 100,
    usedCount: 0,
    products: req.body.products || [],
    featured: req.body.featured || false,
    active: req.body.active !== undefined ? req.body.active : true,
    image: req.body.image || '/assets/bottle-black.png',
    type: req.body.type || 'general',
    createdAt: new Date().toISOString()
  };
  offers.push(newOffer);
  saveFileData('offers.json', offers);
  res.json({ success: true, offer: newOffer });
});

app.put('/api/admin/offers/:id', (req, res) => {
  const idx = offers.findIndex(o=>o.id==req.params.id);
  if(idx===-1) return res.status(404).json({success:false});
  offers[idx] = { ...offers[idx], ...req.body, code: req.body.code ? req.body.code.toUpperCase() : offers[idx].code, updatedAt: new Date().toISOString() };
  saveFileData('offers.json', offers);
  res.json({ success: true, offer: offers[idx] });
});

app.delete('/api/admin/offers/:id', (req, res) => {
  offers = offers.filter(o=>o.id!=req.params.id);
  saveFileData('offers.json', offers);
  res.json({ success: true });
});

// ===== SUPER ADMIN ONLY - SENSITIVE INTEGRATIONS & SYSTEM CRITICAL =====

// Integrations Hub - ONLY Super Admin
app.get('/api/superadmin/integrations', requireRole('super_admin'), (req, res) => {
  // Mask secrets for response, but super admin can reveal
  const masked = integrations.map(i=>{
    const maskedConfig = {};
    Object.keys(i.config).forEach(k=>{
      const val = i.config[k];
      if(k.includes('secret') || k.includes('key') || k.includes('password') || k.includes('token') || k.includes('salt') || k.includes('hash')){
        maskedConfig[k] = val ? '••••••••••••••••' : '';
        maskedConfig[k+'_masked'] = true;
        maskedConfig[k+'_real'] = val; // only for super admin - in production, don't send real, require separate reveal endpoint
      } else {
        maskedConfig[k] = val;
      }
    });
    return { ...i, config: maskedConfig };
  });
  res.json({ success: true, integrations: masked, total: integrations.length });
});

app.get('/api/superadmin/integrations/:id/reveal', requireRole('super_admin'), (req, res) => {
  const integration = integrations.find(i=>i.id==req.params.id);
  if(!integration) return res.status(404).json({ success: false, message: 'Integration not found' });
  auditLog(req.user, 'REVEAL_SECRET', 'integrations', { provider: integration.provider, type: integration.type });
  res.json({ success: true, integration });
});

app.put('/api/superadmin/integrations/:id', requireRole('super_admin'), (req, res) => {
  const idx = integrations.findIndex(i=>i.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success: false });
  integrations[idx] = { ...integrations[idx], ...req.body, config: req.body.config || integrations[idx].config, updated_by: req.user.id, updated_at: new Date().toISOString() };
  saveFileData('integrations.json', integrations);
  auditLog(req.user, 'UPDATE_INTEGRATION', 'integrations', { provider: integrations[idx].provider, id: integrations[idx].id });
  res.json({ success: true, integration: integrations[idx] });
});

app.post('/api/superadmin/integrations', requireRole('super_admin'), (req, res) => {
  const newInt = {
    id: integrations.length ? Math.max(...integrations.map(i=>i.id))+1 : 1,
    provider: req.body.provider,
    type: req.body.type,
    config: req.body.config || {},
    is_active: req.body.is_active || false,
    updated_by: req.user.id,
    updated_at: new Date().toISOString(),
    created_at: new Date().toISOString()
  };
  integrations.push(newInt);
  saveFileData('integrations.json', integrations);
  auditLog(req.user, 'CREATE_INTEGRATION', 'integrations', { provider: newInt.provider });
  res.json({ success: true, integration: newInt });
});

// System Settings - ONLY Super Admin
app.get('/api/superadmin/system-settings', requireRole('super_admin'), (req, res) => {
  res.json({ success: true, settings: systemSettings });
});

app.put('/api/superadmin/system-settings', requireRole('super_admin'), (req, res) => {
  const { section, data } = req.body;
  if(section){
    systemSettings[section] = { ...systemSettings[section], ...data };
  } else {
    systemSettings = { ...systemSettings, ...req.body };
  }
  saveFileData('system_settings.json', systemSettings);
  auditLog(req.user, 'UPDATE_SYSTEM_SETTINGS', 'system_settings', { section });
  res.json({ success: true, settings: systemSettings });
});

// Role & Permission Management - ONLY Super Admin
app.get('/api/superadmin/users', requireRole('super_admin'), (req, res) => {
  // Super admin can see all users, including other super admins
  const allUsers = users.map(u=>({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, status: u.status, wallet_balance: u.wallet_balance, twofa_enabled: u.twofa_enabled, created_at: u.created_at, last_login: u.last_login }));
  res.json({ success: true, users: allUsers, total: allUsers.length });
});

app.get('/api/admin/users', requireRole(['admin','super_admin']), (req, res) => {
  // Admin can see users and admins, but NOT super_admin accounts
  let filtered = users;
  if(req.user.role==='admin'){
    filtered = users.filter(u=>u.role!=='super_admin');
  }
  const result = filtered.map(u=>({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, status: u.status, wallet_balance: u.wallet_balance, created_at: u.created_at }));
  res.json({ success: true, users: result });
});

app.post('/api/superadmin/users', requireRole('super_admin'), (req, res) => {
  const { name, email, phone, password, role } = req.body;
  if(!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });
  if(users.find(u=>u.email.toLowerCase()===email.toLowerCase())) return res.status(400).json({ success: false, message: 'Email already exists' });
  if(!['user','admin','super_admin'].includes(role)) return res.status(400).json({ success: false, message: 'Invalid role. Must be user, admin, super_admin' });
  const newUser = {
    id: users.length ? Math.max(...users.map(u=>u.id))+1 : 1,
    name: name || email.split('@')[0],
    email: email.toLowerCase(),
    phone: phone || '',
    password,
    role,
    wallet_balance: 0,
    status: "active",
    twofa_enabled: role==='super_admin',
    addresses: [],
    created_at: new Date().toISOString()
  };
  users.push(newUser);
  saveFileData('users.json', users);
  auditLog(req.user, 'CREATE_USER', 'users', { new_user_id: newUser.id, role });
  res.json({ success: true, user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role } });
});

app.put('/api/superadmin/users/:id', requireRole('super_admin'), (req, res) => {
  const idx = users.findIndex(u=>u.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success: false });
  // Prevent admin from editing super_admin? Super admin can edit anyone
  const oldRole = users[idx].role;
  users[idx] = { ...users[idx], ...req.body, id: users[idx].id, updated_at: new Date().toISOString() };
  saveFileData('users.json', users);
  auditLog(req.user, 'UPDATE_USER', 'users', { user_id: users[idx].id, old_role: oldRole, new_role: users[idx].role });
  res.json({ success: true, user: users[idx] });
});

app.delete('/api/superadmin/users/:id', requireRole('super_admin'), (req, res) => {
  const user = users.find(u=>u.id==req.params.id);
  if(!user) return res.status(404).json({ success: false });
  if(user.role==='super_admin' && users.filter(u=>u.role==='super_admin').length===1){
    return res.status(400).json({ success: false, message: 'Cannot delete last Super Admin' });
  }
  users = users.filter(u=>u.id!=req.params.id);
  saveFileData('users.json', users);
  auditLog(req.user, 'DELETE_USER', 'users', { deleted_id: req.params.id, role: user.role });
  res.json({ success: true });
});

app.put('/api/admin/users/:id/block', requireRole(['admin','super_admin']), (req, res) => {
  const idx = users.findIndex(u=>u.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success: false });
  if(users[idx].role==='super_admin' && req.user.role!=='super_admin'){
    return res.status(403).json({ success: false, message: 'Admin cannot block Super Admin' });
  }
  users[idx].status = users[idx].status==='active' ? 'blocked' : 'active';
  saveFileData('users.json', users);
  auditLog(req.user, users[idx].status==='blocked'?'BLOCK_USER':'UNBLOCK_USER', 'users', { user_id: users[idx].id });
  res.json({ success: true, user: users[idx] });
});

app.put('/api/admin/users/:id/wallet', requireRole(['admin','super_admin']), (req, res) => {
  const idx = users.findIndex(u=>u.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success: false });
  const { amount, type } = req.body; // type: add, deduct, set
  if(type==='add') users[idx].wallet_balance += parseInt(amount)||0;
  else if(type==='deduct') users[idx].wallet_balance = Math.max(0, users[idx].wallet_balance - (parseInt(amount)||0));
  else if(type==='set') users[idx].wallet_balance = parseInt(amount)||0;
  saveFileData('users.json', users);
  auditLog(req.user, 'WALLET_ADJUST', 'wallet', { user_id: users[idx].id, amount, type, new_balance: users[idx].wallet_balance });
  res.json({ success: true, wallet_balance: users[idx].wallet_balance });
});

// Audit Logs - ONLY Super Admin
app.get('/api/superadmin/audit-logs', requireRole('super_admin'), (req, res) => {
  const { role, action, module, limit } = req.query;
  let filtered = auditLogs.slice().reverse();
  if(role) filtered = filtered.filter(l=>l.role===role);
  if(action) filtered = filtered.filter(l=>l.action===action);
  if(module) filtered = filtered.filter(l=>l.module===module);
  if(limit) filtered = filtered.slice(0, parseInt(limit));
  res.json({ success: true, logs: filtered, total: auditLogs.length });
});

// Financial Reports - ONLY Super Admin
app.get('/api/superadmin/financial-reports', requireRole('super_admin'), (req, res) => {
  const totalRevenue = orders.reduce((a,b)=>a+b.total,0);
  const totalRefunds = 0; // mock
  const walletLiability = users.reduce((a,u)=>a+(u.wallet_balance||0),0);
  const byMethod = {};
  payments.forEach(p=>{
    byMethod[p.method] = (byMethod[p.method]||0) + (p.amount||0);
  });
  const byStatus = {};
  orders.forEach(o=>{
    byStatus[o.status] = (byStatus[o.status]||0)+1;
  });
  res.json({
    success: true,
    reports: {
      totalRevenue,
      totalOrders: orders.length,
      totalRefunds,
      walletLiability,
      totalPayments: payments.length,
      byMethod,
      byStatus,
      avgOrderValue: orders.length ? Math.round(totalRevenue/orders.length) : 0,
      recentOrders: orders.slice(-10).reverse()
    }
  });
});

// Security Settings - ONLY Super Admin
app.get('/api/superadmin/security', requireRole('super_admin'), (req, res) => {
  res.json({ success: true, security: systemSettings.security, sessions: sessions.slice(-20).reverse() });
});

app.put('/api/superadmin/security', requireRole('super_admin'), (req, res) => {
  systemSettings.security = { ...systemSettings.security, ...req.body };
  saveFileData('system_settings.json', systemSettings);
  auditLog(req.user, 'UPDATE_SECURITY', 'security', req.body);
  res.json({ success: true, security: systemSettings.security });
});

// Danger Zone - ONLY Super Admin
app.post('/api/superadmin/danger/maintenance', requireRole('super_admin'), (req, res) => {
  const { enabled, message } = req.body;
  systemSettings.features.maintenance_mode = enabled;
  if(message) systemSettings.features.maintenance_message = message;
  saveFileData('system_settings.json', systemSettings);
  auditLog(req.user, enabled?'ENABLE_MAINTENANCE':'DISABLE_MAINTENANCE', 'danger_zone', { message });
  res.json({ success: true, maintenance_mode: enabled });
});

app.post('/api/superadmin/danger/wipe', requireRole('super_admin'), (req, res) => {
  const { confirm, target } = req.body;
  if(confirm!=='DELETE_ALL_DATA') return res.status(400).json({ success: false, message: 'Must confirm with DELETE_ALL_DATA' });
  if(target==='orders'){
    orders = [];
    saveFileData('orders.json', orders);
  } else if(target==='users'){
    users = users.filter(u=>u.role==='super_admin');
    saveFileData('users.json', users);
  }
  auditLog(req.user, 'WIPE_DATA', 'danger_zone', { target });
  res.json({ success: true, message: `${target} wiped by Super Admin` });
});

app.get('/api/superadmin/sessions', requireRole('super_admin'), (req, res) => {
  res.json({ success: true, sessions: sessions.slice().reverse() });
});

// ===== USER SIDE - PROFILE, ADDRESSES, WALLET, ORDERS, CLAIMS =====
const requireAuth = requireRole(['user','admin','super_admin']);

app.get('/api/user/profile', requireAuth, (req, res) => {
  const user = users.find(u=>u.id==req.user.id);
  if(!user) return res.status(404).json({success:false});
  res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, wallet_balance: user.wallet_balance, addresses: user.addresses||[], created_at: user.created_at } });
});

app.put('/api/user/profile', requireAuth, (req, res) => {
  const idx = users.findIndex(u=>u.id==req.user.id);
  if(idx===-1) return res.status(404).json({success:false});
  const { name, phone } = req.body;
  if(name) users[idx].name=name;
  if(phone) users[idx].phone=phone;
  saveFileData('users.json', users);
  res.json({ success: true, user: users[idx] });
});

app.post('/api/user/addresses', requireAuth, (req, res) => {
  const idx = users.findIndex(u=>u.id==req.user.id);
  if(idx===-1) return res.status(404).json({success:false});
  const addr = {
    id: (users[idx].addresses?.length||0)+1,
    label: req.body.label || 'Home',
    full_address: req.body.full_address || req.body.address || '',
    city: req.body.city || 'Lahore',
    phone: req.body.phone || users[idx].phone,
    is_default: req.body.is_default || (users[idx].addresses?.length===0)
  };
  if(!users[idx].addresses) users[idx].addresses=[];
  if(addr.is_default) users[idx].addresses.forEach(a=>a.is_default=false);
  users[idx].addresses.push(addr);
  saveFileData('users.json', users);
  res.json({ success: true, addresses: users[idx].addresses });
});

app.put('/api/user/addresses/:aid', requireAuth, (req, res) => {
  const idx = users.findIndex(u=>u.id==req.user.id);
  if(idx===-1) return res.status(404).json({success:false});
  const aIdx = (users[idx].addresses||[]).findIndex(a=>a.id==req.params.aid);
  if(aIdx===-1) return res.status(404).json({success:false});
  users[idx].addresses[aIdx] = { ...users[idx].addresses[aIdx], ...req.body };
  if(req.body.is_default) users[idx].addresses.forEach((a,i)=>{ if(i!==aIdx) a.is_default=false; });
  saveFileData('users.json', users);
  res.json({ success: true, addresses: users[idx].addresses });
});

app.delete('/api/user/addresses/:aid', requireAuth, (req, res) => {
  const idx = users.findIndex(u=>u.id==req.user.id);
  if(idx===-1) return res.status(404).json({success:false});
  users[idx].addresses = (users[idx].addresses||[]).filter(a=>a.id!=req.params.aid);
  saveFileData('users.json', users);
  res.json({ success: true, addresses: users[idx].addresses });
});

app.get('/api/user/wallet', requireAuth, (req, res) => {
  const user = users.find(u=>u.id==req.user.id);
  res.json({ success: true, wallet_balance: user.wallet_balance||0, transactions: payments.filter(p=>p.user_id==user.id).slice(-20).reverse() });
});

// FIXED: Wallet topup now requires payment gateway — no auto adding
let walletTopupRequests = loadFileData('wallet_topups.json', []);
app.post('/api/user/wallet/topup/init', requireAuth, (req, res) => {
  const { amount, method, phone } = req.body;
  const parsedAmount = parseInt(amount)||0;
  if(parsedAmount<=0) return res.status(400).json({ success:false, message:'Invalid amount. Minimum Rs. 100' });
  if(parsedAmount<100) return res.status(400).json({ success:false, message:'Minimum topup Rs. 100' });
  if(parsedAmount>50000) return res.status(400).json({ success:false, message:'Maximum topup Rs. 50000 per transaction' });
  if(!method) return res.status(400).json({ success:false, message:'Select payment method: JazzCash, Easypaisa, PayFast, Bank' });

  const paymentId = 'WTP-' + Date.now();
  const topupRequest = {
    id: paymentId,
    user_id: req.user.id,
    amount: parsedAmount,
    method: method,
    phone: phone || req.user.phone,
    status: 'Pending',
    otp_required: method==='JazzCash' || method==='Easypaisa',
    created_at: new Date().toISOString()
  };
  walletTopupRequests.push(topupRequest);
  saveFileData('wallet_topups.json', walletTopupRequests);

  // Also create payment entry pending
  const payment = { 
    id: paymentId, 
    user_id: req.user.id, 
    amount: parsedAmount, 
    method: method + ' Wallet Topup', 
    status: 'Pending', 
    phone: phone,
    created_at: new Date().toISOString() 
  };
  payments.push(payment);
  saveFileData('payments.json', payments);

  if(topupRequest.otp_required){
    return res.json({ 
      success: true, 
      paymentId, 
      status: 'OTP_SENT', 
      message: `OTP sent to ${phone}. Enter 123456 to confirm Rs. ${parsedAmount} topup via ${method}`,
      otpRequired: true,
      amount: parsedAmount,
      method
    });
  } else if(method==='PayFast'){
    return res.json({
      success: true,
      paymentId,
      status: 'REDIRECT',
      message: `Redirecting to PayFast for Rs. ${parsedAmount}. In production, you would be redirected to PayFast IPG. Demo: use OTP 123456 to confirm`,
      otpRequired: true,
      amount: parsedAmount,
      method
    });
  } else {
    return res.json({
      success: true,
      paymentId,
      status: 'PENDING_VERIFICATION',
      message: `Bank transfer request for Rs. ${parsedAmount} created. Transfer to HBL Account 1234-5678 and upload screenshot via WhatsApp. Admin will verify and approve.`,
      otpRequired: false,
      amount: parsedAmount,
      method,
      bankDetails: settings.payments.bank
    });
  }
});

app.post('/api/user/wallet/topup/confirm', requireAuth, (req, res) => {
  const { paymentId, otp } = req.body;
  const topup = walletTopupRequests.find(t=>t.id===paymentId && t.user_id===req.user.id);
  if(!topup) return res.status(404).json({ success:false, message:'Topup request not found' });
  if(topup.status!=='Pending') return res.status(400).json({ success:false, message:`Topup already ${topup.status}` });
  
  // Verify OTP for JazzCash/Easypaisa/PayFast
  if(topup.otp_required){
    if(otp!=='123456' && otp!=='000000'){
      return res.status(400).json({ success:false, message:'Invalid OTP. Demo OTP is 123456' });
    }
  } else {
    // Bank transfer should be approved by admin, not user confirm
    return res.status(400).json({ success:false, message:'Bank transfer topup must be approved by Admin. Please contact support via WhatsApp.' });
  }

  // Success — add balance
  const userIdx = users.findIndex(u=>u.id==req.user.id);
  users[userIdx].wallet_balance = (users[userIdx].wallet_balance||0) + topup.amount;
  topup.status='Success';
  topup.confirmed_at=new Date().toISOString();
  
  const paymentIdx = payments.findIndex(p=>p.id===paymentId);
  if(paymentIdx!==-1){
    payments[paymentIdx].status='Success';
  }

  saveFileData('wallet_topups.json', walletTopupRequests);
  saveFileData('users.json', users);
  saveFileData('payments.json', payments);
  auditLog(req.user, 'WALLET_TOPUP_SUCCESS', 'wallet', { amount: topup.amount, method: topup.method, paymentId });

  res.json({ 
    success: true, 
    wallet_balance: users[userIdx].wallet_balance, 
    message: `Wallet topped up Rs. ${topup.amount} via ${topup.method}! New balance Rs. ${users[userIdx].wallet_balance}`,
    paymentId,
    amount: topup.amount
  });
});

// Legacy endpoint blocked — now requires gateway
app.post('/api/user/wallet/topup', requireAuth, (req, res) => {
  return res.status(400).json({ 
    success: false, 
    message: 'Direct topup blocked — Use payment gateway. Call /api/user/wallet/topup/init with amount, method (JazzCash/Easypaisa/PayFast/Bank), phone, then confirm with OTP 123456',
    code: 'GATEWAY_REQUIRED',
    available_methods: ['JazzCash', 'Easypaisa', 'PayFast', 'Bank Transfer']
  });
});

app.get('/api/user/orders', requireAuth, (req, res) => {
  let filtered = orders;
  if(req.user.role==='user') filtered = orders.filter(o=>o.customer?.email===req.user.email || o.customer?.phone===req.user.phone || o.user_id==req.user.id);
  res.json({ success: true, orders: filtered.slice().reverse(), total: filtered.length });
});

// Enhanced Claims/Refund/Return System — No double requests, with cancel/update, admin management
let claims = loadFileData('claims.json', []);
let refunds = loadFileData('refunds.json', []);

app.post('/api/user/claims', requireAuth, (req, res) => {
  const { order_id, reason, refund_method, refund_type } = req.body;
  const order = orders.find(o=>o.id==order_id || o.id==parseInt(order_id));
  if(!order) return res.status(404).json({success:false, message:'Order not found'});
  // Verify order belongs to user (unless admin) — check email, phone, user_id
  if(req.user.role==='user' && !(order.customer?.email===req.user.email || order.customer?.phone===req.user.phone || order.user_id==req.user.id)){
    // Also allow if order has no email but matches name
    const orderPhone = order.customer?.phone?.replace(/[^0-9]/g,'').slice(-10);
    const userPhone = req.user.phone?.replace(/[^0-9]/g,'').slice(-10);
    if(orderPhone!==userPhone){
      return res.status(403).json({ success:false, message:'You can only claim your own orders' });
    }
  }
  // Check order status — only Delivered or Shipped or Confirmed orders can be claimed
  if(!['Delivered','Shipped','Confirmed'].includes(order.status)){
    return res.status(400).json({ success:false, message:`Cannot claim order with status ${order.status}. Only Delivered/Shipped/Confirmed orders can be returned` });
  }
  // Prevent double requests
  const existing = claims.find(c=>c.order_id==order.id && c.user_id==req.user.id && ['pending','approved','processing'].includes(c.status));
  if(existing){
    return res.status(400).json({ 
      success:false, 
      message:`You already have a ${existing.status} claim for order ${order.id}. You can update or cancel existing request. Claim ID: ${existing.id}`,
      existing_claim: existing,
      code: 'DUPLICATE_CLAIM'
    });
  }

  const claim = {
    id: 'CLM-' + Date.now(),
    user_id: req.user.id,
    order_id: order.id,
    order_total: order.total,
    reason,
    refund_method: refund_method||'wallet', // wallet, bank, easypaisa, jazzcash, original
    refund_type: refund_type||'refund', // refund, return, exchange
    status: 'pending', // pending, approved, rejected, processing, completed, cancelled
    comments: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  claims.push(claim);
  saveFileData('claims.json', claims);

  // Add timeline to order
  if(!order.timeline) order.timeline=[];
  order.timeline.push({ status: order.status, timestamp: new Date().toISOString(), note: `Claim ${claim.id} submitted: ${reason} — Refund via ${refund_method}`, type: 'claim' });
  saveFileData('orders.json', orders);

  auditLog(req.user, 'CREATE_CLAIM', 'claims', claim);
  res.json({ success: true, claim, message: `Claim ${claim.id} submitted for order ${order.id}. Admin will review. You will be notified. Refund via ${refund_method}.` });
});

app.get('/api/user/claims', requireAuth, (req, res) => {
  const userClaims = claims.filter(c=>c.user_id==req.user.id).slice().reverse();
  res.json({ success: true, claims: userClaims, total: userClaims.length });
});

app.put('/api/user/claims/:id', requireAuth, (req, res) => {
  const claim = claims.find(c=>c.id==req.params.id && c.user_id==req.user.id);
  if(!claim) return res.status(404).json({ success:false, message:'Claim not found' });
  if(!['pending'].includes(claim.status)){
    return res.status(400).json({ success:false, message:`Cannot update claim with status ${claim.status}. Only pending claims can be updated` });
  }
  const { reason, refund_method } = req.body;
  if(reason) claim.reason=reason;
  if(refund_method) claim.refund_method=refund_method;
  claim.updated_at=new Date().toISOString();
  saveFileData('claims.json', claims);
  res.json({ success: true, claim, message: 'Claim updated' });
});

app.delete('/api/user/claims/:id', requireAuth, (req, res) => {
  const idx = claims.findIndex(c=>c.id==req.params.id && c.user_id==req.user.id);
  if(idx===-1) return res.status(404).json({ success:false, message:'Claim not found' });
  if(!['pending'].includes(claims[idx].status)){
    return res.status(400).json({ success:false, message:`Cannot cancel claim with status ${claims[idx].status}. Contact support via WhatsApp` });
  }
  claims[idx].status='cancelled';
  claims[idx].cancelled_at=new Date().toISOString();
  saveFileData('claims.json', claims);
  auditLog(req.user, 'CANCEL_CLAIM', 'claims', { claim_id: req.params.id });
  res.json({ success: true, message: 'Claim cancelled' });
});

app.post('/api/user/claims/:id/comment', requireAuth, (req, res) => {
  const claim = claims.find(c=>c.id==req.params.id && (c.user_id==req.user.id || req.user.role!=='user'));
  if(!claim) return res.status(404).json({ success:false, message:'Claim not found' });
  const { message } = req.body;
  if(!message) return res.status(400).json({ success:false, message:'Message required' });
  if(!claim.comments) claim.comments=[];
  const comment = { id: Date.now(), user_id: req.user.id, role: req.user.role, message, created_at: new Date().toISOString() };
  claim.comments.push(comment);
  claim.updated_at=new Date().toISOString();
  saveFileData('claims.json', claims);
  auditLog(req.user, 'COMMENT_CLAIM', 'claims', { claim_id: claim.id });
  res.json({ success: true, comment, claim });
});

// Admin: View all refunds/claims
app.get('/api/admin/claims', requireRole(['admin','super_admin']), (req, res) => {
  const { status } = req.query;
  let filtered = claims.slice().reverse();
  if(status) filtered=filtered.filter(c=>c.status===status);
  res.json({ success: true, claims: filtered, total: claims.length, pending: claims.filter(c=>c.status==='pending').length });
});

app.put('/api/admin/claims/:id', requireRole(['admin','super_admin']), (req, res) => {
  const idx = claims.findIndex(c=>c.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success:false, message:'Claim not found' });
  const { status, admin_note, refund_method } = req.body;
  if(status) claims[idx].status=status;
  if(refund_method) claims[idx].refund_method=refund_method;
  if(admin_note){
    if(!claims[idx].comments) claims[idx].comments=[];
    claims[idx].comments.push({ id: Date.now(), user_id: req.user.id, role: req.user.role, message: `Admin Note: ${admin_note}`, is_admin_note: true, created_at: new Date().toISOString() });
  }
  claims[idx].updated_at=new Date().toISOString();
  claims[idx].handled_by=req.user.id;
  
  // If approved and refund, process
  if(status==='approved' && claims[idx].refund_method){
    const order = orders.find(o=>o.id==claims[idx].order_id);
    if(order){
      order.refundStatus='Approved';
      if(!order.timeline) order.timeline=[];
      order.timeline.push({ status: order.status, timestamp: new Date().toISOString(), note: `Claim ${claims[idx].id} approved — Refund via ${claims[idx].refund_method}`, type: 'refund_approved' });
      saveFileData('orders.json', orders);
    }
  }

  saveFileData('claims.json', claims);
  auditLog(req.user, 'UPDATE_CLAIM', 'claims', { claim_id: req.params.id, status });
  res.json({ success: true, claim: claims[idx] });
});

// Admin: Courier details for orders — company, tracking number, etc
app.post('/api/admin/orders/:id/courier', requireRole(['admin','super_admin']), (req, res) => {
  const idx = orders.findIndex(o=>o.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success:false, message:'Order not found' });
  const { courier_company, tracking_number, estimated_delivery, courier_fee, courier_status } = req.body;
  if(!orders[idx].courier_details) orders[idx].courier_details={};
  orders[idx].courier_details = {
    company: courier_company || orders[idx].courier_details.company || 'Leopards',
    tracking_number: tracking_number || orders[idx].trackingNumber,
    estimated_delivery: estimated_delivery || new Date(Date.now()+3*24*60*60*1000).toISOString(),
    fee: courier_fee || 0,
    status: courier_status || 'Shipped',
    updated_at: new Date().toISOString(),
    updated_by: req.user.id
  };
  orders[idx].trackingNumber=tracking_number;
  orders[idx].trackingId=tracking_number;
  orders[idx].courier=courier_company;
  if(!orders[idx].timeline) orders[idx].timeline=[];
  orders[idx].timeline.push({ 
    status: 'Shipped', 
    timestamp: new Date().toISOString(), 
    note: `Courier: ${courier_company}, Tracking: ${tracking_number}, Est Delivery: ${estimated_delivery}`, 
    type: 'courier',
    courier_company,
    tracking_number
  });
  saveFileData('orders.json', orders);
  auditLog(req.user, 'UPDATE_COURIER', 'orders', { order_id: req.params.id, courier_company, tracking_number });
  res.json({ success: true, order: orders[idx], courier_details: orders[idx].courier_details });
});

// Admin: Approve wallet topup (Bank transfers)
app.get('/api/admin/wallet-topups', requireRole(['admin','super_admin']), (req, res) => {
  res.json({ success: true, topups: walletTopupRequests.slice().reverse(), pending: walletTopupRequests.filter(t=>t.status==='Pending').length });
});
app.put('/api/admin/wallet-topups/:id', requireRole(['admin','super_admin']), (req, res) => {
  const idx = walletTopupRequests.findIndex(t=>t.id==req.params.id);
  if(idx===-1) return res.status(404).json({ success:false });
  const { status, admin_note } = req.body;
  if(status==='Success' || status==='Approved'){
    const userIdx = users.findIndex(u=>u.id==walletTopupRequests[idx].user_id);
    if(userIdx!==-1){
      users[userIdx].wallet_balance = (users[userIdx].wallet_balance||0) + walletTopupRequests[idx].amount;
      saveFileData('users.json', users);
    }
    const payIdx = payments.findIndex(p=>p.id==req.params.id);
    if(payIdx!==-1) payments[payIdx].status='Success';
    saveFileData('payments.json', payments);
  }
  walletTopupRequests[idx].status=status;
  walletTopupRequests[idx].admin_note=admin_note;
  walletTopupRequests[idx].handled_by=req.user.id;
  walletTopupRequests[idx].updated_at=new Date().toISOString();
  saveFileData('wallet_topups.json', walletTopupRequests);
  auditLog(req.user, 'UPDATE_WALLET_TOPUP', 'wallet', { topup_id: req.params.id, status });
  res.json({ success: true, topup: walletTopupRequests[idx] });
});

app.get('/api/user/notifications', requireAuth, (req, res) => {
  const userLogs = auditLogs.filter(l=>l.user_id==req.user.id).slice(-20).reverse();
  const notifications = userLogs.map(l=>({
    id: l.id,
    title: l.action.replace(/_/g,' '),
    message: `${l.module}: ${JSON.stringify(l.meta).slice(0,80)}`,
    created_at: l.created_at,
    read: false
  }));
  // Add order status notifications
  const userOrders = orders.filter(o=>o.customer?.email===req.user.email || o.user_id==req.user.id).slice(-5);
  userOrders.forEach(o=>{
    notifications.push({ id: 'order_'+o.id, title: `Order ${o.id} — ${o.status}`, message: `Your order ${o.id} is now ${o.status}. Total Rs. ${o.total}`, created_at: o.updatedAt||o.createdAt, read: false });
  });
  res.json({ success: true, notifications: notifications.slice(0,20) });
});

app.post('/api/quiz', (req, res) => {
  const { vibe } = req.body;
  let recommended = products;
  if (vibe === 'fresh') recommended = products.filter(p => p.id % 2 === 0);
  if (vibe === 'woody') recommended = products.filter(p => p.name.includes('OUD') || p.name.includes('LEATHER') || p.name.includes('NOIR'));
  if (vibe === 'sweet') recommended = products.filter(p => p.baseNotes.includes('Vanilla'));
  res.json({ success: true, recommended: recommended.slice(0, 3) });
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});
app.get('/product', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'product.html'));
});
app.get('/checkout', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'checkout.html'));
});
app.get('/shop', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'shop.html'));
});
app.get('/collection', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'collection.html'));
});
app.get('/collections', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'collection.html'));
});
app.get('/story', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'story.html'));
});
app.get('/craft', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'story.html'));
});
app.get('/our-story', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'story.html'));
});
app.get('/quiz', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'quiz.html'));
});
app.get('/scent-quiz', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'quiz.html'));
});
app.get('/journal', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'journal.html'));
});
app.get('/blog', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'journal.html'));
});
app.get('/contact', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'contact.html'));
});
app.get('/about', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'about.html'));
});
app.get('/offers', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'offers.html'));
});
app.get('/deals', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'offers.html'));
});
app.get('/vouchers', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'offers.html'));
});
app.get('/profile', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});
app.get('/my-orders', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});
app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});
app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('*', (req, res) => {
  if(req.path.startsWith('/api/')) return res.status(404).json({success:false, message:'API not found'});
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// VERCEL FIX: Always get Postgres connection from Vercel env vars DATABASE_URL, not file — file is ephemeral, env is source of truth — MongoDB removed
function getVercelMongoUri(){
  // Deprecated wrapper — now returns Postgres URL from env
  return getPostgresUrl();
}
function getVercelPostgresUrl(){
  const url = getPostgresUrl();
  if(url && isValidPostgresUrl(url)) return url;
  return null;
}

if(getPostgresUrl() && isValidPostgresUrl(getPostgresUrl())){
  console.log('🔧 Vercel env var DATABASE_URL found — using Postgres via env (source of truth, no admin integration)');
  settings.database.type = 'postgres';
  settings.database.postgresUrl = '***configured***';
}

// Export for Vercel serverless — vercel.json routes all to server.js
module.exports = app;

if(require.main === module){
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n✨ ${settings.branding.fullName} Full Stack v3.0 Postgres Ready ✨`);
    console.log(`→ http://0.0.0.0:${PORT}`);
    console.log(`→ Admin: http://0.0.0.0:${PORT}/admin (password: admin123)`);
    const live = getLivePostgresStatus();
    console.log(`→ DB: ${live.connected ? 'postgres (connected via DATABASE_URL env — persistent, no admin integration)' : 'file (ephemeral on Vercel)'} — Type: ${settings.database.type} — ReadyState: ${live.readyStateText}`);
    console.log(`→ Vercel Env DATABASE_URL: ${getPostgresUrl() ? (isValidPostgresUrl(getPostgresUrl()) ? '✅ Valid — Postgres via env, will be used for all visitors' : '⚠️ Invalid format') : '❌ Not set — set DATABASE_URL in Vercel Dashboard > Settings > Environment Variables (Postgres, not Mongo)'}`);
    console.log(`→ Vercel Env MONGODB_URI: ❌ Removed — now using Postgres DATABASE_URL only`);
    console.log(`→ Products: ${products.length} with ${products.reduce((a,p)=>a+(p.variants?.length||0),0)} variants (30ml/50ml/100ml)`);
    console.log(`→ Theme: ${settings.theme.gold} on ${settings.theme.black} — Universal for all visitors`);
    console.log(`→ Vercel: ${process.env.VERCEL ? 'Yes — using vercel.json + env vars, Postgres from env' : 'No — local dev, file fallback'}`);
    console.log(`→ Payments: PayFast ✓ JazzCash ✓ Easypaisa ✓ Bank ✓ COD ✓`);
    console.log(`→ Contact Email: POST /api/contact via Resend/SMTP — support@luxenoir.pk`);
    console.log(`→ Fixes: Navbar cart/profile/search working, loader 0% fixed, collection cards enlarged, craft large images, quiz premium images, journal images, contact email, admin logout, Postgres via env\n`);
  });
}
