/**
 * Nối web nhập liệu với Google Sheet. Cách cài: xem README.md.
 * Tạo ở một dự án riêng tại script.google.com để không ảnh hưởng script có sẵn trong Sheet.
 */
var SHEET_ID = '';              // ID Google Sheet, là đoạn giữa /d/ và /edit trong link
var TEN_SHEET = 'Trang tính1';  // sheet chứa danh sách mẫu; không thấy thì dùng sheet đầu tiên
var FOLDER_ID = '';             // ID thư mục Drive chứa BCTN và BBXLM; để trống nếu không cần nút mở biểu mẫu
var TEN_MIEN = 'gmail.com';     // tên miền email được đăng nhập, phần sau dấu @; nhiều tên miền thì ngăn bằng dấu phẩy
var SHEET_NGUOI = 'NGƯỜI DÙNG'; // sheet ghi email được phép vào: tích ô là được vào, bỏ tích là chặn
var SO_NGAY = 30;               // số ngày giữ đăng nhập trên một máy

// Cột trên sheet : tên thư mục con trên Drive
var COT = { 'S2-': 'S2-', 'CL-': 'CL-', 'CL2': 'CL2', 'COLIFORM': 'COLIFORM', 'ĐỘ CỨNG': 'ĐỘ CỨNG', 'SO42-': 'SO4', 'CHĐBM': 'CHĐBM', 'PHENOL': 'PHENOL', 'F-': 'F-' };

/** Chạy một lần sau khi dán mã để cấp quyền đọc Sheet và gửi email. Chạy lại không làm ai bị đăng xuất. */
function caiDat() {
  if (!mien_().length) throw new Error('Chưa điền TEN_MIEN ở đầu file');
  if (FOLDER_ID) PropertiesService.getScriptProperties().setProperty('LINKS', JSON.stringify(docLink_()));
  taoNguoiDung_();
  Logger.log('Số email được phép vào: ' + Object.keys(duocPhep_(true)).length + ' (sửa ở sheet ' + SHEET_NGUOI + ')');
  Logger.log('Tên miền được đăng nhập: ' + mien_().join(', '));
  Logger.log('Số email còn gửi được hôm nay: ' + MailApp.getRemainingDailyQuota());
  Logger.log('Số mẫu còn chờ: ' + danhSach_().length);
}

/** Đăng xuất mọi người trên mọi máy. */
function dangXuatTatCa() {
  var p = PropertiesService.getScriptProperties(), k = Object.keys(p.getProperties()).filter(function (x) { return x.indexOf('TK_') === 0; });
  k.forEach(function (x) { p.deleteProperty(x); });
  Logger.log('Đã đăng xuất ' + k.length + ' máy');
}

/** Xem ai đang đăng nhập. Muốn chặn ai: bỏ tích ở sheet NGƯỜI DÙNG. */
function xemDangNhap() {
  var a = PropertiesService.getScriptProperties().getProperties();
  Object.keys(a).filter(function (x) { return x.indexOf('TK_') === 0; }).forEach(function (x) {
    var t = JSON.parse(a[x]); Logger.log(t.e + ', đăng nhập ' + new Date(t.l).toLocaleString('vi-VN') + (t.h < Date.now() ? ', đã hết hạn' : '') + (duocVao_(t.e) ? '' : ', đang bị chặn'));
  });
}

/* ---------- Đăng nhập bằng email ---------- */
function ds_(x) { return String(x || '').toLowerCase().split(/[\s,;]+/).map(function (v) { return v.replace(/^@/, ''); }).filter(String); }
function mien_() { return ds_(TEN_MIEN); }
/** Gmail coi a.b@gmail.com và ab@gmail.com là một hộp thư, nên so sánh theo cùng một dạng. */
function dang_(x) { var v = String(x || '').trim().toLowerCase().split('@'); if (v.length !== 2) return ''; if (v[1] === 'googlemail.com') v[1] = 'gmail.com'; return (v[1] === 'gmail.com' ? v[0].replace(/\./g, '') : v[0]) + '@' + v[1]; }
/** Các email đã tích ở sheet NGƯỜI DÙNG. Nhớ tạm 60 giây nên bỏ tích có hiệu lực sau tối đa 1 phút. */
function duocPhep_(moi) {
  var c = CacheService.getScriptCache(), cu = moi ? null : c.get('NGUOI');
  if (cu) return JSON.parse(cu);
  var sh = file_().getSheetByName(SHEET_NGUOI), ds = {};
  if (!sh) throw new Error('Không đọc được sheet ' + SHEET_NGUOI + '. Hãy thử lại.'); // báo lỗi, không coi là mọi người đều bị chặn
  sh.getDataRange().getValues().slice(1).forEach(function (h) { var e = dang_(h[0]); if (e && h[1] === true) ds[e] = 1; });
  if (!Object.keys(ds).length) return ds; // danh sách trống thì đọc lại ở lần sau, không nhớ tạm
  c.put('NGUOI', JSON.stringify(ds), 60);
  return ds;
}
function duocVao_(e) { return duocPhep_()[dang_(e)] === 1; }
function taoNguoiDung_() {
  var ss = file_(); if (ss.getSheetByName(SHEET_NGUOI)) return;
  var sh = ss.insertSheet(SHEET_NGUOI, ss.getSheets().length), toi = Session.getEffectiveUser().getEmail();
  sh.getRange(1, 1, 1, 3).setValues([['EMAIL', 'ĐƯỢC VÀO', 'GHI CHÚ']]).setFontWeight('bold');
  sh.getRange(2, 2, 100, 1).insertCheckboxes();
  if (toi) sh.getRange(2, 1, 1, 3).setValues([[toi, true, 'Chủ dự án']]);
  sh.setFrozenRows(1); sh.setColumnWidth(1, 280);
}
function bam_(x) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(x), Utilities.Charset.UTF_8)); }
function email_(x) {
  var e = String(x || '').trim().toLowerCase(), m = e.match(/^[a-z0-9._%-]+@([a-z0-9.-]+)$/);
  if (!mien_().length) throw new Error('Chưa điền TEN_MIEN ở đầu Code.gs');
  if (!m || e.length > 100) throw new Error('Địa chỉ email chưa đúng.');
  if (mien_().indexOf(m[1]) < 0) throw new Error('Chỉ email @' + mien_().join(', @') + ' đăng nhập được.');
  if (!duocVao_(e)) throw new Error('Email này chưa được cấp quyền. Nhờ người quản lý thêm vào sheet ' + SHEET_NGUOI + ' và tích ô ĐƯỢC VÀO.');
  return dang_(e);
}
function khoaDN_() { var k = LockService.getScriptLock(); if (!k.tryLock(15000)) throw new Error('Máy chủ đang bận, hãy thử lại.'); return k; }

