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
    if (b.action === 'so') return tra_(so_(b.items || []));
    if (b.action === 'luu') return tra_(daLuu_(b));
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
      kq.getRange(kq.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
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
        if (!r) r = hang['_' + x.id] = sh.getLastRow() + 1;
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
        var r = cu ? cu.r : sh.getLastRow() + 1;
        sh.getRange(r, 1, 1, n + LUU.o).setValues([[x.id, ct, x.xong ? 'Đã hoàn thành' : 'Bản nháp', x.ten, x.luc, x.th, x.sua].map(chu_).concat(o)]);
        hang['_' + x.id] = { r: r, sua: x.sua };
      });
      xoa.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
      SpreadsheetApp.flush();
    } finally { khoa.releaseLock(); }
  }
  return { ok: true, khac: khac, ds: doc().filter(function (h) { return h[0] && h[1] === ct; }).map(tom) };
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
