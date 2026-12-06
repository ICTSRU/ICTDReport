/**
 * =====================================================================
 *  منصة التقارير الموحّدة — الإدارة التنفيذية للاتصالات وتقنية المعلومات
 *  ICTD Unified Report Platform — Google Apps Script Web App
 *  v2.1 — 2026-12-06  ربط جدول السجل الفعلي · v2.0 يحلّ محل القالب المستقل v1.3
 *  مبني على SRU Secure Access Kit v1.4
 * ---------------------------------------------------------------------
 *  الواجهة:   Index.html (محرّر التقرير)  ·  Users.html (إدارة المستخدمين)
 *  البيانات:  Google Sheet  ← فهرس التقارير (تبويب Reports) + سجل الإرسال + سجل الدخول
 *             Google Drive  ← مجلد لكل تقرير: محتوى JSON (للاستعادة) + نسخ PDF/Word
 *  الترقيم:   تلقائي سنوي  ICTD-RPT-2026-0001  (يُمنح عند أول حفظ)
 *  النشر:     Deploy ▸ Web app — Execute as: Me
 *             Who has access: Anyone within Sulaiman Al Rajhi University
 * =====================================================================
 */

/* ▼▼▼ CONFIG ▼▼▼ */
const APP_NAME       = 'منصة التقارير الموحّدة';
const APP_NAME_EN    = 'ICTD Unified Reports';
const APP_VERSION    = '3.1';
const ALLOWED_DOMAIN = 'sr.edu.sa';
const FAVICON_URL    = 'https://ictsru.github.io/ICTDReport/assets/itoc-logo.png';
const LANDING_URL    = 'https://ictsru.github.io/ICTDReport/';
const ITOC_HUB_URL   = 'https://ictsru.github.io/ITOC/#forms';

/* مكان البيانات — اتركهما فارغين ليُنشئهما setup() تلقائيًا ويحفظ معرّفيهما في خصائص السكربت */
const DATA_SPREADSHEET_ID = '1WCY0rZp4NuzqsTOJOeuK_n7xIMFDbmF6pWjavjIFmiw';   // جدول "سجل التقارير — ICTD Reports Register" (أُنشئ 2026-12-06)
const ROOT_FOLDER_ID      = '';   // مجلد Drive "تقارير ICTD — Reports"
const DATA_SPREADSHEET_NAME = 'سجل التقارير — ICTD Reports Register';
const ROOT_FOLDER_NAME      = 'تقارير ICTD — Reports';

/* الترقيم التلقائي */
const REPORT_PREFIX = 'ICTD-RPT';   // الناتج: ICTD-RPT-2026-0001
const SEQ_DIGITS    = 4;            // يبدأ التسلسل من 1 مع كل سنة جديدة

/* القوائم */
const REPORT_TYPES = ['تقرير ورشة عمل / ندوة', 'تقرير فني', 'تقرير حالة / إنجاز', 'تقرير دوري', 'تقرير زيارة / اجتماع', 'تقرير تقييم / دراسة', 'أخرى'];
const CLASSIFICATIONS = ['عام', 'داخلي', 'مقيد', 'سري'];
const STATUSES = ['مسودة', 'نهائي', 'معتمد'];

/* البريد */
const EMAIL_FROM_ALIAS      = 'itoc@sr.edu.sa';   // يُستخدم إن كان مضافًا كـ Send-as alias لحساب المالك، وإلا يُرسل من حساب المالك
const EMAIL_SENDER_NAME     = 'ITOC — منصة التقارير';
const EMAIL_ALLOWED_DOMAINS = ['sr.edu.sa'];       // اتركها [] للسماح بأي نطاق
const EMAIL_MAX_RECIPIENTS  = 15;

/* سجل الدخول */
const LOG_ENABLED        = true;
const SHEET_LOG          = 'AccessLog';
const LOG_TIMEZONE       = 'Asia/Riyadh';
const LOG_DEDUP_MINUTES  = 30;
const LOG_RETENTION_DAYS = 180;

/* قائمة الدخول */
const ACCESS_MODE   = 'LIST';            // 'LIST' = المدرجون فقط  ·  'DOMAIN' = كل حسابات @sr.edu.sa
const SHEET_ACCESS  = 'AllowedUsers';
const OWNER_EMAILS  = ['m.elmahdy@sr.edu.sa'];
const DEFAULT_ALLOWED = [
  ['nabounar@sr.edu.sa',    'Nasser Abounar',  'admin',  'CIO'],
  ['m.elmahdy@sr.edu.sa',   'Mohamed ElMahdy', 'admin',  'Owner — IT Operations Manager'],
  ['n.nawaz@sr.edu.sa',     '', 'editor', ''],
  ['m.omar@sr.edu.sa',      '', 'editor', ''],
  ['m.saleh@sr.edu.sa',     '', 'editor', ''],
  ['a.alrowedan@sr.edu.sa', '', 'editor', ''],
  ['n.alrashidi@sr.edu.sa', '', 'editor', ''],
  ['a.alawaji@sr.edu.sa',   '', 'editor', ''],
  ['a.alaqeel@sr.edu.sa',   '', 'editor', ''],
  ['a.alolayan@sr.edu.sa',  '', 'editor', ''],
  ['s.albusayli@sr.edu.sa', '', 'editor', ''],
  ['i.almutairi@sr.edu.sa', '', 'editor', ''],
  ['a.elnadi@sr.edu.sa',    '', 'editor', '']
];
const ACCESS_CACHE_SECONDS = 120;
/* ▲▲▲ CONFIG ▲▲▲ */

const SHEET_REPORTS = 'Reports';
const SHEET_EMAILS  = 'EmailLog';
const SHEET_VERSIONS = 'Versions';
const MAX_CONTENT_CHARS = 40 * 1024 * 1024;   // حماية من التقارير الضخمة جدًا (الصور تُضغط في المتصفح قبل الإرسال)