function xinMa_(b) {
  var e = email_(b.email), k = khoaDN_();
  try {
    var c = CacheService.getScriptCache(), gio = Math.floor(Date.now() / 36e5), k1 = 'D' + gio + e, k2 = 'D' + gio, n1 = +c.get(k1) || 0, n2 = +c.get(k2) || 0;
    if (c.get('CHO' + e)) throw new Error('Mã vừa được gửi. Chờ 1 phút rồi hãy xin mã mới.');
    if (n1 >= 5 || n2 >= 40) throw new Error('Đã xin mã quá nhiều lần. Hãy thử lại sau 1 giờ.');
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Hôm nay đã hết lượt gửi email. Hãy thử lại vào ngày mai.');
    var ma = ('00000' + parseInt(Utilities.getUuid().slice(0, 8), 16) % 1000000).slice(-6);
    MailApp.sendEmail({ to: e, name: 'Sổ thử nghiệm nước', subject: 'Mã đăng nhập Sổ thử nghiệm nước: ' + ma,
      body: 'Mã đăng nhập của bạn là ' + ma + '\n\nMã dùng được trong 10 phút. Không đưa mã này cho người khác.\nNếu bạn không xin mã, hãy bỏ qua email này.' });
    c.put('MA' + e, JSON.stringify({ m: bam_(e + ma), n: 0, h: Date.now() + 6e5 }), 600);
    c.put('CHO' + e, '1', 60); c.put(k1, String(n1 + 1), 3600); c.put(k2, String(n2 + 1), 3600);
    return { ok: true };
  } finally { k.releaseLock(); }
}

function dangNhap_(b) {
  var e = email_(b.email), k = khoaDN_();
  try {
    var c = CacheService.getScriptCache(), x = JSON.parse(c.get('MA' + e) || 'null');
    if (!x || x.h < Date.now()) throw new Error('Mã đã hết hạn. Hãy xin mã mới.');
    if (bam_(e + String(b.ma || '').replace(/\D/g, '')) !== x.m) {
      if (++x.n >= 5) { c.remove('MA' + e); throw new Error('Nhập sai quá 5 lần. Hãy xin mã mới.'); }
      c.put('MA' + e, JSON.stringify(x), 600); throw new Error('Mã chưa đúng. Còn ' + (5 - x.n) + ' lần thử.');
    }
    c.remove('MA' + e);
    var p = PropertiesService.getScriptProperties(), a = p.getProperties(), cua = [];
    Object.keys(a).forEach(function (i) { if (i.indexOf('TK_') !== 0) return; var t = JSON.parse(a[i]); if (t.h < Date.now()) p.deleteProperty(i); else if (t.e === e) cua.push([t.l, i]); });
    cua.sort(function (u, v) { return v[0] - u[0]; }).slice(9).forEach(function (u) { p.deleteProperty(u[1]); }); // mỗi email tối đa 10 máy
    var tk = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    p.setProperty('TK_' + bam_(tk), JSON.stringify({ e: e, l: Date.now(), h: Date.now() + SO_NGAY * 864e5 }));
    p.deleteProperty('PIN'); // mã truy cập dùng chung trước đây không còn hiệu lực, kể cả ở các URL cũ
    return { ok: true, tk: tk, email: e };
  } finally { k.releaseLock(); }
}

