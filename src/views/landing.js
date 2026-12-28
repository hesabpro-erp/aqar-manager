import { doc, publicNav, publicFooter, esc, icon } from './layout.js';
import { num, arDayMonth } from '../format.js';

function priceText(p) {
  if (p.purpose === 'بيع') {
    const n = Number(p.price || 0);
    return n >= 1000000 ? `${(n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1)}M ج` : `${num(n)} ج`;
  }
  return `${num(p.rent)} ج/شهر`;
}

function bigChart(series) {
  const max = Math.max(...series.map((s) => s.value), 1);
  return `<div class="aq-bars">
    ${series
      .map((s) => {
        const h = Math.max(12, Math.round((s.value / max) * 100));
        return `<span class="${s.alt ? 'alt' : ''}" style="height:${h}%" title="${esc(arDayMonth(s.day))} · ${esc(num(s.value))} معاينة"></span>`;
      })
      .join('')}
  </div>`;
}

export function landingPage({ kpis, series, featured, rentals, sales }) {
  const body = `${publicNav({ active: 'الرئيسية' })}
<main id="top">
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-copy">
        <h1>بيتك الجاي أقرب<br />مما تتخيل</h1>
        <p>نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي.</p>
        <div class="hero-actions">
          <a class="btn btn-cta" href="/login">جرّب دلوقتي</a>
          <a class="btn btn-ghost" href="#for-rent">شاهد العرض</a>
        </div>
      </div>
      <div class="hero-card">
        <div class="mini-grid">
          <div class="mini-kpi"><div class="v">${num(kpis.units)}</div><div class="l">وحدة</div></div>
          <div class="mini-kpi"><div class="v">${num(kpis.active)}</div><div class="l">عقد ساري</div></div>
          <div class="mini-kpi"><div class="v">${num(kpis.pct)}%</div><div class="l">نسبة التحصيل</div></div>
        </div>
        ${bigChart(series.slice(-12))}
      </div>
    </div>
    <div class="hero-phone">
      <div class="phone-mock">
        <div class="phone-screen">
          <div class="phone-head">العقارات</div>
          <div class="phone-rows">
            ${featured
              .map(
                (f) => `<div class="phone-row"><span>${esc(f.title)}</span><img class="phone-av" src="${esc(f.photo)}" alt="" loading="lazy" /></div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="products-strip" id="for-sale">
    <div class="strip-inner">
      <div class="strip-head"><h2>وحدات مميزة</h2><p>أحدث الوحدات اللي داخلة السوق عندنا.</p></div>
      <div class="strip-cards">
        ${featured
          .map(
            (f) => `<div class="product-card">
          <div class="product-thumb"><img src="${esc(f.photo)}" alt="${esc(f.title)}" loading="lazy" /></div>
          <h4>${esc(f.title)}</h4>
          <div class="sub">${esc(f.district)} · ${esc(f.kind)} · ${num(f.area)}م</div>
          <div class="price">${esc(priceText(f))}</div>
        </div>`
          )
          .join('')}
      </div>
    </div>
  </section>

  <section class="section" id="for-rent" style="padding-top:0">
    <div class="section-head">
      <h2>وحدات للإيجار جاهزة للمعاينة</h2>
      <p>${esc(num(rentals.length))} وحدة إيجار متاحة دلوقتي في ${esc(num(new Set(rentals.map((r) => r.city)).size))} محافظة.</p>
    </div>
    <div class="cards-4">
      ${rentals
        .map(
          (r) => `<article class="listing-card">
        <div class="listing-thumb"><img src="${esc(r.photo)}" alt="${esc(r.title)}" loading="lazy" /><span class="tag">${esc(r.purpose)}</span></div>
        <div class="listing-body">
          <h3>${esc(r.title)}</h3>
          <p class="muted">${esc(r.district)} · ${num(r.rooms)} غرف · ${num(r.area)}م</p>
          <div class="listing-foot"><strong>${esc(priceText(r))}</strong><span class="chip">${esc(r.status)}</span></div>
        </div>
      </article>`
        )
        .join('')}
    </div>
  </section>

  <section class="section" style="padding-top:0" id="offices">
    <div class="section-head">
      <h2>مكاتب ومحلات للإيجار</h2>
      <p>وحدات تجارية في مواقع حيوية، بأسعار واضحة وعقود موثقة.</p>
    </div>
    <div class="cards-4">
      ${sales
        .map(
          (r) => `<article class="listing-card">
        <div class="listing-thumb"><img src="${esc(r.photo)}" alt="${esc(r.title)}" loading="lazy" /><span class="tag">${esc(r.purpose)}</span></div>
        <div class="listing-body">
          <h3>${esc(r.title)}</h3>
          <p class="muted">${esc(r.district)} · ${num(r.area)}م</p>
          <div class="listing-foot"><strong>${esc(priceText(r))}</strong><span class="chip">${esc(r.status)}</span></div>
        </div>
      </article>`
        )
        .join('')}
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="section-head">
      <h2>كل حاجة المكتب محتاجها في نظام واحد</h2>
      <p>من تسجيل الوحدة لحد تحصيل الإيجار وتجديد العقد، الشغل كله ماشي في مكان واحد.</p>
    </div>
    <div class="feature-grid">
      <div class="feature"><div class="ico">${icon('building')}</div><h3>وحدات وعقارات</h3><p>كل وحدة بصورها ومساحتها ومالكها وحالتها، مع بحث وفلاتر سريعة.</p></div>
      <div class="feature"><div class="ico">${icon('users')}</div><h3>عملاء ومندوبين</h3><p>العملاء المحتملون بيتوزعوا على المندوبين، وكل معاينة بتتسجل بموعدها.</p></div>
      <div class="feature"><div class="ico">${icon('contract')}</div><h3>عقود وتجديد</h3><p>عقد لكل مستأجر بمدته وقيمته، وتنبيه قبل انتهاء العقد بشهر.</p></div>
      <div class="feature"><div class="ico">${icon('wallet')}</div><h3>تحصيل وعمولات</h3><p>فواتير الإيجار والصيانة، متابعة المتأخرات، وعمولة كل مندوب.</p></div>
      <div class="feature"><div class="ico">${icon('wrench')}</div><h3>صيانة وطلبات</h3><p>طلب من المستأجر، يتوزع على الفريق، ويتقفل بتكلفته.</p></div>
      <div class="feature"><div class="ico">${icon('chart')}</div><h3>تقارير</h3><p>إيراد لكل مدينة ومندوب ونوع وحدة، ونسبة تحصيل شهريًا.</p></div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="card" style="padding:26px">
      <div class="card-head">
        <h3 style="font-size:20px">المعاينات خلال 14 يوم</h3>
        <span class="muted">${esc(num(series.reduce((a, s) => a + s.value, 0)))} معاينة</span>
      </div>
      <div class="chart" style="height:180px">
        ${series
          .map((s) => {
            const max = Math.max(...series.map((x) => x.value), 1);
            const h = Math.max(8, Math.round((s.value / max) * 100));
            return `<div class="col"><div class="val">${esc(num(s.value))}</div><div class="bar ${s.alt ? 'bar-alt' : 'bar-main'}" style="height:${h}%" title="${esc(arDayMonth(s.day))}"></div></div>`;
          })
          .join('')}
      </div>
    </div>
  </section>

  <section class="section" id="pricing" style="padding-top:0">
    <div class="section-head">
      <h2>أسعار واضحة للمكتب والشركة</h2>
      <p>ابدأ مجانًا 14 يوم، وبعدها اختار الباقة اللي على قد شغلك.</p>
    </div>
    <div class="plans">
      <div class="plan">
        <h3>مندوب</h3>
        <div class="price">299 ج<small> / شهريًا</small></div>
        <ul><li>حتى 50 وحدة</li><li>عملاء ومعاينات</li><li>تطبيق موبايل للمندوب</li><li>عمولات تلقائية</li></ul>
        <a class="btn btn-outline" href="/login">ابدأ الآن</a>
      </div>
      <div class="plan highlight">
        <h3>مكتب عقاري</h3>
        <div class="price">749 ج<small> / شهريًا</small></div>
        <ul><li>وحدات وعقود غير محدودة</li><li>تحصيل إيجار ومتأخرات</li><li>صيانة وفواتير</li><li>تقارير لكل مندوب</li></ul>
        <a class="btn btn-cta" href="/login">ابدأ الآن</a>
      </div>
      <div class="plan">
        <h3>شركة إدارة</h3>
        <div class="price">1,490 ج<small> / شهريًا</small></div>
        <ul><li>فروع ومدن متعددة</li><li>صلاحيات لكل دور</li><li>ربط المحفظة والدفع</li><li>دعم أولوية</li></ul>
        <a class="btn btn-outline" href="/login">تواصل معنا</a>
      </div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="cta-band">
      <div>
        <h2>جاهز تدير وحداتك من مكان واحد؟</h2>
        <p>ثلاث حسابات تجريبية جاهزة: مديرة النظام، مندوب، وعميل.</p>
      </div>
      <a class="btn btn-cta" href="/login">دخول التجربة</a>
    </div>
  </section>
</main>
${publicFooter()}`;

  return doc({
    title: 'Aqar Manager · بيتك الجاي أقرب مما تتخيل',
    description:
      'نظام إدارة عقارات عربي: وحدات وعقود ومستأجرين، تحصيل إيجار، صيانة، عمولات مندوبين وتقارير — مع تطبيق للمندوب وتطبيق للعميل.',
    body,
    bodyClass: 'public',
  });
}