/* أعمدة فهرس التقارير — المفتاح البرمجي + عنوان العمود في الجدول (لا تغيّر الترتيب بعد التشغيل) */
const REPORT_COLS = [
  ['reportNo',       'رقم التقرير'],
  ['title',          'العنوان'],
  ['subtitle',       'العنوان الفرعي'],
  ['type',           'نوع التقرير'],
  ['reportDate',     'تاريخ التقرير'],
  ['classification', 'التصنيف'],
  ['status',         'الحالة'],
  ['revision',       'رقم الإصدار'],
  ['sections',       'عدد الأقسام'],
  ['createdBy',      'أُنشئ بواسطة'],
  ['createdAt',      'تاريخ الإنشاء'],
  ['updatedBy',      'آخر تعديل بواسطة'],
  ['updatedAt',      'تاريخ آخر تعديل'],
  ['folderUrl',      'مجلد Drive'],
  ['contentFileId',  'معرّف ملف المحتوى'],
  ['pdfUrl',         'رابط PDF'],
  ['wordUrl',        'رابط Word'],
  ['lastSentTo',     'آخر إرسال إلى'],
  ['lastSentAt',     'تاريخ آخر إرسال'],
  ['archived',       'مؤرشف'],
  ['appVersion',     'إصدار المنصة']
];
const RK = REPORT_COLS.map(c => c[0]);
const RI = k => RK.indexOf(k);
const VERSION_HEADERS = ['رقم التقرير', 'رقم الإصدار', 'عُدّل بواسطة', 'تاريخ التعديل', 'العنوان', 'الحالة', 'عدد الأقسام', 'ملاحظة التعديل', 'معرّف ملف الإصدار', 'رابط ملف الإصدار'];
const EMAIL_HEADERS = ['timestamp', 'reportNo', 'from', 'to', 'cc', 'subject', 'attachments', 'sentAs'];
const LOG_HEADERS = ['timestamp', 'date', 'time', 'day', 'email', 'result', 'version'];
const DAYS_AR_    = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

/* =============================== Web app =============================== */

function doGet(e) {
  const email = currentEmail_();
  const status = accessStatus_(email);
  if (status !== 'ok') {
    logAccess_(email || '(unknown)', status === 'list' ? 'not-listed' : 'denied');
    return deniedPage_(email, status);
  }
  logAccess_(email, 'granted');

  const p = (e && e.parameter) || {};
  const role = roleOf_(email);
  if (p.page === 'users' && role !== 'admin') return deniedPage_(email, 'role');

  const t = HtmlService.createTemplateFromFile(p.page === 'users' ? 'Users' : p.page === 'reports' ? 'Reports' : 'Index');
  t.role      = role;
  t.baseUrl   = ScriptApp.getService().getUrl();
  t.appName   = APP_NAME;
  t.appNameEn = APP_NAME_EN;
  t.version   = APP_VERSION;
  t.userEmail = email;
  t.bootJson  = safeJson_({
    email: email, role: role, version: APP_VERSION, appName: APP_NAME, appNameEn: APP_NAME_EN,
    baseUrl: ScriptApp.getService().getUrl(), hubUrl: ITOC_HUB_URL, landingUrl: LANDING_URL,
    prefix: REPORT_PREFIX, types: REPORT_TYPES, classifications: CLASSIFICATIONS, statuses: STATUSES,
    openReport: String(p.report || '').trim(),
    emailDomains: EMAIL_ALLOWED_DOMAINS
  });
  const out = t.evaluate().setTitle(APP_NAME_EN + ' | ' + APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.DEFAULT);
  if (FAVICON_URL) out.setFaviconUrl(FAVICON_URL);
  return out;
}

function deniedPage_(email, reason) {
  const d = HtmlService.createTemplateFromFile('Denied');
  d.appName = APP_NAME; d.appNameEn = APP_NAME_EN; d.userEmail = email || ''; d.reason = reason;
  return d.evaluate().setTitle(APP_NAME + ' | غير مصرح').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ======================= استدعاءات الواجهة (Reports) ======================= */
/*   كل دالة عامة تبدأ بالتحقق من الصلاحية: requireSruUser_() أو requireRole_()   */

/**
 * يحفظ تقريرًا جديدًا أو يحدّث تقريرًا محفوظًا.
 * payload = { reportNo?, baseRevision?, force?, meta:{title, subtitle, type, reportDate, classification, status}, content:{...} }
 * يعيد ملخص صف التقرير بعد الحفظ.
 */
function saveReport(payload) {
  const me = requireRole_(['admin', 'editor']);
  payload = payload || {};
  const meta = cleanMeta_(payload.meta);
  const content = payload.content || {};
  const sectionsCount = Array.isArray(content.sections) ? content.sections.length : 0;

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = reportsSheet_();
    const now = new Date();
    let reportNo = String(payload.reportNo || '').trim();
    let row, rec;

    if (!reportNo) {
      /* ---------- تقرير جديد: رقم تلقائي + مجلد + ملف محتوى ---------- */
      reportNo = nextReportNo_(sh, meta.reportDate);
      const folder = reportFolder_(reportNo, meta.title, true);
      rec = blankRec_();
      Object.assign(rec, meta, {
        reportNo: reportNo, revision: FIRST_REV, sections: sectionsCount,
        createdBy: me, createdAt: now, updatedBy: me, updatedAt: now,
        folderUrl: folder.getUrl(), archived: false, appVersion: APP_VERSION
      });
      const json = docJson_(reportNo, rec, content, me, now);
      const file = folder.createFile(reportNo + '.json', json, 'application/json');
      rec.contentFileId = file.getId();
      row = sh.getLastRow() + 1;
      writeRecRow_(sh, row, rec);
      snapshotVersion_(reportNo, rec, json, me, now, payload.note || 'إنشاء التقرير', sectionsCount);
    } else {
      /* ---------- تحديث تقرير محفوظ ---------- */
      row = findRow_(sh, reportNo);
      if (!row) throw new Error('التقرير ' + reportNo + ' غير موجود في السجل');
      rec = rowToRec_(sh.getRange(row, 1, 1, RK.length).getValues()[0]);
      if (rec.archived === true) throw new Error('هذا التقرير مؤرشف — استعده أولًا أو احفظه كنسخة جديدة');
      const cur = normRev_(rec.revision);
      const base = payload.baseRevision ? normRev_(payload.baseRevision) : '';
      if (!payload.force && base && cur !== base) {
        throw new Error('CONFLICT|' + cur + '|' + rec.updatedBy + '|' + fmtDate_(rec.updatedAt, 'yyyy-MM-dd HH:mm'));
      }
      Object.assign(rec, meta, {
        revision: nextRev_(cur), sections: sectionsCount,
        updatedBy: me, updatedAt: now, appVersion: APP_VERSION
      });
      ensureBaselineVersion_(reportNo, rec);   // تقارير ما قبل سجل الإصدارات: احفظ الإصدار الحالي أولًا
      const json = docJson_(reportNo, rec, content, me, now);
      let file = null;
      try { file = rec.contentFileId ? DriveApp.getFileById(rec.contentFileId) : null; } catch (err) { file = null; }
      if (file && !file.isTrashed()) {
        file.setContent(json);              // Drive يحتفظ بسجل المراجعات السابقة تلقائيًا
      } else {
        const folder = reportFolder_(reportNo, meta.title, true);
        file = folder.createFile(reportNo + '.json', json, 'application/json');
        rec.contentFileId = file.getId();
        rec.folderUrl = folder.getUrl();
      }
      try { reportFolder_(reportNo, meta.title, false); } catch (err) { /* إعادة تسمية المجلد اختيارية */ }
      writeRecRow_(sh, row, rec);
      snapshotVersion_(reportNo, rec, json, me, now, payload.note || '', sectionsCount);
    }
    SpreadsheetApp.flush();
    logAccess_(me, 'report-saved:' + reportNo + ':v' + rec.revision);
    return publicRec_(rec);
  } finally {
    lock.releaseLock();
  }
}

