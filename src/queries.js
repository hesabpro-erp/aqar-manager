import { matchRows } from './match.js';
import { englishText } from './i18n.js';
import { all, one, run } from './db.js';
import { isoDate, arDate, arWeekday, money, num, todayIso } from './format.js';

export function compactMoney(v) {
  const n = Number(v || 0);
  if (n >= 1000000) return `${(n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1)}M ج`;
  return `${num(n)} ج`;
}

export function priceLabel(row) {
  if (row.purpose === 'بيع') return compactMoney(row.price);
  return `${num(row.rent)} ج/شهر`;
}

// ---------------------------------------------------------------- KPIs
export function kpis() {
  const units = one('SELECT count(*) AS n FROM properties').n;
  const active = one("SELECT count(*) AS n FROM contracts WHERE status = 'ساري'").n;
  const money1 = one(`
    SELECT
      coalesce(sum(amount), 0) AS due,
      coalesce(sum(CASE WHEN status = 'مدفوع' THEN amount ELSE 0 END), 0) AS paid
    FROM invoices`);
  const pct = money1.due ? Math.round((money1.paid / money1.due) * 100) : 0;
  return {
    units,
    active,
    pct,
    due: money1.due,
    paid: money1.paid,
    outstanding: money1.due - money1.paid,
    tenants: one("SELECT count(*) AS n FROM tenants WHERE status = 'نشط'").n,
    owners: one('SELECT count(*) AS n FROM owners').n,
    leads: one("SELECT count(*) AS n FROM leads WHERE stage NOT IN ('عقد','مفقود')").n,
    openTickets: one("SELECT count(*) AS n FROM maintenance WHERE status != 'منجز'").n,
    renewing: one("SELECT count(*) AS n FROM contracts WHERE status = 'قيد التجديد'").n,
    rented: one("SELECT count(*) AS n FROM properties WHERE status = 'مؤجرة'").n,
  };
}

