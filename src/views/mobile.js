import { doc, esc, icon, brandMark, langSwitch } from './layout.js';
import { money, num, arWeekday, arClock, arDayMonth, arDate } from '../format.js';

function shell({ title, subtitle, body, tabs, user, accent = '#b45309' }) {
  return doc({
    title: `${title} · Aqar Manager`,
    description: subtitle,
    body: `<div class="mobile-stage">
  <div class="device">
    <div class="device-screen">
      <header class="m-head">
        <div class="m-brand">${brandMark(30, { tone: 'light' })}<span class="t">Aqar Manager</span></div>
        <div class="m-head-row"><div class="s">${esc(subtitle)}</div>${langSwitch({ tone: 'light', compact: true })}</div>
      </header>
      <div class="m-body">
        ${body}
      </div>
      <nav class="m-tabs">
        ${tabs.map((t) => `<a href="${t.href}" class="${t.on ? 'on' : ''}" title="${esc(t.label)}">${t.icon}</a>`).join('')}
      </nav>
    </div>
  </div>
</div>
<p class="m-note" style="margin-top:14px">${esc(user.name)} · ${esc(user.job_title)} · <a href="/logout" style="color:${accent}">خروج</a></p>`,
  });
}

const TABS = (active, home) => [
  { href: home, icon: icon('home', 23), label: 'الرئيسية', on: active === 'home' },
  { href: home, icon: icon('calendar', 23), label: 'المواعيد', on: active === 'list' },
  { href: home, icon: icon('bell', 23), label: 'التنبيهات', on: false },
  { href: home, icon: icon('user', 23), label: 'حسابي', on: false },
];

export function agentAppPage({ user, portal, act = '', flash = '', error = '' }) {
  const note = flash
    ? `<div class="alert alert-ok" style="margin:0">${esc(flash)}</div>`
    : error
      ? `<div class="alert alert-error" style="margin:0">${esc(error)}</div>`
      : '';

  let body = '';
  if (act === 'visit') {
    body = `${note}
      <form class="m-form" method="post" action="/m/agent/visit">
        <div><label>الوحدة</label>
          <select name="appointment_id" required>
            ${portal.appointments.map((a) => `<option value="${a.id}">${esc(a.time)} · ${esc(a.property_title)}</option>`).join('')}
          </select>
        </div>
        <div><label>ملاحظة المعاينة</label><textarea name="note" rows="3" placeholder="العميل شاف الوحدة وطلب عرض السعر"></textarea></div>
        <button class="btn btn-cta" type="submit">حفظ المعاينة</button>
      </form>`;
  } else if (act === 'leads') {
    body = `${note}
      <div class="m-title">عملاء محتاجين متابعة</div>
      ${portal.leads
        .map(
          (l) => `<div class="m-row"><span>${esc(l.name)}</span><span class="m-pill">${esc(l.stage)}</span></div>`
        )
        .join('')}
      <div class="m-title">مكالمات النهارده</div>
      ${portal.appointments
        .slice(0, 3)
        .map((a) => `<div class="m-row"><span>${esc(a.lead_name || 'عميل')}</span><span>${esc(a.time)}</span></div>`)
        .join('')}
      <a class="btn btn-cta m-btn" href="/m/agent">رجوع</a>`;
  } else {
    body = `${note}
      <div class="m-title">النهارده ${esc(arWeekday(portal.today))} ${esc(arDayMonth(portal.today))}</div>
      <div class="m-row"><span>معاينات النهارده</span><span>${esc(num(portal.appointments.length))}</span></div>
      <div class="m-row"><span>عملاء مهتمين</span><span>${esc(num(portal.leads.length))}</span></div>
      <div class="m-row"><span>عقود سارية</span><span>${esc(num(portal.deals.n))}</span></div>
      <div class="m-row"><span>عمولاتي</span><span>${esc(money(portal.deals.c))}</span></div>
      ${
        portal.next
          ? `<div class="m-row"><span>${esc(portal.next.property_title)}</span><span>${esc(arWeekday(portal.next.day))} ${esc(portal.next.time)}</span></div>`
          : ''
      }
      <a class="btn btn-cta m-btn" href="/m/agent?act=visit">حدد معاينة</a>
      <a class="btn btn-outline m-btn" href="/m/agent?act=leads">عملائي</a>
      <div class="m-title">جدول اليوم</div>
      ${
        portal.appointments.length
          ? portal.appointments
              .map(
                (a) => `<div class="m-row"><span>${esc(a.property_title)}</span><span>${esc(a.time)}</span></div>`
              )
              .join('')
          : '<div class="m-row"><span>مفيش معاينات النهارده</span></div>'
      }`;
  }

  return shell({ title: 'تطبيق المندوب', subtitle: 'المندوب', body, tabs: TABS(act ? 'list' : 'home', '/m/agent'), user });
}

