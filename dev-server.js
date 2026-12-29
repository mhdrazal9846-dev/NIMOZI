const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = __dirname;
const port = Number(process.env.PORT || 8000);
const files = new Set([
  'index.html',
  'admin.html',
  'brand.html',
  'style.css',
  'localization.js',
  'supabase-config.js',
  'script.js',
  'marketplace.js',
  'pwa.js',
  'sw.js',
  'manifest.webmanifest',
  'nimozi-icon.svg'
]);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif'
};

const server = http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }

  if (pathname === '/') pathname = '/index.html';
  else if (pathname === '/brands' || pathname === '/brands/') pathname = '/index.html';
  else if (pathname === '/bags' || pathname === '/bags/') pathname = '/index.html';
  else if (/^\/brand\/[^/]+\/?$/.test(pathname)) pathname = '/brand.html';
  const isImage = /^\/images\/[^/]+$/i.test(pathname);
  const filename = pathname.slice(1);
  if (!files.has(filename) && !isImage) {
    response.writeHead(404).end('Not found');
    return;
  }

  const fullPath = path.resolve(root, filename);
  if (!fullPath.startsWith(root + path.sep)) {
    response.writeHead(404).end('Not found');
    return;
  }

  fs.stat(fullPath, (statError, stat) => {
    if (statError || !stat.isFile()) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200, {
      'Content-Type': mime[path.extname(fullPath).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });
    if (request.method === 'HEAD') response.end();
    else fs.createReadStream(fullPath).pipe(response);
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Nimozi is available at http://localhost:${port}`);
  for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
    for (const address of addresses || []) {
      if (address.family === 'IPv4' && !address.internal) {
        console.log(`Phone (same Wi-Fi): http://${address.address}:${port}  [${name}]`);
      }
    }
  }
  console.log('Keep this terminal open while using the app on your phone. Press Ctrl+C to stop.');
});
