import { adminShell, esc, icon } from './layout.js';
import { money, num, arDate, arWeekday, arDayMonth, todayIso } from '../format.js';
import { isEn } from '../i18n.js';
import { unit } from '../plural.js';

const GREEN = ['مدفوع', 'ساري', 'منجز', 'نشط', 'متاحة', 'تم', 'عقد'];
const AMBER = ['مستحق', 'قيد التجديد', 'مجدول', 'محجوزة', 'جاري', 'معاينة', 'تم التواصل'];
const RED = ['متأخر', 'ملغي', 'مفقود', 'منتهي', 'عاجل', 'تحت الصيانة'];
const GREY = ['جديد', 'مفتوح', 'عادي', 'مهم', 'مؤجرة'];

function chip(status) {
  const cls = GREEN.includes(status) ? '' : AMBER.includes(status) ? 'amber' : RED.includes(status) ? 'red' : 'grey';
  return `<span class="chip ${cls}">${esc(status)}</span>`;
}

function kpi(label, value, hint = '', tone = '') {
  return `<div class="kpi"><div class="l">${esc(label)}</div><div class="v">${esc(value)}</div>${
    hint ? `<div class="hint ${tone}">${esc(hint)}</div>` : ''
  }</div>`;
}

function priceText(p) {
  if (p.purpose === 'بيع') {
    const n = Number(p.price || 0);
    return n >= 1000000 ? `${(n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1)}M ج` : `${num(n)} ج`;
  }
  return `${num(p.rent)} ج/شهر`;
}

function chart(series, { height = 300 } = {}) {
  const max = Math.max(...series.map((s) => s.value), 1);
  return `<div class="chart" style="height:${height}px">
    ${series
      .map((s) => {
        const h = Math.max(6, Math.round((s.value / max) * 100));
        return `<div class="col">
          <div class="bar bar-main" style="height:${h}%" title="${esc(arDayMonth(s.day))} · ${esc(num(s.value))}"></div>
        </div>`;
      })
      .join('')}
  </div>
  <div class="chart-x mini-axis">${[0, Math.floor((series.length - 1) / 2), series.length - 1].map((i) => `<span>${esc(arDayMonth(series[i].day))}</span>`).join('')}</div>
  <div class="ch-legend"><span><i class="ch-swatch"></i> معاينات</span></div>`;
}

export function dashboardPage({ user, kpis, series, featured, upcoming, flash }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('نسبة التحصيل', `${num(kpis.pct)}%`, 'من إجمالي المستحق')}
    ${kpi('متأخرات', money(kpis.outstanding), 'مستحقة التحصيل')}
    ${kpi('عقد ساري', num(kpis.active), `${num(kpis.renewing)} قيد التجديد`)}
    ${kpi('وحدة', num(kpis.units), `${num(kpis.tenants)} مستأجر نشط`)}
  </div>

  <div class="card">
    <div class="card-head"><h3>الأداء خلال 14 يوم</h3><span class="muted">${esc(num(series.reduce((a, s) => a + s.value, 0)))} معاينة</span></div>
    ${chart(series)}
  </div>

  <div class="card">
    <div class="card-head"><h3>آخر النشاط</h3><a class="muted" href="/app/listings">كل العقارات</a></div>
    ${featured
      .map(
        (f) => `<div class="activity-row">
        <div class="name"><span class="cell-icon"><img class="thumb-av" src="${esc(f.photo)}" alt="" loading="lazy" /></span>${esc(f.title)}</div>
        <div class="qty">${esc(priceText(f))}</div>
        <div><a class="chip" href="/app/listings?id=${f.id}">عرض</a></div>
      </div>`
      )
      .join('')}
  </div>

  <div class="card">
    <div class="card-head"><h3>معاينات قادمة</h3><a class="muted" href="/app/appointments">المواعيد</a></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الوحدة</th><th>العميل</th><th>المندوب</th><th>اليوم</th><th>الساعة</th><th>النوع</th></tr></thead>
        <tbody>
          ${upcoming
            .map(
              (a) => `<tr>
              <td class="cell-strong">${esc(a.property_title)}</td>
              <td>${esc(a.lead_name || '—')}</td>
              <td class="cell-muted">${esc(a.agent_name)}</td>
              <td class="cell-muted">${esc(arWeekday(a.day))} ${esc(arDayMonth(a.day))}</td>
              <td>${esc(a.time)}</td>
              <td>${chip(a.kind)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  </div>`;

  return adminShell({ user, title: 'لوحة التحكم', active: '/app', content, flash });
}

// One pager for every list: previous, next, the page and the number of pages,
// carrying the filters and the language so page 3 of a filtered list stays filtered.
function pager({ page = 1, pageSize = 20, total = 0, filters = {}, base = '' }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return '';
  const link = (target) => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) qs.set(key, value);
    if (target > 1) qs.set('page', String(target));
    if (isEn()) qs.set('lang', 'en');
    const q = qs.toString();
    return q ? `${base}?${q}` : base;
  };
  const prev = page > 1
    ? `<a class="btn btn-sm btn-outline" href="${link(page - 1)}">${isEn() ? 'Previous' : 'السابق'}</a>`
    : `<span class="btn btn-sm btn-outline" aria-disabled="true" style="opacity:.45;pointer-events:none">${isEn() ? 'Previous' : 'السابق'}</span>`;
  const next = page < pages
    ? `<a class="btn btn-sm btn-outline" href="${link(page + 1)}">${isEn() ? 'Next' : 'التالي'}</a>`
    : `<span class="btn btn-sm btn-outline" aria-disabled="true" style="opacity:.45;pointer-events:none">${isEn() ? 'Next' : 'التالي'}</span>`;
  const label = isEn() ? `Page ${num(page)} of ${num(pages)}` : `صفحة ${num(page)} من ${num(pages)}`;
  return `<div class="pager" style="display:flex;gap:10px;align-items:center;justify-content:center;padding:14px 0">${prev}<span class="muted">${label}</span>${next}</div>`;
}

