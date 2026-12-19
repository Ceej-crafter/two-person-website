const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { safeOrder } = require('./order-details.cjs');

const ROOT = __dirname;
const PUBLIC = ROOT;
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'orders.json');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const STAFF_PIN = process.env.STAFF_PIN;

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]\n');

function readOrders() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveOrders(orders) {
  fs.writeFileSync(DATA_FILE, `${JSON.stringify(orders, null, 2)}\n`);
}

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
  if (req.method === 'POST' && url.pathname === '/api/orders') {
    try {
      const details = safeOrder(await readBody(req));
      const order = {
        id: randomUUID(),
        ...details,
        pricePerCup: 5,
        totalPrice: details.quantity * 5,
        status: 'ordered',
        createdAt: new Date().toISOString(),
        arrivedAt: null,
        completedAt: null,
      };
      const orders = readOrders();
      orders.unshift(order);
      saveOrders(orders);
      return sendJson(res, 201, { order });
    } catch (error) {
      return sendJson(res, 400, { error: error.message || 'Your order could not be saved.' });
    }
  }

  const arrivalMatch = url.pathname.match(/^\/api\/orders\/([0-9a-f-]+)\/arrived$/i);
  if (req.method === 'POST' && arrivalMatch) {
    const orders = readOrders();
    const order = orders.find((item) => item.id === arrivalMatch[1]);
    if (!order) return sendJson(res, 404, { error: 'We could not find that order.' });
    if (order.status !== 'complete') {
      order.status = 'arrived';
      order.arrivedAt = new Date().toISOString();
      saveOrders(orders);
    }
    return sendJson(res, 200, { order });
  }

  if (url.pathname === '/api/staff/orders' && req.method === 'GET') {
    if (!requireStaff(req, res)) return;
    return sendJson(res, 200, { orders: readOrders() });
  }

  const completeMatch = url.pathname.match(/^\/api\/staff\/orders\/([0-9a-f-]+)\/complete$/i);
  if (req.method === 'POST' && completeMatch) {
    if (!requireStaff(req, res)) return;
    const orders = readOrders();
    const order = orders.find((item) => item.id === completeMatch[1]);
    if (!order) return sendJson(res, 404, { error: 'We could not find that order.' });
    order.status = 'complete';
    order.completedAt = new Date().toISOString();
    saveOrders(orders);
    return sendJson(res, 200, { order });
  }

  return sendJson(res, 404, { error: 'That endpoint was not found.' });
}

const publicFiles = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/staff': ['staff.html', 'text/html; charset=utf-8'],
  '/staff.html': ['staff.html', 'text/html; charset=utf-8'],
  '/assets/grauer-school-logo.jpg': ['assets/grauer-school-logo.jpg', 'image/jpeg'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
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