/** Email của người đang đăng nhập, hoặc '' nếu chưa đăng nhập, hết hạn, bị chặn hay sai tên miền. */
function nguoi_(tk) {
  if (!/^[0-9a-f]{64}$/.test(String(tk || ''))) return '';
  var t = JSON.parse(PropertiesService.getScriptProperties().getProperty('TK_' + bam_(tk)) || 'null');
  return t && t.h > Date.now() && mien_().indexOf(t.e.split('@')[1]) >= 0 && duocVao_(t.e) ? t.e : '';
}

function doGet() { return tra_({ ok: false, error: 'Web App đang chạy. Hãy mở trang web nhập liệu.' }); }

function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents), p = PropertiesService.getScriptProperties();
    if (b.action === 'chedo') return tra_({ ok: true, email: true });
    if (b.action === 'xinma') return tra_(xinMa_(b));
    if (b.action === 'dangnhap') return tra_(dangNhap_(b));
    var toi = nguoi_(b.tk);
    if (!toi) return tra_({ ok: false, error: 'CAN_DANG_NHAP', ly: p.getProperty('TK_' + bam_(b.tk || '')) ? 'chan' : 'phien' });
    if (b.action === 'dangxuat') { p.deleteProperty('TK_' + bam_(b.tk)); return tra_({ ok: true }); }
    if (b.action === 'list') return tra_({ ok: true, samples: danhSach_(), links: JSON.parse(p.getProperty('LINKS') || '{}') });
    if (b.action === 'dashboard') return tra_(tongHop_(JSON.parse(p.getProperty('LINKS') || '{}')));
    if (b.action === 'so') return tra_(so_(b.items || []));
    if (b.action === 'luu') return tra_(daLuu_(b));
    if (b.action === 'hoso') return tra_(hoSo_(toi, b));
    if (b.action === 'chat') return tra_(chat_(toi, b));
    if (b.action === 'anh') return tra_(xemAnh_(toi, b));
    if (b.action === 'complete') return tra_(hoanThanh_(b));
    return tra_({ ok: false, error: 'Yêu cầu không hợp lệ' });
  } catch (x) { return tra_({ ok: false, error: String(x.message || x) }); }
}

function tra_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function chuan_(s) { return String(s).normalize('NFC').toUpperCase().replace(/\s+/g, ' ').trim(); }
function file_() {
  if (SHEET_ID) return SpreadsheetApp.openById(SHEET_ID);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Chưa điền SHEET_ID ở đầu file');
  return ss;
}
function sheet_() { var ss = file_(); return ss.getSheetByName(TEN_SHEET) || ss.getSheets()[0]; }

function bang_() {
  var sh = sheet_(), v = sh.getDataRange().getValues(), cot = {}, dau = v[0].map(chuan_);
  Object.keys(COT).forEach(function (k) { var i = dau.indexOf(chuan_(k)); if (i >= 0) cot[k] = i; });
  var ma = dau.indexOf('MÃ MẪU'), ten = dau.indexOf('TÊN MẪU');
  if (ma < 0) throw new Error('Không thấy cột MÃ MẪU ở hàng 1');
  return { sh: sh, v: v, cot: cot, ma: ma, ten: ten };
}

/** Ô checkbox chưa tích = cần làm. Ô trống = không yêu cầu. Ô đã tích = xong, không gửi ra web. */
function danhSach_() {
  var b = bang_(), kq = {}, thuTu = [];
  for (var r = 1; r < b.v.length; r++) {
    var ma = String(b.v[r][b.ma]).trim();
    if (!ma) continue;
    Object.keys(b.cot).forEach(function (k) {
      if (b.v[r][b.cot[k]] !== false) return;
      if (!kq['_' + ma]) { kq['_' + ma] = { code: ma, name: b.ten < 0 ? '' : String(b.v[r][b.ten]), cts: [] }; thuTu.push('_' + ma); }
      if (kq['_' + ma].cts.indexOf(k) < 0) kq['_' + ma].cts.push(k);
    });
  }
  return thuTu.map(function (k) { return kq[k]; });
}

