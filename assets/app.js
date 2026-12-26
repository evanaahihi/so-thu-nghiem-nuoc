(function () {
  const CT = window.CHITIEU, T = window.TINH, $ = s => document.querySelector(s);
  const ct = CT[document.body.dataset.ct] || null;
  const e = s => String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const so1 = x => typeof x === "number" ? String(x).replace(".", ",") : x;
  const kho = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { } }, del(k) { try { localStorage.removeItem(k); } catch (_) { } } };
  const caiDat = () => { const c = kho.get("lab.caidat") || {}; return { url: window.API_URL || c.url || "", pin: c.pin || "" }; };
  const laThu = () => !caiDat().url;
  let duLieu = null, st = null, loiTai = "", dangGui = false;

  /* ---------- Kết nối Google Sheet ---------- */
  const MAU_THU = [["THU-NT1", ["s2", "cl", "chdbm", "coliform"]], ["THU-NT2", ["cl", "cl2", "coliform"]], ["THU-NN1", ["cl", "docung", "so4", "f"]], ["THU-NN2", ["docung", "so4", "f", "phenol"]], ["THU-NM1", ["so4", "f", "chdbm", "coliform"]], ["THU-NT3", ["s2", "cl2", "phenol"]]];
  async function goi(action, body) {
    if (laThu()) {
      const xong = kho.get("lab.thu") || {};
      if (action === "complete") { body.codes.forEach(m => { xong[body.ct + "|" + m] = 1; }); kho.set("lab.thu", xong); return { ok: true, done: body.codes }; }
      return { ok: true, links: {}, samples: MAU_THU.map(([code, c]) => ({ code, name: "", cts: c.filter(x => !xong[x + "|" + code]).map(x => CT[x].cot) })) };
    }
    const c = caiDat();
    const r = await fetch(c.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action, pin: c.pin }, body)) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || "Máy chủ báo lỗi");
    return j;
  }
  const cho = id => duLieu ? duLieu.samples.filter(s => s.cts.includes(CT[id].cot)) : [];
  async function tai() {
    loiTai = "";
    if (!laThu() && !caiDat().pin) { duLieu = null; loiTai = "Máy này chưa có mã truy cập. Bấm Kết nối để nhập mã."; return; }
    try { duLieu = await goi("list", {}); }
    catch (x) { duLieu = null; loiTai = x.message === "SAI_MA" ? "Mã truy cập chưa đúng. Mở Kết nối để nhập lại." : "Không đọc được Google Sheet. Kiểm tra mạng và phần Kết nối. (" + x.message + ")"; }
  }

  /* ---------- Khung trang ---------- */
  function khung() {
    document.body.insertAdjacentHTML("afterbegin", `<header class="dau"><div><a href="index.html">Sổ thử nghiệm nước</a><button class="nut" data-viec="ketnoi">Kết nối</button></div></header>
      <nav class="tabs" aria-label="Chỉ tiêu"><div id="tabs"></div></nav><main id="chinh"><p>Đang tải danh sách mẫu…</p></main><div id="chan"></div><div id="in"></div><dialog id="hop"></dialog>`);
  }
  function tabs() {
    $("#tabs").innerHTML = Object.values(CT).map(c => `<a class="${c.loai}" href="${c.page}" ${ct === c ? 'aria-current="page"' : ""}>${c.ten}${duLieu ? `<span class="so">${cho(c.id).length}</span>` : ""}</a>`).join("");
    const a = $("#tabs [aria-current]"); if (a) $("#tabs").scrollLeft = a.offsetLeft - 40;
  }
  const thongBao = () => (laThu() ? `<div class="bao"><b>Đang dùng dữ liệu thử.</b> Web chưa nối Google Sheet, mẫu THU-… là mẫu giả và kết quả chỉ lưu trên máy này.</div>` : "") + (loiTai ? `<div class="bao loi" role="alert">${e(loiTai)} <button class="nut" data-viec="tailai">Tải lại</button></div>` : "");

  function trangChu() {
    const nhom = l => `<h2 class="nhom ${l}">${LOAI[l]}</h2><div class="luoi">${Object.values(CT).filter(c => c.loai === l).map(c => { const n = cho(c.id).length; return `<a class="the ${l} ${duLieu && !n ? "het" : ""}" href="${c.page}"><b>${c.ten}</b><span>${duLieu ? (n ? "mẫu chưa phân tích" : "đã xong hết") : c.tenDay}</span><strong>${duLieu ? n : "–"}</strong></a>`; }).join("")}</div>`;
    $("#chinh").innerHTML = thongBao() + `<div class="tieude"><div><h1>Mẫu chờ phân tích</h1><p>Mẫu đã tích hoàn thành trong Google Sheet không hiện ở đây.</p></div><button class="nut" data-viec="tailai">Tải lại danh sách</button></div>` + ["chuando", "uv", "mpn"].map(nhom).join("");
  }

  /* ---------- Trạng thái một mẻ ---------- */
  const KHOA = ct ? "lab.nhap." + ct.id : "";
  const macDinh = () => Object.fromEntries((ct.fields || []).map(f => [f.k, f.def]).concat(ct.loai === "uv" ? [["doc", ""]] : []));
  const homNay = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  function moiMe() {
    const cu = kho.get("lab.nguoi") || {}, dc = kho.get("lab.dc." + ct.id);
    return { me: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), info: { cb: cu.cb || "", th: cu.th || "", ngay: homNay(), nhan: "" }, bo: {}, rows: {}, params: Object.fromEntries((ct.params || []).map(p => [p.k, p.def])),
      blanks: ct.loai === "mpn" ? [] : [macDinh()], ccsRow: macDinh(), lap: macDinh(), sp: macDinh(), ccs: ct.ccs, spike: ct.spike, spBasis: "c", qcOf: "", mode: "c", dc: dc || ct.duongChuan || {}, u: { lb1: "", lb2: "", bg1: "", bg2: "", lbT: "", bgT: "" }, s2: { i1: "", i2: "", i3: "", s1: "", s2: "", s3: "", s4: "" } };
  }
  function dongBo() {
    cho(ct.id).forEach(m => { if (!st.rows[m.code]) st.rows[m.code] = ct.loai === "mpn" ? { nen: T.nenTuMa(m.code), lb: Array(6).fill(""), bg: Array(6).fill(""), dau: "", ghi: "" } : Object.assign(macDinh(), { nen: T.nenTuMa(m.code), ghi: "" }); });
    if (!chon().includes(st.qcOf)) st.qcOf = chon()[0] || "";
  }
  const chon = () => cho(ct.id).map(m => m.code).filter(m => !st.bo[m]);
  const luu = () => { if (ct) { kho.set(KHOA, st); kho.set("lab.nguoi", { cb: st.info.cb, th: st.info.th }); if (ct.loai === "uv") kho.set("lab.dc." + ct.id, st.dc); } };
  const o = (nhan, duong, gt, them) => `<label class="o">${nhan}<input data-p="${e(JSON.stringify(duong))}" value="${e(so1(gt))}" ${them || 'inputmode="decimal"'}></label>`;
  const oChon = (duong, gt, ds, aria) => `<select data-p="${e(JSON.stringify(duong))}" data-ve="1" aria-label="${e(aria)}">${ds.map(([v, n]) => `<option value="${e(v)}" ${String(v) === String(gt) ? "selected" : ""}>${e(n)}</option>`).join("")}</select>`;

  function trangChiTieu() {
    const ds = cho(ct.id), sel = chon(), links = duLieu && duLieu.links && duLieu.links[ct.cot] || [];
    $("#chinh").className = ct.loai;
    $("#chinh").innerHTML = thongBao() + `<div class="tieude"><div><h1>${ct.tenDay}${ct.ten !== ct.tenDay ? " (" + ct.ten + ")" : ""}</h1><p><span class="kieu">${LOAI[ct.loai]}</span>, ${ct.method}${ct.buocSong ? ", bước sóng " + ct.buocSong : ""}</p></div>
      <div class="hang">${links.map(l => `<a class="nut" target="_blank" rel="noopener" href="${e(/^https:\/\//.test(l.url) ? l.url : "#")}">${e(l.name)}</a>`).join("")}<button class="nut" data-viec="tailai">Tải lại danh sách</button></div></div>
      ${ct.canhBao ? `<div class="bao">${ct.canhBao}</div>` : ""}<div id="tin" role="status"></div>
      <section class="khoi"><h2>Mẫu chưa phân tích</h2>${!duLieu ? "<p>Chưa tải được danh sách.</p>" : !ds.length ? "<p>Không còn mẫu nào chờ chỉ tiêu này.</p>" : `<div class="chips">${ds.map(m => `<label class="chip"><input type="checkbox" data-mau="${e(m.code)}" ${st.bo[m.code] ? "" : "checked"}><span>${e(m.code)} <small>${e(m.name)}</small></span></label>`).join("")}</div><p class="phu">Bỏ chọn mẫu không chạy trong mẻ này.</p>`}</section>
      ${!sel.length ? "" : khoiMe() + (ct.loai === "mpn" ? khoiMPN(sel) : khoiDo(sel))}`;
    $("#chan").innerHTML = sel.length ? `<div class="chan"><div><p id="tiendo"></p><button class="nut" data-viec="xoa">Xoá số đã nhập</button><button class="nut" data-viec="in">In BBXLM và BCTN</button><button class="nut chinh" data-viec="xong">Hoàn thành mẫu</button></div></div>` : "";
    if (sel.length) capNhat();
  }
  function khoiMe() {
    let h = `<section class="khoi"><h2>Thông tin mẻ</h2><div class="hang">${o("Người chuẩn bị mẫu", ["info", "cb"], st.info.cb, 'autocomplete="off"')}${o("Người thực hiện", ["info", "th"], st.info.th, 'autocomplete="off"')}${o("Ngày nhận mẫu", ["info", "nhan"], st.info.nhan, 'type="date"')}${o("Ngày thử nghiệm", ["info", "ngay"], st.info.ngay, 'type="date"')}</div>`;
    if (ct.loai === "mpn") {
      const u = (k, n, t) => o(n, ["u", k], st.u[k], t ? 'type="datetime-local"' : undefined);
      return h + `<div class="hang" style="margin-top:.75rem">${u("lbT", "Nhiệt độ ủ LB (37 ± 0,5 °C)")}${u("lb1", "LB bắt đầu", 1)}${u("lb2", "LB kết thúc", 1)}${u("bgT", "Nhiệt độ ủ BGBL (37 ± 0,5 °C)")}${u("bg1", "BGBL bắt đầu", 1)}${u("bg2", "BGBL kết thúc", 1)}</div></section>`;
    }
    h += `<div class="hang" style="margin-top:.75rem">${(ct.params || []).map(p => o(p.label, ["params", p.k], st.params[p.k])).join("")}${o("Nồng độ CCS (" + ct.donVi + ")", ["ccs"], st.ccs)}${o("Nồng độ spike (" + ct.donVi + ")", ["spike"], st.spike)}</div>`;
    if (ct.loai === "uv") h += `<div class="hang" style="margin-top:.75rem"><label class="o rong">Số đọc trên máy UV${oChon(["mode"], st.mode, [["c", "Nồng độ C đo (mg/L)"], ["abs", "Độ hấp thu Abs"]], "Số đọc trên máy UV")}</label>${st.mode === "abs" ? o("Hệ số a", ["dc", "a"], st.dc.a) + o("Hệ số b", ["dc", "b"], st.dc.b) : ""}</div>${st.mode === "abs" ? `<p class="phu">Abs = a × C + b. ${ct.duongChuan.nguon ? "Giá trị ban đầu lấy từ đường chuẩn " + ct.duongChuan.nguon + " trong file BCTN; " : ""}nhập lại khi dựng đường chuẩn mới.</p>` : ""}`;
    return h + `<p class="phu">${ct.congThuc}</p>${ct.goiY ? `<p class="phu">${ct.goiY}</p>` : ""}</section>${ct.chuanHoaS2 ? khoiS2() : ""}`;
  }
  const khoiS2 = () => `<section class="khoi"><h2>Xác định lại nồng độ I₂ và S²⁻ chuẩn</h2><div class="hang">${o("V I₂ phân tích (mL)", ["s2", "i1"], st.s2.i1)}${o("V Na₂S₂O₃ (mL)", ["s2", "i2"], st.s2.i2)}${o("N Na₂S₂O₃ (N)", ["s2", "i3"], st.s2.i3)}<p style="margin:0 0 .5rem">N I₂ = <b id="ni2">–</b></p></div>
    <div class="hang" style="margin-top:.75rem">${o("V I₂ (mL)", ["s2", "s1"], st.s2.s1)}${o("V S²⁻ phân tích (mL)", ["s2", "s2"], st.s2.s2)}${o("V Na₂S₂O₃ (mL)", ["s2", "s3"], st.s2.s3)}${o("N Na₂S₂O₃ (N)", ["s2", "s4"], st.s2.s4)}<p style="margin:0 0 .5rem">S²⁻ = <b id="cs2">–</b></p></div></section>`;

  /* Danh sách dòng của bảng đo: [khoá kết quả, nhãn, đường dẫn state, dữ liệu, là dòng QC] */
  function dong(sel) {
    const r = st.blanks.map((b, i) => ["b" + i, st.blanks.length > 1 ? "Blank " + (i + 1) : "Blank", ["blanks", i], b, 1]);
    r.push(["ccs", "CCS " + String(st.ccs).replace(".", ",") + " " + ct.donVi, ["ccsRow"], st.ccsRow, 1]);
    sel.forEach(m => { r.push(["m:" + m, m, ["rows", m], st.rows[m], 0]); if (m === st.qcOf) { r.push(["lap", m + " LẶP", ["lap"], st.lap, 1]); r.push(["sp", m + " + SP " + String(st.spike).replace(".", ","), ["sp"], st.sp, 1]); } });
    return r;
  }
  const ketQua = (kq, k) => k[0] === "b" ? kq.blanks[+k.slice(1)] : k.slice(0, 2) === "m:" ? kq.mau[k.slice(2)] : kq[k];
  const cotDo = () => ct.fields.concat(ct.loai === "uv" ? [{ k: "doc", label: st.mode === "abs" ? "Abs" : "C đo (mg/L)", chinh: 1 }] : []);
  function khoiDo(sel) {
    const cot = cotDo();
    return `<section class="khoi"><h2>Số liệu thử nghiệm</h2><div class="hang" style="margin-bottom:.9rem"><label class="o rong">Mẫu làm lặp và thêm chuẩn${oChon(["qcOf"], st.qcOf, sel.map(m => [m, m]), "Mẫu làm lặp và thêm chuẩn")}</label>
      ${ct.loai === "uv" || ct.id === "cl" ? `<label class="o rong">Thu hồi spike tính trên${oChon(["spBasis"], st.spBasis, [["c", "Nồng độ trong mẫu gốc"], ["raw", "Dung dịch đo, sau pha loãng"]], "Thu hồi spike tính trên")}</label>` : ""}${ct.nhieuBlank ? `<button class="nut" data-viec="themblank">Thêm blank</button>${st.blanks.length > 1 ? '<button class="nut" data-viec="botblank">Bớt blank</button>' : ""}` : ""}</div>
      <div class="cuon"><table class="nhap"><thead><tr><th>Mã mẫu</th><th>Nền</th>${cot.map(f => `<th>${f.label}</th>`).join("")}<th>Kết quả<br>${ct.donVi}</th><th>Báo cáo</th><th>Ghi chú</th></tr></thead><tbody>
      ${dong(sel).map(([k, n, p, v, qc]) => `<tr class="${qc ? "qc" : ""}"><td>${e(n)}</td><td>${qc ? "" : oChon(p.concat("nen"), v.nen, Object.entries(NEN), "Nền mẫu " + n)}</td>${cot.map(f => `<td>${f.k === "f" && k[0] === "b" && k !== "lap" ? "" : `<input ${f.time ? 'type="time"' : 'inputmode="decimal"'} class="${f.chinh ? "chinhnhap" : ""}" data-p="${e(JSON.stringify(p.concat(f.k)))}" value="${e(so1(v[f.k]))}" aria-label="${e(n + ", " + f.label)}" autocomplete="off">`}</td>`).join("")}<td class="kq" data-kq="${e(k)}"></td><td data-bc="${e(k)}"></td><td><input data-p="${e(JSON.stringify(p.concat("ghi")))}" value="${e(v.ghi)}" aria-label="${e("Ghi chú " + n)}"></td></tr>`).join("")}</tbody></table></div>
      <p class="phu">Không làm mẫu lặp hoặc mẫu spike thì để trống dòng đó.</p></section><section class="khoi"><h2>Kiểm soát chất lượng</h2><div id="qc"></div></section>`;
  }
  function khoiMPN(sel) {
    const M = T.MUC.map(x => String(x).replace(".", ","));
    return `<section class="khoi"><h2>Số ống dương tính (trên 5 ống)</h2><div class="cuon"><table class="nhap"><thead><tr><th>Mã mẫu</th><th>Môi trường</th>${M.map(m => `<th>${m} mL</th>`).join("")}<th>Dãy đầu để tra</th><th>Tra bảng</th><th>${ct.donVi}</th><th>Ghi chú</th></tr></thead><tbody>
      ${sel.map(m => { const r = st.rows[m], ip = (a, t) => M.map((x, i) => `<td><input inputmode="numeric" maxlength="1" class="${a === "bg" ? "chinhnhap" : ""}" data-p="${e(JSON.stringify(["rows", m, a, i]))}" value="${e(r[a][i])}" aria-label="${e(m + ", " + t + ", " + x + " mL")}"></td>`).join("");
        return `<tr><td rowspan="2">${e(m)}</td><td>LB</td>${ip("lb", "LB")}<td rowspan="2">${oChon(["rows", m, "dau"], r.dau, [["", "Tự chọn"]].concat(M.slice(0, 4).map((x, i) => [i, x + " mL"])), "Dãy đầu " + m)}</td><td rowspan="2" data-tra="${e(m)}"></td><td rowspan="2" class="kq" data-kq="m:${e(m)}"></td><td rowspan="2"><input data-p="${e(JSON.stringify(["rows", m, "ghi"]))}" value="${e(r.ghi)}" aria-label="Ghi chú ${e(m)}"></td></tr><tr><td style="position:static;min-width:0;font-weight:400">BGBL</td>${ip("bg", "BGBL")}</tr>`; }).join("")}</tbody></table></div>
      <p class="phu">${ct.congThuc}. Kết quả tính theo ống BGBL. Tự chọn lấy dãy pha loãng cao nhất còn đủ 5/5 ống dương và hai dãy kế tiếp.</p></section>`;
  }

  /* ---------- Tính lại ---------- */
  function tinh() {
    const sel = chon();
    if (ct.loai !== "mpn") return T.tinhMe(ct, st, sel);
    const kq = { mau: {}, bc: {}, qc: [] };
    sel.forEach(m => {
      const r = st.rows[m]; let k = T.mpn(r.bg, r.dau);
      if (k.c !== undefined && r.bg.some((x, i) => T.so(x) !== null && T.so(r.lb[i]) !== null && T.so(x) > T.so(r.lb[i]))) k = { loi: "BGBL nhiều hơn LB" };
      kq.mau[m] = k; if (k.c !== undefined) kq.bc[m] = { c: k.c, text: k.text };
    });
    return kq;
  }
  const dKq = () => Math.max(ct.dec, 2) + (ct.dec > 1 ? 1 : 0);
  const nhanQC = q => q.dat === null ? '<span class="tag chua">Chưa đánh giá</span>' : q.dat ? '<span class="tag dat">Đạt</span>' : '<span class="tag kdat">Không đạt</span>';
  function bangQC(kq) {
    if (!kq.qc.length) return "<p>Nhập blank, CCS, mẫu lặp hoặc mẫu spike để đánh giá.</p>";
    return `<div class="cuon"><table><thead><tr><th>Mẫu kiểm soát</th><th>Giá trị</th><th>Giới hạn</th><th>Đánh giá</th></tr></thead><tbody>${kq.qc.map(q => `<tr><td>${e(q.ten)}</td><td>${e(q.giaTri)}</td><td>${e(q.gioiHan || "Không có tiêu chí")}</td><td>${nhanQC(q)}</td></tr>`).join("")}</tbody></table></div><p class="phu">Tiêu chí theo nền ${NEN[kq.nenQC].toLowerCase()}${kq.tieuChi ? "" : ": file BCTN chưa có tiêu chí cho nền này"}.</p>`;
  }
  function capNhat() {
    const kq = tinh(), sel = chon();
    document.querySelectorAll("[data-kq]").forEach(td => {
      const r = ketQua(kq, td.dataset.kq) || {};
      td.innerHTML = r.loi ? `<small>${e(r.loi)}</small>` : r.c === undefined ? "" : e(ct.loai === "mpn" ? r.text : T.hien(r.c, dKq()));
    });
    document.querySelectorAll("[data-bc]").forEach(td => { const k = td.dataset.bc, b = k.slice(0, 2) === "m:" && kq.bc[k.slice(2)]; td.innerHTML = b ? `<b>${e(b.text)}</b>${b.mdl === null ? '<br><small class="phu">chưa có MDL</small>' : ""}` : ""; });
    document.querySelectorAll("[data-tra]").forEach(td => { const r = kq.mau[td.dataset.tra]; td.textContent = r.ma ? r.ma.split("").join("-") + (r.tra ? " → " + r.tra : "") : ""; });
    if ($("#qc")) $("#qc").innerHTML = bangQC(kq);
    if ($("#ni2")) {
      const n = T.nI2(st.s2.i1, st.s2.i2, st.s2.i3), c = n === null ? null : T.cS2(st.s2.s1, n, st.s2.s2, st.s2.s3, st.s2.s4);
      $("#ni2").textContent = n === null ? "–" : T.hien(n, 4) + " N"; $("#cs2").textContent = c === null ? "–" : T.hien(c, 2) + " mg/L";
    }
    if ($("#tiendo")) $("#tiendo").textContent = `${Object.keys(kq.bc).length}/${sel.length} mẫu đã có kết quả`;
    return kq;
  }

  /* ---------- Hoàn thành và lưu ---------- */
  function hop(html) { const d = $("#hop"); d.innerHTML = html; if (!d.open) d.showModal(); }
  function xong() {
    const kq = capNhat(), ma = Object.keys(kq.bc), thieu = [];
    if (!st.info.cb.trim()) thieu.push("Người chuẩn bị mẫu"); if (!st.info.th.trim()) thieu.push("Người thực hiện"); if (!st.info.ngay) thieu.push("Ngày thử nghiệm");
    if (!ma.length) thieu.push("Kết quả của ít nhất một mẫu");
    if (thieu.length) return hop(`<h2>Còn thiếu thông tin</h2><ul>${thieu.map(x => `<li>${x}</li>`).join("")}</ul><div class="hang"><button class="nut chinh" data-viec="dong">Quay lại nhập</button></div>`);
    const cb = kq.qc.filter(q => q.dat === false).map(q => `${q.ten}: ${q.giaTri}, không đạt (${q.gioiHan})`);
    if (ct.loai !== "mpn") [["Blank", "Blank"], ["CCS", "CCS"], ["Mẫu lặp", "mẫu lặp"], ["Thêm chuẩn", "mẫu thêm chuẩn"]].forEach(([d, n]) => { if (!kq.qc.some(q => q.ten.startsWith(d))) cb.push("Chưa có " + n); });
    if (ct.loai !== "mpn" && !kq.tieuChi) cb.push("Chưa có tiêu chí QC cho nền này");
    hop(`<h2>Hoàn thành ${ma.length} mẫu ${ct.ten}?</h2><ul>${ma.map(m => `<li>${e(m)}: <b>${e(kq.bc[m].text)}</b> ${ct.donVi}</li>`).join("")}</ul><p class="phu">Kết quả được lưu và ô ${e(ct.cot)} của các mẫu này được tích trong Google Sheet. Mẫu đã tích sẽ không hiện lại trên web.</p>
      ${cb.length ? `<div class="bao loi" style="margin-top:.75rem"><b>Cần xem lại</b><ul>${cb.map(x => `<li>${e(x)}</li>`).join("")}</ul><label class="xn"><input type="checkbox" id="xn"><span>Tôi đã xem và vẫn muốn lưu</span></label></div>` : ""}<div id="loigui" role="alert"></div>
      <div class="hang"><button class="nut" data-viec="dong">Quay lại</button><button class="nut chinh" data-viec="gui" ${cb.length ? "disabled" : ""}>Hoàn thành ${ma.length} mẫu</button></div>`);
  }
  function goiTin(kq) {
    const ma = Object.keys(kq.bc), qcTxt = kq.qc.map(q => `${q.ten}: ${q.giaTri} [${q.dat === null ? "chưa đánh giá" : q.dat ? "đạt" : "không đạt"}]`).join("; ");
    const chung = [st.info.cb, st.info.th, st.info.nhan, st.info.ngay], dau = ["Người chuẩn bị", "Người thực hiện", "Ngày nhận mẫu", "Ngày thử nghiệm"];
    if (ct.loai === "mpn") return { ct: ct.id, column: ct.cot, codes: ma, batch: st.me, headers: ["Mã mẫu"].concat(dau, ["Nhiệt độ LB", "LB bắt đầu", "LB kết thúc", "Nhiệt độ BGBL", "BGBL bắt đầu", "BGBL kết thúc"], T.MUC.map(x => "LB " + x + " mL"), T.MUC.map(x => "BGBL " + x + " mL"), ["Tổ hợp tra", "Kết quả (MPN/100 mL)", "Ghi chú"]),
      rows: ma.map(m => { const r = st.rows[m], k = kq.mau[m], n = x => T.so(x) === null ? "" : T.so(x); return [m].concat(chung, [n(st.u.lbT), st.u.lb1, st.u.lb2, n(st.u.bgT), st.u.bg1, st.u.bg2], r.lb.map(n), r.bg.map(n), [k.ma.split("").join(" - "), k.text, r.ghi]); }) };
    const cot = ct.fields.concat(ct.loai === "uv" ? [{ k: "doc", label: "Số đọc máy UV" }] : []);
    const thamSo = (ct.params || []).map(p => p.label + " = " + st.params[p.k]).concat("CCS = " + st.ccs, "Spike = " + st.spike, ct.loai === "uv" ? (st.mode === "abs" ? "Đọc Abs, a = " + st.dc.a + ", b = " + st.dc.b : "Đọc C đo") : [], ct.chuanHoaS2 && $("#ni2") ? "N I2: " + $("#ni2").textContent + ", S2- chuẩn: " + $("#cs2").textContent : []).join("; ");
    const rows = dong(chon()).map(([k, n, p, v, qc]) => { const r = ketQua(kq, k) || {}, b = !qc && kq.bc[n]; return r.c === undefined ? null : [n].concat(chung, [qc ? "QC" : v.nen], cot.map(f => f.k === "f" && /^b\d/.test(k) ? "" : T.so(v[f.k]) === null ? String(v[f.k] || "") : T.so(v[f.k])), [+r.c.toFixed(5), b ? b.text : "", v.ghi || "", thamSo, qcTxt]); }).filter(Boolean);
    return { ct: ct.id, column: ct.cot, codes: ma, batch: st.me, headers: ["Mã mẫu"].concat(dau, ["Nền"], cot.map(f => f.label), ["Kết quả (" + ct.donVi + ")", "Kết quả báo cáo", "Ghi chú", "Thông số mẻ", "Đánh giá QC"]), rows };
  }
  async function gui(nut) {
    if (dangGui) return;
    dangGui = true; nut.disabled = true; nut.textContent = "Đang lưu…";
    try {
      const g = goiTin(tinh()); luu();
      const r = await goi("complete", g);
      const me = moiMe(); me.params = st.params; me.dc = st.dc; me.mode = st.mode; me.info = st.info; me.u = st.u; me.s2 = st.s2;
      Object.keys(st.rows).forEach(m => { if (!g.codes.includes(m)) me.rows[m] = st.rows[m]; }); me.bo = st.bo;
      st = me; luu();
      if (duLieu) duLieu.samples.forEach(s => { if (g.codes.includes(s.code)) s.cts = s.cts.filter(c => c !== ct.cot); });
      $("#hop").close(); await tai(); dongBo(); tabs(); trangChiTieu();
      $("#tin").innerHTML = `<div class="bao tot">Đã hoàn thành ${r.done.length} mẫu: ${e(r.done.join(", "))}.</div>`; scrollTo(0, 0);
    } catch (x) {
      nut.disabled = false; nut.textContent = "Thử lưu lại";
      $("#loigui").innerHTML = `<div class="bao loi" style="margin-top:.75rem">Chưa lưu được (${e(x.message === "SAI_MA" ? "mã truy cập chưa đúng" : x.message)}). Số liệu vẫn còn trên máy này; lưu lại không tạo dòng trùng.</div>`;
    }
    dangGui = false;
  }

  /* ---------- In BBXLM và BCTN ---------- */
  function inPhieu() {
    const kq = capNhat(), sel = chon(), ngay = d => d ? d.split("-").reverse().join("/") : "", n = x => e(String(x === undefined ? "" : x).replace(".", ","));
    const dau = t => `<p><b>TRUNG TÂM PHÂN TÍCH & MÔI TRƯỜNG</b><br>PHÒNG THÍ NGHIỆM</p><h1>${t} ${ct.tenDay.toUpperCase()} TRONG NƯỚC</h1><p>Phương pháp thử: ${ct.method}. Người chuẩn bị mẫu: ${e(st.info.cb)}. Người thực hiện: ${e(st.info.th)}.</p><p>Ngày nhận mẫu: ${ngay(st.info.nhan)}. Ngày thử nghiệm: ${ngay(st.info.ngay)}.</p>`;
    const bang = (h, r) => `<table><thead><tr>${h.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${r.map(d => `<tr>${d.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    const ky = '<div class="ky"><b>Người thực hiện</b><b>Quản lý kỹ thuật (QA/QC)</b><b>Trưởng PTN</b></div>', M = T.MUC.map(x => String(x).replace(".", ",") + " mL"), gio = s => e(s.replace("T", " "));
    let bb, bc;
    if (ct.loai === "mpn") {
      bb = `<p>LB: ${n(st.u.lbT)} °C, từ ${gio(st.u.lb1)} đến ${gio(st.u.lb2)}. BGBL: ${n(st.u.bgT)} °C, từ ${gio(st.u.bg1)} đến ${gio(st.u.bg2)}.</p>` + bang(["Mã mẫu", "Môi trường"].concat(M, "Ghi chú"), sel.flatMap(m => [["LB", "lb"], ["BGBL", "bg"]].map(([t, k]) => [e(m), t].concat(st.rows[m][k].map(n), e(st.rows[m].ghi)))));
      bc = bang(["Mã mẫu", "Tổ hợp", "Kết quả tra bảng", "Kết quả BC (MPN/100 mL)"], sel.map(m => { const k = kq.mau[m]; return [e(m), k.ma ? k.ma.split("").join("-") : "", e(k.tra || ""), e(k.text || k.loi || "")]; }));
    } else {
      const d = dong(sel).filter(([k]) => !(k === "lap" || k === "sp") || (ketQua(kq, k) || {}).c !== undefined), cot = cotDo();
      const ts = (ct.params || []).map(p => p.label + ": " + n(st.params[p.k])).concat(st.mode === "abs" ? "Đường chuẩn Abs = a × C + b, a = " + n(st.dc.a) + ", b = " + n(st.dc.b) : [], ct.chuanHoaS2 ? "N I₂: " + $("#ni2").textContent + "; S²⁻ chuẩn: " + $("#cs2").textContent : []);
      bb = (ts.length ? `<p>${ts.join(". ")}</p>` : "") + bang(["Mã mẫu", "Nền"].concat(cot.map(f => f.label), "Ghi chú"), d.map(([k, t, p, v, qc]) => [e(t), qc ? "" : NEN[v.nen]].concat(cot.map(f => f.k === "f" && /^b\d/.test(k) ? "" : n(v[f.k])), e(v.ghi))));
      bc = `<p>${ct.congThuc}</p>` + bang(["Mã mẫu", "Kết quả (" + ct.donVi + ")", "Kết quả báo cáo"], d.map(([k, t]) => { const r = ketQua(kq, k) || {}, b = k.slice(0, 2) === "m:" && kq.bc[t]; return [e(t), r.c === undefined ? "" : T.hien(r.c, dKq()), b ? e(b.text) : ""]; })) + "<h2>Kiểm soát chất lượng</h2>" + bangQC(kq);
    }
    $("#in").innerHTML = `<section>${dau("BIÊN BẢN XỬ LÝ MẪU")}${bb}${ky}<p>${ct.maBB || ""}</p></section><section>${dau("BÁO CÁO THỬ NGHIỆM")}${bc}${ky}</section>`;
    window.print();
  }

  /* ---------- Sự kiện ---------- */
  function ketNoi() {
    const c = caiDat();
    hop(`<h2>Kết nối Google Sheet</h2>${window.API_URL ? "" : `<label class="o">URL Web App của Apps Script<input id="kurl" value="${e(c.url)}" placeholder="https://script.google.com/macros/s/…/exec"></label>`}<label class="o">Mã truy cập<input id="kpin" type="password" value="${e(c.pin)}" autocomplete="off"></label><p class="phu">${window.API_URL ? "Mã chỉ lưu trên trình duyệt này, mỗi máy nhập một lần." : "Hai mục này chỉ lưu trên trình duyệt này. Để trống URL thì web chạy bằng dữ liệu thử."}</p><div id="loigui" role="alert"></div><div class="hang"><button class="nut" data-viec="dong">Đóng</button><button class="nut chinh" data-viec="luuketnoi">Lưu và kết nối</button></div>`);
  }
  async function ve() { await tai(); if (ct) { if (!st) st = Object.assign(moiMe(), kho.get(KHOA) || {}); dongBo(); } tabs(); ct ? trangChiTieu() : trangChu(); }
  document.addEventListener("click", ev => {
    const b = ev.target.closest("[data-viec]"); if (!b) return;
    ({
      ketnoi: ketNoi, dong: () => $("#hop").close(), tailai: ve, xong, gui: () => gui(b), in: inPhieu,
      themblank: () => { st.blanks.push(Object.assign(macDinh(), { vm: 50 })); luu(); trangChiTieu(); },
      botblank: () => { st.blanks.pop(); luu(); trangChiTieu(); },
      xoa: () => hop(`<h2>Xoá số đã nhập?</h2><p>Toàn bộ số liệu đang nhập dở của ${ct.tenDay} trên máy này sẽ mất. Google Sheet không thay đổi.</p><div class="hang"><button class="nut" data-viec="dong">Giữ lại</button><button class="nut chinh" data-viec="xoathat">Xoá số đã nhập</button></div>`),
      xoathat: () => { kho.del(KHOA); st = moiMe(); dongBo(); $("#hop").close(); trangChiTieu(); },
      luuketnoi: () => {
        const u = window.API_URL ? "" : $("#kurl").value.trim();
        if (u && !/^https:\/\/script\.google\.com\/.+\/exec$/.test(u)) { $("#loigui").innerHTML = '<div class="bao loi">URL phải bắt đầu bằng https://script.google.com/ và kết thúc bằng /exec.</div>'; return; }
        kho.set("lab.caidat", { url: u, pin: $("#kpin").value.trim() }); $("#hop").close(); ve();
      }
    })[b.dataset.viec]();
  });
  function ghi(t) { const p = JSON.parse(t.dataset.p); let x = st; p.slice(0, -1).forEach(k => { x = x[k]; }); x[p[p.length - 1]] = t.value; luu(); }
  document.addEventListener("input", ev => {
    const t = ev.target;
    if (t.id === "xn") { $('[data-viec="gui"]').disabled = !t.checked; return; }
    if (t.dataset.p && !t.dataset.ve) { ghi(t); capNhat(); }
  });
  document.addEventListener("change", ev => {
    const t = ev.target;
    if (t.dataset.mau) { if (t.checked) delete st.bo[t.dataset.mau]; else st.bo[t.dataset.mau] = 1; dongBo(); luu(); trangChiTieu(); }
    else if (t.dataset.ve) { const cu = t.dataset.p; ghi(t); if (cu === '["qcOf"]') { st.lap = macDinh(); st.sp = macDinh(); luu(); } trangChiTieu(); const m = [...document.querySelectorAll("select[data-p]")].find(x => x.dataset.p === cu); if (m) m.focus({ preventScroll: true }); }
  });
  khung(); tabs(); ve();
})();