export function clientAppPage({ user, portal, act = '', flash = '', error = '' }) {
  const note = flash
    ? `<div class="alert alert-ok" style="margin:0">${esc(flash)}</div>`
    : error
      ? `<div class="alert alert-error" style="margin:0">${esc(error)}</div>`
      : '';
  const c = portal.contract;

  let body = '';
  if (act === 'request') {
    body = `${note}
      <form class="m-form" method="post" action="/m/client/request">
        <div><label>نوع الطلب</label>
          <select name="kind"><option>سباكة</option><option>كهرباء</option><option>تكييف</option><option>نجارة</option><option>دهانات</option></select>
        </div>
        <div><label>التفاصيل</label><textarea name="description" rows="3" required placeholder="مثال: تسريب مياه تحت الحوض"></textarea></div>
        <button class="btn btn-cta" type="submit">ابعت الطلب</button>
      </form>`;
  } else if (act === 'pay') {
    body = `${note}
      <div class="m-title">فواتيري</div>
      ${portal.invoices
        .map(
          (i) => `<div class="m-row"><span>${esc(i.title)}</span><span>${esc(money(i.amount))} · ${esc(i.status)}</span></div>`
        )
        .join('')}
      ${
        portal.nextInvoice
          ? `<form class="m-form" method="post" action="/m/client/pay">
        <input type="hidden" name="invoice_id" value="${portal.nextInvoice.id}" />
        <div class="m-row"><span>المستحق</span><span>${esc(money(portal.nextInvoice.amount))}</span></div>
        <button class="btn btn-cta" type="submit">ادفع الآن</button>
      </form>`
          : '<div class="m-row"><span>مفيش فواتير مستحقة</span></div>'
      }
      <a class="btn btn-outline m-btn" href="/m/client">رجوع</a>`;
  } else if (act === 'book') {
    body = `${note}
      <div class="m-title">وحدات متاحة</div>
      ${portal.listings
        .map(
          (l) => `<div class="m-row"><span>${esc(l.title)}</span><span>${esc(l.rent ? money(l.rent) + '/شهر' : money(l.price))}</span></div>`
        )
        .join('')}
      <form class="m-form" method="post" action="/m/client/book">
        <div><label>الوحدة</label>
          <select name="property_id">${portal.listings.map((l) => `<option value="${l.id}">${esc(l.title)}</option>`).join('')}</select>
        </div>
        <div><label>اليوم</label><input type="date" name="day" required /></div>
        <div><label>الساعة</label><input name="time" value="17:00" required /></div>
        <button class="btn btn-cta" type="submit">اطلب معاينة</button>
      </form>`;
  } else {
    body = `${note}
      <div class="m-title">وحدتي</div>
      ${
        c
          ? `<div class="m-row"><span>${esc(c.property_title)}</span><span>${esc(c.district)}</span></div>
      <div class="m-row"><span>إيجار الشهر</span><span>${esc(money(c.rent))}</span></div>
      <div class="m-row"><span>نهاية العقد</span><span>${esc(arDate(c.end_day))}</span></div>`
          : '<div class="m-row"><span>مفيش وحدة مرتبطة بحسابك</span></div>'
      }
      <div class="m-row"><span>حالة الفواتير</span><span>${esc(portal.nextInvoice ? money(portal.nextInvoice.amount) + ' مستحق' : 'كل الفواتير مدفوعة')}</span></div>
      <a class="btn btn-cta m-btn" href="/m/client?act=book">اطلب معاينة</a>
      <a class="btn btn-outline m-btn" href="/m/client?act=pay">فواتيري</a>
      <a class="btn btn-outline m-btn" href="/m/client?act=request">طلب صيانة</a>
      <div class="m-title">آخر الطلبات</div>
      ${
        portal.tickets.length
          ? portal.tickets.map((t) => `<div class="m-row"><span>${esc(t.kind)} — ${esc(t.description)}</span><span>${esc(t.status)}</span></div>`).join('')
          : '<div class="m-row"><span>مفيش طلبات صيانة</span></div>'
      }`;
  }

  return shell({ title: 'تطبيق العميل', subtitle: 'العميل', body, tabs: TABS(act ? 'list' : 'home', '/m/client'), user });
}
