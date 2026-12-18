const assert = require('assert');
const { COUNTRIES, byCode } = require('../lib/countries');
const { track, validate, mask } = require('../lib/track');
const { rateLimited } = require('../lib/app');
let passed = 0; const ok = (name, fn) => Promise.resolve().then(fn).then(() => { passed++; console.log('✓', name); });

(async () => {
  await ok('registry has 15 countries incl. required set', () => {
    assert.strictEqual(COUNTRIES.length, 15);
    for (const c of ['IN','SA','QA','AE','MY','TH','SG','IT','US','GB','CA','OM','KW','BH','BD']) assert(byCode[c], c);
  });
  await ok('every country complete: portal, fields, steps, timeline, honest mode', () => {
    for (const c of COUNTRIES) { assert(c.portal.url.startsWith('https://'), c.code);
      assert(c.fields.length >= 2 && c.steps.length && c.statusSteps.length, c.code);
      assert(['api','portal-link','manual-captcha'].includes(c.checkMode), c.code);
      for (const f of c.fields) { assert(f.label_bn && f.label_en); new RegExp(f.pattern); } }
  });
  await ok('india = manual-captcha with BGD id + IVAC delivery link', () => {
    assert.strictEqual(byCode.IN.checkMode, 'manual-captcha');
    assert(byCode.IN.portal.deliveryUrl.includes('ivacbd'));
    assert(new RegExp(byCode.IN.fields[0].pattern).test('BGD12345678'));
  });
  await ok('validation catches missing/bad fields', () => {
    assert(validate(byCode.IN, {}).length === 2);
    assert(validate(byCode.IN, { applicationId: 'XXX1', passport: 'A01234567' }).length === 1);
    assert(validate(byCode.IN, { applicationId: 'BGD12345678', passport: 'A01234567' }).length === 0);
  });
  await ok('masking hides passport middle', () => {
    assert.strictEqual(mask('A01234567'), 'A0*****67'); assert(!mask('A01234567').includes('12345'));
  });
  await ok('track india returns guidance + masked applicant, no raw passport', async () => {
    const r = await track('IN', { applicationId: 'BGD12345678', passport: 'A01234567' });
    assert(r.ok && r.status === 'action-required' && r.guidance.portalUrl.includes('indianvisaonline'));
    assert(!JSON.stringify(r).includes('A01234567')); assert(r.timeline.length === 5);
  });
  await ok('track portal-link country (Qatar) returns official guidance', async () => {
    const r = await track('QA', { passport: 'A01234567', nationality: 'Bangladesh' });
    assert(r.ok && r.checkMode === 'portal-link' && r.guidance.portalUrl.includes('moi.gov.qa'));
  });
  await ok('unknown country 404, bad input 400', async () => {
    assert.strictEqual((await track('ZZ', {})).statusCode, 404);
    assert.strictEqual((await track('US', { applicationId: 'bad', passport: 'A01234567' })).statusCode, 400);
  });
  await ok('rate limit triggers after limit', () => {
    let limited = false; for (let i = 0; i < 35; i++) limited = rateLimited('test-ip-' + Date.now(), 30);
    assert(limited);
  });
  // HTTP-level: health, countries, admin auth
  process.env.ADMIN_TOKEN = 'test-token';
  const server = require('../server'); await new Promise(r => server.listen(0, r));
  const base = 'http://127.0.0.1:' + server.address().port;
  await ok('GET /api/health + /api/countries + /api/countries/IN', async () => {
    assert((await (await fetch(base + '/api/health')).json()).ok);
    assert.strictEqual((await (await fetch(base + '/api/countries')).json()).countries.length, 15);
    assert.strictEqual((await (await fetch(base + '/api/countries/IN')).json()).code, 'IN');
    assert.strictEqual((await fetch(base + '/api/countries/ZZ')).status, 404);
  });
  await ok('POST /api/track works, history opt-in masked', async () => {
    const r = await fetch(base + '/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: 'IN', saveHistory: true, fields: { applicationId: 'BGD12345678', passport: 'A01234567' } }) });
    assert.strictEqual(r.status, 200);
    const h = await (await fetch(base + '/api/admin/history', { headers: { 'x-admin-token': 'test-token' } })).json();
    assert(h.history.length >= 1 && !JSON.stringify(h).includes('A01234567'));
  });
  await ok('admin endpoints 401 without/with wrong token', async () => {
    assert.strictEqual((await fetch(base + '/api/admin/stats')).status, 401);
    assert.strictEqual((await fetch(base + '/api/admin/stats', { headers: { 'x-admin-token': 'wrong' } })).status, 401);
    assert.strictEqual((await fetch(base + '/api/admin/stats', { headers: { 'x-admin-token': 'test-token' } })).status, 200);
  });
  server.close();
  console.log('\n' + passed + '/12 tests passed');
})().catch(e => { console.error('✗', e.message); process.exit(1); });