/** قائمة التقارير للبحث والاستعادة (الأحدث أولًا). */
function listReports(includeArchived) {
  const me = requireSruUser_();
  const admin = roleOf_(me) === 'admin';
  const sh = reportsSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const vCount = {};
  try {
    const vs = versionsSheet_();
    if (vs.getLastRow() > 1) vs.getRange(2, 1, vs.getLastRow() - 1, 1).getValues().forEach(r => { const k = String(r[0]); vCount[k] = (vCount[k] || 0) + 1; });
  } catch (e) { console.warn('versions count: ' + e); }
  return sh.getRange(2, 1, n, RK.length).getValues()
    .map(rowToRec_)
    .filter(r => r.reportNo && (r.archived !== true || (includeArchived && admin)))
    .map(r => Object.assign(publicRec_(r), { versionsCount: vCount[String(r.reportNo)] || 0 }))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

/** يعيد تقريرًا كاملًا (بيانات الفهرس + المحتوى من Drive) لاستعادته في المحرّر. */
function getReport(reportNo) {
  requireSruUser_();
  const sh = reportsSheet_();
  const row = findRow_(sh, reportNo);
  if (!row) throw new Error('التقرير غير موجود: ' + reportNo);
  const rec = rowToRec_(sh.getRange(row, 1, 1, RK.length).getValues()[0]);
  if (!rec.contentFileId) throw new Error('لا يوجد ملف محتوى لهذا التقرير في Drive');
  let doc;
  try { doc = JSON.parse(DriveApp.getFileById(rec.contentFileId).getBlob().getDataAsString('UTF-8')); }
  catch (err) { throw new Error('تعذّر قراءة ملف المحتوى من Drive: ' + err.message); }
  return { rec: publicRec_(rec), content: doc.content || {} };
}

/** أرشفة / استعادة تقرير (لمدير النظام فقط) — لا يُحذف شيء من Drive. */
function setArchived(reportNo, archived) {
  const me = requireRole_(['admin']);
  const sh = reportsSheet_();
  const row = findRow_(sh, reportNo);
  if (!row) throw new Error('التقرير غير موجود');
  sh.getRange(row, RI('archived') + 1).setValue(archived === true);
  logAccess_(me, (archived ? 'report-archived:' : 'report-restored:') + reportNo);
  return true;
}

/** PDF من HTML التصدير (يعمل حتى للتقرير غير المحفوظ) — يعيد base64 للتنزيل. */
function exportPdf(html, name) {
  requireSruUser_();
  const blob = pdfBlob_(html, name || 'report.pdf');
  return { name: blob.getName(), base64: Utilities.base64Encode(blob.getBytes()) };
}

/**
 * يحفظ نسخًا من التقرير في مجلده على Drive.
 * opts = { reportNo, pdfHtml?, wordHtml? }  ← أرسل ما تريد حفظه فقط
 */
function saveCopies(opts) {
  const me = requireRole_(['admin', 'editor']);
  opts = opts || {};
  const out = storeCopies_(opts.reportNo, opts.pdfHtml, opts.wordHtml);
  logAccess_(me, 'copies-saved:' + opts.reportNo + ':' + Object.keys(out.files).join('+'));
  return out;
}

/**
 * إرسال التقرير بالبريد كمرفق PDF و/أو Word.
 * opts = { reportNo?, to, cc, subject, message, pdfHtml?, wordHtml?, saveCopies? }
 */
function emailReport(opts) {
  const me = requireSruUser_();
  opts = opts || {};
  const to = parseRecipients_(opts.to), cc = parseRecipients_(opts.cc);
  if (!to.length) throw new Error('أدخل بريد مستلم واحدًا على الأقل');
  if (to.length + cc.length > EMAIL_MAX_RECIPIENTS) throw new Error('الحد الأقصى ' + EMAIL_MAX_RECIPIENTS + ' مستلمًا');
  if (!opts.pdfHtml && !opts.wordHtml) throw new Error('اختر مرفقًا واحدًا على الأقل (PDF أو Word)');

  const reportNo = String(opts.reportNo || '').trim();
  const base = safeName_(reportNo || ('تقرير_' + fmtDate_(new Date(), 'yyyyMMdd_HHmm')));
  const attachments = [];
  let rec = null;

  if (reportNo) {
    const sh = reportsSheet_();
    const row = findRow_(sh, reportNo);
    if (row) rec = rowToRec_(sh.getRange(row, 1, 1, RK.length).getValues()[0]);
  }
  if (opts.pdfHtml) attachments.push(pdfBlob_(opts.pdfHtml, base + '.pdf'));
  if (opts.wordHtml) attachments.push(wordBlob_(opts.wordHtml, base + '.doc'));

  if (rec && opts.saveCopies && roleOf_(me) !== 'viewer') {
    try { storeCopies_(reportNo, opts.pdfHtml, opts.wordHtml); } catch (err) { console.error('saveCopies on email: ' + err); }
  }

  const esc = esc_;
  const title = rec ? rec.title : String(opts.title || '');
  const subject = String(opts.subject || '').trim().slice(0, 200) || ('تقرير' + (reportNo ? ' ' + reportNo : '') + (title ? ' — ' + title : ''));
  const msg = String(opts.message || '').trim().slice(0, 4000);
  const cell = 'padding:4px 12px;border:1px solid #e2d9f1;';
  const html =
    '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:14px;line-height:1.9;color:#241436;text-align:right;">' +
    (msg ? '<p>' + esc(msg).replace(/\n/g, '<br>') + '</p>' : '<p>السلام عليكم ورحمة الله وبركاته،<br>مرفق التقرير للاطلاع.</p>') +
    (rec ? '<table dir="rtl" style="border-collapse:collapse;margin:10px 0;font-size:13px;">' +
      '<tr><td style="' + cell + 'background:#f0ebf8;font-weight:bold;">رقم التقرير</td><td style="' + cell + '">' + esc(rec.reportNo) + '</td></tr>' +
      '<tr><td style="' + cell + 'background:#f0ebf8;font-weight:bold;">العنوان</td><td style="' + cell + '">' + esc(rec.title) + '</td></tr>' +
      '<tr><td style="' + cell + 'background:#f0ebf8;font-weight:bold;">التاريخ</td><td style="' + cell + '">' + esc(rec.reportDate) + '</td></tr>' +
      '<tr><td style="' + cell + 'background:#f0ebf8;font-weight:bold;">التصنيف</td><td style="' + cell + '">' + esc(rec.classification) + '</td></tr></table>' : '') +
    '<p style="color:#6b5a80;font-size:12px;border-top:1px solid #e2d9f1;padding-top:8px;">أُرسل بواسطة ' + esc(me) +
    ' من منصة التقارير الموحّدة — الإدارة التنفيذية للاتصالات وتقنية المعلومات، جامعة سليمان الراجحي.</p></div>';

  const sentAs = sendMail_({ to: to.join(','), cc: cc.join(','), subject: subject, htmlBody: html,
    body: msg || 'مرفق التقرير.', attachments: attachments, replyTo: me });

  emailSheet_().appendRow([new Date(), reportNo, me, to.join(', '), cc.join(', '), subject,
    attachments.map(a => a.getName()).join(', '), sentAs]);
  if (rec) {
    const sh = reportsSheet_();
    const row = findRow_(sh, reportNo);
    if (row) {
      sh.getRange(row, RI('lastSentTo') + 1).setValue(to.join(', '));
      sh.getRange(row, RI('lastSentAt') + 1).setValue(new Date());
    }
  }
  logAccess_(me, 'email-sent:' + (reportNo || 'unsaved') + ':' + (to.length + cc.length));
  return { ok: true, sent: to.length + cc.length, sentAs: sentAs };
}

/* ============================ الإصدارات (1.0 ← 1.1 ← … ← 1.9 ← 2.0) ============================ */

const FIRST_REV = '1.0';

/** يوحّد رقم الإصدار كنص "x.y". الأعداد الصحيحة القديمة (1، 2، 3 …) تُحوَّل: 1→1.0، 2→1.1 … */
function normRev_(v) {
  if (v === '' || v === null || v === undefined) return FIRST_REV;
  if (typeof v === 'number') {
    if (Number.isInteger(v)) { const n = Math.max(v, 1) - 1; return (1 + Math.floor(n / 10)) + '.' + (n % 10); }
    return v.toFixed(1);
  }
  const m = /^(\d+)\.(\d)$/.exec(String(v).trim());
  if (m) return Number(m[1]) + '.' + m[2];
  const k = parseInt(v, 10);
  return isNaN(k) ? FIRST_REV : normRev_(k);
}
function nextRev_(v) {
  const p = normRev_(v).split('.').map(Number);
  return p[1] >= 9 ? (p[0] + 1) + '.0' : p[0] + '.' + (p[1] + 1);
}

function writeRecRow_(sh, row, rec) {
  sh.getRange(row, 1).setNumberFormat('@');
  sh.getRange(row, RI('revision') + 1).setNumberFormat('@');
  sh.getRange(row, 1, 1, RK.length).setValues([recToRow_(rec)]);
}

function versionsSheet_() {
  const sh = ensureSheet_(SHEET_VERSIONS, VERSION_HEADERS, [170, 90, 220, 150, 260, 80, 80, 260, 120, 120], '#0a6eaa');
  return sh;
}

/** يحفظ نسخة كاملة من الإصدار في مجلد «الإصدارات» داخل مجلد التقرير ويسجّلها في تبويب Versions. */
function snapshotVersion_(reportNo, rec, json, me, now, note, sectionsCount) {
  const folder = reportFolder_(reportNo, rec.title, true);
  const it = folder.getFoldersByName('الإصدارات');
  const vf = it.hasNext() ? it.next() : folder.createFolder('الإصدارات');
  const f = vf.createFile(reportNo + '_v' + rec.revision + '.json', json, 'application/json');
  const sh = versionsSheet_();
  const row = sh.getLastRow() + 1;
  sh.getRange(row, 1, 1, 2).setNumberFormat('@');
  sh.getRange(row, 1, 1, VERSION_HEADERS.length).setValues([[
    reportNo, rec.revision, me, now, rec.title, rec.status, sectionsCount,
    String(note || '').slice(0, 300), f.getId(), f.getUrl()
  ]]);
}

/** سجل إصدارات تقرير (الأحدث أولًا). يستعيد الإصدار 1.0 تلقائيًا للتقارير المنشأة قبل تفعيل السجل. */
function listVersions(reportNo) {
  requireSruUser_();
  reportNo = String(reportNo || '').trim();
  if (!reportNo) return [];
  let rows = versionRows_(reportNo);
  if (!rows.some(r => normRev_(r[1]) === FIRST_REV)) {
    try { if (backfillFirstVersion_(reportNo)) rows = versionRows_(reportNo); } catch (e) { console.warn('backfill ' + reportNo + ': ' + e); }
  }
  return rows
    .map(r => ({ version: normRev_(r[1]), by: String(r[2]), at: fmtDate_(r[3], 'yyyy-MM-dd HH:mm'),
                 title: String(r[4]), status: String(r[5]), sections: r[6], note: String(r[7] || ''), url: String(r[9] || '') }))
    .sort((a, b) => revNum_(b.version) - revNum_(a.version));
}

function versionRows_(reportNo) {
  const sh = versionsSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, VERSION_HEADERS.length).getValues().filter(r => String(r[0]) === reportNo);
}
function revNum_(v) { const p = normRev_(v).split('.'); return Number(p[0]) * 10 + Number(p[1]); }

