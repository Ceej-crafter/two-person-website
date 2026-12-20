const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { handleOrders, materializeSchedules } = require('./order-operations.cjs');
const { createLocalStore } = require('./local-store.cjs');

const ROOT = __dirname;
const PUBLIC = ROOT;
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'orders.json');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const STAFF_PIN = process.env.STAFF_PIN;

const store = createLocalStore(DATA_DIR);

function sendJson(res, status, value) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(value));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 20_000) {
        reject(new Error('Request is too large.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch {
        reject(new Error('Please send valid order details.'));
      }
    });
    req.on('error', reject);
  });
}

function requireStaff(req, res) {
  if (!STAFF_PIN) {
    sendJson(res, 503, { error: 'Staff access is not configured. Start the server with STAFF_PIN set.' });
    return false;
  }
  if (req.headers['x-staff-pin'] !== STAFF_PIN) {
    sendJson(res, 401, { error: 'That staff PIN did not match.' });
    return false;
  }
  return true;
}

async function handleApi(req, res, url) {
  if (url.pathname.startsWith('/api/staff/') && !requireStaff(req, res)) return;
  try {
    const body = ['POST', 'PUT'].includes(req.method) && req.headers['content-type']?.includes('application/json')
      ? await readBody(req) : {};
    const result = await handleOrders({ method: req.method, path: url.pathname, query: url.searchParams, body }, store);
    return sendJson(res, result.status, result.body);
  } catch {
    return sendJson(res, 500, { error: 'Could not save or load orders.' });
  }
}

const publicFiles = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/staff': ['staff.html', 'text/html; charset=utf-8'],
  '/staff.html': ['staff.html', 'text/html; charset=utf-8'],
  '/assets/grauer-school-logo.jpg': ['assets/grauer-school-logo.jpg', 'image/jpeg'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/schedule-ui.js': ['schedule-ui.js', 'text/javascript; charset=utf-8'],
  '/staff.js': ['staff.js', 'text/javascript; charset=utf-8'],
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url);

  const file = publicFiles[url.pathname];
  if (!file || req.method !== 'GET') {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Page not found.');
  }
  try {
    const contents = fs.readFileSync(path.join(PUBLIC, file[0]));
    res.writeHead(200, {
      'Content-Type': file[1],
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; img-src 'self' data: https://images.unsplash.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    });
    res.end(contents);
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Could not load the app.');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Grauer Grounds is ready on http://${HOST}:${PORT}`);
  if (!STAFF_PIN) console.log('Set STAFF_PIN to enable the staff dashboard.');
});

setInterval(() => materializeSchedules(store).catch(() => {}), 60000).unref();
