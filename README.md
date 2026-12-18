<div align="center">

# 🛂 VisaTrack BD

### আপনার ভিসার স্ট্যাটাস জানুন এক জায়গা থেকে — ১৫টি দেশ, পুরোপুরি বাংলায়।

Visa status tracker for Bangladeshi applicants: India/IVAC, Saudi, Qatar, UAE,
Malaysia, Thailand, Singapore, Schengen, USA, UK, Canada and more — with
step-by-step Bangla guidance to each official portal.

[![Live demo](https://img.shields.io/badge/Live%20demo-GitHub%20Pages-006A4E?style=flat-square)](https://shaonwork.github.io/visa-tracker-bd/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-587529?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-F4BE38?style=flat-square)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-71951E?style=flat-square)](LICENSE)

![VisaTrack BD landing](docs/screenshots/landing.jpg)

| Mobile | Result & guidance |
| --- | --- |
| ![Mobile](docs/screenshots/mobile.jpg) | ![Result](docs/screenshots/result.jpg) |

</div>

---

# 🛂 Visa Tracker (multi-country)

Track visa application status for Bangladeshi applicants across 15 countries —
original code and branding, zero npm dependencies, Vercel-ready + local server.

## Honest scope (read first)

Government visa portals do **not** publish public status APIs. India's enquiry
and IVAC PassTrack require a captcha; most other countries require the
applicant's own login. This backend therefore does **not** solve/bypass
captchas or scrape government portals. Instead each country adapter validates
the applicant's input, masks sensitive data, and returns structured guidance
(steps in Bangla, official portal link, status timeline) so the user checks on
the official portal in one tap. If a country ever publishes an official
captcha-free endpoint, its adapter flips to `checkMode: 'api'` (see
`lib/adapters/india.js` for the marked integration point).

| Mode | Countries | Why |
| --- | --- | --- |
| `manual-captcha` | 🇮🇳 India, 🇺🇸 USA (CEAC) | Official page + applicant-solved captcha |
| `portal-link` | 🇸🇦 Saudi, 🇶🇦 Qatar, 🇦🇪 UAE, 🇲🇾 Malaysia, 🇹🇭 Thailand, 🇸🇬 Singapore, 🇮🇹 Italy/Schengen-VFS, 🇬🇧 UK, 🇨🇦 Canada, 🇴🇲 Oman, 🇰🇼 Kuwait, 🇧🇭 Bahrain, 🇧🇩 Bangladesh e-Visa | Login/session-based official portal |
| `api` | — none yet | No country offers a public captcha-free status API |

Easy to add later with the same pattern: other Schengen VFS countries
(Germany, France, Spain…), Australia (ImmiAccount), Japan, South Korea,
Indonesia, Vietnam, Sri Lanka, Nepal, Egypt, Turkey.

## API

```
GET  /api/health
GET  /api/countries                 -> list (code, names bn/en, flag, mode, portal)
GET  /api/countries/:code           -> full adapter (fields, steps, timeline)
POST /api/track { country, fields, saveHistory? }
     -> { status, timeline[], applicant (masked), source, checkedAt, guidance }
GET  /api/admin/history             -> header x-admin-token required
GET  /api/admin/stats               -> header x-admin-token required
```

- Validation per country (e.g. India `BGD…` id, USA `AA…` DS-160 id).
- No IP rate limit by default — unlimited checks from one IP (set `RATE_LIMIT_PER_MIN` to re-enable a cap). Body size capped.
- Passport numbers are **never stored or logged raw** — masked (`A0*****67`).
  History is saved only when the client sends `saveHistory: true`, masked only.

## Architecture

```
lib/countries.js       country adapter registry (add a country = add one object)
lib/adapters/india.js  India integration point (guidance today, API-ready)
lib/track.js           validation, masking, normalized track result
lib/store.js           history store (data/history.json locally, memory on Vercel)
lib/app.js             shared API handler (local + Vercel identical)
api/handler.js         Vercel serverless entry (vercel.json rewrites /api/*)
server.js              local/VPS server (static public/ + /api)
public/index.html      premium frontend (Emerald Trust, Bengali-first, single file)
public/countries-fallback.json  registry copy for static hosting (regenerate below)
tests/backend.test.js  12 checks: registry, validation, masking, track, rate limit, admin auth
```

### Add a country
Add one object to `COUNTRIES` in `lib/countries.js`: code, names, flag,
official portal, fields (with bn/en labels + regex), `checkMode`, Bangla
steps, status timeline, notes. No other code changes needed.

## Run / deploy

```bash
node server.js            # http://localhost:3000  (Node 18+, no npm install)
node tests/backend.test.js
```

Vercel: import the repo, no build settings. Env vars: `ADMIN_TOKEN`
(required for `/api/admin/*`; without it admin endpoints always 401).
Local: `ADMIN_TOKEN=your-secret node server.js`.

## Frontend & GitHub Pages

`public/index.html` is the complete Bengali-first UI (Emerald Trust palette,
brand constant `BRAND = "VisaTrack BD"`). It uses the real `/api` on
Vercel/local. On **GitHub Pages** (static only, project subpath) the API calls
fail over automatically to `public/countries-fallback.json` and the same
validation/masking/guidance result is produced client-side — identical UX,
relative paths throughout. After changing `lib/countries.js`, regenerate the
fallback:

```bash
node -e "const {COUNTRIES}=require('./lib/countries');require('fs').writeFileSync('public/countries-fallback.json',JSON.stringify({countries:COUNTRIES.map(({adapter,...c})=>c)},null,1))"
```
