const { byCode } = require('./countries');
const india = require('./adapters/india');

function mask(value) {
  const s = String(value || '');
  if (s.length <= 4) return '****';
  return s.slice(0, 2) + '*'.repeat(Math.max(3, s.length - 4)) + s.slice(-2);
}
function validate(country, fields) {
  const errors = [];
  for (const f of country.fields) {
    const v = fields && fields[f.key] != null ? String(fields[f.key]).trim() : '';
    if (f.required && !v) errors.push({ field: f.key, message: f.label_en + ' is required' });
    else if (v && f.pattern && !(new RegExp(f.pattern, 'i')).test(v))
      errors.push({ field: f.key, message: f.label_en + ' format looks wrong (' + (f.hint || '') + ')' });
  }
  return errors;
}
async function track(code, fields) {
  const country = byCode[String(code || '').toUpperCase()];
  if (!country) return { ok: false, statusCode: 404, error: 'Unknown country code' };
  const errors = validate(country, fields || {});
  if (errors.length) return { ok: false, statusCode: 400, error: 'Validation failed', errors };
  const masked = {};
  for (const f of country.fields) if (fields[f.key]) masked[f.key] = f.sensitive || f.key === 'applicationId' ? mask(fields[f.key]) : String(fields[f.key]);
  let result;
  if (country.adapter === 'india') result = await india.fetchStatus(country, fields);
  else result = {
    status: 'action-required',
    statusLabel_en: 'Check on the official portal',
    statusLabel_bn: 'অফিসিয়াল পোর্টালে check করুন',
    source: country.portal.name,
    guidance: { portalUrl: country.portal.url, steps: country.steps, note: country.notes },
  };
  return { ok: true, country: country.code, checkMode: country.checkMode,
    applicant: masked, timeline: country.statusSteps.map((label, i) => ({ label, state: i === 0 ? 'current' : 'pending' })),
    checkedAt: new Date().toISOString(), ...result };
}
module.exports = { track, validate, mask };
