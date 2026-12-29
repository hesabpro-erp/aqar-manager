// Single source of truth for language: one dictionary module, one template set.
// Arabic is the source language used in the templates; DICT.en maps every visible
// string to English. Nothing in the views is duplicated per language.

const LANGS = ['ar', 'en'];
let LANG = 'ar';
let PATH = '/';

export function setLang(value) {
  LANG = LANGS.includes(String(value || '').toLowerCase()) ? String(value).toLowerCase() : 'ar';
  return LANG;
}
export function getLang() {
  return LANG;
}
export function isEn() {
  return LANG === 'en';
}
export function setPath(p) {
  PATH = p || '/';
}
export function path() {
  return PATH;
}

// lang from cookie, then ?lang=, then default ar
export function langFromRequest(req, url) {
  const cookies = parseCookies(req.headers.cookie || '');
  const q = url ? url.searchParams.get('lang') : null;
  if (q && LANGS.includes(q.toLowerCase())) return q.toLowerCase();
  if (cookies.lang && LANGS.includes(cookies.lang.toLowerCase())) return cookies.lang.toLowerCase();
  return 'ar';
}

export function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function langCookie(lang) {
  return `lang=${lang}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}

// Link that flips the language and keeps the visitor on the same page.
export function switchUrl(lang) {
  const base = PATH || '/';
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}lang=${lang}`;
}

