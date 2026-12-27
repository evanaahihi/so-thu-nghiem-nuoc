/* Lịch, giờ làm việc, báo cáo công việc, task & note.
   Ghi trên máy trước, rồi đồng bộ với hai sheet CHẤM CÔNG và TASK NOTE qua Apps Script. */
(function (g) {
  const TEN = { lich: "Lịch theo tháng", gio: "Giờ làm việc", "bao-cao": "Báo cáo công việc", viec: "Task & note" };
  const p2 = n => String(n).padStart(2, "0"), vn = d => d ? d.split("-").reverse().join("/") : "", so1 = x => String(Math.round(x * 100) / 100).replace(".", ",");
  let c = null, goc = null, tt = "", dang = null, lichNam = 0, lichThang = 0, lichNgay = "", bcKieu = "tuan", bcMoc = "", bcNguoi = "", locViec = "mo", denNgay = "";
  const e = s => c.e(s);

  /* ---------- Kho ---------- */
  const doc = () => { try { return JSON.parse(localStorage.getItem("lab.so")) || {}; } catch (_) { return {}; } };
  const ghiKho = d => { try { localStorage.setItem("lab.so", JSON.stringify(d)); return true; } catch (_) { return false; } };
  const ds = loai => Object.values(doc()).filter(x => x.loai === loai && !x.xoa);
  function luu(x) { const d = doc(); d[x.id] = Object.assign({}, d[x.id], x, { cho: Date.now() + Math.random() }); if (!ghiKho(d)) tt = "Chưa lưu được vì bộ nhớ trình duyệt đã đầy hoặc bị chặn."; veDs(); c.doiMuc(); dongBo(); }
  const taoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  /* Mục đang chờ gửi được giữ nguyên; mọi mục khác lấy theo Sheet. */
  function dongBo() {
    if (dang) { dang = 2; return; }
    if (c.laThu()) { tt = "Đang dùng dữ liệu thử, chỉ lưu trên máy này."; veTT(); return; }
    dang = 1; tt = "Đang đồng bộ với Google Sheet…"; veTT();
    const gui = Object.values(doc()).filter(x => x.cho);
    c.goi("so", { items: gui.map(({ cho, ...x }) => x) }).then(r => {
      const cu = doc(), moi = {}, guiCho = Object.fromEntries(gui.map(x => [x.id, x.cho]));
      r.items.forEach(x => { moi[x.id] = x; });
      Object.values(cu).forEach(x => { if (x.cho && x.cho !== guiCho[x.id]) moi[x.id] = x; });
      ghiKho(moi); tt = "Đã đồng bộ với Google Sheet."; if (JSON.stringify(cu) !== JSON.stringify(moi)) { veDs(); c.doiMuc(); }
    }).catch(x => {
      const n = Object.values(doc()).filter(y => y.cho).length, cuoi = n ? ` ${n} mục đang chỉ lưu trên máy này và sẽ tự gửi khi nối được.` : "";
      tt = (x.message === "Yêu cầu không hợp lệ" ? "Apps Script chưa có phần lưu giờ làm và task. Hãy cập nhật Code.gs." : x.message === "SAI_MA" ? "Chưa nối Google Sheet: mã truy cập chưa đúng hoặc chưa nhập." : "Chưa nối được Google Sheet (" + x.message + ").") + cuoi;
    }).finally(() => { const lai = dang === 2; dang = null; veTT(); if (lai) dongBo(); });
  }
  function veTT() { const x = goc && goc.querySelector("#ttso"); if (x) x.textContent = tt; }

  /* ---------- Tính ---------- */
  const phut = t => { const m = /^(\d\d):(\d\d)$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
  const soGio = x => { const a = phut(x.bd), b = phut(x.kt); return a === null || b === null ? null : ((b - a + 1440) % 1440 - (+x.nghi || 0)) / 60; };
  const tong = l => l.reduce((a, x) => a + (soGio(x) || 0), 0);
  const iso = d => d.toISOString().slice(0, 10), ngayDate = s => new Date(s + "T00:00:00Z"), cong = (s, n) => { const d = ngayDate(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const gioNay = () => { const d = new Date(); return p2(d.getHours()) + ":" + p2(d.getMinutes()); };
  const ten = () => { try { return localStorage.getItem("lab.ten") || (JSON.parse(localStorage.getItem("lab.nguoi")) || {}).th || ""; } catch (_) { return ""; } };
  const nguoiDs = () => [...new Set(ds("gio").concat(ds("viec")).map(x => x.nguoi).filter(Boolean))].sort();
  const goiY = () => `<datalist id="dsnguoi">${nguoiDs().map(n => `<option value="${e(n)}">`).join("")}</datalist>`;
  const o = (nhan, k, v, them) => `<label class="o">${nhan}<input name="${k}" value="${e(v)}" ${them || ""}></label>`;

  /* ---------- Giờ làm việc ---------- */
  const formGio = x => `<form data-f="gio" ${x.id ? `data-id="${e(x.id)}"` : ""}><div class="hang">${o("Ngày", "ngay", x.ngay, 'type="date" required')}${o("Người làm", "nguoi", x.nguoi, 'required list="dsnguoi" autocomplete="off"')}${o("Bắt đầu", "bd", x.bd, 'type="time" required')}${o("Kết thúc", "kt", x.kt, 'type="time"')}${o("Nghỉ giữa giờ (phút)", "nghi", x.nghi, 'type="number" min="0" max="600" inputmode="numeric"')}</div>
    <label class="o dai">Nội dung công việc<textarea name="nd" rows="2" maxlength="1800">${e(x.nd)}</textarea></label><div class="loiform" role="alert"></div><div class="hang nutform">${x.id ? '<button type="button" class="nut" data-viec="dong">Đóng</button>' : ""}<button class="nut chinh">${x.id ? "Lưu thay đổi" : "Lưu giờ làm"}</button></div></form>`;
  const dangLam = () => ds("gio").find(x => !x.kt && x.nguoi === ten() && x.ngay >= cong(c.homNay, -1));
  function trangGio() {
    return `<section class="khoi"><div id="nhanh"></div></section><section class="khoi"><h2>Ghi giờ làm</h2>${formGio({ ngay: denNgay || c.homNay, nguoi: ten(), bd: "", kt: "", nghi: "", nd: "" })}</section><section class="khoi"><h2>Giờ làm đã ghi</h2><div id="dsso"></div></section>`;
  }
  function nhanh() {
    const x = dangLam();
    return x ? `<div class="nhanh"><p><b>${e(x.nguoi)}</b> bắt đầu lúc <b>${x.bd}</b>${x.ngay === c.homNay ? "" : " ngày " + vn(x.ngay)}, chưa kết thúc.</p><button class="nut chinh" data-so="ketthuc" data-id="${e(x.id)}">Kết thúc ngày làm việc</button></div>`
      : `<div class="nhanh"><p>${ten() ? `Người làm: <b>${e(ten())}</b>. Bấm để ghi giờ bắt đầu là lúc này.` : "Điền tên người làm ở phần Ghi giờ làm, rồi bấm để ghi giờ bắt đầu."}</p><button class="nut chinh" data-so="batdau">Bắt đầu ngày làm việc</button></div>`;
  }
  const bangGio = (l, sua) => `<div class="cuon"><table class="bggio"><thead><tr><th>Ngày</th><th>Người làm</th><th>Bắt đầu</th><th>Kết thúc</th><th>Nghỉ</th><th>Số giờ</th><th>Nội dung công việc</th>${sua ? "<th></th>" : ""}</tr></thead><tbody>${l.map(x => `<tr><td>${vn(x.ngay)}</td><td>${e(x.nguoi)}</td><td>${e(x.bd)}</td><td>${x.kt ? e(x.kt) + (phut(x.kt) < phut(x.bd) ? " hôm sau" : "") : '<span class="tag cho">Đang làm</span>'}</td><td>${+x.nghi ? x.nghi + " phút" : ""}</td><td><b>${soGio(x) === null ? "" : so1(soGio(x))}</b></td><td class="nd">${e(x.nd)}</td>${sua ? `<td><button class="lk" data-so="sua" data-id="${e(x.id)}">Sửa</button> <button class="lk" data-so="xoa" data-id="${e(x.id)}">Xoá</button></td>` : ""}</tr>`).join("")}</tbody></table></div>`;
  const xepGio = (a, b) => (b.ngay + b.bd).localeCompare(a.ngay + a.bd);

  /* ---------- Task & note ---------- */
  const formViec = x => `<form data-f="viec" ${x.id ? `data-id="${e(x.id)}"` : ""}><div class="hang"><label class="o">Loại<select name="kieu"><option value="task" ${x.kieu === "note" ? "" : "selected"}>Task</option><option value="note" ${x.kieu === "note" ? "selected" : ""}>Note</option></select></label>${o("Hạn hoặc ngày", "han", x.han, 'type="date"')}${o("Người", "nguoi", x.nguoi, 'list="dsnguoi" autocomplete="off"')}</div>
    <label class="o dai">Nội dung<textarea name="nd" rows="2" maxlength="1800" required>${e(x.nd)}</textarea></label><div class="loiform" role="alert"></div><div class="hang nutform">${x.id ? '<button type="button" class="nut" data-viec="dong">Đóng</button>' : ""}<button class="nut chinh">${x.id ? "Lưu thay đổi" : "Thêm"}</button></div></form>`;
  const xepHan = (a, b) => (a.han || "9999").localeCompare(b.han || "9999") || String(a.tao).localeCompare(String(b.tao));
  const dongTask = x => `<li class="${x.xong ? "roi" : ""}"><label><input type="checkbox" data-tich="${e(x.id)}" ${x.xong ? "checked" : ""}><span class="nd">${e(x.nd)}</span></label><div class="phu2">${[x.han && (!x.xong && x.han < c.homNay ? `<span class="tag kdat">Quá hạn ${vn(x.han)}</span>` : `<span>Hạn ${vn(x.han)}</span>`), x.nguoi && `<span>${e(x.nguoi)}</span>`, x.xong && `<span>Xong ${vn(x.xong)}</span>`].filter(Boolean).join("")}<button class="lk" data-so="sua" data-id="${e(x.id)}">Sửa</button><button class="lk" data-so="xoa" data-id="${e(x.id)}">Xoá</button></div></li>`;
  const dongNote = x => `<li><p class="nd">${e(x.nd)}</p><div class="phu2">${[vn(x.han || x.tao), e(x.nguoi)].filter(Boolean).map(t => `<span>${t}</span>`).join("")}<button class="lk" data-so="sua" data-id="${e(x.id)}">Sửa</button><button class="lk" data-so="xoa" data-id="${e(x.id)}">Xoá</button></div></li>`;
  const trangViec = () => `<section class="khoi"><h2>Thêm task hoặc note</h2>${formViec({ kieu: "task", han: denNgay, nguoi: ten(), nd: "" })}</section><div id="dsso"></div>`;
  function dsViec() {
    const v = ds("viec"), t = v.filter(x => x.kieu !== "note"), mo = t.filter(x => !x.xong).sort(xepHan), roi = t.filter(x => x.xong).sort((a, b) => b.xong.localeCompare(a.xong)), n = v.filter(x => x.kieu === "note").sort((a, b) => (b.han || b.tao).localeCompare(a.han || a.tao)), l = locViec === "mo" ? mo : roi;
    return `<div class="haicot"><section class="khoi"><h2>Task</h2><div class="xem" role="group" aria-label="Lọc task"><button data-so="loc" data-k="mo" aria-pressed="${locViec === "mo"}">Chưa xong (${mo.length})</button><button data-so="loc" data-k="roi" aria-pressed="${locViec === "roi"}">Đã xong (${roi.length})</button></div>${l.length ? `<ul class="task">${l.map(dongTask).join("")}</ul>` : `<p>${locViec === "mo" ? "Không còn task nào đang chờ." : "Chưa có task nào hoàn thành."}</p>`}</section>
      <section class="khoi"><h2>Note</h2>${n.length ? `<ul class="task">${n.map(dongNote).join("")}</ul>` : "<p>Chưa có note nào.</p>"}</section></div>`;
  }

  /* ---------- Lịch ---------- */
  const mauNgay = n => c.duLieu && c.duLieu.bang ? c.duLieu.bang.mau.filter(m => m.ngay === n) : [];
  function trangLich() {
    if (!lichNam) { lichNam = +c.homNay.slice(0, 4); lichThang = +c.homNay.slice(5, 7); lichNgay = lichNgay || c.homNay; }
    const k = lichNam + "-" + p2(lichThang), so = new Date(Date.UTC(lichNam, lichThang, 0)).getUTCDate(), lech = (new Date(Date.UTC(lichNam, lichThang - 1, 1)).getUTCDay() + 6) % 7;
    const gio = ds("gio"), viec = ds("viec"); let oo = "";
    for (let i = 0; i < lech; i++) oo += "<span></span>";
    for (let i = 1; i <= so; i++) {
      const n = k + "-" + p2(i), m = mauNgay(n).length, h = tong(gio.filter(x => x.ngay === n)), v = viec.filter(x => x.han === n && !x.xong).length, chu = [m && `${m} mẫu`, h && `${so1(h)}h`, v && `${v} việc`].filter(Boolean);
      oo += `<button data-so="ngay" data-n="${n}" class="${n === c.homNay ? "nay" : ""}" aria-pressed="${n === lichNgay}" aria-label="${vn(n)}${chu.length ? ": " + chu.join(", ") : ""}"><b>${i}</b>${chu.map(t => `<span>${t}</span>`).join("")}</button>`;
    }
    return `<section class="khoi"><div class="hang loc"><h2>Tháng ${lichThang}/${lichNam}</h2><div class="chonky"><button class="nut" data-so="nam" data-k="-1" aria-label="Năm trước">‹</button><b class="nam">${lichNam}</b><button class="nut" data-so="nam" data-k="1" aria-label="Năm sau">›</button><button class="nut" data-so="homnay">Hôm nay</button></div></div>
      <div class="thang12" role="group" aria-label="Chọn tháng">${Array.from({ length: 12 }, (_, i) => `<button data-so="thang" data-k="${i + 1}" aria-pressed="${i + 1 === lichThang}">Th ${i + 1}</button>`).join("")}</div>
      <div class="lich"><i>T2</i><i>T3</i><i>T4</i><i>T5</i><i>T6</i><i>T7</i><i>CN</i>${oo}</div></section>${chiTietNgay()}`;
  }
  function chiTietNgay() {
    const n = lichNgay; if (!n) return "";
    const m = mauNgay(n), h = ds("gio").filter(x => x.ngay === n).sort((a, b) => a.bd.localeCompare(b.bd)), v = ds("viec").filter(x => x.han === n || x.xong === n || (x.kieu === "note" && !x.han && x.tao === n));
    return `<section class="khoi" id="ctngay"><div class="hang loc"><h2>Ngày ${vn(n)}</h2><div class="hang"><a class="nut" data-so="den" href="#gio">Ghi giờ làm</a><a class="nut" data-so="den" href="#viec">Thêm task hoặc note</a></div></div>
      <h3>Mẫu nhận (${m.length})</h3>${m.length ? `<p class="mamau">${m.map(x => `<button class="lk" data-chitiet="${e(x.code)}">${e(x.code)}</button>`).join("")}</p>` : `<p>${c.duLieu && c.duLieu.bang ? "Không có mẫu nào." : "Chưa tải được danh sách mẫu."}</p>`}
      <h3>Giờ làm (${so1(tong(h))} giờ)</h3>${h.length ? bangGio(h) : "<p>Chưa ghi giờ làm.</p>"}
      <h3>Task và note (${v.length})</h3>${v.length ? `<ul class="task">${v.map(x => x.kieu === "note" ? dongNote(x) : dongTask(x)).join("")}</ul>` : "<p>Không có.</p>"}</section>`;
  }

  /* ---------- Báo cáo ---------- */
  function khoang() {
    const [y, m] = bcMoc.split("-").map(Number);
    if (bcKieu === "ngay") return [bcMoc, bcMoc];
    if (bcKieu === "tuan") { const t = cong(bcMoc, -((ngayDate(bcMoc).getUTCDay() + 6) % 7)); return [t, cong(t, 6)]; }
    return bcKieu === "thang" ? [`${y}-${p2(m)}-01`, iso(new Date(Date.UTC(y, m, 0)))] : [`${y}-01-01`, `${y}-12-31`];
  }
  function doiBc(n) { const [y, m] = bcMoc.split("-").map(Number); bcMoc = bcKieu === "ngay" ? cong(bcMoc, n) : bcKieu === "tuan" ? cong(bcMoc, 7 * n) : bcKieu === "thang" ? iso(new Date(Date.UTC(y, m - 1 + n, 1))) : `${y + n}-01-01`; }
  function trangBc() {
    bcMoc = bcMoc || c.homNay;
    const [a, b] = khoang(), trong = d => d && d >= a && d <= b, nguoi = nguoiDs(); if (bcNguoi && !nguoi.includes(bcNguoi)) bcNguoi = "";
    const dung = x => !bcNguoi || x === bcNguoi, h = ds("gio").filter(x => trong(x.ngay) && dung(x.nguoi)).sort((x, y) => xepGio(y, x)), t = ds("viec").filter(x => x.kieu !== "note" && trong(x.xong) && dung(x.nguoi)).sort((x, y) => x.xong.localeCompare(y.xong));
    const kq = c.duLieu && c.duLieu.bang ? c.duLieu.bang.kq.filter(x => trong(x.ngay) && dung(x.th)) : null, theo = kq ? Object.values(c.CT).map(x => [x, kq.filter(y => y.cot === x.cot)]).filter(x => x[1].length) : [];
    const ai = [...new Set(h.map(x => x.nguoi))], ky = a === b ? "ngày " + vn(a) : bcKieu === "nam" ? "năm " + a.slice(0, 4) : bcKieu === "thang" ? "tháng " + a.slice(5, 7) + "/" + a.slice(0, 4) : `tuần ${vn(a)} đến ${vn(b)}`;
    return `<section class="khoi baocao"><div class="hang loc kin"><div class="xem" role="group" aria-label="Báo cáo theo">${[["ngay", "Ngày"], ["tuan", "Tuần"], ["thang", "Tháng"], ["nam", "Năm"]].map(([k, n]) => `<button data-so="bckieu" data-k="${k}" aria-pressed="${bcKieu === k}">${n}</button>`).join("")}</div>
      <div class="chonky"><button class="nut" data-so="bcdoi" data-k="-1" aria-label="Kỳ trước">‹</button><input type="date" data-bcmoc value="${bcMoc}" aria-label="Ngày trong kỳ báo cáo"><button class="nut" data-so="bcdoi" data-k="1" aria-label="Kỳ sau">›</button></div>
      <label class="o">Người làm<select data-bcnguoi><option value="">Tất cả</option>${nguoi.map(n => `<option ${n === bcNguoi ? "selected" : ""}>${e(n)}</option>`).join("")}</select></label><button class="nut" data-so="in">In hoặc lưu PDF</button></div>
      <h2>Báo cáo ${ky}${bcNguoi ? ", " + e(bcNguoi) : ""}</h2>
      <div class="solon"><div><strong>${so1(tong(h))}</strong><span>giờ làm việc</span></div><div><strong>${new Set(h.map(x => x.ngay)).size}</strong><span>ngày có làm việc</span></div><div><strong>${kq ? kq.length : "–"}</strong><span>phép thử đã làm</span></div><div><strong>${t.length}</strong><span>task đã xong</span></div></div>
      <h3>Công việc theo thời gian</h3>${h.length ? bangGio(h) : "<p>Chưa ghi giờ làm trong kỳ này.</p>"}
      ${ai.length > 1 ? `<h3>Giờ làm theo người</h3><div class="cuon"><table class="hep"><thead><tr><th>Người làm</th><th>Số ngày</th><th>Số giờ</th></tr></thead><tbody>${ai.map(n => { const l = h.filter(x => x.nguoi === n); return `<tr><td>${e(n)}</td><td>${new Set(l.map(x => x.ngay)).size}</td><td><b>${so1(tong(l))}</b></td></tr>`; }).join("")}</tbody></table></div>` : ""}
      ${theo.length ? `<h3>Phép thử đã làm, theo ngày thử nghiệm</h3><div class="cuon"><table class="hep"><thead><tr><th>Chỉ tiêu</th><th>Số mẫu</th><th>Mã mẫu</th></tr></thead><tbody>${theo.map(([x, l]) => `<tr><td>${x.ten}</td><td><b>${l.length}</b></td><td class="nd">${l.map(y => e(y.code)).join(", ")}</td></tr>`).join("")}</tbody></table></div>` : ""}
      ${t.length ? `<h3>Task đã xong</h3><ul class="gon">${t.map(x => `<li>${vn(x.xong)}: ${e(x.nd)}${x.nguoi ? ` (${e(x.nguoi)})` : ""}</li>`).join("")}</ul>` : ""}</section>`;
  }

  /* ---------- Vẽ ---------- */
  function veDs() {
    if (!goc || !goc.isConnected || !TEN[c.muc()]) return;
    const m = c.muc(), x = goc.querySelector("#dsso");
    if (m === "lich" || m === "bao-cao") { goc.querySelector("#nd").innerHTML = m === "lich" ? trangLich() : trangBc(); return; }
    if (!x) return;
    if (m === "gio") { goc.querySelector("#nhanh").innerHTML = nhanh(); const l = ds("gio").sort(xepGio); x.innerHTML = l.length ? bangGio(l.slice(0, 60), 1) + (l.length > 60 ? '<p class="phu">Đang hiện 60 lần ghi gần nhất. Xem kỳ cũ hơn ở Báo cáo công việc.</p>' : "") : "<p>Chưa ghi lần nào.</p>"; }
    else x.innerHTML = dsViec();
  }
  function ve(el, ctx) {
    goc = el; c = ctx; const m = c.muc(); document.title = TEN[m];
    goc.innerHTML = `<div class="tieude"><div><h1>${TEN[m]}</h1><p id="ttso" role="status">${e(tt)}</p></div></div>${goiY()}<div id="nd"></div>`;
    if (m === "gio" || m === "viec") goc.querySelector("#nd").innerHTML = m === "gio" ? trangGio() : trangViec();
    if (m === "gio" || m === "viec") denNgay = "";
    veDs();
  }

  /* ---------- Sự kiện ---------- */
  const tim = id => doc()[id];
  const nhoTen = n => { try { if (n) localStorage.setItem("lab.ten", n); } catch (_) { } };
  document.addEventListener("submit", ev => {
    const f = ev.target; if (!f.dataset.f) return; ev.preventDefault();
    const x = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()])), loi = t => { f.querySelector(".loiform").innerHTML = `<div class="bao loi">${t}</div>`; };
    if (f.dataset.f === "gio") {
      if (!x.nguoi) return loi("Điền tên người làm."); if (x.kt && x.kt === x.bd) return loi("Giờ kết thúc trùng giờ bắt đầu."); if (x.kt && soGio(x) <= 0) return loi("Thời gian nghỉ dài hơn thời gian làm.");
      x.soGio = x.kt ? Math.round(soGio(x) * 100) / 100 : "";
    } else if (!x.nd) return loi("Điền nội dung.");
    const id = f.dataset.id; f.querySelector(".loiform").innerHTML = "";
    if (id) document.querySelector("#hop").close(); else { if (f.dataset.f === "gio") ["bd", "kt", "nghi", "nd"].forEach(k => { f.elements[k].value = ""; }); else f.elements.nd.value = ""; nhoTen(x.nguoi); if (f.dataset.f === "viec") x.tao = c.homNay; }
    luu(Object.assign(x, { id: id || taoId(), loai: f.dataset.f }, id || f.dataset.f === "gio" ? {} : { xong: "" }));
  });
  document.addEventListener("click", ev => {
    const b = ev.target.closest("[data-so]"); if (!b) return; const k = b.dataset.k, x = b.dataset.id && tim(b.dataset.id);
    const giu = () => { const s = `[data-so="${b.dataset.so}"]` + (k ? `[data-k="${k}"]` : "") + (b.dataset.n ? `[data-n="${b.dataset.n}"]` : ""), t = goc.querySelector(s); if (t) t.focus({ preventScroll: true }); };
    ({
      den: () => { denNgay = lichNgay; },
      batdau: () => { const n = goc.querySelector('[name="nguoi"]').value.trim(); if (!n) { goc.querySelector('[name="nguoi"]').focus(); return; } nhoTen(n); if (dangLam()) return veDs(); luu({ id: taoId(), loai: "gio", ngay: c.homNay, nguoi: n, bd: gioNay(), kt: "", nghi: "", nd: goc.querySelector('[name="nd"]').value.trim(), soGio: "" }); },
      ketthuc: () => { if (!x) return veDs(); c.hop(`<h2>Kết thúc ngày làm việc</h2>${formGio(Object.assign({}, x, { kt: gioNay() }))}`); },
      sua: () => x && c.hop(`<h2>${x.loai === "gio" ? "Sửa giờ làm" : "Sửa " + (x.kieu === "note" ? "note" : "task")}</h2>${x.loai === "gio" ? formGio(x) : formViec(x)}`),
      xoa: () => x && c.hop(`<h2>Xoá mục này?</h2><p class="nd">${x.loai === "gio" ? `${e(x.nguoi)}, ${vn(x.ngay)}, ${e(x.bd)}${x.kt ? " đến " + e(x.kt) : ""}` : e(x.nd)}</p><p>Mục này cũng bị xoá khỏi Google Sheet.</p><div class="hang"><button class="nut" data-viec="dong">Giữ lại</button><button class="nut chinh" data-so="xoathat" data-id="${e(x.id)}">Xoá</button></div>`),
      xoathat: () => { document.querySelector("#hop").close(); if (x) luu(Object.assign({}, x, { xoa: 1 })); },
      loc: () => { locViec = k; veDs(); giu(); },
      nam: () => { lichNam += +k; lichNgay = ""; veDs(); giu(); }, thang: () => { lichThang = +k; lichNgay = ""; veDs(); c.hien(goc.querySelector(".lich")); giu(); },
      homnay: () => { lichNam = 0; lichNgay = c.homNay; veDs(); giu(); }, ngay: () => { lichNgay = b.dataset.n; veDs(); c.hien(goc.querySelector("#ctngay")); giu(); },
      bckieu: () => { bcKieu = k; veDs(); giu(); }, bcdoi: () => { doiBc(+k); veDs(); giu(); }, in: () => print()
    })[b.dataset.so]();
  });
  document.addEventListener("change", ev => {
    const t = ev.target;
    if (t.dataset.tich) { const x = tim(t.dataset.tich); if (x) luu(Object.assign({}, x, { xong: t.checked ? c.homNay : "" })); }
    else if (t.dataset.bcmoc !== undefined) { if (t.value) bcMoc = t.value; veDs(); } else if (t.dataset.bcnguoi !== undefined) { bcNguoi = t.value; veDs(); }
  });
  g.SO = { co: m => !!TEN[m], ve, dongBo(ctx) { c = c || ctx; Object.assign(c, ctx); dongBo(); } };
})(window);