/** Toàn bộ mẫu và kết quả cho trang dashboard. Chỉ đọc. */
function tongHop_(links) {
  var b = bang_(), ss = file_(), mui = ss.getSpreadsheetTimeZone(), theoMa = {}, mau = [], kq = [];
  var cotNgay = -1;
  b.v[0].map(chuan_).forEach(function (d, i) { if (cotNgay < 0 && /^NGÀY( NHẬN)?( MẪU)?$/.test(d)) cotNgay = i; });
  for (var r = 1; r < b.v.length; r++) {
    var ma = String(b.v[r][b.ma]).trim();
    if (!ma) continue;
    var x = theoMa['_' + ma];
    if (!x) { x = theoMa['_' + ma] = { code: ma, name: '', ngay: '', cts: {} }; mau.push(x); }
    if (!x.name && b.ten >= 0) x.name = String(b.v[r][b.ten]).trim();
    if (!x.ngay && cotNgay >= 0) x.ngay = ngay_(b.v[r][cotNgay], mui);
    Object.keys(b.cot).forEach(function (k) {
      var o = b.v[r][b.cot[k]];
      if (typeof o === 'boolean') x.cts[k] = o && x.cts[k] !== 0 ? 1 : 0;
    });
  }
  Object.keys(b.cot).forEach(function (k) {
    var sh = ss.getSheetByName('KQ ' + k);
    if (!sh || sh.getLastRow() < 2) return;
    var v = sh.getDataRange().getValues(), d = v[0].map(String), c = function (t) { return d.indexOf(t); };
    var cKq = c('Kết quả báo cáo'), cMa = c('Mã mẫu'), cQc = c('Đánh giá QC'), cuoi = {};
    if (cKq < 0) d.forEach(function (t, i) { if (cKq < 0 && t.indexOf('Kết quả (') === 0) cKq = i; });
    if (cKq < 0 || cMa < 0) return;
    v.slice(1).forEach(function (h) {
      var m = String(h[cMa]).trim();
      if (!theoMa['_' + m] || h[cKq] === '') return;
      cuoi['_' + m] = { cot: k, code: m, kq: typeof h[cKq] === 'number' ? String(h[cKq]).replace('.', ',') : String(h[cKq]).trim(), nhan: ngay_(h[c('Ngày nhận mẫu')], mui), ngay: ngay_(h[c('Ngày thử nghiệm')], mui), th: String(h[c('Người thực hiện')] || ''), qc: cQc >= 0 && String(h[cQc]).indexOf('không đạt') >= 0 ? 1 : 0 };
    });
    Object.keys(cuoi).forEach(function (m) { kq.push(cuoi[m]); });
  });
  // Ngày nhận: cột ngày trong Sheet, rồi 6 số đầu của mã mẫu (năm tháng ngày), rồi ngày nhận đã nhập trên web
  mau.forEach(function (x) { if (!x.ngay) x.ngay = ngayTuMa_(x.code); });
  kq.forEach(function (h) { var x = theoMa['_' + h.code]; if (!x.ngay) x.ngay = h.nhan; });
  return { ok: true, mau: mau, kq: kq, links: links };
}
function hopLe_(n, t, d) { var x = new Date(Date.UTC(n, t - 1, d)); return x.getUTCMonth() === t - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : ''; }
function ngay_(x, mui) {
  if (Object.prototype.toString.call(x) === '[object Date]') return isNaN(x) ? '' : Utilities.formatDate(x, mui, 'yyyy-MM-dd');
  var s = String(x === undefined ? '' : x).trim(), m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return hopLe_(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);
  return m ? hopLe_(+m[3], +m[2], +m[1]) : '';
}
function ngayTuMa_(ma) { var m = ma.match(/^(2\d)(\d\d)(\d\d)\d{2}(?!\d)/); return m ? hopLe_(2000 + +m[1], +m[2], +m[3]) : ''; }

function hoanThanh_(b) {
  if (!COT[b.column] || !Array.isArray(b.codes) || !b.codes.length || !Array.isArray(b.rows) || !b.rows.length || !Array.isArray(b.headers) || !b.batch) throw new Error('Dữ liệu gửi lên chưa đủ');
  if (b.rows.length > 500 || b.rows.some(function (r) { return !Array.isArray(r) || r.length !== b.headers.length; })) throw new Error('Bảng kết quả không đúng định dạng');
  var khoa = LockService.getScriptLock();
  khoa.waitLock(20000);
  try {
    var t = bang_(), c = t.cot[b.column];
    if (c === undefined) throw new Error('Sheet không có cột ' + b.column);
    var ten = 'KQ ' + b.column, ss = file_(), kq = ss.getSheetByName(ten), daCo = false;
    if (kq && kq.getLastRow() > 1) {
      // Gửi lại cùng mẻ thì không ghi trùng; cùng mã mẻ nhưng mẫu khác (hai máy mở chung một bản nháp) thì vẫn ghi
      var cu = {};
      kq.getRange(2, 2, kq.getLastRow() - 1, 2).getValues().forEach(function (r) { if (String(r[0]) === String(b.batch)) cu['_' + String(r[1]).trim()] = 1; });
      daCo = b.codes.every(function (m) { return cu['_' + m]; });
    }
    var hang = [];
    b.codes.forEach(function (m) {
      var thay = false;
      for (var r = 1; r < t.v.length; r++) if (String(t.v[r][t.ma]).trim() === m && typeof t.v[r][c] === 'boolean') {
        thay = true;
        if (t.v[r][c] === false) hang.push(r + 1);
        else if (!daCo) throw new Error('Mẫu ' + m + ' đã được hoàn thành trước đó. Hãy tải lại danh sách');
      }
      if (!thay) throw new Error('Không thấy ô chờ của mẫu ' + m + ' ở cột ' + b.column);
    });
    if (!daCo) {
      if (!kq) {
        kq = ss.insertSheet(ten, ss.getSheets().length);
        kq.appendRow(['Thời điểm lưu', 'Mã mẻ'].concat(b.headers.map(chu_)));
        kq.setFrozenRows(1);
        kq.getRange(1, 1, 1, b.headers.length + 2).setFontWeight('bold');
      }
      var luc = new Date(), rows = b.rows.map(function (r) { return [luc, chu_(b.batch)].concat(r.map(chu_)); });
      kq.getRange(dongMoi_(kq, rows.length), 1, rows.length, rows[0].length).setValues(rows);
    }
    hang.forEach(function (r) { t.sh.getRange(r, c + 1).setValue(true); });
    SpreadsheetApp.flush();
    return { ok: true, done: b.codes };
  } finally { khoa.releaseLock(); }
}