export function dailySeries(days = 14) {
  const rows = all(`
    SELECT day, count(*) AS n FROM appointments
    WHERE day >= date('now', ?) GROUP BY day ORDER BY day`, `-${days - 1} days`);
  const map = new Map(rows.map((r) => [r.day, r.n]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = isoDate(d);
    out.push({ day: key, label: arWeekday(key).slice(0, 3), value: map.get(key) || 0 });
  }
  const max = Math.max(1, ...out.map((o) => o.value));
  return out.map((o, i) => ({ ...o, height: Math.round((o.value / max) * 100), alt: i % 2 === 1 }));
}

// ---------------------------------------------------------------- listings
export function featuredListings(limit = 4) {
  return all(
    `SELECT p.*, o.name AS owner_name, a.name AS agent_name
     FROM properties p JOIN owners o ON o.id = p.owner_id JOIN agents a ON a.id = p.agent_id
     ORDER BY p.views DESC LIMIT ?`,
    limit
  ).map((r) => ({ ...r, priceLabel: priceLabel(r) }));
}

export function listings({ q = '', kind = '', purpose = '', city = '', status = '', limit = 18, offset = 0 } = {}) {
  const where = [];
  const params = [];
  if (kind) { where.push('p.kind = ?'); params.push(kind); }
  if (purpose) { where.push('p.purpose = ?'); params.push(purpose); }
  if (city) { where.push('p.city = ?'); params.push(city); }
  if (status) { where.push('p.status = ?'); params.push(status); }
  const sql = `SELECT p.*, o.name AS owner_name, a.name AS agent_name
    FROM properties p JOIN owners o ON o.id = p.owner_id JOIN agents a ON a.id = p.agent_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY p.id DESC`;
  const rows = all(sql, ...params).map((r) => ({ ...r, priceLabel: priceLabel(r) }));
  // Search matches what the row prints, in either language, and the page reports
  // the number of matches rather than the number of rows it has room for.
  const matched = matchRows(rows, q, (v) => englishText(v));
  const shown = matched.slice(offset, offset + limit);
  shown.total = matched.length;
  return shown;
}

export function listingStats() {
  return one(`
    SELECT count(*) AS total,
      sum(CASE WHEN purpose = 'إيجار' THEN 1 ELSE 0 END) AS rent,
      sum(CASE WHEN purpose = 'بيع' THEN 1 ELSE 0 END) AS sale,
      sum(CASE WHEN status = 'متاحة' THEN 1 ELSE 0 END) AS available,
      sum(CASE WHEN status = 'مؤجرة' THEN 1 ELSE 0 END) AS rented,
      sum(views) AS views
    FROM properties`);
}

export function filterOptions() {
  return {
    kinds: all('SELECT DISTINCT kind FROM properties ORDER BY kind').map((r) => r.kind),
    cities: all('SELECT DISTINCT city FROM properties ORDER BY city').map((r) => r.city),
    statuses: all('SELECT DISTINCT status FROM properties ORDER BY status').map((r) => r.status),
  };
}

export function listing(id) {
  return one(
    `SELECT p.*, o.name AS owner_name, o.phone AS owner_phone, a.name AS agent_name
     FROM properties p JOIN owners o ON o.id = p.owner_id JOIN agents a ON a.id = p.agent_id
     WHERE p.id = ?`,
    id
  );
}

// ---------------------------------------------------------------- leads
export function leads({ stage = '' } = {}, limit = 40, offset = 0) {
  const where = stage ? 'WHERE l.stage = ?' : '';
  const params = stage ? [stage] : [];
  const rows = all(`SELECT l.*, a.name AS agent_name FROM leads l JOIN agents a ON a.id = l.agent_id ${where} ORDER BY l.created_at DESC LIMIT ? OFFSET ?`, ...params, limit, offset);
  rows.total = one(`SELECT count(*) AS n FROM leads l ${where}`, ...params).n;
  return rows;
}

export function leadStats() {
  const rows = all('SELECT stage, count(*) AS n FROM leads GROUP BY stage');
  const map = Object.fromEntries(rows.map((r) => [r.stage, r.n]));
  return {
    map,
    total: rows.reduce((s, r) => s + r.n, 0),
    fresh: map['جديد'] || 0,
    contacted: map['تم التواصل'] || 0,
    viewing: map['معاينة'] || 0,
    won: map['عقد'] || 0,
    lost: map['مفقود'] || 0,
    value: one("SELECT coalesce(sum(budget),0) AS v FROM leads WHERE stage NOT IN ('مفقود')").v,
  };
}

// ---------------------------------------------------------------- appointments
export function appointments(dayIso) {
  return all(
    `SELECT ap.*, p.title AS property_title, p.district, l.name AS lead_name, a.name AS agent_name
     FROM appointments ap JOIN properties p ON p.id = ap.property_id
     LEFT JOIN leads l ON l.id = ap.lead_id JOIN agents a ON a.id = ap.agent_id
     WHERE ap.day = ? ORDER BY ap.time`,
    dayIso
  );
}

export function upcomingAppointments(limit = 8) {
  return all(
    `SELECT ap.*, p.title AS property_title, l.name AS lead_name, a.name AS agent_name
     FROM appointments ap JOIN properties p ON p.id = ap.property_id
     LEFT JOIN leads l ON l.id = ap.lead_id JOIN agents a ON a.id = ap.agent_id
     WHERE ap.day >= date('now') AND ap.status = 'مجدول' ORDER BY ap.day, ap.time LIMIT ?`,
    limit
  );
}

export function weekDays() {
  const out = [];
  for (let i = -1; i < 6; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const key = isoDate(d);
    out.push({ day: key, weekday: arWeekday(key), date: d.getDate(), today: i === 0, count: one('SELECT count(*) AS n FROM appointments WHERE day = ?', key).n });
  }
  return out;
}

// ---------------------------------------------------------------- owners / tenants
export function owners(limit = 40, offset = 0) {
  const rows = all(`
    SELECT o.*, count(p.id) AS units,
      coalesce(sum(CASE WHEN p.status = 'مؤجرة' THEN p.rent ELSE 0 END), 0) AS monthly
    FROM owners o LEFT JOIN properties p ON p.owner_id = o.id
    GROUP BY o.id ORDER BY units DESC LIMIT ? OFFSET ?`, limit, offset);
  rows.total = one('SELECT count(*) AS n FROM owners').n;
  return rows;
}

export function tenants(limit = 40, offset = 0) {
  const rows = all(`
    SELECT t.*, c.ref AS contract_ref, c.rent, c.end_day, p.title AS property_title
    FROM tenants t
    LEFT JOIN contracts c ON c.tenant_id = t.id AND c.status = 'ساري'
    LEFT JOIN properties p ON p.id = c.property_id
    ORDER BY t.since DESC LIMIT ? OFFSET ?`, limit, offset);
  rows.total = one('SELECT count(*) AS n FROM tenants').n;
  return rows;
}

// ---------------------------------------------------------------- contracts
export function contracts({ status = '' } = {}, limit = 45, offset = 0) {
  const where = status ? 'WHERE c.status = ?' : '';
  const params = status ? [status] : [];
  const rows = all(`SELECT c.*, p.title AS property_title, p.district, t.name AS tenant_name, a.name AS agent_name
    FROM contracts c JOIN properties p ON p.id = c.property_id
    JOIN tenants t ON t.id = c.tenant_id JOIN agents a ON a.id = c.agent_id
    ${where}
    ORDER BY c.end_day LIMIT ? OFFSET ?`, ...params, limit, offset);
  rows.total = one(`SELECT count(*) AS n FROM contracts c ${where}`, ...params).n;
  return rows;
}

export function contractStats() {
  return one(`
    SELECT count(*) AS total,
      sum(CASE WHEN status = 'ساري' THEN 1 ELSE 0 END) AS active,
      sum(CASE WHEN status = 'قيد التجديد' THEN 1 ELSE 0 END) AS renewing,
      sum(CASE WHEN status = 'منتهي' THEN 1 ELSE 0 END) AS ended,
      coalesce(sum(CASE WHEN status = 'ساري' THEN rent ELSE 0 END), 0) AS monthly
    FROM contracts`);
}

// ---------------------------------------------------------------- commission
export function commissions(limit = 40, offset = 0) {
  const rows = all(`
    SELECT c.ref, c.commission, c.status, c.start_day, a.name AS agent_name, p.title AS property_title, t.name AS tenant_name
    FROM contracts c JOIN agents a ON a.id = c.agent_id
    JOIN properties p ON p.id = c.property_id JOIN tenants t ON t.id = c.tenant_id
    ORDER BY c.commission DESC LIMIT ? OFFSET ?`, limit, offset);
  rows.total = one('SELECT count(*) AS n FROM contracts').n;
  return rows;
}

export function commissionStats() {
  return all(`
    SELECT a.name AS agent_name, count(c.id) AS deals, coalesce(sum(c.commission),0) AS total, a.target
    FROM agents a LEFT JOIN contracts c ON c.agent_id = a.id
    GROUP BY a.id ORDER BY total DESC`);
}

// ---------------------------------------------------------------- maintenance
export function maintenance({ status = '' } = {}, limit = 45, offset = 0) {
  const where = status ? 'WHERE m.status = ?' : '';
  const params = status ? [status] : [];
  const rows = all(`SELECT m.*, p.title AS property_title, p.district, t.name AS tenant_name
    FROM maintenance m JOIN properties p ON p.id = m.property_id
    LEFT JOIN tenants t ON t.id = m.tenant_id
    ${where}
    ORDER BY CASE m.priority WHEN 'عاجل' THEN 0 WHEN 'مهم' THEN 1 ELSE 2 END, m.opened_at DESC LIMIT ? OFFSET ?`, ...params, limit, offset);
  rows.total = one(`SELECT count(*) AS n FROM maintenance m ${where}`, ...params).n;
  return rows;
}

export function maintenanceStats() {
  return one(`
    SELECT count(*) AS total,
      sum(CASE WHEN status = 'مفتوح' THEN 1 ELSE 0 END) AS open,
      sum(CASE WHEN status = 'جاري' THEN 1 ELSE 0 END) AS doing,
      sum(CASE WHEN status = 'منجز' THEN 1 ELSE 0 END) AS done,
      coalesce(sum(cost), 0) AS cost
    FROM maintenance`);
}

// ---------------------------------------------------------------- reports
export function reportData() {
  const byCity = all(`
    SELECT city, count(*) AS units, coalesce(sum(CASE WHEN status = 'مؤجرة' THEN rent ELSE 0 END),0) AS monthly
    FROM properties GROUP BY city ORDER BY monthly DESC`);
  const byAgent = all(`
    SELECT a.name, count(c.id) AS deals, coalesce(sum(c.commission),0) AS commission
    FROM agents a LEFT JOIN contracts c ON c.agent_id = a.id GROUP BY a.id ORDER BY commission DESC`);
  const byKind = all('SELECT kind, count(*) AS n FROM properties GROUP BY kind ORDER BY n DESC');
  const months = all(`
    SELECT substr(due_day, 1, 7) AS month, sum(amount) AS due,
      sum(CASE WHEN status = 'مدفوع' THEN amount ELSE 0 END) AS paid
    FROM invoices GROUP BY month ORDER BY month DESC LIMIT 6`);
  return { byCity, byAgent, byKind, months: months.reverse() };
}

// ---------------------------------------------------------------- mobile portals
export function agentPortal(agentId) {
  const agent = one('SELECT * FROM agents WHERE id = ?', agentId);
  const today = isoDate(new Date());
  const appointments = all(
    `SELECT ap.*, p.title AS property_title, p.district, l.name AS lead_name
     FROM appointments ap JOIN properties p ON p.id = ap.property_id
     LEFT JOIN leads l ON l.id = ap.lead_id
     WHERE ap.agent_id = ? AND ap.day = ? ORDER BY ap.time`,
    agentId,
    today
  );
  const leads = all("SELECT * FROM leads WHERE agent_id = ? AND stage IN ('جديد','تم التواصل','معاينة') ORDER BY created_at DESC LIMIT 6", agentId);
  const deals = one("SELECT count(*) AS n, coalesce(sum(commission),0) AS c FROM contracts WHERE agent_id = ? AND status = 'ساري'", agentId);
  const next = one(
    `SELECT ap.*, p.title AS property_title FROM appointments ap JOIN properties p ON p.id = ap.property_id
     WHERE ap.agent_id = ? AND ap.day >= date('now') AND ap.status = 'مجدول' ORDER BY ap.day, ap.time LIMIT 1`,
    agentId
  );
  return { agent, today, appointments, leads, deals, next };
}

export function clientPortal(clientId) {
  const tenant = one('SELECT * FROM tenants WHERE id = ?', clientId);
  const contract = one(
    `SELECT c.*, p.title AS property_title, p.district, p.city, p.photo, p.area, p.rooms
     FROM contracts c JOIN properties p ON p.id = c.property_id
     WHERE c.tenant_id = ? ORDER BY c.status = 'ساري' DESC LIMIT 1`,
    clientId
  );
  const invoices = contract
    ? all('SELECT * FROM invoices WHERE contract_id = ? ORDER BY due_day DESC LIMIT 5', contract.id)
    : [];
  const nextInvoice = contract
    ? one("SELECT * FROM invoices WHERE contract_id = ? AND status != 'مدفوع' ORDER BY due_day LIMIT 1", contract.id)
    : null;
  const tickets = all('SELECT * FROM maintenance WHERE tenant_id = ? ORDER BY opened_at DESC LIMIT 4', clientId);
  const listings = all("SELECT * FROM properties WHERE status = 'متاحة' ORDER BY views DESC LIMIT 4");
  return { tenant, contract, invoices, nextInvoice, tickets, listings };
}

export { arDate, money, num };

// ---------------------------------------------------------------- CRUD
export function formOptions() {
  return {
    owners: all('SELECT id, name FROM owners ORDER BY name'),
    agents: all('SELECT id, name FROM agents ORDER BY name'),
    properties: all('SELECT id, title, rent, owner_id, agent_id FROM properties ORDER BY title'),
    tenants: all('SELECT id, name FROM tenants ORDER BY name'),
    kinds: ['شقة', 'فيلا', 'دوبلكس', 'مكتب', 'محل تجاري'],
    purposes: ['إيجار', 'بيع'],
    statuses: ['متاحة', 'مؤجرة', 'محجوزة', 'تحت الصيانة'],
    photos: Array.from({ length: 18 }, (_, i) => `/img/listing-${i + 1}.jpg`),
  };
}

export function nextCode(prefix, table, column) {
  const n = one(`SELECT coalesce(max(id),0) AS m FROM ${table}`).m;
  return `${prefix}-${1000 + n + 1}`;
}

export function createProperty(d) {
  const code = nextCode('AQ', 'properties', 'code');
  const seq = one('SELECT count(*) AS n FROM properties').n;
  run(
    `INSERT INTO properties (code, title, kind, purpose, area, rooms, baths, city, district, address, owner_id, agent_id, rent, price, status, photo, views, listed_at, note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    code,
    d.title,
    d.kind,
    d.purpose,
    d.area,
    d.rooms,
    d.baths,
    d.city,
    d.district,
    d.address,
    d.owner_id,
    d.agent_id,
    d.rent,
    d.price,
    d.status,
    d.photo || `/img/listing-${(seq % 18) + 1}.jpg`,
    todayIso(),
    d.note || ''
  );
  return one('SELECT * FROM properties WHERE code = ?', code);
}

export function deleteProperty(id) {
  const contracts = one('SELECT count(*) AS n FROM contracts WHERE property_id = ?', id).n;
  if (contracts) return { error: 'لا يمكن حذف وحدة عليها عقود سارية أو مؤرشفة' };
  run('DELETE FROM appointments WHERE property_id = ?', id);
  run('DELETE FROM maintenance WHERE property_id = ?', id);
  run('DELETE FROM invoices WHERE property_id = ?', id);
  run('DELETE FROM properties WHERE id = ?', id);
  return { ok: true };
}

export function createContract(d) {
  const ref = nextCode('CT', 'contracts', 'ref');
  run(
    `INSERT INTO contracts (ref, property_id, tenant_id, agent_id, start_day, end_day, rent, deposit, commission, status, renew, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    ref,
    d.property_id,
    d.tenant_id,
    d.agent_id,
    d.start_day,
    d.end_day,
    d.rent,
    d.deposit,
    Math.round(Number(d.rent) * 0.25),
    d.status,
    todayIso()
  );
  const contract = one('SELECT * FROM contracts WHERE ref = ?', ref);
  // every contract opens with its first rent invoice
  const n = one('SELECT coalesce(max(id),0) AS m FROM invoices').m;
  run(
    `INSERT INTO invoices (ref, contract_id, property_id, kind, title, amount, due_day, paid_day, method, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, '', ?)`,
    `INV-${7700 + n + 1}`,
    contract.id,
    d.property_id,
    'إيجار',
    'إيجار أول شهر',
    d.rent,
    d.start_day,
    'مستحق'
  );
  run("UPDATE properties SET status = 'مؤجرة' WHERE id = ?", d.property_id);
  return contract;
}

export function deleteContract(id) {
  const contract = one('SELECT * FROM contracts WHERE id = ?', id);
  if (!contract) return { error: 'العقد غير موجود' };
  const invoices = one('SELECT count(*) AS n FROM invoices WHERE contract_id = ?', id).n;
  if (invoices) return { error: `العقد عليه ${invoices} فاتورة، أرشفه بدل حذفه` };
  run('DELETE FROM contracts WHERE id = ?', id);
  return { ok: true };
}

export function deleteUser(id) {
  run('DELETE FROM users WHERE id = ?', id);
  return { ok: true };
}

export function countAdmins() {
  return one("SELECT count(*) AS n FROM users WHERE role = 'admin'").n;
}