function resultCount(rows, page = 1, pageSize = 20) {
  const total = rows.total == null ? rows.length : rows.total;
  const shown = rows.length;
  return isEn() ? `showing ${num(shown)} of ${num(total)}` : `بتعرض ${num(shown)} من ${num(total)}`;
}

function totalTitle(rows, forms) {
  const total = rows.total == null ? rows.length : rows.total;
  const word = unit(total, { ...forms, english: isEn() });
  // The dual already means two, so it stands on its own in Arabic.
  return total === 2 && !isEn() ? word : `${num(total)} ${word}`;
}

export function listingsPage({ user, rows, stats, opts, filters, flash, error = '', page = 1, pageSize = 18 }) {
  const pagerHref = (n) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (v) params.set(k, v);
    params.set('page', String(n));
    return `/app/listings?${params.toString()}`;
  };
  const content = `
  <div class="page-actions">
    <a class="btn btn-sm" href="/app/listings/new">${icon('plus', 16)} إضافة وحدة</a>
  </div>
  <div class="kpi-grid four">
    ${kpi('إجمالي الوحدات', num(stats.total), `${num(stats.rent)} إيجار · ${num(stats.sale)} بيع`)}
    ${kpi('متاحة', num(stats.available), 'جاهزة للمعاينة')}
    ${kpi('مؤجرة', num(stats.rented), 'بعقود سارية')}
    ${kpi('مشاهدات', num(stats.views), 'على كل الوحدات')}
  </div>

  <div class="card">
    <div class="card-head"><h3>فلترة الوحدات · ${esc(totalTitle(rows, { one: 'وحدة', two: 'وحدتان', few: 'وحدات', many: 'وحدة', enOne: 'unit', enMany: 'units' }))}</h3><span class="muted">${esc(resultCount(rows, page, pageSize))}</span></div>
    <form class="filter-bar" method="get" action="/app/listings">
      <input name="q" value="${esc(filters.q)}" placeholder="ابحث بالاسم أو الكود أو المنطقة" />
      <select name="kind"><option value="">كل الأنواع</option>${opts.kinds.map((k) => `<option value="${esc(k)}"${filters.kind === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <select name="purpose"><option value="">إيجار وبيع</option><option value="إيجار"${filters.purpose === 'إيجار' ? ' selected' : ''}>إيجار</option><option value="بيع"${filters.purpose === 'بيع' ? ' selected' : ''}>بيع</option></select>
      <select name="city"><option value="">كل المدن</option>${opts.cities.map((c) => `<option value="${esc(c)}"${filters.city === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <select name="status"><option value="">كل الحالات</option>${opts.statuses.map((s) => `<option value="${esc(s)}"${filters.status === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">تطبيق</button>
    </form>
  </div>

  <div class="cards-3">
    ${rows
      .map(
        (p) => `<article class="listing-card">
      <div class="listing-thumb"><img src="${esc(p.photo)}" alt="${esc(p.title)}" loading="lazy" /><span class="tag">${esc(p.purpose)}</span></div>
      <div class="listing-body">
        <div class="listing-top"><h3>${esc(p.title)}</h3><span class="row-tools">${chip(p.status)}<button class="icon-btn danger" type="button" data-delete="/app/listings/${p.id}/delete" data-name="${esc(p.title)}" title="حذف الوحدة">${icon('trash', 16)}</button></span></div>
        <p class="muted">${esc(p.city)} · ${esc(p.district)} · ${num(p.area)}م · ${num(p.rooms)} غرف</p>
        <div class="listing-foot"><strong>${esc(priceText(p))}</strong><span class="muted">${esc(p.code)}</span></div>
        <div class="listing-foot"><span class="muted">${esc(p.owner_name)}</span><span class="muted">${esc(p.agent_name)}</span></div>
      </div>
    </article>`
      )
      .join('')}
  </div>

  ${pager({ page, pageSize, total: rows.total || rows.length, filters, base: '/app/listings' })}`;

  return adminShell({ user, title: 'العقارات', active: '/app/listings', content, flash, error });
}

export function searchPage({ user, rows, stats, opts, filters, flash, page = 1, pageSize = 40, error = '' }) {
  const content = `
  <div class="card">
    <div class="card-head"><h3>بحث سريع · ${esc(totalTitle(rows, { one: 'وحدة', two: 'وحدتان', few: 'وحدات', many: 'وحدة', enOne: 'unit', enMany: 'units' }))}</h3><span class="muted">${esc(resultCount(rows, page, pageSize))}</span></div>
    <form class="filter-bar" method="get" action="/app/search">
      <input name="q" value="${esc(filters.q)}" placeholder="اسم الوحدة، الكود، أو المنطقة" />
      <select name="kind"><option value="">كل الأنواع</option>${opts.kinds.map((k) => `<option value="${esc(k)}"${filters.kind === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <select name="city"><option value="">كل المدن</option>${opts.cities.map((c) => `<option value="${esc(c)}"${filters.city === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <button class="btn btn-sm" type="submit">ابحث</button>
    </form>
  </div>

  <div class="card">
    <div class="card-head"><h3>النتائج</h3></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الكود</th><th>الوحدة</th><th>النوع</th><th>المدينة</th><th>المساحة</th><th>السعر</th><th>الحالة</th><th>المندوب</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (p) => `<tr>
              <td class="cell-strong">${esc(p.code)}</td>
              <td>${esc(p.title)}</td>
              <td class="cell-muted">${esc(p.kind)} · ${esc(p.purpose)}</td>
              <td class="cell-muted">${esc(p.city)} — ${esc(p.district)}</td>
              <td>${num(p.area)}م</td>
              <td class="cell-strong">${esc(priceText(p))}</td>
              <td>${chip(p.status)}</td>
              <td class="cell-muted">${esc(p.agent_name)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page, pageSize, total: rows.total || rows.length, filters, base: '/app/search' })}
  </div>`;

  return adminShell({ user, title: 'البحث', active: '/app/search', content, flash, error });
}

export function leadsPage({ user, rows, stats, stage, flash, page = 1, pageSize = 40, error = '' }) {
  const stages = ['جديد', 'تم التواصل', 'معاينة', 'عقد', 'مفقود'];
  const content = `
  <div class="kpi-grid four">
    ${kpi('عملاء محتملون', num(stats.total), `${num(stats.fresh)} جديد`)}
    ${kpi('قيمة الفرص', money(stats.value), 'ميزانية العملاء المفتوحة')}
    ${kpi('معاينات', num(stats.viewing), 'في مرحلة المعاينة')}
    ${kpi('عقود مكتملة', num(stats.won), 'من نفس القائمة')}
  </div>

  <div class="card">
    <div class="card-head"><h3>مراحل البيع</h3></div>
    <div class="stage-row">
      ${stages
        .map(
          (s) => `<a class="stage ${stage === s ? 'on' : ''}" href="/app/leads?stage=${encodeURIComponent(s)}">
        <span class="n">${esc(num(stats.map[s] || 0))}</span><span class="l">${esc(s)}</span>
      </a>`
        )
        .join('')}
    </div>
  </div>

  <div class="card">
    <div class="card-head"><h3>${stage ? esc('عملاء: ' + stage) : 'كل العملاء المحتملين'} · ${esc(totalTitle(rows, { one: 'عميل', two: 'عميلان', few: 'عملاء', many: 'عميل', enOne: 'lead', enMany: 'leads' }))}</h3><span class="muted">${esc(resultCount(rows, page, pageSize))}</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>العميل</th><th>الهاتف</th><th>المصدر</th><th>الاهتمام</th><th>الميزانية</th><th>المرحلة</th><th>المندوب</th><th>تاريخ</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (l) => `<tr>
              <td class="cell-strong">${esc(l.name)}</td>
              <td class="cell-muted">${esc(l.phone)}</td>
              <td>${esc(l.source)}</td>
              <td class="cell-muted">${esc(l.interest)}</td>
              <td class="cell-strong">${esc(money(l.budget))}</td>
              <td>${chip(l.stage)}</td>
              <td class="cell-muted">${esc(l.agent_name)}</td>
              <td class="cell-muted">${esc(arDate(l.created_at))}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page, pageSize, total: rows.total || rows.length, filters: {}, base: '/app/leads' })}
  </div>`;

  return adminShell({ user, title: 'العملاء المحتملون', active: '/app/leads', content, flash, error });
}

export function appointmentsPage({ user, days, rows, day, flash }) {
  const content = `
  <div class="week-strip">
    ${days
      .map(
        (d) => `<a class="day ${d.today ? 'today' : ''} ${d.day === day ? 'on' : ''}" href="/app/appointments?day=${d.day}">
      <span class="wd">${esc(d.weekday)}</span><span class="dn">${esc(num(d.date))}</span><span class="cnt">${esc(num(d.count))}</span>
    </a>`
      )
      .join('')}
  </div>

  <div class="card">
    <div class="card-head"><h3>مواعيد ${esc(arWeekday(day))} ${esc(arDayMonth(day))}</h3><span class="muted">${esc(num(rows.length))} موعد</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الساعة</th><th>الوحدة</th><th>العميل</th><th>المندوب</th><th>النوع</th><th>الحالة</th><th>كود</th></tr></thead>
        <tbody>
          ${
            rows.length
              ? rows
                  .map(
                    (a) => `<tr>
              <td class="cell-strong">${esc(a.time)}</td>
              <td>${esc(a.property_title)}</td>
              <td>${esc(a.lead_name || '—')}</td>
              <td class="cell-muted">${esc(a.agent_name)}</td>
              <td>${chip(a.kind)}</td>
              <td>${chip(a.status)}</td>
              <td class="cell-muted">${esc(a.ref)}</td>
            </tr>`
                  )
                  .join('')
              : `<tr><td colspan="7" class="cell-muted">مفيش مواعيد في اليوم ده.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  </div>`;

  return adminShell({ user, title: 'المواعيد', active: '/app/appointments', content, flash });
}

export function ownersPage({ user, rows, kpis, flash, page = 1, pageSize = 40 }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('ملاك', esc(totalTitle(rows, { one: 'مالك', two: 'مالكان', few: 'ملاك', many: 'مالك', enOne: 'owner', enMany: 'owners' })), 'مسجلين في النظام')}
    ${kpi('وحدات مُدارة', num(kpis.units), 'لكل الملاك')}
    ${kpi('إيجار شهري', money(kpis.monthly), 'من الوحدات المؤجرة')}
  </div>

  <div class="cards-3">
    ${rows
      .map(
        (o) => `<article class="person-card">
      <img src="${esc(o.photo)}" alt="${esc(o.name)}" loading="lazy" />
      <div>
        <h3>${esc(o.name)}</h3>
        <p class="muted">${esc(o.city)} · معانا من ${esc(arDate(o.since))}</p>
        <div class="person-stats"><span>${esc(num(o.units))} وحدة</span><span>${esc(money(o.monthly))}</span></div>
        <p class="muted small">${esc(o.phone)}</p>
      </div>
    </article>`
      )
      .join('')}
    ${pager({ page, pageSize, total: rows.total || rows.length, filters: {}, base: '/app/owners' })}
  </div>`;

  return adminShell({ user, title: 'الملاك', active: '/app/owners', content, flash });
}

export function tenantsPage({ user, rows, stats, flash, page = 1, pageSize = 40, error = '' }) {
  const content = `
  <div class="kpi-grid">
    ${kpi('مستأجرين', num(stats.total), `${num(stats.active)} نشط`)}
    ${kpi('عقود سارية', num(stats.withContract), 'مرتبطة بوحدات')}
    ${kpi('إيجار شهري', money(stats.monthly), 'من العقود السارية')}
  </div>

  <div class="card">
    <div class="card-head"><h3>قائمة المستأجرين · ${esc(totalTitle(rows, { one: 'مستأجر', two: 'مستأجران', few: 'مستأجرين', many: 'مستأجر', enOne: 'tenant', enMany: 'tenants' }))}</h3><span class="muted">${esc(resultCount(rows, page, pageSize))}</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>المستأجر</th><th>الهاتف</th><th>الوظيفة</th><th>الوحدة</th><th>العقد</th><th>الإيجار</th><th>نهاية العقد</th><th>الحالة</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (t) => `<tr>
              <td class="cell-strong">${esc(t.name)}</td>
              <td class="cell-muted">${esc(t.phone)}</td>
              <td class="cell-muted">${esc(t.job)}</td>
              <td>${esc(t.property_title || '—')}</td>
              <td class="cell-muted">${esc(t.contract_ref || '—')}</td>
              <td class="cell-strong">${t.rent ? esc(money(t.rent)) : '—'}</td>
              <td class="cell-muted">${t.end_day ? esc(arDate(t.end_day)) : '—'}</td>
              <td>${chip(t.status)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page, pageSize, total: rows.total || rows.length, filters: {}, base: '/app/tenants' })}
  </div>`;

  return adminShell({ user, title: 'المستأجرون', active: '/app/tenants', content, flash, error });
}

export function contractsPage({ user, rows, stats, status, flash, error = '', page = 1, pageSize = 45 }) {
  const content = `
  <div class="page-actions">
    <a class="btn btn-sm" href="/app/contracts/new">${icon('plus', 16)} عقد جديد</a>
  </div>
  <div class="kpi-grid four">
    ${kpi('إجمالي العقود', num(stats.total), `${num(stats.active)} ساري`)}
    ${kpi('قيد التجديد', num(stats.renewing), 'محتاجة متابعة')}
    ${kpi('منتهية', num(stats.ended), 'أرشيف')}
    ${kpi('إيجار شهري', money(stats.monthly), 'من العقود السارية')}
  </div>

  <div class="card">
    <div class="card-head">
      <h3>العقود · ${esc(totalTitle(rows, { one: 'عقد', two: 'عقدان', few: 'عقود', many: 'عقد', enOne: 'contract', enMany: 'contracts' }))}</h3><span class="muted">${esc(resultCount(rows, page, pageSize))}</span>
      <div class="seg">
        <a class="seg-i ${!status ? 'on' : ''}" href="/app/contracts">الكل</a>
        ${['ساري', 'قيد التجديد', 'منتهي'].map((s) => `<a class="seg-i ${status === s ? 'on' : ''}" href="/app/contracts?status=${encodeURIComponent(s)}">${esc(s)}</a>`).join('')}
      </div>
    </div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>العقد</th><th>الوحدة</th><th>المستأجر</th><th>المندوب</th><th>من</th><th>إلى</th><th>الإيجار</th><th>العمولة</th><th>الحالة</th><th></th></tr></thead>
        <tbody>
          ${rows
            .map(
              (c) => `<tr>
              <td class="cell-strong">${esc(c.ref)}</td>
              <td>${esc(c.property_title)}<div class="cell-muted small">${esc(c.district)}</div></td>
              <td>${esc(c.tenant_name)}</td>
              <td class="cell-muted">${esc(c.agent_name)}</td>
              <td class="cell-muted">${esc(arDate(c.start_day))}</td>
              <td class="cell-muted">${esc(arDate(c.end_day))}</td>
              <td class="cell-strong">${esc(money(c.rent))}</td>
              <td>${esc(money(c.commission))}</td>
              <td>${chip(c.status)}</td>
              <td class="cell-actions"><button class="icon-btn danger" type="button" data-delete="/app/contracts/${c.id}/delete" data-name="${esc(c.ref)}" title="حذف العقد">${icon('trash', 16)}</button></td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page, pageSize, total: rows.total || rows.length, filters: {}, base: '/app/contracts' })}
  </div>`;

  return adminShell({ user, title: 'العقود', active: '/app/contracts', content, flash, error });
}

export function commissionPage({ user, rows, byAgent, flash, page = 1, pageSize = 40, error = '' }) {
  const max = Math.max(...byAgent.map((a) => a.total), 1);
  const content = `
  <div class="kpi-grid">
    ${kpi('إجمالي العمولات', money(byAgent.reduce((s, a) => s + a.total, 0)), 'من كل العقود')}
    ${kpi('أعلى مندوب', byAgent[0] ? byAgent[0].agent_name : '—', byAgent[0] ? money(byAgent[0].total) : '')}
    ${kpi('عدد الصفقات', num(byAgent.reduce((s, a) => s + a.deals, 0)), 'عقود بعمولة')}
  </div>

  <div class="card">
    <div class="card-head"><h3>أداء المندوبين</h3><span class="muted">عمولة 25% من العقد</span></div>
    <div class="agent-bars">
      ${byAgent
        .map(
          (a) => `<div class="agent-bar">
        <span class="nm">${esc(a.agent_name)}</span>
        <span class="track"><span class="fill" style="width:${Math.round((a.total / max) * 100)}%"></span></span>
        <span class="vl">${esc(money(a.total))}</span>
        <span class="dl">${esc(num(a.deals))} عقد</span>
      </div>`
        )
        .join('')}
    </div>
  </div>

  <div class="card">
    <div class="card-head"><h3>سجل العمولات</h3><span class="muted">${esc(num(rows.total == null ? rows.length : rows.total))} صف</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>العقد</th><th>المندوب</th><th>الوحدة</th><th>المستأجر</th><th>العمولة</th><th>تاريخ البداية</th><th>الحالة</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (c) => `<tr>
              <td class="cell-strong">${esc(c.ref)}</td>
              <td>${esc(c.agent_name)}</td>
              <td class="cell-muted">${esc(c.property_title)}</td>
              <td class="cell-muted">${esc(c.tenant_name)}</td>
              <td class="cell-strong">${esc(money(c.commission))}</td>
              <td class="cell-muted">${esc(arDate(c.start_day))}</td>
              <td>${chip(c.status)}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page, pageSize, total: rows.total || rows.length, filters: {}, base: '/app/commission' })}
  </div>`;

  return adminShell({ user, title: 'العمولة', active: '/app/commission', content, flash, error });
}

