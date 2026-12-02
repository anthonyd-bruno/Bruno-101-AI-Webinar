// Tiny in-memory Orders API for the Bruno 101 demo. No dependencies.
//   node mock-servers/orders-api.js
// Port 3000 answers as "local", port 3001 answers as "staging".
const http = require('http');
const crypto = require('crypto');

const STAGES = { 3000: 'local', 3001: 'staging' };
const PASSWORD = 'bruno';
const state = {}; // per stage: { tokens:Set, orders:Map, nextId:number }

function stageState(stage) {
  if (!state[stage]) state[stage] = { tokens: new Set(), orders: new Map(), nextId: 1001 };
  return state[stage];
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body, null, 2));
}

function readJson(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve(null); }
    });
  });
}

function handler(stage) {
  const s = stageState(stage);
  return async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname.replace(/\/+$/, '') || '/';
    console.log(`[${stage}] ${req.method} ${path}`);

    if (req.method === 'GET' && path === '/health') {
      return send(res, 200, { status: 'ok', stage });
    }

    if (req.method === 'POST' && path === '/auth/login') {
      const body = await readJson(req);
      if (!body) return send(res, 400, { error: { message: 'Body must be valid JSON' } });
      if (!body.username || body.password !== PASSWORD) {
        return send(res, 401, { error: { message: 'Invalid username or password' } });
      }
      const token = `${stage}-${crypto.randomBytes(8).toString('hex')}`;
      s.tokens.add(token);
      return send(res, 200, { token, user: body.username, stage, expiresIn: 3600 });
    }

    if (path === '/orders' || path.startsWith('/orders/')) {
      const auth = req.headers.authorization || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
      if (!s.tokens.has(token)) {
        return send(res, 401, { error: { message: 'Missing or invalid bearer token. Run auth/login first.' } });
      }

      if (req.method === 'POST' && path === '/orders') {
        const body = await readJson(req);
        if (!body || !body.sku || !Number.isInteger(body.qty) || body.qty < 1) {
          return send(res, 400, { error: { message: 'sku (string) and qty (integer >= 1) are required' } });
        }
        const order = {
          id: `ord_${s.nextId++}`,
          sku: body.sku,
          qty: body.qty,
          status: 'created',
          stage,
          createdAt: new Date().toISOString()
        };
        s.orders.set(order.id, order);
        return send(res, 201, order);
      }

      if (req.method === 'GET' && path === '/orders') {
        return send(res, 200, { orders: [...s.orders.values()] });
      }

      if (req.method === 'GET') {
        const id = path.split('/')[2];
        const order = s.orders.get(id);
        if (!order) return send(res, 404, { error: { message: `Order ${id} not found` } });
        return send(res, 200, order);
      }
    }

    return send(res, 404, { error: { message: `No route for ${req.method} ${path}` } });
  };
}

for (const [port, stage] of Object.entries(STAGES)) {
  http.createServer(handler(stage)).listen(Number(port), () => {
    console.log(`Orders API (${stage}) listening on http://localhost:${port}`);
  });
}
