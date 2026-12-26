/**
 * Nối web nhập liệu với Google Sheet. Cách cài: xem README.md.
 * Tạo ở một dự án riêng tại script.google.com để không ảnh hưởng script có sẵn trong Sheet.
 */
var SHEET_ID = '';              // ID Google Sheet, là đoạn giữa /d/ và /edit trong link
var TEN_SHEET = 'Trang tính1';  // sheet chứa danh sách mẫu; không thấy thì dùng sheet đầu tiên
var FOLDER_ID = '';             // ID thư mục Drive chứa BCTN và BBXLM; để trống nếu không cần nút mở biểu mẫu

// Cột trên sheet : tên thư mục con trên Drive
var COT = { 'S2-': 'S2-', 'CL-': 'CL-', 'CL2': 'CL2', 'COLIFORM': 'COLIFORM', 'ĐỘ CỨNG': 'ĐỘ CỨNG', 'SO42-': 'SO4', 'CHĐBM': 'CHĐBM', 'PHENOL': 'PHENOL', 'F-': 'F-' };

/** Chạy một lần. Mã truy cập hiện ở Nhật ký thực thi. Chạy lại không đổi mã. */
function caiDat() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('PIN')) p.setProperty('PIN', Utilities.getUuid().replace(/-/g, '').slice(0, 12));
  if (FOLDER_ID) p.setProperty('LINKS', JSON.stringify(docLink_()));
  Logger.log('Mã truy cập: ' + p.getProperty('PIN'));
  Logger.log('Số mẫu còn chờ: ' + danhSach_().length);
}

/** Chạy hàm này khi cần đổi mã truy cập. */
function doiMa() {
  PropertiesService.getScriptProperties().deleteProperty('PIN');
  caiDat();
}

function doGet() { return tra_({ ok: false, error: 'Web App đang chạy. Hãy mở trang web nhập liệu.' }); }

function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents), p = PropertiesService.getScriptProperties(), pin = p.getProperty('PIN');
    if (!pin || String(b.pin) !== pin) return tra_({ ok: false, error: 'SAI_MA' });
    if (b.action === 'list') return tra_({ ok: true, samples: danhSach_(), links: JSON.parse(p.getProperty('LINKS') || '{}') });
    if (b.action === 'dashboard') return tra_(tongHop_(JSON.parse(p.getProperty('LINKS') || '{}')));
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
    if (kq && kq.getLastRow() > 1) daCo = kq.getRange(2, 2, kq.getLastRow() - 1, 1).getValues().some(function (r) { return String(r[0]) === String(b.batch); });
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
      kq.getRange(kq.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    }
    hang.forEach(function (r) { t.sh.getRange(r, c + 1).setValue(true); });
    SpreadsheetApp.flush();
    return { ok: true, done: b.codes };
  } finally { khoa.releaseLock(); }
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