export const DICT = {
  ar: {},
  en: {
  "يناير": "January",
  "فبراير": "February",
  "مارس": "March",
  "أبريل": "April",
  "مايو": "May",
  "يونيو": "June",
  "يوليو": "July",
  "أغسطس": "August",
  "سبتمبر": "September",
  "أكتوبر": "October",
  "نوفمبر": "November",
  "ديسمبر": "December",
  "الأحد": "Sunday",
  "الاثنين": "Monday",
  "الثلاثاء": "Tuesday",
  "الأربعاء": "Wednesday",
  "الخميس": "Thursday",
  "الجمعة": "Friday",
  "السبت": "Saturday",
  "ص": "AM",
  "م": "m²",
  "شهر": "month",
  "شهور": "months",
  "شهريًا": "monthly",
  "الرئيسية": "Home",
  "لوحة التحكم": "Dashboard",
  "تسجيل الدخول": "Sign in",
  "تسجيل الخروج": "Sign out",
  "خروج": "Sign out",
  "دخول": "Sign in",
  "الإدارة": "Admin",
  "التقارير": "Reports",
  "البحث": "Search",
  "الإعدادات": "Settings",
  "حسابي": "Account",
  "التنبيهات": "Alerts",
  "الكل": "All",
  "رجوع": "Back",
  "حفظ": "Save",
  "حفظ الإعدادات": "Save settings",
  "إلغاء": "Cancel",
  "حذف": "Delete",
  "إضافة": "Add",
  "تعديل": "Edit",
  "جديد": "New",
  "إضافة جديد": "Add new",
  "الاسم": "Name",
  "البريد": "Email",
  "البريد الإلكتروني": "Email",
  "كلمة المرور": "Password",
  "الهاتف": "Phone",
  "الدور": "Role",
  "الحالة": "Status",
  "التاريخ": "Date",
  "النوع": "Type",
  "السعر": "Price",
  "التكلفة": "Cost",
  "الملاحظات": "Notes",
  "ملاحظات": "Notes",
  "الوصف": "Description",
  "الدعم": "Support",
  "المنصة": "Platform",
  "المكتب": "Office",
  "المدينة": "City",
  "العنوان": "Address",
  "مدفوع": "Paid",
  "ساري": "Active",
  "منجز": "Done",
  "نشط": "Active",
  "متاحة": "Available",
  "تم": "Done",
  "مستحق": "Due",
  "قيد التجديد": "renewing",
  "مجدول": "Scheduled",
  "محجوزة": "Reserved",
  "جاري": "In progress",
  "تم التواصل": "Contacted",
  "متأخر": "Overdue",
  "ملغي": "Cancelled",
  "مفقود": "Lost",
  "منتهي": "Expired",
  "منتهية": "Ended",
  "عاجل": "Urgent",
  "مستعجل": "Urgent",
  "تحت الصيانة": "Under maintenance",
  "مفتوح": "Open",
  "عادي": "Normal",
  "مهم": "High",
  "مؤجرة": "Rented",
  "معاينة": {
  "plain": "Viewing",
  "one": "viewing",
  "other": "viewings"
  },
  "عقد": "Contract",
  "جاري التنفيذ": "In progress",
  "منجز ": "Done",
  "تطبيق": "App",
  "ابحث": "Search",
  "كل الأنواع": "All types",
  "كل الحالات": "All statuses",
  "كل المدن": "All cities",
  "نتيجة": {
  "one": "result",
  "other": "results"
  },
  "صف": {
  "one": "row",
  "other": "rows"
  },
  "وحدة": {
  "plain": "Units",
  "one": "unit",
  "other": "units"
  },
  "موعد": {
  "one": "appointment",
  "other": "appointments"
  },
  "غرف": "rooms",
  "حمام": "bath",
  "م²": "m²",
  "م ·": "m² ·",
  "م في": "m² in",
  "معاينات": "Viewings",
  "عملاء": "Clients",
  "عملاء محتملون": "Leads",
  "مندوب": "Agent",
  "المندوب": "Agent",
  "عميل": "Client",
  "العميل": "Client",
  "مستأجر": "Tenant",
  "المستأجر": "Tenant",
  "ملاك": "Owners",
  "الملاك": "Owners",
  "الوظيفة": "Job",
  "الأولوية": "Priority",
  "الفريق": "Team",
  "الكود": "Code",
  "كود": "Code",
  "الوحدة": "Unit",
  "الوحدات": "Units",
  "العقود": "Contracts",
  "العقد": "Contract",
  "المستأجرون": "Tenants",
  "العقارات": "Listings",
  "المواعيد": "Appointments",
  "الصيانة": "Maintenance",
  "العمولة": "Commission",
  "العملاء المحتملون": "Leads",
  "المرحلة": "Stage",
  "المصدر": "Source",
  "الميزانية": "Budget",
  "الاهتمام": "Interest",
  "الساعة": "Time",
  "اليوم": "Day",
  "الطلب": "Request",
  "الإيجار": "Rent",
  "إيجار": "Rent",
  "بيع": "Sale",
  "للإيجار": "For rent",
  "للبيع": "For sale",
  "الأسعار": "Pricing",
  "الصفحة غير موجودة": "Page not found",
  "حدث خطأ غير متوقع": "Something went wrong",
  "البيانات": "Data",
  "الاسم الكامل": "Full name",
  "الكل ": "All ",
  "عربي": "العربية",
  "حسابات التجربة": "Demo accounts",
  "حسابات الدخول": "Sign-in accounts",
  "اضغط لتعبئة البيانات": "Tap to fill the form",
  "رجوع للصفحة الرئيسية": "Back to the home page",
  "تأكيد الحذف": "Confirm delete",
  "هل أنت متأكد من": "Are you sure you want to delete",
  "هل أنت متأكد من حذف": "Delete",
  "؟": "?",
  "هذا الإجراء لا يمكن التراجع عنه.": "This action cannot be undone.",
  "تأكيد": "Confirm",
  "أنت": "You",
  "حساب": {
  "one": "account",
  "other": "accounts"
  },
  "المسمى الوظيفي": "Job title",
  "يدخل النظام فوراً": "Signs in immediately",
  "إضافة حساب": "Add account",
  "إضافة الحساب": "Add account",
  "حذف الحساب": "Delete account",
  "لا يمكنك حذف حسابك الحالي": "You cannot delete the account you are signed in with",
  "لا يمكن حذف آخر مدير في النظام": "The last remaining administrator cannot be deleted",
  "لا يمكن حذف الحساب المسجل به الآن، ولا آخر مدير في النظام.": "You cannot delete the account you are signed in with, or the last administrator.",
  "البريد مستخدم بالفعل": "That email is already in use",
  "كلمة المرور قصيرة": "Password is too short",
  "الاسم والبريد الإلكتروني مطلوبين": "Name and email are required",
  "كلمة المرور لازم 6 حروف على الأقل": "Password must be at least 6 characters",
  "تمت إضافة الحساب": "Account added",
  "تم حذف الحساب": "Account deleted",
  "الحساب غير موجود": "Account not found",
  "اسم الموظف": "Staff name",
  "اسم الموظف ": "Staff name",
  "مدير": "Admin",
  "أنت ": "You",
  "الحساب": "Account",
  "لا يمكن": "You cannot",
  "رجوع للقائمة": "Back to list",
  "للقائمة": "to the list",
  "صورة": "Image",
  "جدول": "Table",
  "تحدث معنا": "Talk to us",
  "رقم": "number",
  "الشهر": "month",
  "في": "in",
  "من": "From",
  "عرض": "View",
  "حلها": "resolved",
  "الموظف المسؤول": "Assigned agent",
  "دلوقتي": "now",
  "منذ": "since",
  "هدى الشرقاوي": "Hoda El Sharkawy",
  "أحمد فتحي": "Ahmed Fathy",
  "منى خالد": "Mona Khaled",
  "أحمد": "Ahmed",
  "أمل": "Amal",
  "سارة": "Sara",
  "رانيا": "Rania",
  "دينا": "Dina",
  "دينا رمزي": "Dina Ramzy",
  "سامح": "Sameh",
  "سليمان": "Soliman",
  "شريف": "Sherif",
  "طارق": "Tarek",
  "طارق سليم": "Tarek Selim",
  "عبد الرحمن": "Abdelrahman",
  "عبد العاطي": "Abd El Atty",
  "عمرو": "Amr",
  "فؤاد": "Fouad",
  "فاطمة": "Fatma",
  "كريم": "Karim",
  "محمود": "Mahmoud",
  "مصطفى": "Mostafa",
  "منصور": "Mansour",
  "منى": "Mona",
  "مي": "Mai",
  "نورهان": "Nourhan",
  "هبة": "Heba",
  "هشام": "Hisham",
  "وليد": "Walid",
  "ياسمين": "Yasmine",
  "حسام الدين": "Hossam El Din",
  "حسنين": "Hassanein",
  "رمضان": "Ramadan",
  "شاكر": "Shaker",
  "السيد": "El Sayed",
  "الشامي": "El Shamy",
  "الطحاوي": "El Tahawy",
  "قنديل": "Kandil",
  "بدوي": "Badawy",
  "الجندي": "El Gendy",
  "المشاية": "El Mashaya",
  "القاهرة": "Cairo",
  "الجيزة": "Giza",
  "الإسكندرية": "Alexandria",
  "المنصورة": "Mansoura",
  "أسيوط": "Assiut",
  "التجمع الخامس": "Fifth Settlement",
  "الشيخ زايد": "Sheikh Zayed",
  "المعادي": "Maadi",
  "مدينة نصر": "Nasr City",
  "الدقي": "Dokki",
  "الهرم": "Haram",
  "سموحة": "Smouha",
  "الثورة": "El Thawra",
  "الجمهورية": "El Gomhoria",
  "الجيش": "El Geish",
  "الحرية": "El Horreya",
  "السلام": "El Salam",
  "النيل": "El Nil",
  "الوليدية": "El Walidiya",
  "المعادي ومدينة نصر": "Maadi & Nasr City",
  "الدقي والمهندسين": "Dokki & Mohandessin",
  "التجمع والشيخ زايد": "Fifth Settlement & Sheikh Zayed",
  "الصعيد وأسيوط": "Upper Egypt & Assiut",
  "المعادي، القاهرة": "Maadi, Cairo",
  "شارع": "Street",
  "طبيب": "Doctor",
  "صاحب شركة": "Business owner",
  "محاسب": "Accountant",
  "محامي": "Lawyer",
  "مدرس": "Teacher",
  "مهندس": "Engineer",
  "مصمم": "Designer",
  "موظف بنك": "Bank employee",
  "مقاول مستقل": "Freelance contractor",
  "مديرة النظام": "System administrator",
  "مندوب عقاري": "Real estate agent",
  "مالك لعدة وحدات": "Owner of several units",
  "معرض عقاري": "Real estate showroom",
  "شركة التكييفات الحديثة": "Modern AC Company",
  "ورشة النور": "El Nour workshop",
  "شقة": "Apartment",
  "فيلا": "Villa",
  "دوبلكس": "Duplex",
  "مكتب": "Office",
  "محل تجاري": "Retail unit",
  "شقة للإيجار": "Apartment for rent",
  "شقة 140م في المعادي": "140 m² apartment in Maadi",
  "فيلا للبيع": "Villa for sale",
  "فيلا 300م في الشيخ زايد": "300 m² villa in Sheikh Zayed",
  "دوبلكس للبيع": "Duplex for sale",
  "دوبلكس 220م في التجمع": "220 m² duplex in the Fifth Settlement",
  "محل تجاري على المحور": "Retail unit, Nasr City",
  "محل تجاري بمدينة نصر": "Retail unit, Nasr City",
  "من إجمالي المستحق": "of total due",
  "متأخرات": "Overdue",
  "مستحقة التحصيل": "awaiting collection",

  "مكتب للإيجار": "Office for rent",
  "إيجار وبيع": "Rent and sale",
  "إيجار شهر": "Monthly rent",
  "إيجار شهري": "Monthly rent",
  "إيجار الشهر": "Monthly rent",
  "عملائي": "My clients",
  "مواعيد": "Appointments",
  "فواتيري": "My invoices",
  "وحدتي": "My unit",
  "وحدتي وفواتيري": "My unit and invoices",
  "جدول اليوم": "Today’s schedule",
  "النهارده": "Today,",
  "نسبة التحصيل": "Collection rate",
  "عقد ساري": "Active contracts",
  "عقود سارية": "Active contracts",
  "متأخرات": "Overdue",
  "مستأجر نشط": "active tenants",
  "الأداء خلال 14 يوم": "Last 14 days",
  "آخر النشاط": "Recent activity",
  "كل العقارات": "All listings",
  "معاينات قادمة": "Upcoming viewings",
  "إجمالي الوحدات": "Total units",
  "مشاهدات": "Views",
  "جاهزة للمعاينة": "Ready to view",
  "بعقود سارية": "on active contracts",
  "على كل الوحدات": "across all units",
  "فلترة الوحدات": "Filter listings",
  "ابحث بالاسم أو الكود أو المنطقة": "Search by name, code or area",
  "اسم الوحدة، الكود، أو المنطقة": "Unit name, code or area",
  "بحث سريع": "Quick search",
  "النتائج": "Results",
  "المساحة": "Area",
  "قيمة الفرص": "Pipeline value",
  "عقود مكتملة": "Won contracts",
  "ميزانية العملاء المفتوحة": "Open client budgets",
  "في مرحلة المعاينة": "At viewing stage",
  "من نفس القائمة": "From the same list",
  "مراحل البيع": "Sales stages",
  "كل العملاء المحتملين": "All leads",
  "عملاء:": "Leads:",
  "مواعيد ": "Appointments ",
  "مفيش مواعيد في اليوم ده.": "No appointments on this day.",
  "وحدات مُدارة": "Managed units",
  "مسجلين في النظام": "Registered in the system",
  "لكل الملاك": "For all owners",
  "من الوحدات المؤجرة": "From rented units",
  "معانا من": "With us since",
  "مستأجرين": "Tenants",
  "مرتبطة بوحدات": "Linked to units",
  "من العقود السارية": "From active contracts",
  "قائمة المستأجرين": "Tenant list",
  "نهاية العقد": "Contract end",
  "إجمالي العقود": "Total contracts",
  "محتاجة متابعة": "Needs follow-up",
  "أرشيف": "Archive",
  "إجمالي العمولات": "Total commissions",
  "من كل العقود": "From all contracts",
  "أعلى مندوب": "Top agent",
  "عدد الصفقات": "Deals",
  "عقود بعمولة": "Contracts with commission",
  "أداء المندوبين": "Agent performance",
  "عمولة 25% من العقد": "25% commission per contract",
  "سجل العمولات": "Commission log",
  "تاريخ البداية": "Start date",
  "طلبات الصيانة": "Maintenance requests",
  "مع الفنيين": "With technicians",
  "اتقفلت": "Closed",
  "تكلفة الصيانة": "Maintenance cost",
  "على الطلبات المنجزة": "On completed requests",
  "محصّل": "Collected",
  "من إجمالي الفواتير": "Of all invoices",
  "كل الفواتير": "All invoices",
  "وحدات مؤجرة": "Rented units",
  "التحصيل شهريًا": "Monthly collection",
  "الإيجار الشهري لكل مدينة": "Monthly rent by city",
  "توزيع الوحدات": "Units by type",
  "عمولات المندوبين": "Agent commissions",
  "عدد العقود": "Contracts",
  "المستهدف الشهري": "Monthly target",
  "ألف ج": "K EGP",
  "ج متأخرات": "EGP overdue",
  "ج": "EGP",
  "ج/شهر": "EGP/mo",
  "إلى": "To",
  "إعدادات المكتب": "Office settings",
  "اسم المكتب": "Office name",
  "رقم الدعم": "Support number",
  "هدف التحصيل %": "Collection target %",
  "الحسابات التجريبية: admin": "Demo accounts: admin",
  "تطبيق المندوب": "Agent app",
  "تطبيق العميل": "Client app",
  "عملاء محتاجين متابعة": "Clients to follow up",
  "مكالمات النهارده": "Today’s calls",
  "حدد معاينة": "Log a viewing",
  "معاينات النهارده": "Today’s viewings",
  "عملاء مهتمين": "Interested clients",
  "عمولاتي": "My commission",
  "مفيش معاينات النهارده": "No viewings today",
  "ملاحظة المعاينة": "Viewing note",
  "حفظ المعاينة": "Save viewing",
  "اتسجلت المعاينة": "Viewing saved",
  "الموعد غير موجود": "Appointment not found",
  "العميل شاف الوحدة وطلب عرض السعر": "Client viewed the unit and asked for a quote",
  "نوع الطلب": "Request type",
  "التفاصيل": "Details",
  "ابعت الطلب": "Send request",
  "مثال: تسريب مياه تحت الحوض": "Example: water leak under the sink",
  "طلب صيانة": "Maintenance request",
  "تم إرسال طلب الصيانة": "Maintenance request sent",
  "مفيش طلبات صيانة": "No maintenance requests",
  "آخر الطلبات": "Recent requests",
  "المستحق": "Due",
  "ادفع الآن": "Pay now",
  "تم دفع الفاتورة": "Invoice paid",
  "مفيش فواتير مستحقة": "No invoices due",
  "كل الفواتير مدفوعة": "All invoices are paid",
  "حالة الفواتير": "Invoice status",
  "وحدات متاحة": "Available units",
  "اطلب معاينة": "Request a viewing",
  "تم طلب المعاينة": "Viewing requested",
  "الوحدة غير متاحة": "Unit not available",
  "الفاتورة غير موجودة": "Invoice not found",
  "مفيش وحدة مرتبطة بحسابك": "No unit linked to your account",
  "سباكة": "Plumbing",
  "كهرباء": "Electrical",
  "تكييف": "Air conditioning",
  "نجارة": "Carpentry",
  "دهانات": "Painting",
  "تسريب مياه في الحمام": "Water leak in the bathroom",
  "المصعد بيعمل صوت": "The elevator is noisy",
  "التكييف مش بيبرد": "The AC is not cooling",
  "فيشة الكهرباء بايظة": "The power socket is broken",
  "دهان الصالة بيقشر": "The living room paint is peeling",
  "باب الشقة محتاج ضبط": "The flat door needs adjusting",
  "صيانة تكييف": "AC maintenance",
  "مصعد": "Elevator",
  "فريق الصيانة الداخلي": "In-house maintenance team",
  "فيسبوك": "Facebook",
  "واتساب": "WhatsApp",
  "اتصال مباشر": "Direct call",
  "إحالة عميل": "Client referral",
  "كاش": "Cash",
  "فيزا": "Visa",
  "تحويل بنكي": "Bank transfer",
  "محفظة إلكترونية": "E-wallet",
  "بيتك الجاي أقرب": "Your next home is closer",
  "مما تتخيل": "than you think",
  "بيتك الجاي أقرب مما تتخيل": "Your next home is closer than you think",
  "نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي.": "A fast, simple system on desktop and mobile, in Arabic and English.",
  "نظام إدارة عقارات على الكمبيوتر والموبايل، بالعربي والإنجليزي.": "A property management system for desktop and mobile, in Arabic and English.",
  "شاهد العرض": "See the listings",
  "وحدات مميزة": "Featured units",
  "أحدث الوحدات اللي داخلة السوق عندنا.": "The newest units on our books.",
  "وحدات للإيجار جاهزة للمعاينة": "Rental units ready to view",
  "وحدة إيجار متاحة دلوقتي في": "rental units available now across",
  "محافظة.": "governorates.",
  "مكاتب ومحلات للإيجار": "Offices and retail units for rent",
  "وحدات تجارية في مواقع حيوية، بأسعار واضحة وعقود موثقة.": "Commercial units in prime locations, with clear pricing and documented contracts.",
  "كل حاجة المكتب محتاجها في نظام واحد": "Everything the office needs in one system",
  "من تسجيل الوحدة لحد تحصيل الإيجار وتجديد العقد، الشغل كله ماشي في مكان واحد.": "From listing a unit to collecting rent and renewing the contract, the whole operation runs in one place.",
  "وحدات وعقارات": "Units and listings",
  "كل وحدة بصورها ومساحتها ومالكها وحالتها، مع بحث وفلاتر سريعة.": "Every unit with its photos, area, owner and status, with fast search and filters.",
  "عملاء ومندوبين": "Clients and agents",
  "العملاء المحتملون بيتوزعوا على المندوبين، وكل معاينة بتتسجل بموعدها.": "Leads are assigned to agents, and every viewing is logged with its appointment.",
  "عقود وتجديد": "Contracts and renewals",
  "عقد لكل مستأجر بمدته وقيمته، وتنبيه قبل انتهاء العقد بشهر.": "A contract for every tenant with its term and value, and an alert a month before it ends.",
  "تحصيل وعمولات": "Collection and commission",
  "فواتير الإيجار والصيانة، متابعة المتأخرات، وعمولة كل مندوب.": "Rent and maintenance invoices, overdue tracking, and each agent’s commission.",
  "صيانة وطلبات": "Maintenance and requests",
  "طلب من المستأجر، يتوزع على الفريق، ويتقفل بتكلفته.": "A request from the tenant, routed to the team, closed with its cost.",
  "تقارير": "Reports",
  "إيراد لكل مدينة ومندوب ونوع وحدة، ونسبة تحصيل شهريًا.": "Revenue by city, agent and unit type, plus monthly collection rates.",
  "المعاينات خلال 14 يوم": "Viewings in the last 14 days",
  "جاهز تدير وحداتك من مكان واحد؟": "Ready to run your units from one place?",
  "ثلاث حسابات تجريبية جاهزة: مديرة النظام، مندوب، وعميل.": "Three demo accounts are ready: administrator, agent and client.",
  "نظام إدارة عقارات للمكاتب والشركات: وحدات، عقود، مستأجرين، تحصيل الإيجار، صيانة، وعمولات المندوبين.": "A property management system for offices and companies: units, contracts, tenants, rent collection, maintenance and agent commissions.",
  "نظام إدارة عقارات عربي: وحدات وعقود ومستأجرين، تحصيل إيجار، صيانة، عمولات مندوبين وتقارير — مع تطبيق للمندوب وتطبيق للعميل.": "Arabic property management: units, contracts and tenants, rent collection, maintenance, agent commissions and reports, with an agent app and a client app.",
  "دليل الاستخدام": "User guide",
  "الأسئلة الشائعة": "FAQ",
  "سياسة الإلغاء": "Cancellation policy",
  "بيانات تجريبية للعرض.": "Demo data for preview.",
  "لوحة تحكم المكتب كاملة": "Full office dashboard",
  "تطبيق المندوب — معاينات اليوم": "Agent app: today’s viewings",
  "تطبيق العميل — وحدتي وفواتيري": "Client app: my unit and invoices",
  "دخول Aqar Manager بحساب مديرة النظام أو المندوب أو العميل.": "Sign in to Aqar Manager as the administrator, an agent or a client.",
  "ادخل بحسابك للوصول للوحة التحكم أو تطبيق الموبايل.": "Sign in to reach the dashboard or the mobile app.",
  "البريد الإلكتروني أو كلمة المرور غير صحيحة": "Wrong email or password",
  "تم حفظ الإعدادات": "Settings saved",
  "تحصيل إيجار ومتأخرات": "Rent collection and arrears",
  "صيانة وفواتير": "Maintenance and invoices",
  "تقارير لكل مندوب": "Reports per agent",
  "عمولات تلقائية": "Automatic commissions",
  "عملاء ومعاينات": "Clients and viewings",
  "تطبيق موبايل للمندوب": "Mobile app for agents",
  "فروع ومدن متعددة": "Branches and multiple cities",
  "صلاحيات لكل دور": "Role permissions",
  "ربط المحفظة والدفع": "Wallet and payment link",
  "دعم أولوية": "Priority support",
  "وحدات وعقود غير محدودة": "Unlimited units and contracts",
  "حتى 50 وحدة": "Up to 50 units",
  "إضافة وحدة": "Add unit",
  "وحدة جديدة": "New unit",
  "حذف الوحدة": "Delete unit",
  "إضافة عقار جديد": "Add a new listing",
  "تفاصيل الوحدة": "Unit details",
  "المالك": "Owner",
  "الحي": "District",
  "المنطقة": "District",
  "العنوان بالتفصيل": "Full address",
  "الغرف": "Rooms",
  "الحمامات": "Bathrooms",
  "الإيجار الشهري": "Monthly rent",
  "سعر البيع": "Sale price",
  "الغرض": "Purpose",
  "صورة الوحدة": "Unit photo",
  "ملاحظة": "Note",
  "حفظ الوحدة": "Save unit",
  "تمت إضافة الوحدة": "Unit added",
  "تم حذف الوحدة": "Unit deleted",
  "إضافة موظف": "Add staff member",
  "موظف جديد": "New staff member",
  "هل أنت متأكد؟": "Are you sure?",
  "أضف": "Add",
  "أضف وحدة": "Add unit",
  "أضف حساب": "Add account",
  "الشرقاوي": "El Sharkawy",
  "شهر.": "month.",
  "كل الحقوق محفوظة.": "All rights reserved.",
  "التالي": "Next",
  "السابق": "Previous",
  "صفحة": "Page",
  "كل الحقوق محفوظة": "All rights reserved",
  "وحدات": "units",
  "عنوان الوحدة": "Unit title",
  "محافظة": "governorates",
  "آخر": "Last",
  "ج.م": "EGP",
  "مدير النظام": "System administrator",
  "وعميل": "and a client",
  "لازم تعبي الحقول المطلوبة: العنوان، النوع، الغرض، المدينة، الحي، والمساحة": "Fill the required fields: title, type, purpose, city, district and area",
  "لازم تختار الوحدة والمستأجر وتكتب التواريخ والإيجار": "Pick the unit and tenant, and enter the dates and rent",
  "أول فاتورة إيجار بتتعمل تلقائياً مع العقد.": "The first rent invoice is created automatically with the contract.",
  "المساحة (م²)": "Area (m²)",
  "الإيجار الشهري (ج.م)": "Monthly rent (EGP)",
  "سعر البيع (ج.م)": "Sale price (EGP)",
  "التأمين (ج.م)": "Deposit (EGP)",
  "تاريخ النهاية": "End date",
  "التأمين": "Deposit",
  "النظام بيشتغل على الكمبيوتر والموبايل، وبيتفصل على مكتبك بكل صلاحياتك.": "It runs on desktop and mobile, set up for your office with your own permissions.",
  "الموقع": "Location",
  "تاريخ": "Date",
  "المكاتب": "Offices",
  "تسليم وحدة": "Unit handover",
  "توقيع عقد": "Contract signing"
  },
};