/** يضيف إلى السجل نسخة من محتوى الإصدار الحالي إن لم يكن للتقرير أي إصدار مسجَّل (يُستدعى قبل أول تحديث). */
function ensureBaselineVersion_(reportNo, rec) {
  if (versionRows_(reportNo).length) return;
  if (backfillFirstVersion_(reportNo)) return;
  try {
    const json = DriveApp.getFileById(rec.contentFileId).getBlob().getDataAsString('UTF-8');
    const doc = JSON.parse(json);
    addVersionRow_(reportNo, normRev_(rec.revision), json, rec.updatedBy || rec.createdBy, rec.updatedAt || rec.createdAt,
      (doc.meta && doc.meta.title) || rec.title, (doc.meta && doc.meta.status) || rec.status,
      (doc.content && doc.content.sections || []).length, 'الإصدار قبل تفعيل سجل الإصدارات');
  } catch (e) { console.warn('baseline ' + reportNo + ': ' + e); }
}

/**
 * يستعيد الإصدار 1.0 من سجل مراجعات Google Drive لملف المحتوى (أقدم مراجعة)،
 * ويحفظه في مجلد «الإصدارات» ويضيفه إلى تبويب Versions باسم من أنشأ التقرير وتاريخ الإنشاء.
 * يعيد true إذا أُضيف الإصدار.
 */
