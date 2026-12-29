const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const output = path.join(root, 'dist');
const supabaseUrl = (process.env.NIMOZI_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const supabaseAnonKey = (process.env.NIMOZI_SUPABASE_ANON_KEY || '').trim();

if (Boolean(supabaseUrl) !== Boolean(supabaseAnonKey)) {
  throw new Error('Set both NIMOZI_SUPABASE_URL and NIMOZI_SUPABASE_ANON_KEY, or leave both unset for a local-only demo build.');
}

if (supabaseUrl) {
  let parsedUrl;
  try {
    parsedUrl = new URL(supabaseUrl);
  } catch {
    throw new Error('NIMOZI_SUPABASE_URL must be a valid HTTPS URL.');
  }
  if (parsedUrl.protocol !== 'https:') {
    throw new Error('NIMOZI_SUPABASE_URL must use HTTPS.');
  }
}

const siteFiles = [
  'index.html',
  'admin.html',
  'brand.html',
  'style.css',
  'localization.js',
  'script.js',
  'marketplace.js',
  'pwa.js',
  'sw.js',
  'manifest.webmanifest',
  'nimozi-icon.svg'
];
const imageFiles = [
  'nimozi-logo.svg',
  'nimozi-hero.svg',
  'nimozi-icon-192.png',
  'nimozi-icon-512.png',
  'hero-desktop.jpg',
  'hero-mobile.jpg',
  'editorial-pink.jpg',
  'editorial-beige.jpg',
  'editorial-men-denim.jpg',
  'editorial-men-hoodie.jpg',
  'editorial-store.jpg',
  'editorial-shopping.jpg',
  'editorial-heels.jpg',
  'editorial-accessories.jpg'
];

fs.mkdirSync(path.join(output, 'images'), { recursive: true });

for (const filename of siteFiles) {
  fs.copyFileSync(path.join(root, filename), path.join(output, filename));
}
for (const filename of imageFiles) {
  fs.copyFileSync(path.join(root, 'images', filename), path.join(output, 'images', filename));
}

const clientConfig = {
  url: supabaseUrl,
  anonKey: supabaseAnonKey
};
fs.writeFileSync(
  path.join(output, 'supabase-config.js'),
  `window.NIMOZI_SUPABASE_CONFIG = ${JSON.stringify(clientConfig)};\n`,
  'utf8'
);

console.log(`Built ${supabaseUrl ? 'connected' : 'local-only demo'} storefront in ${path.relative(root, output)}.`);