/** Giờ làm việc và task, note: mỗi loại một sheet, mỗi mục một dòng, nhận ra nhau bằng cột ID. */
var SO = {
  gio: { ten: 'CHẤM CÔNG', k: ['id', 'ngay', 'nguoi', 'bd', 'kt', 'nghi', 'soGio', 'nd'], dau: ['ID', 'Ngày', 'Người làm', 'Bắt đầu', 'Kết thúc', 'Nghỉ (phút)', 'Số giờ', 'Nội dung công việc'] },
  viec: { ten: 'TASK NOTE', k: ['id', 'kieu', 'nd', 'han', 'nguoi', 'tao', 'xong'], dau: ['ID', 'Loại', 'Nội dung', 'Hạn', 'Người', 'Ngày tạo', 'Ngày xong'] }
};
function so_(items) {
  if (!Array.isArray(items) || items.length > 500 || items.some(function (x) { return !x || !x.id || !SO.hasOwnProperty(x.loai); })) throw new Error('Dữ liệu gửi lên chưa đúng');
  var khoa = LockService.getScriptLock(), ss = file_(), ra = [];
  khoa.waitLock(20000);
  try {
    Object.keys(SO).forEach(function (loai) {
      var s = SO[loai], n = s.k.length, sh = ss.getSheetByName(s.ten), cua = items.filter(function (x) { return x.loai === loai; }), xoa = [], hang = {};
      if (!sh) {
        if (!cua.length) return;
        sh = ss.insertSheet(s.ten, ss.getSheets().length);
        sh.getRange(1, 1, 1, n).setValues([s.dau]).setFontWeight('bold');
        sh.setFrozenRows(1);
      }
      var v = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, n).getDisplayValues() : [];
      v.forEach(function (h, i) {
        // Dòng gõ tay trong Sheet chưa có ID thì cấp ID để web sửa được
        if (!h[0] && h.join('')) { h[0] = Utilities.getUuid().slice(0, 13); sh.getRange(i + 2, 1).setValue(chu_(h[0])); }
        if (h[0]) hang['_' + h[0]] = i + 2;
      });
      cua.forEach(function (x) {
        var r = hang['_' + x.id];
        if (x.xoa) { if (r) xoa.push(r); return; }
        if (!r) r = hang['_' + x.id] = dongMoi_(sh, 1);
        sh.getRange(r, 1, 1, n).setValues([s.k.map(function (k) { return k === 'soGio' && typeof x[k] === 'number' ? x[k] : chu_(x[k]); })]);
      });
      xoa.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
      SpreadsheetApp.flush();
      if (sh.getLastRow() < 2) return;
      sh.getRange(2, 1, sh.getLastRow() - 1, n).getDisplayValues().forEach(function (h) {
        if (!h[0]) return;
        var x = { loai: loai };
        s.k.forEach(function (k, i) { x[k] = /^(ngay|han|tao|xong)$/.test(k) ? ngay_(h[i]) : /^(bd|kt)$/.test(k) ? gio_(h[i]) : h[i]; });
        if (loai === 'viec') x.kieu = /^note$/i.test(x.kieu) ? 'note' : 'task';
        ra.push(x);
      });
    });
    return { ok: true, items: ra };
  } finally { khoa.releaseLock(); }
}
function gio_(s) { var m = String(s).trim().match(/^(\d{1,2})[:hH](\d{2})?/); return m && +m[1] < 24 && +(m[2] || 0) < 60 ? ('0' + m[1]).slice(-2) + ':' + (m[2] || '00') : ''; }

/**
 * Bản nháp và phiếu đã hoàn thành, dùng chung cho mọi máy. Mỗi bản một dòng; số liệu nằm ở các cột Dữ liệu.
 * Bản gửi lên phải dựa trên phiên bản đang có; nếu máy khác đã sửa trước thì không ghi đè mà báo về ở mục khac.
 */
