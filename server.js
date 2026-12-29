import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { one, all, run, isSeeded, getSetting, setSetting } from './src/db.js';
import { seed } from './src/seed.js';
import { verifyPassword, signSession, readSession, hashPassword } from './src/auth.js';
import { setLang, langFromRequest, setPath, langCookie } from './src/i18n.js';
import * as q from './src/queries.js';
import { landingPage } from './src/views/landing.js';
import { loginPage } from './src/views/login.js';
import * as admin from './src/views/admin.js';
import { getLang } from './src/i18n.js';
import { agentAppPage, clientAppPage } from './src/views/mobile.js';
import { todayIso, isoDate } from './src/format.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3000);

if (!isSeeded()) {
  seed();
  console.log('seeded demo database');
}

// the demo-data footer line is gone from every surface; clean existing databases too
run("UPDATE settings SET value = 'كل الحقوق محفوظة.' WHERE key = 'footer_note' AND value LIKE '%تجريبية%'"); // footer_note_migrated

const MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const session = readSession(parseCookies(req.headers.cookie || '').aq_session);
  if (!session) return null;
  return one('SELECT * FROM users WHERE id = ?', session.uid) || null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 1e6) req.destroy();
    });
    req.on('end', () => resolve(new URLSearchParams(raw)));
    req.on('error', reject);
  });
}

let langCookieHeader = null;

const redirect = (res, location, headers = {}) => {
  const extra = langCookieHeader ? { 'Set-Cookie': langCookieHeader } : {};
  const merged = { ...extra, ...headers };
  if (extra['Set-Cookie'] && headers['Set-Cookie']) merged['Set-Cookie'] = [extra['Set-Cookie'], headers['Set-Cookie']];
  res.writeHead(302, { Location: location, ...merged });
  res.end();
};

function errorShell(status, mark) {
  const en = getLang() === 'en';
  const dir = en ? 'ltr' : 'rtl';
  const title = status === 404 ? (en ? 'Page not found' : 'الصفحة غير موجودة') : (en ? 'Something went wrong' : 'خطأ غير متوقع');
  const body = status === 404
    ? (en ? 'This link does not exist or has moved. Start again from the home page.' : 'الرابط ده مش موجود أو اتنقل. ارجع للرئيسية وابدأ من هناك.')
    : (en ? 'That did not go through. Try again, and contact support if it keeps happening.' : 'العملية ما تمتش. جرّب تاني، ولو المشكلة كررت كلّم الدعم.');
  return `<!doctype html><html lang="${en ? 'en' : 'ar'}" dir="${dir}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<style>body{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:#f6f8fc;color:#0f172a;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px}
.box{background:#fff;border:1px solid #e3e9f1;border-radius:16px;padding:28px 32px;max-width:460px;text-align:center;box-shadow:0 18px 40px rgba(15,23,42,.08)}
.mark{display:flex;justify-content:center;margin-bottom:14px}
h1{font-size:20px;margin:0 0 8px}p{margin:0;color:#475569;line-height:1.7;font-size:14px}
a{display:inline-block;margin-top:18px;color:#0f766e;font-weight:600;text-decoration:none}</style></head>
<body><div class="box"><div class="mark">${mark}</div><h1>${title}</h1>
<p>${body}</p>
<a href="/">${en ? 'Back to home' : 'رجوع للرئيسية'}</a></div></body></html>`;
}

const ERROR_MARK = `<svg width="44" height="44" viewBox="0 0 40 40" role="img" aria-label="Aqar Manager"><rect width="40" height="40" rx="11" fill="#0b4f47"/><path d="M11 27.5V17.6L20 11l9 6.6v9.9" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 27.5v-5.1a3 3 0 0 1 6 0v5.1" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="8" r="1.7" fill="#ffffff"/></svg>`;

function notFoundPage() {
  return errorShell(404, ERROR_MARK);
}

function errorPage() {
  return errorShell(500, ERROR_MARK);
}


