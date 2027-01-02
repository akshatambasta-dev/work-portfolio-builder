'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const healthHandler = require('./api/health');
const githubHandler = require('./api/import-github');
const behanceHandler = require('./api/import-behance');

const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 3000;

const STATIC_ALLOWLIST = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/app.js', 'app.js'],
  ['/assets/media/sample-transit-architecture.jpg', 'assets/media/sample-transit-architecture.jpg'],
  ['/assets/media/sample-metro-minimal.jpg', 'assets/media/sample-metro-minimal.jpg'],
  ['/assets/media/sample-cli-desk.jpg', 'assets/media/sample-cli-desk.jpg'],
  ['/assets/media/sample-energy-lab.jpg', 'assets/media/sample-energy-lab.jpg']
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

function handleRequest(req, res) {
  let url;
  try {
    url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }

  const pathname = url.pathname;

  if (pathname === '/api/health') {
    healthHandler(req, res);
    return;
  }
  if (pathname === '/api/import-github') {
    githubHandler(req, res);
    return;
  }
  if (pathname === '/api/import-behance') {
    behanceHandler(req, res);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed');
    return;
  }

  const target = STATIC_ALLOWLIST.get(pathname);
  if (!target) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const filePath = path.join(PUBLIC_DIR, target);
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': 'no-cache'
    });
    res.end(data);
  });
}

const server = http.createServer(handleRequest);

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Work Portfolio Builder running at http://localhost:${PORT}`);
  });
}

module.exports = { server, handleRequest };