var LUU = { ten: 'ĐÃ LƯU', dau: ['ID', 'Chỉ tiêu', 'Trạng thái', 'Mã mẫu', 'Lưu lúc', 'Người thực hiện', 'Phiên bản'], n: 7, o: 10, dai: 40000 };
function daLuu_(b) {
  var items = b.items || [], ct = String(b.ct || '');
  if (!/^[a-z0-9]{1,12}$/.test(ct) || !Array.isArray(items) || items.length > 50 || items.some(function (x) { return !x || !x.id || (!x.xoa && (!x.sua || !x.st || !Array.isArray(x.ma))); })) throw new Error('Dữ liệu gửi lên chưa đúng');
  var ss = file_(), n = LUU.n, sh = ss.getSheetByName(LUU.ten), khac = [];
  var doc = function () { return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, n).getDisplayValues() : []; };
  var tom = function (h) { return { id: h[0], xong: h[2] === 'Đã hoàn thành', ten: h[3], luc: h[4], th: h[5], sua: h[6] }; };
  if (b.lay) {
    for (var v = doc(), i = 0; i < v.length; i++) if (v[i][0] === String(b.lay) && v[i][1] === ct) {
      var h = sh.getRange(i + 2, 1, 1, n + LUU.o).getValues()[0].map(String);
      if (h[0] !== String(b.lay)) break;
      var ban = tom(h), d = JSON.parse(h.slice(n).join(''));
      ban.ma = d.ma; ban.st = d.st;
      return { ok: true, ban: ban };
    }
    throw new Error('Bản này đã bị xoá hoặc vừa thay đổi. Hãy tải lại danh sách');
  }
  if (items.length) {
    var khoa = LockService.getScriptLock();
    khoa.waitLock(20000);
    try {
      sh = ss.getSheetByName(LUU.ten);
      if (!sh) {
        sh = ss.insertSheet(LUU.ten, ss.getSheets().length);
        var dau = LUU.dau.slice();
        for (var k = 1; k <= LUU.o; k++) dau.push('Dữ liệu ' + k);
        sh.getRange(1, 1, 1, dau.length).setValues([dau]).setFontWeight('bold');
        sh.setFrozenRows(1);
        sh.hideColumns(n + 1, LUU.o);
      }
      var hang = {}, xoa = [];
      doc().forEach(function (h, i) { if (h[0]) hang['_' + h[0]] = { r: i + 2, sua: h[6] }; });
      items.forEach(function (x) {
        var cu = hang['_' + x.id], hop = !cu || cu.sua === x.sua || (x.goc || []).indexOf(cu.sua) >= 0;
        if (!hop) { khac.push(x.id); return; }
        if (x.xoa) { if (cu) { xoa.push(cu.r); delete hang['_' + x.id]; } return; }
        if (cu && cu.sua === x.sua) return;
        // Ký tự ghép đôi (emoji) viết dạng mã để không bị cắt đôi giữa hai ô
        var s = JSON.stringify({ ma: x.ma, st: x.st }).replace(/[\ud800-\udfff]/g, function (c) { return '\\u' + c.charCodeAt(0).toString(16); }), o = [];
        if (s.length > LUU.o * LUU.dai) throw new Error('Bản lưu quá lớn');
        for (var k = 0; k < LUU.o; k++) { var doan = s.substr(k * LUU.dai, LUU.dai); o.push(doan ? "'" + doan : ''); }
        var r = cu ? cu.r : dongMoi_(sh, 1);
        sh.getRange(r, 1, 1, n + LUU.o).setValues([[x.id, ct, x.xong ? 'Đã hoàn thành' : 'Bản nháp', x.ten, x.luc, x.th, x.sua].map(chu_).concat(o)]);
        hang['_' + x.id] = { r: r, sua: x.sua };
      });
      xoa.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
      SpreadsheetApp.flush();
    } finally { khoa.releaseLock(); }
  }
  return { ok: true, khac: khac, ds: doc().filter(function (h) { return h[0] && h[1] === ct; }).map(tom) };
}