function backfillFirstVersion_(reportNo) {
  const cache = CacheService.getScriptCache();
  const key = 'bf1_' + reportNo;
  if (cache.get(key)) return false;
  cache.put(key, '1', 6 * 3600);
  const sh = reportsSheet_();
  const row = findRow_(sh, reportNo);
  if (!row) return false;
  const rec = rowToRec_(sh.getRange(row, 1, 1, RK.length).getValues()[0]);
  if (!rec.contentFileId) return false;
  const token = ScriptApp.getOAuthToken();
  const api = 'https://www.googleapis.com/drive/v3/files/' + rec.contentFileId + '/revisions';
  const list = JSON.parse(UrlFetchApp.fetch(api + '?fields=revisions(id,modifiedTime)&pageSize=200',
    { headers: { Authorization: 'Bearer ' + token } }).getContentText()).revisions || [];
  if (!list.length) return false;
  list.sort((a, b) => String(a.modifiedTime).localeCompare(String(b.modifiedTime)));
  const json = UrlFetchApp.fetch(api + '/' + list[0].id + '?alt=media',
    { headers: { Authorization: 'Bearer ' + token } }).getBlob().getDataAsString('UTF-8');
  const doc = JSON.parse(json);
  addVersionRow_(reportNo, FIRST_REV, json, rec.createdBy, rec.createdAt,
    (doc.meta && doc.meta.title) || rec.title, (doc.meta && doc.meta.status) || '',
    (doc.content && doc.content.sections || []).length, 'الإصدار الأول — مستعاد من سجل مراجعات Drive');
  return true;
}

function addVersionRow_(reportNo, version, json, by, at, title, status, sections, note) {
  const folder = reportFolder_(reportNo, title, true);
  const it = folder.getFoldersByName('الإصدارات');
  const vf = it.hasNext() ? it.next() : folder.createFolder('الإصدارات');
  const f = vf.createFile(reportNo + '_v' + version + '.json', json, 'application/json');
  const vs = versionsSheet_();
  const r = vs.getLastRow() + 1;
  vs.getRange(r, 1, 1, 2).setNumberFormat('@');
  vs.getRange(r, 1, 1, VERSION_HEADERS.length).setValues([[reportNo, version, by, at instanceof Date ? at : (at ? new Date(String(at).replace(' ', 'T')) : new Date()),
    title, status, sections, note, f.getId(), f.getUrl()]]);
  SpreadsheetApp.flush();
}

/**
 * يطلب كل صلاحيات المشروع صراحةً (الموافقة الجزئية Granular Consent لا تُظهر نافذة الموافقة تلقائيًا
 * للصلاحيات المضافة لاحقًا). شغّلها من المحرّر عند ظهور خطأ «You do not have permission to call …».
 */
function authorize() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  console.log('All permissions granted ✓');
  return true;
}

/** للمدير: يستعيد الإصدار 1.0 لكل التقارير التي ينقصها (شغّلها مرة من المحرّر أو من القائمة). */
function backfillFirstVersions() {
  ScriptApp.requireScopes(ScriptApp.AuthMode.FULL, ['https://www.googleapis.com/auth/script.external_request']);
  const sh = reportsSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  let done = 0;
  sh.getRange(2, 1, n, 1).getValues().forEach(r => {
    const no = String(r[0]).trim();
    if (!no || versionRows_(no).some(v => normRev_(v[1]) === FIRST_REV)) return;
    CacheService.getScriptCache().remove('bf1_' + no);
    try { if (backfillFirstVersion_(no)) done++; } catch (e) { console.warn(no + ': ' + e); }
  });
  console.log('Backfilled 1.0 for ' + done + ' report(s)');
  return done;
}

/** محتوى إصدار سابق بعينه لعرضه أو استعادته. */
function getVersion(reportNo, version) {
  requireSruUser_();
  reportNo = String(reportNo || '').trim();
  version = normRev_(version);
  const sh = versionsSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) throw new Error('لا توجد إصدارات محفوظة');
  const rows = sh.getRange(2, 1, n, VERSION_HEADERS.length).getValues();
  for (let i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0]) === reportNo && normRev_(rows[i][1]) === version) {
      const doc = JSON.parse(DriveApp.getFileById(String(rows[i][8])).getBlob().getDataAsString('UTF-8'));
      return { version: version, meta: doc.meta || {}, content: doc.content || {}, by: String(rows[i][2]), at: fmtDate_(rows[i][3], 'yyyy-MM-dd HH:mm') };
    }
  }
  throw new Error('الإصدار ' + version + ' غير موجود للتقرير ' + reportNo);
}

/* ============================ الترقيم والتخزين ============================ */

/** رقم التقرير التالي للسنة (يُستدعى داخل القفل). */
function nextReportNo_(sh, reportDate) {
  const d = reportDate ? new Date(String(reportDate) + 'T12:00:00') : new Date();
  const year = isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  const prefix = REPORT_PREFIX + '-' + year + '-';
  let max = 0;
  const n = sh.getLastRow() - 1;
  if (n > 0) {
    sh.getRange(2, 1, n, 1).getValues().forEach(r => {
      const s = String(r[0]);
      if (s.indexOf(prefix) === 0) {
        const k = parseInt(s.slice(prefix.length), 10);
        if (k > max) max = k;
      }
    });
  }
  return prefix + String(max + 1).padStart(SEQ_DIGITS, '0');
}

