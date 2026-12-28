import { db, createSchema, run, one, setSetting } from './db.js';
import { hashPassword } from './auth.js';
import { isoDate } from './format.js';

// deterministic PRNG so every reseed produces the same demo data
let seedState = 20260712;
function rnd() {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296;
  return seedState / 4294967296;
}
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const between = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const day = (offset) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return isoDate(d);
};

const CITIES = [
  ['القاهرة', 'المعادي'],
  ['القاهرة', 'مدينة نصر'],
  ['القاهرة', 'التجمع الخامس'],
  ['الجيزة', 'الشيخ زايد'],
  ['الجيزة', 'الدقي'],
  ['الإسكندرية', 'سموحة'],
  ['المنصورة', 'المشاية'],
  ['أسيوط', 'الوليدية'],
];

const FIRST = ['أحمد', 'محمود', 'مصطفى', 'كريم', 'هشام', 'شريف', 'عمرو', 'طارق', 'وليد', 'سامح', 'منى', 'سارة', 'نورهان', 'دينا', 'هبة', 'رانيا', 'ياسمين', 'مي', 'أمل', 'فاطمة'];
const LAST = ['عبد الرحمن', 'السيد', 'فؤاد', 'شاكر', 'الشرقاوي', 'منصور', 'حسنين', 'الجندي', 'رمضان', 'عبد العاطي', 'الشامي', 'بدوي', 'قنديل', 'سليمان', 'الطحاوي'];
const person = () => `${pick(FIRST)} ${pick(LAST)}`;
const phone = () => `01${pick(['0', '1', '2'])} ${between(200, 999)} ${between(1000, 9999)}`.replace(/(\d{4})$/, (m) => m);

const LISTING_PHOTOS = [
  '/img/listing-1.jpg', '/img/listing-2.jpg', '/img/listing-3.jpg', '/img/listing-4.jpg',
  '/img/listing-5.jpg', '/img/listing-6.jpg', '/img/listing-7.jpg', '/img/listing-8.jpg',
  '/img/listing-9.jpg', '/img/listing-10.jpg',
];
const PEOPLE = ['/img/p-1.jpg', '/img/p-2.jpg', '/img/p-3.jpg', '/img/p-4.jpg', '/img/p-5.jpg', '/img/p-6.jpg', '/img/p-7.jpg', '/img/p-8.jpg'];

const KINDS = [
  { kind: 'شقة', base: 9000, area: [90, 180], rooms: [2, 4], photo: 0 },
  { kind: 'فيلا', base: 28000, area: [240, 420], rooms: [4, 6], photo: 3 },
  { kind: 'دوبلكس', base: 20000, area: [180, 300], rooms: [3, 5], photo: 5 },
  { kind: 'مكتب', base: 16000, area: [80, 240], rooms: [2, 5], photo: 6 },
  { kind: 'محل تجاري', base: 18000, area: [40, 120], rooms: [1, 2], photo: 8 },
];