export function maintenancePage({ user, rows, stats, status, flash, page = 1, pageSize = 45, error = '' }) {
  const content = `
  <div class="kpi-grid four">
    ${kpi('طلبات الصيانة', num(stats.total), `${num(stats.open)} مفتوح`)}
    ${kpi('جاري التنفيذ', num(stats.doing), 'مع الفنيين')}
    ${kpi('منجز', num(stats.done), 'اتقفلت')}
    ${kpi('تكلفة الصيانة', money(stats.cost), 'على الطلبات المنجزة')}
  </div>

  <div class="card">
    <div class="card-head">
      <h3>طلبات الصيانة</h3><span class="muted">${esc(isEn()
        ? `${num(rows.total == null ? rows.length : rows.total)} requests${rows.total != null && rows.length < rows.total ? ` · showing the first ${num(rows.length)}` : ''}`
        : `${num(rows.total == null ? rows.length : rows.total)} طلب${rows.total != null && rows.length < rows.total ? ` · بتعرض أول ${num(rows.length)}` : ''}`)}</span>
      <div class="seg">
        <a class="seg-i ${!status ? 'on' : ''}" href="/app/maintenance">الكل</a>
        ${['مفتوح', 'جاري', 'منجز'].map((s) => `<a class="seg-i ${status === s ? 'on' : ''}" href="/app/maintenance?status=${encodeURIComponent(s)}">${esc(s)}</a>`).join('')}
      </div>
    </div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الطلب</th><th>الوحدة</th><th>المستأجر</th><th>النوع</th><th>الأولوية</th><th>الفريق</th><th>التكلفة</th><th>الحالة</th><th>التاريخ</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (m) => `<tr>
              <td class="cell-strong">${esc(m.ref)}<div class="cell-muted small">${esc(m.description)}</div></td>
              <td>${esc(m.property_title)}</td>
              <td class="cell-muted">${esc(m.tenant_name || '—')}</td>
              <td>${esc(m.kind)}</td>
              <td>${chip(m.priority)}</td>
              <td class="cell-muted">${esc(m.assignee)}</td>
              <td class="cell-strong">${m.cost ? esc(money(m.cost)) : '—'}</td>
              <td>${chip(m.status)}</td>
              <td class="cell-muted">${esc(arDate(m.opened_at))}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${pager({ page, pageSize, total: rows.total || rows.length, filters: {}, base: '/app/maintenance' })}
  </div>`;

  return adminShell({ user, title: 'الصيانة', active: '/app/maintenance', content, flash, error });
}

export function reportsPage({ user, data, kpis, flash }) {
  const maxCity = Math.max(...data.byCity.map((c) => c.monthly), 1);
  const maxMonth = Math.max(...data.months.map((m) => m.due), 1);
  const content = `
  <div class="kpi-grid four">
    ${kpi('نسبة التحصيل', `${num(kpis.pct)}%`, `${num(kpis.outstanding)} ج متأخرات`)}
    ${kpi('محصّل', money(kpis.paid), 'من إجمالي الفواتير')}
    ${kpi('مستحق', money(kpis.due), 'كل الفواتير')}
    ${kpi('وحدات مؤجرة', num(kpis.rented), `من ${num(kpis.units)} وحدة`)}
  </div>

  <div class="card">
    <div class="card-head"><h3>التحصيل شهريًا</h3><span class="muted">آخر ${esc(num(data.months.length))} شهور</span></div>
    <div class="chart" style="height:260px">
      ${data.months
        .map(
          (m) => `<div class="col">
        <div class="val">${esc(num(Math.round(m.paid / 1000)))}k</div>
        <div class="bar bar-main" style="height:${Math.max(8, Math.round((m.paid / maxMonth) * 100))}%" title="${esc(m.month)}"></div>
      </div>`
        )
        .join('')}
    </div>
  </div>

  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>الإيجار الشهري لكل مدينة</h3></div>
      <div class="agent-bars">
        ${data.byCity
          .map(
            (c) => `<div class="agent-bar">
          <span class="nm">${esc(c.city)}</span>
          <span class="track"><span class="fill" style="width:${Math.round((c.monthly / maxCity) * 100)}%"></span></span>
          <span class="vl">${esc(money(c.monthly))}</span>
          <span class="dl">${esc(num(c.units))} وحدة</span>
        </div>`
          )
          .join('')}
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>توزيع الوحدات</h3></div>
      <div class="agent-bars">
        ${data.byKind
          .map(
            (k) => `<div class="agent-bar">
          <span class="nm">${esc(k.kind)}</span>
          <span class="track"><span class="fill alt" style="width:${Math.round((k.n / Math.max(...data.byKind.map((x) => x.n))) * 100)}%"></span></span>
          <span class="vl">${esc(num(k.n))} وحدة</span>
        </div>`
          )
          .join('')}
      </div>
    </div>
  </div>

  <div class="card">
    <div class="card-head"><h3>عمولات المندوبين</h3></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>المندوب</th><th>عدد العقود</th><th>العمولة</th><th>المستهدف الشهري</th></tr></thead>
        <tbody>
          ${data.byAgent
            .map(
              (a) => `<tr>
            <td class="cell-strong">${esc(a.name)}</td>
            <td>${esc(num(a.deals))}</td>
            <td class="cell-strong">${esc(money(a.commission))}</td>
            <td class="cell-muted">${esc(num(a.target || 0))} ألف ج</td>
          </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  </div>`;

  return adminShell({ user, title: 'التقارير', active: '/app/reports', content, flash });
}

function roleLabel(role) {
  return role === 'admin' ? 'مدير' : role === 'agent' ? 'مندوب' : 'عميل';
}

export function adminPage({ user, settings, users, flash, error = '' }) {
  const content = `
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>إعدادات المكتب</h3></div>
      <form class="form-stack" method="post" action="/app/admin">
        <label>اسم المكتب<input name="brand_name" value="${esc(settings.brand_name)}" /></label>
        <label>رقم الدعم<input name="support_phone" value="${esc(settings.support_phone)}" dir="ltr" /></label>
        <label>هدف التحصيل %<input name="collection_target" value="${esc(settings.collection_target)}" /></label>
        <button class="btn" type="submit">حفظ الإعدادات</button>
      </form>
    </div>
    <div class="card">
      <div class="card-head"><h3>إضافة حساب</h3><span class="muted">يدخل النظام فوراً</span></div>
      <form class="form-stack" method="post" action="/app/admin/users">
        <label>الاسم<input name="name" required placeholder="اسم الموظف" /></label>
        <label>البريد الإلكتروني<input name="email" type="email" required dir="ltr" placeholder="name@aqarmanager.app" /></label>
        <label>كلمة المرور<input name="password" type="password" required minlength="6" autocomplete="new-password" /></label>
        <div class="form-row">
          <label>الدور<select name="role"><option value="admin">مدير</option><option value="agent">مندوب</option><option value="client">عميل</option></select></label>
          <label>المسمى الوظيفي<input name="job_title" placeholder="مندوب عقاري" /></label>
        </div>
        <button class="btn" type="submit">إضافة الحساب</button>
      </form>
    </div>
  </div>

  <div class="card">
    <div class="card-head"><h3>حسابات الدخول</h3><span class="muted">${esc(totalTitle({ length: users.length }, { one: 'حساب', two: 'حسابان', few: 'حسابات', many: 'حساب', enOne: 'account', enMany: 'accounts' }))}</span></div>
    <div class="table-wrap">
      <table class="data">
        <thead><tr><th>الاسم</th><th>البريد</th><th>الدور</th><th></th></tr></thead>
        <tbody>
          ${users
            .map(
              (u) => `<tr>
            <td class="cell-strong">${esc(u.name)}</td>
            <td class="cell-muted" dir="ltr">${esc(u.email)}</td>
            <td>${chip(roleLabel(u.role))} <span class="cell-muted">${esc(u.job_title)}</span></td>
            <td class="cell-actions">${
              u.id === user.id
                ? '<span class="cell-muted small">أنت</span>'
                : `<button class="icon-btn danger" type="button" data-delete="/app/admin/users/${u.id}/delete" data-name="${esc(u.name)}" title="حذف الحساب">${icon('trash', 16)}</button>`
            }</td>
          </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
    <p class="muted small" style="margin-top:12px">لا يمكن حذف الحساب المسجل به الآن، ولا آخر مدير في النظام.</p>
  </div>`;

  return adminShell({ user, title: 'الإدارة', active: '/app/admin', content, flash, error });
}

export function propertyFormPage({ user, opts, values = {}, error = '' }) {
  const v = (k, d = '') => esc(values[k] ?? d);
  const opt = (list, key, label, selected) =>
    list.map((o) => `<option value="${esc(o[key])}"${String(selected) === String(o[key]) ? ' selected' : ''}>${esc(o[label])}</option>`).join('');
  const content = `
  <div class="card">
    <div class="card-head"><h3>وحدة جديدة</h3><a class="muted" href="/app/listings">رجوع للقائمة</a></div>
    ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
    <form class="form-grid" method="post" action="/app/listings">
      <label class="span2">عنوان الوحدة<input name="title" required value="${v('title')}" placeholder="شقة 140م في المعادي" /></label>
      <label>النوع<select name="kind">${opts.kinds.map((k) => `<option value="${esc(k)}"${values.kind === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
      <label>الغرض<select name="purpose">${opts.purposes.map((k) => `<option value="${esc(k)}"${values.purpose === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
      <label>المساحة (م²)<input name="area" type="number" min="20" required value="${v('area', 120)}" /></label>
      <label>الغرف<input name="rooms" type="number" min="0" required value="${v('rooms', 3)}" /></label>
      <label>الحمامات<input name="baths" type="number" min="0" required value="${v('baths', 2)}" /></label>
      <label>المدينة<input name="city" required value="${v('city')}" placeholder="القاهرة" /></label>
      <label>الحي<input name="district" required value="${v('district')}" placeholder="المعادي" /></label>
      <label class="span2">العنوان بالتفصيل<input name="address" value="${v('address')}" placeholder="شارع 9، الدور الثالث" /></label>
      <label>المالك<select name="owner_id" required>${opt(opts.owners, 'id', 'name', values.owner_id)}</select></label>
      <label>المندوب<select name="agent_id" required>${opt(opts.agents, 'id', 'name', values.agent_id)}</select></label>
      <label>الإيجار الشهري (ج.م)<input name="rent" type="number" min="0" value="${v('rent', 0)}" /></label>
      <label>سعر البيع (ج.م)<input name="price" type="number" min="0" value="${v('price', 0)}" /></label>
      <label>الحالة<select name="status">${opts.statuses.map((k) => `<option value="${esc(k)}"${values.status === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
      <label>صورة الوحدة<select name="photo">${opts.photos.map((k) => `<option value="${esc(k)}"${values.photo === k ? ' selected' : ''}>${esc(k.split('/').pop())}</option>`).join('')}</select></label>
      <label class="span2">ملاحظات<textarea name="note" rows="3">${v('note')}</textarea></label>
      <div class="form-actions span2">
        <a class="btn btn-outline" href="/app/listings">إلغاء</a>
        <button class="btn" type="submit">حفظ الوحدة</button>
      </div>
    </form>
  </div>`;
  return adminShell({ user, title: 'وحدة جديدة', active: '/app/listings', content });
}

export function contractFormPage({ user, opts, values = {}, error = '' }) {
  const v = (k, d = '') => esc(values[k] ?? d);
  const content = `
  <div class="card">
    <div class="card-head"><h3>عقد جديد</h3><a class="muted" href="/app/contracts">رجوع للقائمة</a></div>
    ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
    <form class="form-grid" method="post" action="/app/contracts">
      <label class="span2">الوحدة<select name="property_id" required>${opts.properties
        .map((p) => `<option value="${p.id}"${String(values.property_id) === String(p.id) ? ' selected' : ''}>${esc(p.title)}</option>`)
        .join('')}</select></label>
      <label>المستأجر<select name="tenant_id" required>${opts.tenants
        .map((t) => `<option value="${t.id}"${String(values.tenant_id) === String(t.id) ? ' selected' : ''}>${esc(t.name)}</option>`)
        .join('')}</select></label>
      <label>المندوب<select name="agent_id" required>${opts.agents
        .map((a) => `<option value="${a.id}"${String(values.agent_id) === String(a.id) ? ' selected' : ''}>${esc(a.name)}</option>`)
        .join('')}</select></label>
      <label>تاريخ البداية<input name="start_day" type="date" required value="${v('start_day')}" /></label>
      <label>تاريخ النهاية<input name="end_day" type="date" required value="${v('end_day')}" /></label>
      <label>الإيجار الشهري (ج.م)<input name="rent" type="number" min="0" required value="${v('rent', 0)}" /></label>
      <label>التأمين (ج.م)<input name="deposit" type="number" min="0" value="${v('deposit', 0)}" /></label>
      <label>الحالة<select name="status"><option value="ساري">ساري</option><option value="قيد التجديد">قيد التجديد</option><option value="منتهي">منتهي</option></select></label>
      <div class="form-actions span2">
        <a class="btn btn-outline" href="/app/contracts">إلغاء</a>
        <button class="btn" type="submit">حفظ العقد</button>
      </div>
    </form>
    <p class="muted small">أول فاتورة إيجار بتتعمل تلقائياً مع العقد.</p>
  </div>`;
  return adminShell({ user, title: 'عقد جديد', active: '/app/contracts', content });
}