/** مجلد التقرير: الجذر / السنة / «رقم — عنوان». create=false يعيد تسمية المجلد الموجود فقط. */
function reportFolder_(reportNo, title, create) {
  const root = rootFolder_();
  const year = reportNo.split('-').slice(-2, -1)[0] || String(new Date().getFullYear());
  const yIt = root.getFoldersByName(year);
  const yearFolder = yIt.hasNext() ? yIt.next() : root.createFolder(year);
  const wanted = (reportNo + ' — ' + safeName_(title || 'بدون عنوان')).slice(0, 120);
  const it = yearFolder.searchFolders('title contains "' + reportNo.replace(/"/g, '') + '"');
  if (it.hasNext()) {
    const f = it.next();
    if (f.getName() !== wanted) f.setName(wanted);
    return f;
  }
  if (!create) return null;
  return yearFolder.createFolder(wanted);
}

function storeCopies_(reportNo, pdfHtml, wordHtml) {
  reportNo = String(reportNo || '').trim();
  if (!reportNo) throw new Error('احفظ التقرير أولًا ليحصل على رقم ومجلد في Drive');
  const sh = reportsSheet_();
  const row = findRow_(sh, reportNo);
  if (!row) throw new Error('التقرير غير موجود');
  const rec = rowToRec_(sh.getRange(row, 1, 1, RK.length).getValues()[0]);
  const folder = reportFolder_(reportNo, rec.title, true);
  const files = {};
  const put = (blob) => {
    const old = folder.getFilesByName(blob.getName());
    while (old.hasNext()) old.next().setTrashed(true);
    return folder.createFile(blob);
  };
  if (pdfHtml) {
    const f = put(pdfBlob_(pdfHtml, reportNo + '.pdf'));
    files.pdf = f.getUrl();
    sh.getRange(row, RI('pdfUrl') + 1).setValue(files.pdf);
  }
  if (wordHtml) {
    const f = put(wordBlob_(wordHtml, reportNo + '.doc'));
    files.word = f.getUrl();
    sh.getRange(row, RI('wordUrl') + 1).setValue(files.word);
  }
  return { folderUrl: folder.getUrl(), files: files };
}

function pdfBlob_(html, name) {
  if (!html) throw new Error('لا يوجد محتوى للتحويل إلى PDF');
  // PDF جاهز من المتصفح (نفس شكل الطباعة: خط Cairo والألوان) — "pdf64:<base64>"
  if (String(html).indexOf('pdf64:') === 0) {
    return Utilities.newBlob(Utilities.base64Decode(String(html).slice(6)), 'application/pdf', safeName_(name || 'report.pdf'));
  }
  const blob = Utilities.newBlob(String(html), 'text/html', 'report.html').getAs('application/pdf');
  blob.setName(safeName_(name || 'report.pdf'));
  return blob;
}

function wordBlob_(html, name) {
  if (!html) throw new Error('لا يوجد محتوى لملف Word');
  return Utilities.newBlob('\ufeff' + String(html), 'application/msword', safeName_(name || 'report.doc'));
}

function docJson_(reportNo, rec, content, me, now) {
  const json = JSON.stringify({
    schema: 'sru-ictd-report/1', appVersion: APP_VERSION, reportNo: reportNo,
    revision: rec.revision, savedBy: me, savedAt: now.toISOString(),
    meta: { title: rec.title, subtitle: rec.subtitle, type: rec.type, reportDate: rec.reportDate,
            classification: rec.classification, status: rec.status },
    content: content
  });
  if (json.length > MAX_CONTENT_CHARS) throw new Error('حجم التقرير كبير جدًا — قلّل عدد الصور أو حجمها');
  return json;
}

/* ============================== Sheets helpers ============================== */

function dataSs_() {
  const props = PropertiesService.getScriptProperties();
  const id = DATA_SPREADSHEET_ID || props.getProperty('DATA_SS_ID');
  if (id) return SpreadsheetApp.openById(id);
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; }
  if (!ss) ss = SpreadsheetApp.create(DATA_SPREADSHEET_NAME);
  props.setProperty('DATA_SS_ID', ss.getId());
  return ss;
}

function rootFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = ROOT_FOLDER_ID || props.getProperty('ROOT_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  const it = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  const f = it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_FOLDER_NAME);
  props.setProperty('ROOT_FOLDER_ID', f.getId());
  return f;
}

function ensureSheet_(name, headers, widths, bg) {
  const ss = dataSs_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers])
      .setFontWeight('bold').setFontColor('#ffffff').setBackground(bg || '#501e8c');
    sh.setFrozenRows(1);
    sh.setRightToLeft(true);
    (widths || []).forEach((w, i) => sh.setColumnWidth(i + 1, w));
  } else if (sh.getLastColumn() < headers.length) {
    // إضافة أعمدة جديدة في النهاية دون المساس بالبيانات
    const from = sh.getLastColumn() + 1;
    sh.getRange(1, from, 1, headers.length - from + 1).setValues([headers.slice(from - 1)])
      .setFontWeight('bold').setFontColor('#ffffff').setBackground(bg || '#501e8c');
  }
  return sh;
}

function reportsSheet_() {
  return ensureSheet_(SHEET_REPORTS, REPORT_COLS.map(c => c[1]),
    [170, 280, 240, 150, 100, 80, 80, 80, 80, 200, 140, 200, 140, 120, 120, 120, 120, 220, 140, 70, 80]);
}
function emailSheet_() {
  return ensureSheet_(SHEET_EMAILS, EMAIL_HEADERS, [150, 160, 200, 260, 200, 260, 220, 160], '#0a6eaa');
}

function findRow_(sh, reportNo) {
  reportNo = String(reportNo || '').trim();
  if (!reportNo || sh.getLastRow() < 2) return 0;
  const hit = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(reportNo).matchEntireCell(true).findNext();
  return hit ? hit.getRow() : 0;
}

function blankRec_() { const r = {}; RK.forEach(k => r[k] = ''); return r; }
function rowToRec_(row) { const r = {}; RK.forEach((k, i) => r[k] = row[i]); return r; }
function recToRow_(rec) { return RK.map(k => rec[k] === undefined || rec[k] === null ? '' : rec[k]); }

function publicRec_(r) {
  const o = {};
  RK.forEach(k => { o[k] = r[k] instanceof Date ? fmtDate_(r[k], 'yyyy-MM-dd HH:mm') : r[k]; });
  o.reportDate = r.reportDate instanceof Date ? fmtDate_(r.reportDate, 'yyyy-MM-dd') : String(r.reportDate || '');
  o.revision = r.revision === '' || r.revision === null || r.revision === undefined ? '' : normRev_(r.revision);
  o.archived = r.archived === true;
  return o;
}

function cleanMeta_(m) {
  m = m || {};
  const pick = (v, list, d) => list.indexOf(String(v)) !== -1 ? String(v) : d;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(m.reportDate || '')) ? String(m.reportDate) : fmtDate_(new Date(), 'yyyy-MM-dd');
  return {
    title: String(m.title || '').trim().slice(0, 300) || 'تقرير بدون عنوان',
    subtitle: String(m.subtitle || '').trim().slice(0, 300),
    type: pick(m.type, REPORT_TYPES, REPORT_TYPES[REPORT_TYPES.length - 1]),
    reportDate: date,
    classification: pick(m.classification, CLASSIFICATIONS, 'داخلي'),
    status: pick(m.status, STATUSES, STATUSES[0])
  };
}

/* ================================ Email ================================ */

function parseRecipients_(s) {
  const list = String(s || '').split(/[,;\s\n،؛]+/).map(x => x.trim().toLowerCase()).filter(Boolean);
  const seen = {}; const out = [];
  list.forEach(e => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new Error('بريد غير صالح: ' + e);
    if (EMAIL_ALLOWED_DOMAINS.length && EMAIL_ALLOWED_DOMAINS.indexOf(e.split('@')[1]) === -1)
      throw new Error('الإرسال مسموح فقط إلى نطاق @' + EMAIL_ALLOWED_DOMAINS.join(', @') + ' — ' + e);
    if (!seen[e]) { seen[e] = 1; out.push(e); }
  });
  return out;
}