/* ---------- Hồ sơ và chat ---------- */
/** Người gửi luôn lấy theo phiên đăng nhập (toi), không theo dữ liệu gửi lên. Tin riêng chỉ trả về cho hai người trong cuộc. */
var HOSO = { ten: 'HỒ SƠ', dau: ['EMAIL', 'TÊN', 'CẬP NHẬT', 'ẢNH'] };
var TIN = { ten: 'TIN NHẮN', dau: ['ID', 'LÚC GỬI', 'TỪ', 'ĐẾN', 'NỘI DUNG', 'SỐ GỬI', 'MỐC', 'ẢNH'], doc: 1000, dau0: 300 };
function moSheet_(x) {
  var ss = file_(), sh = ss.getSheetByName(x.ten);
  if (!sh) { sh = ss.insertSheet(x.ten, ss.getSheets().length); sh.getRange(1, 1, 1, x.dau.length).setValues([x.dau]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
/** Mọi người đang được phép vào, kèm tên và ảnh. */
function moiNguoi_() {
  var sh = file_().getSheetByName(HOSO.ten), hs = {};
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach(function (h) { hs[dang_(h[0])] = { ten: String(h[1]), anh: String(h[3]) }; });
  return Object.keys(duocPhep_()).sort().map(function (e) { var x = hs[e] || {}; return { e: e, ten: x.ten || '', anh: x.anh || '' }; });
}
/** Đổi khi có người sửa hồ sơ hoặc danh sách người dùng thay đổi, để máy chỉ tải lại ảnh khi cần. */
function banHoSo_() {
  var c = CacheService.getScriptCache(), v = c.get('HOSO');
  if (!v) { v = String(Date.now()); c.put('HOSO', v, 21600); }
  return v + '.' + bam_(Object.keys(duocPhep_()).sort().join()).slice(0, 10);
}
function hoSo_(toi, b) {
  var ten = String(b.ten || '').replace(/[\s\u0000-\u001f\u200b-\u200f\u202a-\u202e]+/g, ' ').trim(), anh = b.anh;
  if (!ten || ten.length > 60) throw new Error('Tên cần có từ 1 đến 60 ký tự.');
  if (anh !== undefined && anh !== '' && !(typeof anh === 'string' && anh.length <= 40000 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/.test(anh))) throw new Error('Ảnh không đúng định dạng.');
  var k = khoaDN_();
  try {
    var sh = moSheet_(HOSO), n = sh.getLastRow(), hang = 0;
    if (n > 1) sh.getRange(2, 1, n - 1, 1).getValues().forEach(function (h, i) { if (dang_(h[0]) === toi) hang = i + 2; });
    if (!hang) { hang = dongMoi_(sh, 1); sh.getRange(hang, 1).setValue(chu_(toi)); }
    sh.getRange(hang, 2, 1, 2).setValues([[chu_(ten), new Date()]]);
    if (anh !== undefined) sh.getRange(hang, 4).setValue(anh);
    SpreadsheetApp.flush();
    CacheService.getScriptCache().put('HOSO', String(Date.now()), 21600);
  } finally { k.releaseLock(); }
  return { ok: true, toi: toi, hsv: banHoSo_(), nguoi: moiNguoi_() };
}
/* Ảnh chat nằm ở một file Google Sheet riêng trong Drive của chủ dự án, để file mẫu không bị nặng. Mỗi ảnh một dòng, chia thành nhiều ô. */
var ANH = { ten: 'Ảnh chat - Sổ thử nghiệm nước', dau: ['ID', 'LÚC GỬI', 'TỪ', 'ĐẾN'], o: 7, dai: 45000 };
function moAnh_(tao) {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('FILE_ANH'), ss;
  if (!id && !tao) return null;
  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch (x) { throw new Error('Không mở được file ảnh chat. Hãy thử lại.'); }
    return ss.getSheets()[0];
  }
  ss = SpreadsheetApp.create(ANH.ten);
  var sh = ss.getSheets()[0], dau = ANH.dau.slice();
  for (var k = 1; k <= ANH.o; k++) dau.push('Dữ liệu ' + k);
  sh.getRange(1, 1, 1, dau.length).setValues([dau]).setFontWeight('bold'); sh.setFrozenRows(1);
  p.setProperty('FILE_ANH', ss.getId());
  return sh;
}
function dongAnh_(sh, id) {
  var n = sh ? sh.getLastRow() : 0, r = [];
  if (n > 1) sh.getRange(2, 1, n - 1, 1).getValues().forEach(function (h, i) { if (String(h[0]) === id) r.push(i + 2); });
  return r;
}
function anhDung_(x) { return typeof x === 'string' && x.length <= ANH.o * ANH.dai && /^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/.test(x); }
/** Trả một ảnh cho người được xem: ảnh phòng chung, hoặc ảnh do chính người đó gửi hay nhận. */
function xemAnh_(toi, b) {
  var sh = moAnh_(false), id = String(b.id || ''), r = /^[a-z0-9]{8,30}$/.test(id) ? dongAnh_(sh, id)[0] : 0;
  var h = r ? sh.getRange(r, 1, 1, ANH.dau.length + ANH.o).getValues()[0] : null;
  if (!h || String(h[0]) !== id || !(h[3] === 'chung' || h[2] === toi || h[3] === toi)) return { ok: false, error: 'KHONG_CO_ANH' };
  return { ok: true, anh: h.slice(ANH.dau.length).join('') };
}
function docTin_(sh) {
  var n = sh ? sh.getLastRow() : 0, dau = Math.max(2, n - TIN.doc + 1);
  return n < 2 ? [] : sh.getRange(dau, 1, n - dau + 1, 8).getValues().map(function (h, i) { return { r: dau + i, id: String(h[0]), tu: String(h[2]), den: String(h[3]), nd: String(h[4]), l: +h[5] || 0, m: +h[6] || 0, a: String(h[7] || '') }; });
}
function chat_(toi, b) {
  var c = CacheService.getScriptCache(), p = PropertiesService.getScriptProperties(), duoc = duocPhep_(), gui = b.gui || [], thu = b.thu || [], sau = +b.sau || 0, loi = [], ds = null;
  if (!Array.isArray(gui) || !Array.isArray(thu) || gui.length > 10 || thu.length > 10 || gui.some(function (x) { return !x || !/^[a-z0-9]{8,30}$/.test(x.id) || typeof x.nd !== 'string' || (x.anh !== undefined && !anhDung_(x.anh)); })) throw new Error('Dữ liệu gửi lên chưa đúng');
  // Đã đọc đến đâu ở từng phòng. Người mới không phải thấy toàn bộ tin cũ của phòng chung là chưa đọc.
  var kd = 'DOC_' + bam_(toi), cu = p.getProperty(kd), doc = cu ? JSON.parse(cu) : { chung: Date.now() };
  if (b.doc && typeof b.doc === 'object') Object.keys(b.doc).forEach(function (k) { var v = +b.doc[k]; if ((k === 'chung' || duoc[k]) && v > (doc[k] || 0) && v <= Date.now() + 6e4) doc[k] = v; });
  if (JSON.stringify(doc) !== cu) p.setProperty(kd, JSON.stringify(doc));
  if (gui.length || thu.length) {
    var k = khoaDN_();
    try {
      var sh = moSheet_(TIN); ds = docTin_(sh);
      if (!sh.getRange(1, 8).getValue()) sh.getRange(1, 8).setValue(TIN.dau[7]).setFontWeight('bold');
      var moc = Math.max(Date.now(), ds.reduce(function (a, x) { return Math.max(a, x.m); }, 0) + 1), them = [];
      gui.forEach(function (x) {
        var nd = x.nd.trim(), den = String(x.den);
        if (ds.some(function (y) { return y.id === x.id; })) return; // gửi lại do mất mạng thì không ghi trùng
        if ((!nd && !x.anh) || nd.length > 1900) return loi.push({ id: x.id, loi: 'Tin trống hoặc dài quá 1900 ký tự' });
        if (den !== 'chung' && (!duoc[den] || den === toi)) return loi.push({ id: x.id, loi: 'Người nhận không còn được cấp quyền' });
        var co = '';
        if (x.anh) {
          var kt = function (v) { return Math.min(4000, Math.max(1, Math.round(+v) || 1)); }, sa = moAnh_(true);
          co = kt(x.w) + 'x' + kt(x.h);
          if (!dongAnh_(sa, x.id).length) {
            var o = [x.id, new Date(), toi, den].map(function (v, i) { return i === 1 ? v : chu_(v); });
            for (var j = 0; j < ANH.o; j++) { var doan = x.anh.substr(j * ANH.dai, ANH.dai); o.push(doan ? "'" + doan : ''); }
            sa.getRange(dongMoi_(sa, 1), 1, 1, o.length).setValues([o]);
          }
        }
        var t = { r: sh.getLastRow() + 1 + them.length, id: x.id, tu: toi, den: den, nd: nd, a: co, l: moc, m: moc++ };
        them.push([chu_(t.id), new Date(t.l), chu_(toi), chu_(den), chu_(nd), t.l, t.m, chu_(co)]); ds.push(t);
      });
      if (them.length) sh.getRange(dongMoi_(sh, them.length), 1, them.length, 8).setValues(them);
      thu.forEach(function (id) {
        var t = ds.filter(function (y) { return y.id === id && y.tu === toi; })[0];
        if (!t || !(t.nd || t.a)) return;
        if (t.a) { var sx = moAnh_(false); dongAnh_(sx, id).reverse().forEach(function (r) { sx.deleteRow(r); }); }
        t.nd = t.a = ''; t.m = moc++;
        sh.getRange(t.r, 5).setValue(''); sh.getRange(t.r, 7, 1, 2).setValues([[t.m, '']]);
      });
      SpreadsheetApp.flush();
      c.put('TIN', String(moc - 1), 21600);
    } finally { k.releaseLock(); }
  }
  // Không có tin mới thì trả lời ngay, không mở Sheet
  var moi = +c.get('TIN') || 0, ra = [];
  if (ds || !moi || sau < moi) {
    ds = ds || docTin_(file_().getSheetByName(TIN.ten));
    var cao = ds.reduce(function (a, x) { return Math.max(a, x.m); }, 0);
    if (!moi) c.put('TIN', String(cao || 1), 300);
    ra = ds.filter(function (x) { return x.m > sau && (x.den === 'chung' || x.tu === toi || x.den === toi); });
    if (!sau) ra = ra.slice(-TIN.dau0);
    sau = Math.max(sau, cao);
  }
  var hsv = banHoSo_(), kq = { ok: true, toi: toi, gianh: 1, sau: sau, doc: doc, loi: loi, hsv: hsv, tin: ra.map(function (x) { return { id: x.id, l: x.l, tu: x.tu, den: x.den, nd: x.nd, a: x.a ? x.a.split('x').map(Number) : 0, x: x.nd || x.a ? 0 : 1 }; }) };
  if (b.hsv !== hsv) kq.nguoi = moiNguoi_();
  return kq;
}

/** Dòng trống kế tiếp. Trang tính hết dòng thì thêm dòng trước khi ghi. */
function dongMoi_(sh, n) {
  var r = sh.getLastRow() + 1, het = sh.getMaxRows();
  if (r + n - 1 > het) sh.insertRowsAfter(het, Math.max(n, 500));
  return r;
}

/** Chữ luôn lưu dạng văn bản, để ô bắt đầu bằng = + - @ không thành công thức. */
function chu_(x) { return typeof x === 'number' ? x : x === null || x === undefined || x === '' ? '' : "'" + String(x).slice(0, 2000); }

function docLink_() {
  var kq = {}, it = DriveApp.getFolderById(FOLDER_ID).getFolders(), nguoc = {};
  Object.keys(COT).forEach(function (k) { nguoc[chuan_(COT[k])] = k; });
  while (it.hasNext()) {
    var f = it.next(), k = nguoc[chuan_(f.getName())];
    if (!k) continue;
    kq[k] = [];
    for (var fs = f.getFiles(); fs.hasNext();) {
      var x = fs.next(), n = chuan_(x.getName());
      kq[k].push({ name: /^BBXL|BIÊN BẢN/.test(n) ? 'Mở BBXLM' : /BCTN|BÁO CÁO/.test(n) ? 'Mở BCTN' : 'Mở bảng tra', url: x.getUrl() });
    }
  }
  return kq;
}
