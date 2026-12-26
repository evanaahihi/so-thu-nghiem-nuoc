/**
 * Tự tạo ô checkbox theo cột CT TỔNG HỢP.
 * Đặt cùng dự án với Code.gs (dùng chung SHEET_ID, TEN_SHEET). Chạy caiTuTaoO một lần.
 */
var TEN_KHAC = { SO4: 'SO42', CLORUA: 'CL', CLODU: 'CL2', SUNFUA: 'S2', SULFUA: 'S2', SUNFAT: 'SO42', FLORUA: 'F', CHATHOATDONGBEMAT: 'CHDBM' };

/** Chạy một lần để bật. Chạy lại không tạo trùng. */
function caiTuTaoO() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'khiSuaCT') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('khiSuaCT').forSpreadsheet(file_()).onEdit().create();
  var sh = sheet_(), n = sh.getLastRow() - 1;
  var kq = n > 0 ? taoO_(sh, 2, n, false) : { them: 0, la: [] };
  Logger.log('Đã bật. Số ô vừa thêm cho các dòng có sẵn: ' + kq.them);
  if (kq.la.length) Logger.log('Không nhận ra: ' + kq.la.join('; '));
}

/** Google tự gọi mỗi khi có người sửa Sheet. Không bấm Chạy hàm này. */
function khiSuaCT(e) {
  var sh = e.range.getSheet();
  if (sh.getSheetId() !== sheet_().getSheetId()) return;
  var c = cotCT_(sh).ct + 1;
  if (c < e.range.getColumn() || c > e.range.getLastColumn()) return;
  var dau = Math.max(2, e.range.getRow()), cuoi = Math.min(sh.getLastRow(), e.range.getLastRow());
  // Xoá nội dung ở dòng cuối làm getLastRow lùi lại, nhưng ô checkbox vẫn được tính là có dữ liệu
  if (cuoi < dau) return;
  var khoa = LockService.getScriptLock();
  khoa.waitLock(20000);
  try {
    var kq = taoO_(sh, dau, cuoi - dau + 1, true);
    if (kq.la.length) e.source.toast('Không có cột cho: ' + kq.la.join('; '), 'Kiểm tra tên chỉ tiêu', 10);
  } finally { khoa.releaseLock(); }
}

/** Cl⁻, CL-, cl - đều thành CL; Độ cứng thành DOCUNG. */
function gon_(s) {
  var k = String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'D').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return TEN_KHAC.hasOwnProperty(k) ? TEN_KHAC[k] : k;
}

function cotCT_(sh) {
  var dau = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(gon_), ct = -1, cot = {};
  dau.forEach(function (k, i) { if (/^C?T?TONGHOP$/.test(k)) ct = i; });
  if (ct < 0) throw new Error('Không thấy cột CT TỔNG HỢP ở hàng 1');
  dau.forEach(function (k, i) { if (i > ct && k) cot[k] = i; });
  return { ct: ct, cot: cot };
}

function taoO_(sh, dong, soDong, duocXoa) {
  var t = cotCT_(sh), v = sh.getRange(dong, 1, soDong, sh.getLastColumn()).getValues(), them = 0, la = [];
  v.forEach(function (h, i) {
    var can = {}, sai = false;
    String(h[t.ct]).split(/[,;+\/\n]+/).forEach(function (x) {
      var k = gon_(x);
      if (!k) return;
      if (t.cot.hasOwnProperty(k)) can[k] = true;
      else { sai = true; if (la.indexOf(x.trim()) < 0) la.push(x.trim()); }
    });
    Object.keys(t.cot).forEach(function (k) {
      var gt = h[t.cot[k]], o = sh.getRange(dong + i, t.cot[k] + 1);
      if (can[k] && gt === '') { o.insertCheckboxes(); them++; }
      // Bỏ chỉ tiêu: chỉ gỡ ô chưa tích. Ô đã tích là đã có kết quả nên giữ lại.
      else if (!can[k] && gt === false && duocXoa && !sai) o.removeCheckboxes();
    });
  });
  return { them: them, la: la };
}