/** يرسل من itoc@sr.edu.sa إن كان Alias مفعّلًا لحساب المالك، وإلا من حساب المالك. يعيد عنوان المُرسِل. */
function sendMail_(m) {
  let alias = '';
  if (EMAIL_FROM_ALIAS) {
    try {
      if (GmailApp.getAliases().map(a => a.toLowerCase()).indexOf(EMAIL_FROM_ALIAS.toLowerCase()) !== -1) alias = EMAIL_FROM_ALIAS;
    } catch (e) { console.warn('aliases: ' + e); }
  }
  const o = { htmlBody: m.htmlBody, attachments: m.attachments, name: EMAIL_SENDER_NAME, replyTo: m.replyTo };
  if (m.cc) o.cc = m.cc;
  if (alias) {
    o.from = alias;
    GmailApp.sendEmail(m.to, m.subject, m.body, o);
    return alias;
  }
  MailApp.sendEmail(Object.assign({ to: m.to, subject: m.subject, body: m.body }, o));
  return Session.getEffectiveUser().getEmail();
}

/* =============================== Access ================================ */

function currentEmail_() { return String(Session.getActiveUser().getEmail() || '').toLowerCase(); }
function isAllowed_(email) { return !!email && email.endsWith('@' + ALLOWED_DOMAIN); }
function requireSruUser_() {
  const email = currentEmail_();
  const status = accessStatus_(email);
  if (status === 'domain') throw new Error('غير مصرح — الدخول لمنسوبي الجامعة فقط');
  if (status === 'list') throw new Error('غير مصرح — حسابك غير مضاف إلى قائمة المصرّح لهم');
  return email;
}

const ACCESS_HEADERS = ['email', 'name', 'role', 'active', 'notes'];

function accessStatus_(email) {
  if (!isAllowed_(email)) return 'domain';
  if (ACCESS_MODE !== 'LIST') return 'ok';
  if (isOwner_(email)) return 'ok';
  return allowedEmails_().indexOf(email) !== -1 ? 'ok' : 'list';
}

const ROLES = ['admin', 'editor', 'viewer'];
const ROLE_LABELS = { admin: 'مدير النظام', editor: 'محرّر', viewer: 'مطّلع' };

function normRole_(r) { r = String(r || '').trim().toLowerCase(); return ROLES.indexOf(r) !== -1 ? r : 'editor'; }
function isOwner_(email) { return OWNER_EMAILS.map(e => e.toLowerCase()).indexOf(String(email).toLowerCase()) !== -1; }
function roleMap_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('acl_roles_v1');
  if (hit) return JSON.parse(hit);
  const map = {};
  try {
    const sh = accessSheet_(false);
    if (sh && sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach(r => {
        const e = String(r[0]).trim().toLowerCase();
        if (e && r[3] !== false && String(r[3]).toUpperCase() !== 'FALSE') map[e] = normRole_(r[2]);
      });
    }
  } catch (err) { console.error('roleMap_ failed: ' + err); }
  cache.put('acl_roles_v1', JSON.stringify(map), ACCESS_CACHE_SECONDS);
  return map;
}
function roleOf_(email) {
  email = String(email || '').toLowerCase();
  if (isOwner_(email)) return 'admin';
  if (ACCESS_MODE !== 'LIST') return 'editor';
  return roleMap_()[email] || 'viewer';
}
function requireRole_(roles) {
  const email = requireSruUser_();
  if (roles.indexOf(roleOf_(email)) === -1) throw new Error('غير مصرح — صلاحيتك لا تسمح بهذا الإجراء');
  return email;
}
function clearAccessCache_() { const c = CacheService.getScriptCache(); c.remove('acl_v1'); c.remove('acl_roles_v1'); }

/* -------------------- لوحة المستخدمين (admin) — Users.html -------------------- */

function listUsers() {
  requireRole_(['admin']);
  const sh = accessSheet_(true);
  const out = [];
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(r => {
      const e = String(r[0]).trim().toLowerCase();
      if (!e) return;
      out.push({ email: e, name: String(r[1] || ''), role: isOwner_(e) ? 'admin' : normRole_(r[2]),
        active: r[3] === true || String(r[3]).toUpperCase() === 'TRUE', notes: String(r[4] || ''), owner: isOwner_(e) });
    });
  }
  OWNER_EMAILS.forEach(o => {
    if (!out.some(u => u.email === o.toLowerCase()))
      out.unshift({ email: o.toLowerCase(), name: '', role: 'admin', active: true, notes: 'owner (من الكود)', owner: true });
  });
  return out;
}

function saveUser(u) {
  const me = requireRole_(['admin']);
  u = u || {};
  const email = String(u.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('بريد إلكتروني غير صالح');
  if (!isAllowed_(email)) throw new Error('يجب أن يكون البريد ضمن نطاق @' + ALLOWED_DOMAIN);
  if (ROLES.indexOf(String(u.role)) === -1) throw new Error('دور غير صالح');
  const role = normRole_(u.role);
  const active = u.active !== false;
  if (isOwner_(email) && (role !== 'admin' || !active)) throw new Error('لا يمكن تغيير صلاحية مالك النظام');
  if (email === me && (role !== 'admin' || !active)) throw new Error('لا يمكنك إنزال صلاحيتك أو إيقاف حسابك');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = accessSheet_(true);
    const n = Math.max(sh.getLastRow() - 1, 0);
    const emails = n ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0]).trim().toLowerCase()) : [];
    const idx = emails.indexOf(email);
    const row = [email, String(u.name || '').trim(), role, active, String(u.notes || '').trim()];
    let target = idx;
    if (target === -1) { target = emails.indexOf(''); target = target === -1 ? n + 2 : target + 2; } else target += 2;
    sh.getRange(target, 4).insertCheckboxes();
    sh.getRange(target, 1, 1, 5).setValues([row]);
    SpreadsheetApp.flush();
    clearAccessCache_();
    logAccess_(me, (idx === -1 ? 'user-added:' : 'user-updated:') + email + ':' + role + (active ? '' : ':inactive'));
  } finally { lock.releaseLock(); }
  return listUsers();
}

function deleteUser(email) {
  const me = requireRole_(['admin']);
  email = String(email || '').trim().toLowerCase();
  if (isOwner_(email)) throw new Error('لا يمكن حذف مالك النظام');
  if (email === me) throw new Error('لا يمكنك حذف حسابك');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = accessSheet_(true);
    const n = Math.max(sh.getLastRow() - 1, 0);
    const emails = n ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0]).trim().toLowerCase()) : [];
    const idx = emails.indexOf(email);
    if (idx !== -1) sh.getRange(idx + 2, 1, 1, 5).clearContent();
    SpreadsheetApp.flush();
    clearAccessCache_();
    logAccess_(me, 'user-deleted:' + email);
  } finally { lock.releaseLock(); }
  return listUsers();
}