const sendHtml = (res, html, status = 200) => {
  const headers = { 'Content-Type': 'text/html; charset=utf-8' };
  if (langCookieHeader) headers['Set-Cookie'] = langCookieHeader;
  res.writeHead(status, headers);
  res.end(html);
};

function serveStatic(req, res, pathname) {
  const file = path.join(PUBLIC_DIR, pathname.replace(/^\/+/, ''));
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': path.extname(file) === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
    'Content-Length': body.length,
  });
  res.end(body);
  return true;
}

function homeFor(user) {
  if (!user) return '/login';
  if (user.role === 'agent') return '/m/agent';
  if (user.role === 'client') return '/m/client';
  return '/app';
}

function setSession(user) {
  const token = signSession({ uid: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
  return `aq_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`;
}

function settings() {
  return {
    brand_name: getSetting('brand_name', 'Aqar Manager'),
    support_phone: getSetting('support_phone', '0100 774 2211'),
    collection_target: getSetting('collection_target', '95'),
  };
}

function landingPayload() {
  return {
    kpis: q.kpis(),
    series: q.dailySeries(14),
    featured: q.featuredListings(4),
    rentals: q.listings({ purpose: 'إيجار', limit: 4 }),
    sales: q.listings({ purpose: 'بيع', limit: 4 }),
  };
}

// An unknown filter value gets a sentence, not a silent empty list: the reader
// has to know the value is not one this list has, not that nothing matched.
function unknownFilter(value, allowed) {
  if (!value || allowed.includes(value)) return '';
  return getLang() === 'en'
    ? `"${value}" is not a value this list has, so nothing is shown.`
    : `«${value}» مش قيمة موجودة في القايمة، عشان كده مفيش نتائج.`;
}

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { pathname = url.pathname; }
  const msg = url.searchParams.get('msg') || '';
  const err = url.searchParams.get('err') || '';

  const lang = setLang(langFromRequest(req, url));
  langCookieHeader = url.searchParams.has('lang') ? langCookie(lang) : null;
  const cleanParams = new URLSearchParams(url.search);
  cleanParams.delete('lang');
  const qs = cleanParams.toString();
  setPath(pathname + (qs ? `?${qs}` : ''));

  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, units: one('SELECT count(*) AS n FROM properties').n }));
    return;
  }

  if (serveStatic(req, res, pathname)) return;

  const user = currentUser(req);

  try {
    if (pathname === '/' && req.method === 'GET') {
      sendHtml(res, landingPage(landingPayload()));
      return;
    }

    if (pathname === '/login' && req.method === 'GET') {
      if (user) return redirect(res, homeFor(user));
      sendHtml(res, loginPage({ kpis: q.kpis(), next: url.searchParams.get('next') || '' }));
      return;
    }

    if (pathname === '/login' && req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.get('email') || '').trim().toLowerCase();
      const found = one('SELECT * FROM users WHERE lower(email) = ?', email);
      if (!found || !verifyPassword(String(body.get('password') || ''), found.password_hash)) {
        sendHtml(res, loginPage({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', kpis: q.kpis() }), 401);
        return;
      }
      redirect(res, body.get('next') || homeFor(found), { 'Set-Cookie': setSession(found) });
      return;
    }

    if (pathname.startsWith('/login/demo/') && req.method === 'GET') {
      const target = one('SELECT * FROM users WHERE role = ?', pathname.split('/').pop());
      if (!target) return redirect(res, '/login');
      redirect(res, homeFor(target), { 'Set-Cookie': setSession(target) });
      return;
    }

    if (pathname === '/logout') {
      redirect(res, '/', { 'Set-Cookie': 'aq_session=; Path=/; HttpOnly; Max-Age=0' });
      return;
    }

    // ------------------------------------------------ dashboard (admin)
    if (pathname.startsWith('/app')) {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin') return redirect(res, homeFor(user));

      const delMatch = pathname.match(/^\/app\/listings\/(\d+)\/delete$/);
      if (delMatch && req.method === 'POST') {
        const result = q.deleteProperty(Number(delMatch[1]));
        if (result.error) return redirect(res, '/app/listings?err=' + encodeURIComponent(result.error));
        return redirect(res, '/app/listings?msg=' + encodeURIComponent('تم حذف الوحدة'));
      }

      if (pathname === '/app/listings/new' && req.method === 'GET') {
        sendHtml(res, admin.propertyFormPage({ user, opts: q.formOptions(), values: {} }));
        return;
      }

      if (pathname === '/app/listings' && req.method === 'POST') {
        const body = await readBody(req);
        const values = Object.fromEntries(body.entries());
        const opts = q.formOptions();
        const required = ['title', 'kind', 'purpose', 'city', 'district'];
        const missing = required.filter((k) => !String(values[k] || '').trim());
        if (missing.length || !Number(values.area)) {
          return sendHtml(
            res,
            admin.propertyFormPage({ user, opts, values, error: 'لازم تعبي الحقول المطلوبة: العنوان، النوع، الغرض، المدينة، الحي، والمساحة' }),
            400
          );
        }
        q.createProperty({
          title: String(values.title).trim(),
          kind: values.kind,
          purpose: values.purpose,
          area: Number(values.area || 0),
          rooms: Number(values.rooms || 0),
          baths: Number(values.baths || 0),
          city: String(values.city).trim(),
          district: String(values.district).trim(),
          address: String(values.address || '').trim(),
          owner_id: Number(values.owner_id || (opts.owners[0] || {}).id || 1),
          agent_id: Number(values.agent_id || (opts.agents[0] || {}).id || 1),
          rent: Number(values.rent || 0),
          price: Number(values.price || 0),
          status: values.status || 'متاحة',
          photo: values.photo || '/img/listing-1.jpg',
          note: String(values.note || '').trim(),
        });
        return redirect(res, '/app/listings?msg=' + encodeURIComponent('تمت إضافة الوحدة'));
      }

      const contractDel = pathname.match(/^\/app\/contracts\/(\d+)\/delete$/);
      if (contractDel && req.method === 'POST') {
        const result = q.deleteContract(Number(contractDel[1]));
        if (result && result.error) return redirect(res, '/app/contracts?err=' + encodeURIComponent(result.error));
        return redirect(res, '/app/contracts?msg=' + encodeURIComponent('تم حذف العقد'));
      }

      if (pathname === '/app/contracts/new' && req.method === 'GET') {
        sendHtml(res, admin.contractFormPage({ user, opts: q.formOptions(), values: {} }));
        return;
      }

      if (pathname === '/app/contracts' && req.method === 'POST') {
        const body = await readBody(req);
        const values = Object.fromEntries(body.entries());
        const opts = q.formOptions();
        const propertyOk = values.property_id && one('SELECT id FROM properties WHERE id = ?', Number(values.property_id));
        const tenantOk = values.tenant_id && one('SELECT id FROM tenants WHERE id = ?', Number(values.tenant_id));
        if (values.property_id && !propertyOk) {
          return sendHtml(res, admin.contractFormPage({ user, opts, values, error: 'الوحدة غير موجودة، اختار وحدة من القائمة' }), 400);
        }
        if (values.tenant_id && !tenantOk) {
          return sendHtml(res, admin.contractFormPage({ user, opts, values, error: 'المستأجر غير موجود، اختار مستأجر من القائمة' }), 400);
        }
        if (!values.property_id || !values.tenant_id || !values.start_day || !values.end_day || !Number(values.rent)) {
          return sendHtml(res, admin.contractFormPage({ user, opts, values, error: 'لازم تختار الوحدة والمستأجر وتكتب التواريخ والإيجار' }), 400);
        }
        q.createContract({
          property_id: Number(values.property_id),
          tenant_id: Number(values.tenant_id),
          agent_id: Number(values.agent_id || (opts.agents[0] || {}).id || 1),
          start_day: values.start_day,
          end_day: values.end_day,
          rent: Number(values.rent),
          deposit: Number(values.deposit || 0),
          status: values.status || 'ساري',
        });
        return redirect(res, '/app/contracts?msg=' + encodeURIComponent('تمت إضافة العقد'));
      }

      if (pathname === '/app/admin/users' && req.method === 'POST') {
        const body = await readBody(req);
        const name = String(body.get('name') || '').trim();
        const email = String(body.get('email') || '').trim().toLowerCase();
        const password = String(body.get('password') || '');
        const role = ['admin', 'agent', 'client'].includes(String(body.get('role'))) ? String(body.get('role')) : 'agent';
        const jobTitle = String(body.get('job_title') || '').trim() || (role === 'admin' ? 'مدير النظام' : role === 'agent' ? 'مندوب عقاري' : 'عميل');
        let problem = '';
        if (!name || !email) problem = 'الاسم والبريد الإلكتروني مطلوبين';
        else if (password.length < 6) problem = 'كلمة المرور لازم 6 حروف على الأقل';
        else if (one('SELECT id FROM users WHERE lower(email) = ?', email)) problem = 'البريد مستخدم بالفعل';
        if (problem) {
          return sendHtml(
            res,
            admin.adminPage({ user, settings: settings(), users: all('SELECT * FROM users ORDER BY id'), error: problem }),
            400
          );
        }
        run(
          "INSERT INTO users (name, email, password_hash, role, job_title, phone, photo, agent_id, client_id) VALUES (?, ?, ?, ?, ?, '', '', NULL, NULL)",
          name,
          email,
          hashPassword(password),
          role,
          jobTitle
        );
        return redirect(res, '/app/admin?msg=' + encodeURIComponent('تمت إضافة الحساب'));
      }

      const userDel = pathname.match(/^\/app\/admin\/users\/(\d+)\/delete$/);
      if (userDel && req.method === 'POST') {
        const targetId = Number(userDel[1]);
        const target = one('SELECT * FROM users WHERE id = ?', targetId);
        let problem = '';
        if (!target) problem = 'الحساب غير موجود';
        else if (target.id === user.id) problem = 'لا يمكنك حذف حسابك الحالي';
        else if (target.role === 'admin' && q.countAdmins() <= 1) problem = 'لا يمكن حذف آخر مدير في النظام';
        if (problem) return redirect(res, '/app/admin?err=' + encodeURIComponent(problem));
        q.deleteUser(targetId);
        return redirect(res, '/app/admin?msg=' + encodeURIComponent('تم حذف الحساب'));
      }

      if (pathname === '/app') {
        sendHtml(
          res,
          admin.dashboardPage({
            user,
            kpis: q.kpis(),
            series: q.dailySeries(14),
            featured: q.featuredListings(4),
            upcoming: q.upcomingAppointments(6),
            flash: msg,
          })
        );
        return;
      }

      if (pathname === '/app/listings') {
        let page = Math.max(1, Number(url.searchParams.get('page') || 1));
        const filters = {
          q: url.searchParams.get('q') || '',
          kind: url.searchParams.get('kind') || '',
          purpose: url.searchParams.get('purpose') || '',
          city: url.searchParams.get('city') || '',
          status: url.searchParams.get('status') || '',
        };
        const pageSize = 18;
        let fetched = q.listings({ ...filters, limit: pageSize, offset: (page - 1) * pageSize });
        const lastPage = Math.max(1, Math.ceil((fetched.total || 0) / pageSize));
        if (page > lastPage) { page = lastPage; fetched = q.listings({ ...filters, limit: pageSize, offset: (page - 1) * pageSize }); }
        const opts = q.filterOptions();
        const badFilter = unknownFilter(filters.kind, opts.kinds) || unknownFilter(filters.city, opts.cities) || unknownFilter(filters.status, opts.statuses) || unknownFilter(filters.purpose, ['إيجار', 'بيع']);
        sendHtml(
          res,
          admin.listingsPage({
            user,
            rows: fetched,
            stats: q.listingStats(),
            opts,
            filters,
            flash: msg,
            error: err || badFilter,
            page,
            pageSize,
          })
        );
        return;
      }

      if (pathname === '/app/search') {
        const filters = {
          q: url.searchParams.get('q') || '',
          kind: url.searchParams.get('kind') || '',
          city: url.searchParams.get('city') || '',
        };
        let page = Math.max(1, Number(url.searchParams.get('page') || 1));
        const pageSize = 40;
        let searchRows = q.listings({ ...filters, limit: pageSize, offset: (page - 1) * pageSize });
        const lastPage = Math.max(1, Math.ceil((searchRows.total || 0) / pageSize));
        if (page > lastPage) { page = lastPage; searchRows = q.listings({ ...filters, limit: pageSize, offset: (page - 1) * pageSize }); }
        sendHtml(
          res,
          admin.searchPage({ user, rows: searchRows, page, pageSize, stats: q.listingStats(), opts: q.filterOptions(), filters, flash: msg, error: unknownFilter(filters.kind, q.filterOptions().kinds) || unknownFilter(filters.city, q.filterOptions().cities) })
        );
        return;
      }

      if (pathname === '/app/leads') {
        const stage = url.searchParams.get('stage') || '';
        let page = Math.max(1, Number(url.searchParams.get('page') || 1));
        const pageSize = 40;
        let rows = q.leads({ stage }, pageSize, (page - 1) * pageSize);
        const lastPage = Math.max(1, Math.ceil((rows.total || 0) / pageSize));
        if (page > lastPage) { page = lastPage; rows = q.leads({ stage }, pageSize, (page - 1) * pageSize); }
        sendHtml(res, admin.leadsPage({ user, rows, page, pageSize, stats: q.leadStats(), stage, flash: msg, error: unknownFilter(stage, Object.keys(q.leadStats().map)) }));
        return;
      }

      if (pathname === '/app/appointments') {
        const day = url.searchParams.get('day') || todayIso();
        sendHtml(res, admin.appointmentsPage({ user, days: q.weekDays(), rows: q.appointments(day), day, flash: msg }));
        return;
      }

      if (pathname === '/app/owners') {
        let page = Math.max(1, Number(url.searchParams.get('page') || 1));
        const pageSize = 40;
        let rows = q.owners(pageSize, (page - 1) * pageSize);
        const lastPage = Math.max(1, Math.ceil((rows.total || 0) / pageSize));
        if (page > lastPage) { page = lastPage; rows = q.owners(pageSize, (page - 1) * pageSize); }
        const units = rows.reduce((s, o) => s + o.units, 0);
        const monthly = rows.reduce((s, o) => s + o.monthly, 0);
        sendHtml(res, admin.ownersPage({ user, rows, page, pageSize, kpis: { units, monthly }, flash: msg }));
        return;
      }

      if (pathname === '/app/tenants') {
        let page = Math.max(1, Number(url.searchParams.get('page') || 1));
        const pageSize = 40;
        let rows = q.tenants(pageSize, (page - 1) * pageSize);
        const lastPage = Math.max(1, Math.ceil((rows.total || 0) / pageSize));
        if (page > lastPage) { page = lastPage; rows = q.tenants(pageSize, (page - 1) * pageSize); }
        const stats = {
          total: one('SELECT count(*) AS n FROM tenants').n,
          active: one("SELECT count(*) AS n FROM tenants WHERE status = 'نشط'").n,
          withContract: one("SELECT count(DISTINCT tenant_id) AS n FROM contracts WHERE status = 'ساري'").n,
          monthly: one("SELECT coalesce(sum(rent),0) AS v FROM contracts WHERE status = 'ساري'").v,
        };
        sendHtml(res, admin.tenantsPage({ user, rows, page, pageSize, stats, flash: msg }));
        return;
      }

      if (pathname === '/app/contracts') {
        const status = url.searchParams.get('status') || '';
        let page = Math.max(1, Number(url.searchParams.get('page') || 1));
        const pageSize = 45;
        let rows = q.contracts({ status }, pageSize, (page - 1) * pageSize);
        const lastPage = Math.max(1, Math.ceil((rows.total || 0) / pageSize));
        if (page > lastPage) { page = lastPage; rows = q.contracts({ status }, pageSize, (page - 1) * pageSize); }
        sendHtml(res, admin.contractsPage({ user, rows, page, pageSize, stats: q.contractStats(), status, flash: msg, error: unknownFilter(status, ['ساري', 'منتهي']) }));
        return;
      }

      if (pathname === '/app/commission') {
        let page = Math.max(1, Number(url.searchParams.get('page') || 1));
        const pageSize = 40;
        let rows = q.commissions(pageSize, (page - 1) * pageSize);
        const lastPage = Math.max(1, Math.ceil((rows.total || 0) / pageSize));
        if (page > lastPage) { page = lastPage; rows = q.commissions(pageSize, (page - 1) * pageSize); }
        sendHtml(res, admin.commissionPage({ user, rows, page, pageSize, byAgent: q.commissionStats(), flash: msg }));
        return;
      }

      if (pathname === '/app/maintenance') {
        const status = url.searchParams.get('status') || '';
        let page = Math.max(1, Number(url.searchParams.get('page') || 1));
        const pageSize = 45;
        let rows = q.maintenance({ status }, pageSize, (page - 1) * pageSize);
        const lastPage = Math.max(1, Math.ceil((rows.total || 0) / pageSize));
        if (page > lastPage) { page = lastPage; rows = q.maintenance({ status }, pageSize, (page - 1) * pageSize); }
        sendHtml(res, admin.maintenancePage({ user, rows, page, pageSize, stats: q.maintenanceStats(), status, flash: msg, error: unknownFilter(status, ['مفتوح', 'جاري', 'منجز']) }));
        return;
      }

      if (pathname === '/app/reports') {
        const kpis = q.kpis();
        sendHtml(
          res,
          admin.reportsPage({ user, data: q.reportData(), kpis: { ...kpis, rented: one("SELECT count(*) AS n FROM properties WHERE status = 'مؤجرة'").n }, flash: msg })
        );
        return;
      }

      if (pathname === '/app/admin' && req.method === 'GET') {
        sendHtml(res, admin.adminPage({ user, settings: settings(), users: all('SELECT * FROM users ORDER BY id'), flash: msg, error: err }));
        return;
      }

      if (pathname === '/app/admin' && req.method === 'POST') {
        const body = await readBody(req);
        setSetting('brand_name', String(body.get('brand_name') || 'Aqar Manager'));
        setSetting('support_phone', String(body.get('support_phone') || ''));
        setSetting('collection_target', String(body.get('collection_target') || '95'));
        redirect(res, '/app/admin?msg=' + encodeURIComponent('تم حفظ الإعدادات'));
        return;
      }

      return sendHtml(res, notFoundPage(), 404);
    }

    // ------------------------------------------------ agent app
    if (pathname.startsWith('/m/agent')) {
      if (!user) return redirect(res, '/login?next=/m/agent');
      if (user.role !== 'agent') return redirect(res, homeFor(user));
      const portal = q.agentPortal(user.agent_id);

      if (pathname === '/m/agent/visit' && req.method === 'POST') {
        const body = await readBody(req);
        const id = Number(body.get('appointment_id') || 0);
        const ap = one('SELECT * FROM appointments WHERE id = ?', id);
        if (ap) {
          run("UPDATE appointments SET status = 'تم', note = ? WHERE id = ?", String(body.get('note') || ''), id);
          const lead = ap.lead_id ? one('SELECT * FROM leads WHERE id = ?', ap.lead_id) : null;
          if (lead && lead.stage !== 'عقد') run("UPDATE leads SET stage = 'معاينة' WHERE id = ?", lead.id);
          redirect(res, '/m/agent?msg=' + encodeURIComponent('اتسجلت المعاينة'));
          return;
        }
        redirect(res, '/m/agent?err=' + encodeURIComponent('الموعد غير موجود'));
        return;
      }

      sendHtml(res, agentAppPage({ user, portal, act: url.searchParams.get('act') || '', flash: msg, error: err }));
      return;
    }

    // ------------------------------------------------ client app
    if (pathname.startsWith('/m/client')) {
      if (!user) return redirect(res, '/login?next=/m/client');
      if (user.role !== 'client') return redirect(res, homeFor(user));
      const portal = q.clientPortal(user.client_id);

      if (pathname === '/m/client/pay' && req.method === 'POST') {
        const body = await readBody(req);
        const id = Number(body.get('invoice_id') || 0);
        const inv = one('SELECT * FROM invoices WHERE id = ?', id);
        if (inv) {
          run("UPDATE invoices SET status = 'مدفوع', paid_day = ?, method = 'محفظة إلكترونية' WHERE id = ?", todayIso(), id);
          redirect(res, '/m/client?msg=' + encodeURIComponent('تم دفع الفاتورة'));
          return;
        }
        redirect(res, '/m/client?err=' + encodeURIComponent('الفاتورة غير موجودة'));
        return;
      }

      if (pathname === '/m/client/request' && req.method === 'POST') {
        const body = await readBody(req);
        const c = portal.contract;
        const n = one('SELECT coalesce(max(id),0) AS m FROM maintenance').m;
        run(
          'INSERT INTO maintenance (ref, property_id, tenant_id, kind, description, priority, status, cost, assignee, opened_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)',
          `MT-${4400 + n + 1}`,
          c ? c.property_id : 1,
          user.client_id,
          String(body.get('kind') || 'سباكة'),
          String(body.get('description') || ''),
          'مهم',
          'مفتوح',
          'فريق الصيانة الداخلي',
          todayIso()
        );
        redirect(res, '/m/client?msg=' + encodeURIComponent('تم إرسال طلب الصيانة'));
        return;
      }

      if (pathname === '/m/client/book' && req.method === 'POST') {
        const body = await readBody(req);
        const pid = Number(body.get('property_id') || 0);
        const prop = one('SELECT * FROM properties WHERE id = ?', pid);
        if (prop) {
          const n = one('SELECT coalesce(max(id),0) AS m FROM appointments').m;
          const lead = one('SELECT id FROM leads ORDER BY id DESC LIMIT 1');
          run(
            'INSERT INTO appointments (ref, lead_id, property_id, agent_id, day, time, kind, status, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            `AP-${3600 + n + 1}`,
            lead ? lead.id : null,
            pid,
            prop.agent_id,
            String(body.get('day') || todayIso()),
            String(body.get('time') || '17:00'),
            'معاينة',
            'مجدول',
            'طلب من تطبيق العميل'
          );
          redirect(res, '/m/client?msg=' + encodeURIComponent('تم طلب المعاينة'));
          return;
        }
        redirect(res, '/m/client?err=' + encodeURIComponent('الوحدة غير متاحة'));
        return;
      }

      sendHtml(res, clientAppPage({ user, portal, act: url.searchParams.get('act') || '', flash: msg, error: err }));
      return;
    }

    sendHtml(res, notFoundPage(), 404);
  } catch (e) {
    console.error('[error]', req.method, req.url, e && e.message);
    if (!res.headersSent) sendHtml(res, errorPage(), 500);
  }
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((e) => {
    console.error('[error]', req.method, req.url, e && e.message);
    if (res.headersSent) { try { res.end(); } catch {} return; }
    sendHtml(res, errorPage(), 500);
  });
});

server.listen(PORT, () => console.log(`Aqar Manager on http://localhost:${PORT}`));