export function seed() {
  createSchema();
  db.exec(`
    DELETE FROM maintenance; DELETE FROM appointments; DELETE FROM leads;
    DELETE FROM invoices; DELETE FROM contracts; DELETE FROM tenants;
    DELETE FROM properties; DELETE FROM agents; DELETE FROM owners;
    DELETE FROM users; DELETE FROM settings;
  `);

  setSetting('brand_name', 'Aqar Manager');
  setSetting('support_phone', '0100 774 2211');
  setSetting('footer_note', 'بيانات تجريبية للعرض.');
  setSetting('collection_target', '95');

  // ---- owners ----
  const ownerIds = [];
  for (let i = 0; i < 26; i++) {
    const [city] = pick(CITIES);
    const res = run(
      'INSERT INTO owners (name, phone, email, city, photo, since, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
      person(),
      phone(),
      `owner${i + 1}@aqar.example`,
      city,
      PEOPLE[i % PEOPLE.length],
      day(-between(200, 1400)),
      pick(['مالك لعدة وحدات', 'بيتعامل معانا من سنين', 'بيفضل الإيجار السنوي', ''])
    );
    ownerIds.push(Number(res.lastInsertRowid));
  }

  // ---- agents ----
  const agentIds = [];
  const AGENT_NAMES = ['أحمد فتحي', 'منى خالد', 'طارق سليم', 'دينا رمزي', 'حسام الدين'];
  const AREAS = ['المعادي ومدينة نصر', 'التجمع والشيخ زايد', 'الدقي والمهندسين', 'الإسكندرية', 'الصعيد وأسيوط'];
  AGENT_NAMES.forEach((name, i) => {
    const res = run(
      'INSERT INTO agents (name, phone, email, area, photo, target, hired_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      name,
      phone(),
      `agent${i + 1}@aqar.example`,
      AREAS[i],
      PEOPLE[(i + 2) % PEOPLE.length],
      [34, 28, 30, 22, 20][i],
      day(-between(300, 1200))
    );
    agentIds.push(Number(res.lastInsertRowid));
  });

  // ---- properties: exactly 420 units ----
  const TOTAL = 420;
  const featured = [
    { title: 'شقة 140م في المعادي', kind: 'شقة', purpose: 'إيجار', area: 140, rooms: 3, baths: 2, city: 'القاهرة', district: 'المعادي', rent: 12000, price: 0, views: 486 },
    { title: 'فيلا 300م في الشيخ زايد', kind: 'فيلا', purpose: 'بيع', area: 300, rooms: 5, baths: 4, city: 'الجيزة', district: 'الشيخ زايد', rent: 0, price: 6500000, views: 402 },
    { title: 'محل تجاري على المحور', kind: 'محل تجاري', purpose: 'إيجار', area: 65, rooms: 1, baths: 1, city: 'القاهرة', district: 'مدينة نصر', rent: 25000, price: 0, views: 355 },
    { title: 'دوبلكس 220م في التجمع', kind: 'دوبلكس', purpose: 'بيع', area: 220, rooms: 4, baths: 3, city: 'القاهرة', district: 'التجمع الخامس', rent: 0, price: 3200000, views: 318 },
  ];

  const propIds = [];
  const insertProp = (p, i) => {
    const res = run(
      `INSERT INTO properties (code, title, kind, purpose, area, rooms, baths, city, district, address, owner_id, agent_id, rent, price, status, photo, views, listed_at, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      `AQ-${1001 + i}`,
      p.title,
      p.kind,
      p.purpose,
      p.area,
      p.rooms,
      p.baths,
      p.city,
      p.district,
      `${between(2, 60)} شارع ${pick(['النيل', 'الهرم', 'الجمهورية', 'المشروع', 'الثورة', 'السلام', 'الحرية', 'الجيش'])}`,
      p.owner_id,
      p.agent_id,
      p.rent,
      p.price,
      p.status,
      p.photo,
      p.views,
      p.listed_at,
      p.note || ''
    );
    propIds.push(Number(res.lastInsertRowid));
  };

  featured.forEach((f, i) => {
    const [city, district] = [f.city, f.district];
    insertProp(
      {
        ...f,
        title: f.title,
        city,
        district,
        owner_id: ownerIds[i % ownerIds.length],
        agent_id: agentIds[i % agentIds.length],
        status: 'متاحة',
        photo: LISTING_PHOTOS[[0, 3, 8, 5][i]],
        listed_at: day(-between(4, 18)),
      },
      i
    );
  });

  for (let i = featured.length; i < TOTAL; i++) {
    const k = pick(KINDS);
    const [city, district] = pick(CITIES);
    const purpose = rnd() < 0.72 ? 'إيجار' : 'بيع';
    const area = between(k.area[0], k.area[1]);
    const rent = Math.round((k.base * (area / 140) * (0.85 + rnd() * 0.5)) / 500) * 500;
    const price = Math.round((rent * between(140, 210)) / 50000) * 50000;
    const roll = rnd();
    const status = roll < 0.5 ? 'مؤجرة' : roll < 0.86 ? 'متاحة' : roll < 0.95 ? 'محجوزة' : 'تحت الصيانة';
    insertProp(
      {
        title: `${k.kind} ${area}م في ${district}`,
        kind: k.kind,
        purpose,
        area,
        rooms: between(k.rooms[0], k.rooms[1]),
        baths: between(1, 3),
        city,
        district,
        owner_id: pick(ownerIds),
        agent_id: pick(agentIds),
        rent: purpose === 'إيجار' ? rent : 0,
        price: purpose === 'بيع' ? price : 0,
        status,
        photo: LISTING_PHOTOS[(k.photo + Math.floor(rnd() * 3)) % LISTING_PHOTOS.length],
        views: between(18, 300),
        listed_at: day(-between(1, 160)),
      },
      i
    );
  }

  // ---- tenants ----
  const tenantIds = [];
  for (let i = 0; i < 196; i++) {
    const res = run(
      'INSERT INTO tenants (name, phone, email, photo, job, since, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      person(),
      phone(),
      `tenant${i + 1}@aqar.example`,
      PEOPLE[i % PEOPLE.length],
      pick(['مهندس', 'محاسب', 'طبيب', 'مدرس', 'صاحب شركة', 'موظف بنك', 'محامي', 'مصمم']),
      day(-between(60, 1100)),
      rnd() < 0.94 ? 'نشط' : 'منتهي'
    );
    tenantIds.push(Number(res.lastInsertRowid));
  }

  // ---- contracts: exactly 188 active ----
  const rentedProps = propIds.filter((id) => {
    const p = one('SELECT status FROM properties WHERE id = ?', id);
    return p.status === 'مؤجرة';
  });
  let contractCount = 0;
  const activeContractIds = [];
  const contractRows = [];
  for (const pid of rentedProps) {
    const p = one('SELECT * FROM properties WHERE id = ?', pid);
    const rent = p.rent || 12000;
    const start = day(-between(30, 700));
    const months = between(12, 36);
    const end = day(between(20, 400));
    const status = contractCount < 188 ? 'ساري' : 'قيد التجديد';
    const res = run(
      `INSERT INTO contracts (ref, property_id, tenant_id, agent_id, start_day, end_day, rent, deposit, commission, status, renew, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      `CT-${2401 + contractCount}`,
      pid,
      tenantIds[contractCount % tenantIds.length],
      p.agent_id,
      start,
      end,
      rent,
      rent,
      Math.round(rent * 0.25),
      status,
      status === 'قيد التجديد' ? 1 : 0,
      start
    );
    contractRows.push({ id: Number(res.lastInsertRowid), rent, pid, status, months });
    if (status === 'ساري') activeContractIds.push(Number(res.lastInsertRowid));
    contractCount++;
  }
  // a few closed contracts for history
  for (let i = 0; i < 26; i++) {
    const p = one('SELECT * FROM properties WHERE id = ?', pick(propIds));
    const rent = p.rent || 11000;
    run(
      `INSERT INTO contracts (ref, property_id, tenant_id, agent_id, start_day, end_day, rent, deposit, commission, status, renew, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      `CT-${2401 + contractCount + i}`,
      p.id,
      pick(tenantIds),
      p.agent_id,
      day(-between(500, 1200)),
      day(-between(30, 300)),
      rent,
      rent,
      Math.round(rent * 0.25),
      'منتهي',
      0,
      day(-between(500, 1200))
    );
  }

  // ---- invoices: collection ratio lands exactly on 92% ----
  const invRows = [];
  contractRows.forEach((c, idx) => {
    const months = between(3, 6);
    for (let m = 0; m < months; m++) {
      const dueOffset = -(m * 30) - between(0, 6);
      const amount = Math.round(c.rent / 100) * 100;
      const res = run(
        'INSERT INTO invoices (ref, contract_id, property_id, kind, title, amount, due_day, paid_day, method, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        `INV-${7100 + invRows.length}`,
        c.id,
        c.pid,
        'إيجار',
        `إيجار شهر ${m === 0 ? 'ديسمبر' : m === 1 ? 'نوفمبر' : 'أكتوبر'}`,
        amount,
        day(dueOffset),
        null,
        '',
        'مستحق'
      );
      invRows.push({ id: Number(res.lastInsertRowid), amount, dueOffset, idx });
    }
  });
  // maintenance + commission invoices
  for (let i = 0; i < 58; i++) {
    const c = pick(contractRows);
    const amount = between(400, 4200);
    const res = run(
      'INSERT INTO invoices (ref, contract_id, property_id, kind, title, amount, due_day, paid_day, method, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      `INV-${7100 + invRows.length}`,
      c.id,
      c.pid,
      'صيانة',
      pick(['صيانة تكييف', 'سباكة', 'كهرباء', 'دهانات', 'نجارة']),
      amount,
      day(-between(0, 120)),
      null,
      '',
      'مستحق'
    );
    invRows.push({ id: Number(res.lastInsertRowid), amount, dueOffset: -30, idx: i });
  }

  const totalDue = invRows.reduce((s, r) => s + r.amount, 0);
  const targetPaid = Math.round(totalDue * 0.92);
  let paidSoFar = 0;
  for (const r of invRows) {
    if (paidSoFar + r.amount <= targetPaid) {
      const method = pick(['تحويل بنكي', 'فيزا', 'كاش', 'محفظة إلكترونية']);
      run("UPDATE invoices SET status = 'مدفوع', paid_day = ?, method = ? WHERE id = ?", day(r.dueOffset + between(0, 4)), method, r.id);
      paidSoFar += r.amount;
    } else {
      const late = r.dueOffset < -10;
      run("UPDATE invoices SET status = ? WHERE id = ?", late ? 'متأخر' : 'مستحق', r.id);
    }
  }
  // nudge the remainder so the ratio is exactly 92%
  const gap = targetPaid - paidSoFar;
  if (gap > 0) {
    const cand = one("SELECT id, amount FROM invoices WHERE status != 'مدفوع' ORDER BY abs(amount - ?) LIMIT 1", gap);
    if (cand) run("UPDATE invoices SET status = 'مدفوع', paid_day = ?, method = 'تحويل بنكي' WHERE id = ?", day(-2), cand.id);
  }

  // ---- leads ----
  const STAGES = ['جديد', 'تم التواصل', 'معاينة', 'عقد', 'مفقود'];
  for (let i = 0; i < 104; i++) {
    const stage = i < 34 ? 'جديد' : i < 58 ? 'تم التواصل' : i < 76 ? 'معاينة' : i < 92 ? 'عقد' : 'مفقود';
    run(
      'INSERT INTO leads (name, phone, source, interest, budget, stage, agent_id, created_at, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      person(),
      phone(),
      pick(['فيسبوك', 'الموقع', 'واتساب', 'إحالة عميل', 'معرض عقاري', 'اتصال مباشر']),
      pick(['شقة للإيجار', 'فيلا للبيع', 'مكتب للإيجار', 'محل تجاري', 'دوبلكس للبيع']),
      between(8, 90) * 100000,
      stage,
      pick(agentIds),
      day(-between(0, 45)),
      pick(['محتاج معاينة الأسبوع ده', 'بيسأل على التقسيط', 'مستعجل', ''])
    );
  }

  // ---- appointments: last 14 days (the chart) + upcoming ----
  const leadIds = db.prepare('SELECT id FROM leads').all().map((r) => r.id);
  for (let i = 0; i < 168; i++) {
    const offset = -between(0, 13);
    run(
      'INSERT INTO appointments (ref, lead_id, property_id, agent_id, day, time, kind, status, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      `AP-${3300 + i}`,
      pick(leadIds),
      pick(propIds),
      pick(agentIds),
      day(offset),
      pick(['10:00', '11:30', '12:00', '14:00', '15:30', '17:00', '18:30', '20:00']),
      pick(['معاينة', 'معاينة', 'معاينة', 'توقيع عقد', 'تسليم وحدة']),
      offset === 0 ? pick(['مجدول', 'تم']) : rnd() < 0.82 ? 'تم' : 'ملغي',
      ''
    );
  }
  for (let i = 0; i < 26; i++) {
    run(
      'INSERT INTO appointments (ref, lead_id, property_id, agent_id, day, time, kind, status, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      `AP-${3500 + i}`,
      pick(leadIds),
      pick(propIds),
      pick(agentIds),
      day(between(1, 12)),
      pick(['10:00', '11:30', '14:00', '16:00', '18:00']),
      pick(['معاينة', 'معاينة', 'توقيع عقد']),
      'مجدول',
      ''
    );
  }

  // ---- maintenance ----
  for (let i = 0; i < 68; i++) {
    const pid = pick(propIds);
    const c = one('SELECT tenant_id FROM contracts WHERE property_id = ? LIMIT 1', pid);
    const status = i < 22 ? 'مفتوح' : i < 44 ? 'جاري' : 'منجز';
    const opened = day(-between(0, 70));
    run(
      'INSERT INTO maintenance (ref, property_id, tenant_id, kind, description, priority, status, cost, assignee, opened_at, closed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      `MT-${4400 + i}`,
      pid,
      c ? c.tenant_id : null,
      pick(['تكييف', 'سباكة', 'كهرباء', 'دهانات', 'نجارة', 'مصعد']),
      pick(['تسريب مياه في الحمام', 'التكييف مش بيبرد', 'فيشة الكهرباء بايظة', 'باب الشقة محتاج ضبط', 'دهان الصالة بيقشر', 'المصعد بيعمل صوت']),
      pick(['عادي', 'مهم', 'عاجل']),
      status,
      status === 'منجز' ? between(300, 3200) : 0,
      pick(['فريق الصيانة الداخلي', 'ورشة النور', 'شركة التكييفات الحديثة', 'مقاول مستقل']),
      opened,
      status === 'منجز' ? day(-between(0, 20)) : null
    );
  }

  // ---- users ----
  const mkUser = (name, email, password, role, job, agentId = null, clientId = null, photo = '') =>
    run(
      'INSERT INTO users (name, email, password_hash, role, job_title, phone, photo, agent_id, client_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      name,
      email,
      hashPassword(password),
      role,
      job,
      phone(),
      photo,
      agentId,
      clientId
    );

  mkUser('هدى الشرقاوي', 'admin@aqarmanager.app', 'admin1234', 'admin', 'مديرة النظام', null, null, '/img/p-2.jpg');
  mkUser('أحمد فتحي', 'agent@aqarmanager.app', 'agent1234', 'agent', 'مندوب عقاري', agentIds[0], null, '/img/p-1.jpg');
  mkUser('منى خالد', 'client@aqarmanager.app', 'client1234', 'client', 'عميل', null, tenantIds[0], '/img/p-6.jpg');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seed();
  console.log('seeded', one('SELECT count(*) AS n FROM properties').n, 'properties');
}
