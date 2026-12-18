const { COUNTRIES, byCode } = require('./countries');
const { track } = require('./track');
const store = require('./store');

const hits = new Map(); // ip -> [timestamps]
function rateLimited(ip, limit = 30, windowMs = 60000) {
  const now = Date.now(); const arr = (hits.get(ip) || []).filter(t => now - t < windowMs);
  arr.push(now); hits.set(ip, arr); return arr.length > limit;
}
function send(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); }
function publicCountry(c) { const { adapter, ...rest } = c; return rest; }

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname.replace(/\/$/, '') || '/';
  const ip = (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0].trim();
  if (path === '/api/health') return send(res, 200, { ok: true, service: 'visa-tracker', countries: COUNTRIES.length, time: new Date().toISOString() });
  if (path === '/api/countries' && req.method === 'GET')
    return send(res, 200, { countries: COUNTRIES.map(c => ({ code: c.code, name_en: c.name_en, name_bn: c.name_bn, flag: c.flag, checkMode: c.checkMode, portal: c.portal })) });
  const m = path.match(/^\/api\/countries\/([A-Za-z]{2})$/);
  if (m && req.method === 'GET') { const c = byCode[m[1].toUpperCase()];
    return c ? send(res, 200, publicCountry(c)) : send(res, 404, { error: 'Unknown country code' }); }
  if (path === '/api/track' && req.method === 'POST') {
    // Unlimited by default (Shaon's instruction: no IP blocking).
    // Set RATE_LIMIT_PER_MIN to a positive number to re-enable a cap.
    const cap = parseInt(process.env.RATE_LIMIT_PER_MIN || '0', 10);
    if (cap > 0 && rateLimited(ip, cap)) return send(res, 429, { error: 'Too many requests, try again in a minute' });
    let body = ''; for await (const chunk of req) { body += chunk; if (body.length > 10000) return send(res, 413, { error: 'Body too large' }); }
    let data; try { data = JSON.parse(body || '{}'); } catch { return send(res, 400, { error: 'Invalid JSON' }); }
    const result = await track(data.country, data.fields || {});
    if (!result.ok) return send(res, result.statusCode || 400, result);
    if (data.saveHistory === true) // opt-in only, masked values only
      store.add({ country: result.country, applicant: result.applicant, status: result.status, checkedAt: result.checkedAt });
    return send(res, 200, result);
  }
  if (path.startsWith('/api/admin/')) {
    const token = process.env.ADMIN_TOKEN;
    if (!token || req.headers['x-admin-token'] !== token) return send(res, 401, { error: 'Unauthorized' });
    if (path === '/api/admin/history') return send(res, 200, { history: store.list(100) });
    if (path === '/api/admin/stats') return send(res, 200, store.stats());
    return send(res, 404, { error: 'Not found' });
  }
  return send(res, 404, { error: 'Not found' });
}
module.exports = { handle, rateLimited };