function allowedEmails_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('acl_v1');
  if (hit) return JSON.parse(hit);
  let list = [];
  try {
    const sh = accessSheet_(false);
    if (sh && sh.getLastRow() > 1) {
      list = sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues()
        .filter(r => r[0] && r[3] !== false && String(r[3]).toUpperCase() !== 'FALSE')
        .map(r => String(r[0]).trim().toLowerCase());
    }
  } catch (e) { console.error('allowedEmails_ failed: ' + e); }
  cache.put('acl_v1', JSON.stringify(list), ACCESS_CACHE_SECONDS);
  return list;
}

function accessSheet_(create) {
  const ss = dataSs_();
  let sh = ss.getSheetByName(SHEET_ACCESS);
  if (!sh && create) {
    sh = ensureSheet_(SHEET_ACCESS, ACCESS_HEADERS, [260, 200, 100, 70, 260]);
    sh.getRange(2, 4, 300, 1).insertCheckboxes();
    sh.getRange('A1').setNote('البريد الجامعي كاملًا — name@sr.edu.sa');
    sh.getRange('C1').setNote('admin = مدير | editor = محرّر (ينشئ ويعدّل ويحفظ) | viewer = مطّلع (يفتح ويصدّر ويرسل فقط)');
    sh.getRange('D1').setNote('ألغِ العلامة لإيقاف الوصول دون حذف الصف');
  }
  return sh;
}

function setupAccessList() {
  const sh = accessSheet_(true);
  const n = Math.max(sh.getLastRow() - 1, 0);
  const data = n ? sh.getRange(2, 1, n, 5).getValues() : [];
  const kept = data.filter(r => String(r[0]).trim())
    .map(r => [String(r[0]).trim(), r[1], r[2], r[3] === true || String(r[3]).toUpperCase() === 'TRUE', r[4]]);
  const have = kept.map(r => r[0].toLowerCase());
  let added = 0;
  OWNER_EMAILS.map(e => [e, 'Owner', 'admin', 'owner']).concat(DEFAULT_ALLOWED).forEach(r => {
    const e = String(r[0]).trim().toLowerCase();
    if (e && have.indexOf(e) === -1) { kept.push([e, r[1] || '', r[2] || 'editor', true, r[3] || 'setup']); have.push(e); added++; }
  });
  if (n) sh.getRange(2, 1, n, 5).clearContent();
  sh.getRange(2, 4, Math.max(n, kept.length, 50), 1).insertCheckboxes();
  if (kept.length) sh.getRange(2, 1, kept.length, 5).setValues(kept);
  clearAccessCache_();
  console.log('AllowedUsers: ' + kept.length + ' (' + added + ' added)');
  return kept.length;
}

/* ============================== Access log ============================== */

function logAccess_(email, result) {
  if (!LOG_ENABLED) return;
  try {
    if (LOG_DEDUP_MINUTES > 0 && result === 'granted') {
      const cache = CacheService.getScriptCache();
      const key = 'log_' + email;
      if (cache.get(key)) return;
      cache.put(key, '1', LOG_DEDUP_MINUTES * 60);
    }
    const now = new Date();
    const f = p => Utilities.formatDate(now, LOG_TIMEZONE, p);
    const label = result === 'granted' ? 'دخول' : result === 'not-listed' ? 'غير مدرج' : result === 'denied' ? 'مرفوض' : result;
    getLogSheet_().appendRow([now, f('yyyy-MM-dd'), f('HH:mm:ss'), DAYS_AR_[Number(f('u')) % 7], email, label, APP_VERSION]);
  } catch (e) { console.error('logAccess_ failed: ' + e); }
}

function getLogSheet_() {
  const sh = ensureSheet_(SHEET_LOG, LOG_HEADERS, [170, 100, 80, 80, 260, 200, 70], '#3a1464');
  return sh;
}

function purgeOldLogs() {
  const sh = getLogSheet_();
  const last = sh.getLastRow();
  let removed = 0;
  if (last > 1) {
    const cutoff = new Date(Date.now() - LOG_RETENTION_DAYS * 864e5);
    const stamps = sh.getRange(2, 1, last - 1, 1).getValues();
    for (let i = stamps.length - 1; i >= 0; i--) {
      if (stamps[i][0] instanceof Date && stamps[i][0] < cutoff) { sh.deleteRow(i + 2); removed++; }
    }
  }
  return removed;
}

/* ============================ Setup & menu ============================ */

/** شغّلها مرة واحدة من المحرّر (▶ setup): تُنشئ الجدول والمجلد والتبويبات وقائمة الدخول. */
function setup() {
  const ss = dataSs_();
  const root = rootFolder_();
  reportsSheet_(); versionsSheet_(); emailSheet_(); getLogSheet_(); setupAccessList();
  const def = ss.getSheetByName('Sheet1') || ss.getSheetByName('الورقة1');
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
  const msg = 'الجدول: ' + ss.getUrl() + '\nمجلد Drive: ' + root.getUrl() +
              '\nرابط المنصة: ' + (ScriptApp.getService().getUrl() || '(انشر Web App أولًا)');
  console.log(msg);
  return msg;
}

function onOpen() {
  try {
    SpreadsheetApp.getUi().createMenu(APP_NAME_EN)
      .addItem('إعداد المنصة (setup)', 'setup')
      .addItem('تحديث قائمة المصرّح لهم', 'setupAccessList')
      .addItem('استعادة الإصدار 1.0 للتقارير القديمة', 'backfillFirstVersions')
      .addItem('منح صلاحيات المشروع (authorize)', 'authorize')
      .addSeparator()
      .addItem('حذف سجلات الدخول القديمة', 'purgeOldLogs')
      .addToUi();
  } catch (e) { /* سكربت مستقل */ }
}

/* ================================ Helpers ================================ */

function include(name) { return HtmlService.createHtmlOutputFromFile(name).getContent(); }
function fmtDate_(d, p) {
  if (!(d instanceof Date)) { if (!d) return ''; d = new Date(d); if (isNaN(d.getTime())) return ''; }
  return Utilities.formatDate(d, LOG_TIMEZONE, p);
}
function safeName_(s) { return String(s || '').replace(/[\\/:*?"<>|#%\r\n\t]+/g, '_').trim().slice(0, 120) || 'report'; }
function esc_(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function safeJson_(o) { return JSON.stringify(o).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026'); }
