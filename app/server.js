// Demo expense application: the system under test. No dependency, data kept in memory.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const RECEIPT_THRESHOLD = 500;
const MAX_AMOUNT = 5000;
const users = new Map([['manager@demo.ma', { password: 'demo-manager', role: 'manager' }]]);
const sessions = new Map();
const expenses = new Map();

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
};

const readBody = async (req) => {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw || '{}');
};

const currentUser = (req) => {
  const sid = /(?:^|; )sid=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];
  return sessions.get(sid);
};

function validateExpense({ title, amount, hasReceipt }) {
  if (typeof title !== 'string' || !title.trim()) return 'Le libellé est obligatoire';
  if (typeof amount !== 'number' || !(amount > 0)) return 'Le montant doit être supérieur à 0';
  if (amount > MAX_AMOUNT) return `Le montant maximum est de ${MAX_AMOUNT} MAD`;
  if (amount > RECEIPT_THRESHOLD && hasReceipt !== true)
    return `Un justificatif est obligatoire au-delà de ${RECEIPT_THRESHOLD} MAD`;
  return null;
}

async function api(req, res, url) {
  const route = `${req.method} ${url.pathname}`;

  if (route === 'POST /api/register') {
    const { email, password } = await readBody(req);
    if (!email || !password) return send(res, 422, { error: 'E-mail et mot de passe obligatoires' });
    if (users.has(email)) return send(res, 409, { error: 'Ce compte existe déjà' });
    users.set(email, { password, role: 'employee' });
    return send(res, 201, { email, role: 'employee' });
  }
  if (route === 'POST /api/login') {
    const { email, password } = await readBody(req);
    const user = users.get(email);
    if (!user || user.password !== password)
      return send(res, 401, { error: 'E-mail ou mot de passe incorrect' });
    const sid = randomUUID();
    sessions.set(sid, { email, role: user.role });
    return send(res, 200, { email, role: user.role }, { 'Set-Cookie': `sid=${sid}; HttpOnly; SameSite=Lax; Path=/` });
  }

  const user = currentUser(req);
  if (!user) return send(res, 401, { error: 'Connexion requise' });

  if (route === 'GET /api/me') return send(res, 200, user);
  if (route === 'POST /api/logout') {
    sessions.delete(/sid=([^;]+)/.exec(req.headers.cookie)[1]);
    return send(res, 200, {});
  }
  if (route === 'GET /api/expenses') {
    const visible = [...expenses.values()].filter((e) => user.role === 'manager' || e.owner === user.email);
    return send(res, 200, visible);
  }
  if (route === 'POST /api/expenses') {
    const body = await readBody(req);
    const error = validateExpense(body);
    if (error) return send(res, 422, { error });
    const expense = {
      id: randomUUID(), owner: user.email, title: body.title.trim(),
      amount: body.amount, hasReceipt: body.hasReceipt === true, status: 'En attente',
    };
    expenses.set(expense.id, expense);
    return send(res, 201, expense);
  }
  const decision = /^POST \/api\/expenses\/([\w-]+)\/(approve|reject)$/.exec(route);
  if (decision) {
    if (user.role !== 'manager') return send(res, 403, { error: 'Réservé aux managers' });
    const expense = expenses.get(decision[1]);
    if (!expense) return send(res, 404, { error: 'Note de frais introuvable' });
    if (expense.status !== 'En attente') return send(res, 409, { error: 'Note de frais déjà traitée' });
    expense.status = decision[2] === 'approve' ? 'Approuvée' : 'Refusée';
    return send(res, 200, expense);
  }
  return send(res, 404, { error: 'Route inconnue' });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (url.pathname !== '/') { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(path.join(__dirname, 'public', 'index.html')));
  } catch (e) {
    if (e instanceof SyntaxError) return send(res, 400, { error: 'JSON invalide' });
    console.error(e);
    send(res, 500, { error: 'Erreur interne' });
  }
}).listen(process.env.PORT ?? 3000);
