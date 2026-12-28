import { doc, esc, globeIcon } from './layout.js';
import { num } from '../format.js';

const DEMO = [
  { role: 'مديرة النظام', name: 'هدى الشرقاوي', email: 'admin@aqarmanager.app', password: 'admin1234', note: 'لوحة تحكم المكتب كاملة' },
  { role: 'مندوب عقاري', name: 'أحمد فتحي', email: 'agent@aqarmanager.app', password: 'agent1234', note: 'تطبيق المندوب — معاينات اليوم' },
  { role: 'عميل', name: 'منى خالد', email: 'client@aqarmanager.app', password: 'client1234', note: 'تطبيق العميل — وحدتي وفواتيري' },
];

export function loginPage({ error = '', kpis, next = '' }) {
  const body = `<div class="auth-wrap">
  <section class="auth-side has-photo">
    <div class="brand" style="color:#fff;margin:0;font-size:24px">Aqar Manager</div>
    <h2>بيتك الجاي أقرب<br />مما تتخيل</h2>
    <p>نظام إدارة عقارات على الكمبيوتر والموبايل، بالعربي والإنجليزي.</p>
    <div class="stats">
      <div><b>${esc(num(kpis.units))}</b><span>وحدة</span></div>
      <div><b>${esc(num(kpis.active))}</b><span>عقد ساري</span></div>
      <div><b>${esc(num(kpis.pct))}%</b><span>نسبة التحصيل</span></div>
    </div>
    <p style="font-size:13px;opacity:.85">${esc(num(kpis.tenants))} مستأجر نشط · ${esc(num(kpis.openTickets))} طلب صيانة مفتوح</p>
  </section>
  <section class="auth-main">
    <div class="auth-card">
      <h1>تسجيل الدخول</h1>
      <p class="sub">ادخل بحسابك للوصول للوحة التحكم أو تطبيق الموبايل.</p>
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      <form method="post" action="/login">
        ${next ? `<input type="hidden" name="next" value="${esc(next)}" />` : ''}
        <div class="field">
          <label for="email">البريد الإلكتروني</label>
          <input id="email" name="email" type="email" required autocomplete="username" placeholder="admin@aqarmanager.app" dir="ltr" />
        </div>
        <div class="field">
          <label for="password">كلمة المرور</label>
          <input id="password" name="password" type="password" required autocomplete="current-password" placeholder="••••••••" dir="ltr" />
        </div>
        <button class="btn btn-block" type="submit">دخول</button>
      </form>
      <div class="demo-accounts">
        <h4>حسابات التجربة — اضغط لتعبئة البيانات</h4>
        ${DEMO.map(
          (d) => `<button class="demo-btn" type="button" data-email="${esc(d.email)}" data-pass="${esc(d.password)}">
          <span><b>${esc(d.role)}</b> · ${esc(d.name)}<br /><span style="font-size:12px;color:#64748b">${esc(d.note)}</span></span>
          <small>${esc(d.email)}</small>
        </button>`
        ).join('\n        ')}
      </div>
      <p style="margin-top:14px;font-size:13px;color:#64748b;text-align:center"><a href="/" style="color:#b45309">← رجوع للصفحة الرئيسية</a></p>
    </div>
  </section>
</div>
<script>
  document.querySelectorAll('.demo-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.getElementById('email').value = btn.dataset.email;
      document.getElementById('password').value = btn.dataset.pass;
      document.getElementById('password').focus();
    });
  });
</script>`;

  return doc({
    title: 'تسجيل الدخول · Aqar Manager',
    description: 'دخول Aqar Manager بحساب مديرة النظام أو المندوب أو العميل.',
    body,
  });
}
