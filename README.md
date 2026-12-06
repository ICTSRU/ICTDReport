# منصة التقارير الموحّدة — v2.6
**ICTD Unified Report Platform** · الإدارة التنفيذية للاتصالات وتقنية المعلومات — جامعة سليمان الراجحي

قالب تقارير موحّد بنفس شكل القالب المعتمد (v1.3)، تحوّل إلى منصة كاملة:

| الميزة | التفاصيل |
|---|---|
| ترقيم تلقائي | `ICTD-RPT-2026-0001` — يُمنح عند أول حفظ، ويبدأ من 1 مع كل سنة جديدة (حسب تاريخ التقرير) |
| الحفظ في Google Drive | مجلد لكل تقرير: `تقارير ICTD — Reports / 2026 / ICTD-RPT-2026-0001 — العنوان /` يحوي ملف المحتوى `.json` ونسخ PDF/Word |
| فهرس في Google Sheets | تبويب `Reports`: الرقم، العنوان، النوع، التاريخ، التصنيف، الحالة، رقم الإصدار الحالي، المُنشئ، آخر تعديل، روابط Drive/PDF/Word، آخر إرسال |
| الاستعادة | «فتح تقرير»: بحث وتصفية (النوع/الحالة/السنة) ← فتح للتعديل، أو «نسخ كجديد» لاستخدام تقرير سابق كنموذج، أو رابط مباشر `?report=ICTD-RPT-2026-0001` |
| الإصدارات والاستعادة | كل حفظ يُنشئ إصدارًا جديدًا **1.0 ← 1.1 ← … ← 1.9 ← 2.0**، مع لقطة كاملة في مجلد `الإصدارات` داخل مجلد التقرير، وسطر في تبويب **`Versions`** (رقم التقرير، رقم الإصدار، من عدّل، التاريخ، الحالة، ملاحظة التعديل، رابط الملف). «سجل الإصدارات» يفتح أي إصدار سابق، و«اعتماده كإصدار جديد» يستعيده دون حذف ما بعده. حماية من الكتابة فوق تعديل زميل |
| التصدير | PDF (من الخادم) · Word (.doc) · طباعة/PDF من المتصفح بخط Cairo |
| الإرسال بالبريد | PDF و/أو Word كمرفقات، من `itoc@sr.edu.sa` (إن كان Alias مفعّلًا) مع حفظ نسخة المرفقات في مجلد التقرير، وسجل في تبويب `EmailLog` |
| الأمان | دخول بحسابات `@sr.edu.sa` فقط + قائمة مصرّح لهم بأدوار (مدير/محرّر/مطّلع)، وسجل دخول `AccessLog` (متوافق مع ITOC Access Monitor) |
| نسخة احتياطية محلية | حفظ تلقائي في المتصفح كل 20 ثانية للتغييرات غير المحفوظة، مع عرض استعادتها عند الفتح التالي |

## صفحة «جميع التقارير» (`?page=reports`)
زر **«كل التقارير»** في شريط المحرّر. تعرض: مؤشرات (الإجمالي، مسودة/نهائي/معتمد، عُدّلت هذا الشهر، تقاريري — قابلة للنقر كفلاتر)، بحث وتصفية (النوع، الحالة، التصنيف، السنة، المُعِد)، فرز بالنقر على عناوين الأعمدة، رقم الإصدار وعدد الإصدارات، فتح التقرير في المحرّر، سجل إصداراته، روابط Drive/PDF/Word، تصدير Excel (CSV)، وطباعة القائمة أفقيًا.

## البنية
```
Report-v2.1/
├── index.html                      ← صفحة الدخول (GitHub Pages) — ITOC sign-in
├── SRU-ICTD-Report-Template.html   ← تحويل من الرابط القديم إلى المنصة
├── assets/                         ← الشعارات + sru-tech-bg.css
├── apps-script/
│   ├── Code.gs          ← الخادم: الترقيم، Drive، Sheets، PDF، البريد، الصلاحيات
│   ├── Index.html       ← محرّر التقرير (الواجهة)
│   ├── Logos.html       ← الشعارات الثلاثة Base64 (لا تُعدَّل يدويًا)
│   ├── Reports.html     ← صفحة استعراض جميع التقارير
│   ├── Users.html       ← إدارة المستخدمين (للمدير)
│   ├── Denied.html      ← صفحة «غير مصرح»
│   └── appsscript.json  ← Execute as: Me · Access: DOMAIN
├── archive/SRU-ICTD-Report-Template-v1.3.html  ← القالب المستقل السابق
├── .github/workflows/deploy-apps-script.yml    ← نشر تلقائي GitHub → Apps Script
├── .clasp.json · .nojekyll · CHANGELOG.md
```