export const MISSING = new Set();

function resolve(value, count) {
  if (typeof value === 'string') return value;
  if (!value) return null;
  if (count === undefined || count === null) return value.plain || value.other || value.one || null;
  if (count === 1) return value.one || value.plain || value.other || null;
  return value.other || value.plain || value.one || null;
}

// t() for server code that builds a string outside a template.
// The English a reader sees for a stored string, whatever the current language:
// search compares against it so a row is findable by what it prints.
export function englishText(value) {
  const text = String(value == null ? '' : value);
  return AR.test(text) ? translateText(text) : text;
}

export function t(key, count) {
  const table = DICT[LANG] || DICT.ar;
  const hit = resolve(table[key], count);
  return hit == null ? key : hit;
}

const AR = /[\u0600-\u06FF]/;
const AR_RUN = /[\u0600-\u06FF](?:[\u0600-\u06FF\u060C\u061B\u061F\u0640]|[ \t](?=[\u0600-\u06FF]))*/g;
const NUM_WORDS = /^([\d\u0660-\u0669][\d,.\u0660-\u0669]*)\s*([\u0600-\u06FF][\u0600-\u06FF\s\u060C]*)$/;

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'content', 'data-name'];

// Per-app phrase patterns for generated text such as "شقة 140م في المعادي".
const PATTERNS = ([["^(شقة|فيلا|دوبلكس|مكتب|محل تجاري)\\s+(\\d+)\\s*م\\s+في\\s+(.+)$", "{2} m² {1} in {3}"], ["^(شقة|فيلا|دوبلكس|مكتب|محل تجاري)\\s+(\\d+)\\s*م$", "{2} m² {1}"]] || []).map(([src, out]) => [new RegExp(src), out]);

