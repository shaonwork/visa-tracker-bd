const fs = require('fs'); const path = require('path');
const FILE = path.join(__dirname, '..', 'data', 'history.json');
let mem = [];
function load() { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return mem; } }
function add(entry) { // entry must already be masked — never pass raw passport numbers
  const all = load(); all.unshift(entry); const trimmed = all.slice(0, 500);
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(trimmed, null, 2)); }
  catch { mem = trimmed; } // Vercel read-only FS -> in-memory fallback
  return entry;
}
function list(limit = 50) { return load().slice(0, limit); }
function stats() { const all = load(); const byCountry = {};
  for (const e of all) byCountry[e.country] = (byCountry[e.country] || 0) + 1;
  return { totalChecks: all.length, byCountry }; }
module.exports = { add, list, stats };