## خطوات الإعداد (~15 دقيقة، مرة واحدة)
1. **مشروع Apps Script:** من [script.google.com](https://script.google.com) ← New project باسم `ICTD Unified Reports`. انسخ **Script ID** من Project Settings.
2. **رفع الكود:** إما يدويًا (الصق ملفات `apps-script/` بنفس الأسماء، وفعّل «Show appsscript.json» والصق محتواه)، أو تلقائيًا عبر GitHub (الخطوة 6).
> **جدول السجل جاهز:** [سجل التقارير — ICTD Reports Register](https://docs.google.com/spreadsheets/d/1WCY0rZp4NuzqsTOJOeuK_n7xIMFDbmF6pWjavjIFmiw/edit) — مربوط في `DATA_SPREADSHEET_ID`، بتبويباته الأربعة وقائمة المصرّح لهم معبّأة.

3. **التهيئة:** شغّل الدالة `setup` مرة واحدة (▶) ووافق على الصلاحيات. ستُنشئ:
   - جدول **«سجل التقارير — ICTD Reports Register»** بالتبويبات `Reports` · `Versions` · `EmailLog` · `AccessLog` · `AllowedUsers`
   - مجلد Drive **«تقارير ICTD — Reports»**
   يظهر رابطاهما في سجل التنفيذ (Execution log). لاستخدام جدول أو مجلد موجود ضع معرّفه في `DATA_SPREADSHEET_ID` / `ROOT_FOLDER_ID` قبل التشغيل.
4. **النشر:** Deploy ▸ New deployment ▸ Web app — Execute as: **Me** · Who has access: **Anyone within Sulaiman Al Rajhi University**. انسخ رابط `/exec` و **Deployment ID**.
5. **صفحة الدخول:** في `index.html` ضع رابط `/exec` مكان `PASTE_WEB_APP_URL_HERE`، ثم ارفع المجلد إلى مستودع `ICTSRU/ICTDReport` (فرع `main`) مع تفعيل GitHub Pages.
6. **النشر والإصدار التلقائي (مفعّل):** أسرار المستودع: `CLASPRC_JSON` و `SCRIPT_ID` (ويقبل أيضًا `CLASP_SCRIPT_ID` / `APPS_SCRIPT_ID`)، و `DEPLOYMENT_ID` اختياري (الافتراضي هو نشر الرابط الحالي). مع كل Push إلى `main`:
   - يرفع رقم الإصدار تلقائيًا (2.9 ← 3.0) في `Code.gs` وصفحة الدخول وREADME، ويضيف بندًا في CHANGELOG من رسائل الـ Commit، ثم يحفظه في المستودع بوسم `vX.Y`.
   - إن كان الـ Push نفسه قد غيّر `APP_VERSION` يُستخدم رقمه كما هو دون رفع إضافي.
   - يرفع `apps-script/` بـ clasp ويحدّث **نفس النشر** — يبقى رابط `/exec` ثابتًا.
   - تشغيل يدوي: Actions ▸ Release & Deploy Apps Script ▸ Run workflow (مع ملاحظة اختيارية للـ CHANGELOG).
   - محليًا: `python3 scripts/bump_version.py "وصف التغيير"`
7. **البريد من ITOC:** لكي تخرج الرسائل من `itoc@sr.edu.sa` أضفه كـ «Send mail as» في Gmail لحساب مالك السكربت؛ وإلا تُرسل من حساب المالك مع Reply-To للمستخدم المُرسِل.
8. **الربط:** أضف رابط `https://ictsru.github.io/ICTDReport/` إلى فهرس ITOC.

## الصلاحيات
| الدور | فتح وتصدير وإرسال | إنشاء وحفظ ونسخ في Drive | أرشفة وإدارة المستخدمين |
|---|:-:|:-:|:-:|
| viewer (مطّلع) | ✓ | — | — |
| editor (محرّر) | ✓ | ✓ | — |
| admin (مدير النظام) | ✓ | ✓ | ✓ |

لفتح المنصة لكل منسوبي الجامعة بدلًا من القائمة: `ACCESS_MODE = 'DOMAIN'` في `Code.gs`.

## الإعدادات القابلة للتعديل (أعلى `Code.gs`)
`REPORT_PREFIX` · `SEQ_DIGITS` · `REPORT_TYPES` · `CLASSIFICATIONS` · `STATUSES` · `EMAIL_FROM_ALIAS` · `EMAIL_ALLOWED_DOMAINS` · `DEFAULT_ALLOWED`

## ملاحظات
- **ملف Word** بصيغة `.doc` (HTML متوافق مع Word، بنفس منهج القالب v1.3) يحافظ على الألوان والجداول والاتجاه RTL؛ احفظه من Word كـ `.docx` عند الحاجة.
- **PDF من الخادم** يستخدم خط Arial (محرك Google لا يدعم Cairo). للحصول على PDF بخط Cairo استخدم «طباعة» ← حفظ بتنسيق PDF.
- الصور تُصغَّر تلقائيًا (حتى 1400px) قبل إدراجها لتخفيف حجم الملفات والمرفقات.
- الأرشفة لا تحذف شيئًا من Drive؛ تُخفي التقرير من القائمة فقط ويمكن استعادته.
- لصق محتوى من Word أو الويب يحتفظ بالفقرات والقوائم والجداول والتنسيق الغامق، ويحذف الأنماط الدخيلة ليبقى المظهر موحّدًا.
- اختصارات: `Ctrl+S` حفظ · `Ctrl+O` فتح · `Alt+N` جديد · `Tab` للتنقل بين خلايا الجدول.