function translateRunWords(run) {
  return run
    .split(/\s+/)
    .map((w) => resolve(DICT.en[w]) || w)
    .join(' ');
}

function applyPattern(core) {
  for (const [re, out] of PATTERNS) {
    const m = core.match(re);
    if (!m) continue;
    return out.replace(/\{(\d)\}/g, (_, i) => {
      const part = m[Number(i)] || '';
      return AR.test(part) ? (DICT.en[part] || translateRunWords(part)) : part;
    });
  }
  return null;
}

// Greedy longest-phrase matching over the words of a text node, so a whole
// sentence in the dictionary wins over its individual words.
function translateText(text) {
  if (!AR.test(text)) return text;
  const lead = (text.match(/^\s*/) || [''])[0];
  const tail = (text.match(/\s*$/) || [''])[0];
  const core = text.trim();
  if (!core) return text;

  const whole = resolve(DICT.en[core]);
  if (whole != null) return lead + whole + tail;

  const patterned = applyPattern(core);
  if (patterned) return lead + patterned + tail;

  const words = core.split(/\s+/);
  const out = [];
  let i = 0;
  let unmatched = 0;
  while (i < words.length) {
    const word = words[i];
    // "12 وحدة" -> "12 units"
    if (/^[\d,]+$/.test(word) && i + 1 < words.length && DICT.en[words[i + 1]] && typeof DICT.en[words[i + 1]] === 'object') {
      const next = resolve(DICT.en[words[i + 1]], Number(word.replace(/,/g, '')));
      if (next != null) {
        out.push(`${word} ${next}`);
        i += 2;
        continue;
      }
    }
    // "156م" / "156م²" -> "156 m²"
    const area = word.match(/^([\d,.]+)\s*(م²|م)$/);
    if (area) {
      out.push(`${area[1]} m²`);
      i += 1;
      continue;
    }
    let matched = false;
    for (let n = Math.min(16, words.length - i); n >= 1; n--) {
      const phrase = words.slice(i, i + n).join(' ');
      const hit = resolve(DICT.en[phrase]);
      if (hit != null) {
        out.push(hit);
        i += n;
        matched = true;
        break;
      }
      // tolerate a trailing full stop or comma on the last word
      const bare = phrase.replace(/[.،:]$/, '');
      if (bare !== phrase) {
        const hitBare = resolve(DICT.en[bare]);
        if (hitBare != null) {
          out.push(hitBare + phrase.slice(bare.length));
          i += n;
          matched = true;
          break;
        }
      }
    }
    if (!matched) {
      if (AR.test(word)) {
        MISSING.add(word);
        unmatched += 1;
      }
      out.push(word);
      i += 1;
    }
  }
  // A sentence we only partly recognise reads worse than one left alone, and
  // the audit catches it, so keep the source text instead of a half mix.
  if (unmatched > 0 && words.length > 3) return text;
  return lead + out.join(' ') + tail;
}

function fixTag(tag) {
  let out = tag;
  for (const attr of ATTRS) {
    const re = new RegExp(`(${attr}=")([^"]*)(")`, 'i');
    out = out.replace(re, (m, a, val, z) => (AR.test(val) ? a + translateText(val) + z : m));
  }
  return out;
}

// <option> with no value attribute would submit the translated label; pin the
// original text as the value before translating anything.
function pinOptionValues(html) {
  return html.replace(/<option(?![^>]*\bvalue=)([^>]*)>([^<]*)<\/option>/gi, (m, attrs, label) => {
    if (!AR.test(label)) return m;
    return `<option${attrs} value="${label.trim().replace(/"/g, '&quot;')}">${label}</option>`;
  });
}

export function localizeHtml(html) {
  if (LANG === 'ar') return html;
  const src = pinOptionValues(html);
  return src.replace(
    /<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<\/?[a-zA-Z][^>]*>|[^<]+/g,
    (tok) => {
      if (tok.startsWith('<!--')) return tok;
      if (/^<(script|style)\b/i.test(tok)) return tok;
      if (tok[0] === '<') return fixTag(tok);
      return translateText(tok);
    }
  );
}

export function htmlLangAttrs() {
  return `lang="${LANG}" dir="${LANG === 'en' ? 'ltr' : 'rtl'}"`;
}
