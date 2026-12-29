(function () {
  const CT = window.CHITIEU, T = window.TINH, $ = s => document.querySelector(s);
  const ct = CT[document.body.dataset.ct] || null;
  const e = s => String(s === undefined || s === null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const so1 = x => typeof x === "number" ? String(x).replace(".", ",") : x;
  const kho = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (_) { } } };
  const caiDat = () => { const c = kho.get("lab.caidat") || {}; return { url: window.API_URL || c.url || "", pin: c.pin || "", tk: c.tk || "", email: c.email || "" }; };
  const coQuyen = () => { const c = caiDat(); return !!(c.tk || c.pin); };
  const laThu = () => !caiDat().url;
  let duLieu = null, st = null, loiTai = "", dangGui = false, xem = ["bb", "bc", "luu"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "nhap", maCo = null, goc = null, dangXuat = false;

  /* ---------- Kết nối Google Sheet ---------- */
  const MAU_THU = [["THU-NT1", ["s2", "cl", "chdbm", "coliform"]], ["THU-NT2", ["cl", "cl2", "coliform"]], ["THU-NN1", ["cl", "docung", "so4", "f"]], ["THU-NN2", ["docung", "so4", "f", "phenol"]], ["THU-NM1", ["so4", "f", "chdbm", "coliform"]], ["THU-NT3", ["s2", "cl2", "phenol"]]];
  async function goi(action, body, lai) {
    if (laThu()) {
      const xong = kho.get("lab.thu") || {};
      if (action === "complete") { body.codes.forEach(m => { xong[body.ct + "|" + m] = 1; }); kho.set("lab.thu", xong); return { ok: true, done: body.codes }; }
      if (action === "dashboard") return { ok: true, links: {}, kq: [], mau: MAU_THU.map(([code, c]) => ({ code, name: "", ngay: homNay(), cts: Object.fromEntries(c.map(x => [CT[x].cot, xong[x + "|" + code] ? 1 : 0])) })) };
      return { ok: true, links: {}, samples: MAU_THU.map(([code, c]) => ({ code, name: "", cts: c.filter(x => !xong[x + "|" + code]).map(x => CT[x].cot) })) };
    }
    const c = caiDat();
    const r = await fetch(c.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ action, pin: c.pin, tk: c.tk }, body)) });
    const j = await r.json();
    if (!j.ok && j.error === "CAN_DANG_NHAP") {
      const m = caiDat();
      if (m.tk !== c.tk && m.tk && !lai) return goi(action, body, 1); // thẻ khác vừa đăng nhập lại
      /* Một câu trả lời lạc không được làm mất phiên: hỏi lại trước khi hiện màn hình đăng nhập. Yêu cầu bị từ chối chưa hề được xử lý nên gửi lại là an toàn. */
      if (c.tk && !lai) { await new Promise(x => setTimeout(x, 2000)); return goi(action, body, 1); }
      if (m.tk === c.tk && m.pin === c.pin) moCua(!c.tk ? "" : j.ly === "chan" ? "Tài khoản này không còn được cấp quyền. Nhờ người quản lý tích lại ô ĐƯỢC VÀO." : "Phiên đăng nhập đã hết. Hãy đăng nhập lại.");
      throw new Error("cần đăng nhập lại");
    }
    if (!j.ok) throw new Error(j.error || "Máy chủ báo lỗi");
    return j;
  }
  const cho = id => duLieu ? duLieu.samples.filter(s => s.cts.includes(CT[id].cot)) : [];
  /* Dữ liệu lần đọc trước (chỉ trong thẻ trình duyệt này) để đổi trang là thấy ngay, rồi đọc lại Sheet ở phía sau. */
  const dem = { get() { try { return JSON.parse(sessionStorage.getItem("lab.dem")) || {}; } catch (_) { return {}; } }, set(x) { try { sessionStorage.setItem("lab.dem", JSON.stringify(x)); } catch (_) { } } };
  function tuDem() {
    const d = dem.get(); if (laThu() || !coQuyen()) return false;
    if (ct ? !d.samples : !d.bang) return false;
    duLieu = ct ? { links: d.links || {}, samples: d.samples } : tuBang(d.bang); return true;
  }
  const tuBang = d => ({ links: d.links || {}, samples: d.mau.map(m => ({ code: m.code, name: m.name, cts: Object.keys(m.cts).filter(k => !m.cts[k]) })), bang: d });
  let soLan = 0;
  async function tai() {
    const lan = ++soLan; let moi = null, loi = "";
    if (!laThu() && !coQuyen()) { duLieu = null; loiTai = "Máy này chưa có mã truy cập. Bấm Kết nối để nhập mã."; return true; }
    document.body.classList.add("dangtai");
    try {
      if (!ct && window.DASHBOARD) {
        try { moi = tuBang(await goi("dashboard", {})); }
        catch (x) { if (x.message !== "Yêu cầu không hợp lệ") throw x; }
      }
      moi = moi || await goi("list", {});
    }
    catch (x) { loi = x.message === "SAI_MA" ? "Mã truy cập chưa đúng. Mở Kết nối để nhập lại." : "Không đọc được Google Sheet. Kiểm tra mạng và phần Kết nối. (" + x.message + ")"; }
    if (lan !== soLan) return false;
    document.body.classList.remove("dangtai");
    duLieu = moi; loiTai = loi;
    dem.set(moi ? { links: moi.links, samples: moi.samples, bang: moi.bang || dem.get().bang } : {});
    return true;
  }

  /* ---------- Cài như ứng dụng ---------- */
  const daCai = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches, laIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
  let moiCai = null;
  addEventListener("beforeinstallprompt", ev => { ev.preventDefault(); moiCai = ev; });
  addEventListener("appinstalled", () => { moiCai = null; document.querySelectorAll('[data-viec="cai"]').forEach(x => x.remove()); });
  if (daCai && laIOS) document.documentElement.classList.add("ungdung");
  if (!$('link[rel="manifest"]')) document.head.insertAdjacentHTML("beforeend", '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="assets/icon-180.png"><link rel="icon" href="assets/icon-192.png"><meta name="apple-mobile-web-app-title" content="Sổ nước"><meta name="theme-color" content="#cbe7f3">');
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { });
  async function cai() {
    if (moiCai) { const m = moiCai; moiCai = null; m.prompt(); return; }
    const may = laIOS ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "maytinh";
    const cach = { ios: ["iPhone, iPad", ["Mở trang này bằng Safari.", "Bấm nút Chia sẻ (ô vuông có mũi tên lên).", "Chọn Thêm vào MH chính, rồi bấm Thêm."]], android: ["Điện thoại Android", ["Mở trang này bằng Chrome.", "Bấm nút ba chấm ở góc trên.", "Chọn Cài đặt ứng dụng hoặc Thêm vào màn hình chính."]], maytinh: ["Máy tính", ["Chrome, Edge: bấm biểu tượng cài đặt ở cuối thanh địa chỉ, rồi chọn Cài đặt.", "Safari trên Mac: vào menu Tệp, chọn Thêm vào Dock."]] };
    hop(`<h2>Cài ứng dụng</h2>${[may, ...Object.keys(cach).filter(k => k !== may)].map((k, i) => `<details class="cachcai" ${i ? "" : "open"}><summary>${cach[k][0]}</summary>${k === "maytinh" ? "<ul>" : "<ol>"}${cach[k][1].map(x => `<li>${x}</li>`).join("")}${k === "maytinh" ? "</ul>" : "</ol>"}</details>`).join("")}<p class="phu">Sau khi cài, mở ứng dụng và đăng nhập một lần.</p><div class="hang"><button class="nut chinh" data-viec="dong">Đóng</button></div>`);
  }

  /* ---------- Khung trang ---------- */
  const MUC = ["mau", "chi-tieu", "danh-sach", "xong", "chua", "phan-tich", "lich", "gio", "bao-cao", "viec", "chat", "ho-so"];
  const muc = () => ct ? "" : ({ "ket-qua": "danh-sach" })[location.hash.slice(1)] || (MUC.includes(location.hash.slice(1)) ? location.hash.slice(1) : "mau");
  function khung() {
    const l = (k, ten, href) => `<a data-muc="${k}" href="${href}"><span>${ten}</span><b class="so"></b></a>`, nha = h => (ct ? "index.html" : "") + "#" + h;
    const nhom = (k, ten, trong) => `<section data-nhom="${k}"><button data-viec="bung" aria-expanded="false" aria-controls="nhom-${k}">${ten}</button><div class="bung" id="nhom-${k}"><div>${trong}</div></div></section>`;
    document.body.classList.add("comenu");
    document.body.insertAdjacentHTML("afterbegin", `<header class="dau"><button class="nut" data-viec="menu" aria-expanded="false" aria-controls="ben">Menu</button><b>${ct ? ct.tenDay : "Sổ thử nghiệm nước"}</b><a class="nut" id="chatdau" href="${nha("chat")}" hidden></a></header><div class="man" data-viec="menu"></div>
      <nav class="ben" id="ben" aria-label="Menu chính"><a class="hieu" href="index.html">Sổ thử nghiệm nước</a><div class="ds-muc">
      ${nhom("tq", "Tổng quan", l("mau", "SL mẫu tổng", nha("mau")) + l("chi-tieu", "SL theo chỉ tiêu", nha("chi-tieu")) + l("danh-sach", "Bảng danh sách mẫu", nha("danh-sach")) + `<div class="con">${l("xong", "Mẫu đã hoàn thành", nha("xong")) + l("chua", "Mẫu chưa hoàn thành", nha("chua"))}</div>`)}
      ${nhom("pt", "Phân tích &amp; Báo cáo", l("phan-tich", "Tất cả chỉ tiêu", nha("phan-tich")) + Object.values(CT).map(c => l(c.id, c.ten, c.page)).join(""))}
      <div class="le">${l("lich", "Lịch theo tháng", nha("lich")) + l("gio", "Giờ làm việc", nha("gio")) + l("bao-cao", "Báo cáo công việc", nha("bao-cao")) + l("viec", "Task &amp; note", nha("viec")) + l("chat", "Chat", nha("chat"))}</div></div><div id="toi"></div>
      ${daCai ? "" : '<button class="nut" data-viec="cai">Cài ứng dụng</button>'}<button class="nut" data-viec="ketnoi">Kết nối</button></nav><main id="chinh"><p class="phu">Đang tải danh sách mẫu…</p><div class="cho-tai"></div><div class="cho-tai cao"></div></main><div id="chan"></div><dialog id="hop"></dialog>`);
    const nho = kho.get("lab.menu"); if (nho) Object.keys(nho).forEach(k => bung(k, nho[k])); else bung("tq", true);
    moNhom(); tabs(); const dgo = $("#ben [aria-current]"), khu = $(".ds-muc"); if (dgo) khu.scrollTop = dgo.getBoundingClientRect().bottom - khu.getBoundingClientRect().bottom + 60;
    requestAnimationFrame(() => requestAnimationFrame(() => $("#ben").classList.add("dong")));
  }
  function bung(k, mo) { const s = $(`[data-nhom="${k}"]`); if (!s) return; s.classList.toggle("mo", mo); s.querySelector("button").setAttribute("aria-expanded", mo); }
  function moNhom() { const a = $(`[data-muc="${ct ? ct.id : muc()}"]`), s = a && a.closest("[data-nhom]"); if (s) bung(s.dataset.nhom, true); }
  function tabs() {
    const bang = duLieu && duLieu.bang || !loiTai && dem.get().bang, so = { mau: bang ? bang.mau.length : "" };
    if (bang) { const x = bang.mau.filter(m => { const v = Object.values(m.cts); return v.length && v.every(Boolean); }).length; so["danh-sach"] = bang.mau.length; so.xong = x; so.chua = bang.mau.length - x; }
    so.viec = Object.values(kho.get("lab.so") || {}).filter(x => x.loai === "viec" && x.kieu !== "note" && !x.xoa && !x.xong).length || "";
    if (duLieu) { so["phan-tich"] = duLieu.samples.reduce((a, m) => a + Object.values(CT).filter(c => m.cts.includes(c.cot)).length, 0); Object.values(CT).forEach(c => { so[c.id] = cho(c.id).length; }); }
    if (window.NGUOI) so.chat = NGUOI.chuaDoc() || "";
    const dang = ct ? ct.id : muc();
    document.querySelectorAll("[data-muc]").forEach(a => {
      const k = a.dataset.muc, b = a.querySelector(".so"), n = so[k] === undefined ? "" : so[k];
      b.textContent = n; b.classList.toggle("khong", n === 0); b.title = n === "" ? "" : ["mau", "danh-sach", "xong", "chua"].includes(k) ? n + " mẫu" : k === "viec" ? n + " task chưa xong" : k === "chat" ? n + " tin chưa đọc" : n + " đang chờ";
      if (k === dang) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  function menu(mo) { document.body.classList.toggle("momenu", mo); $('.dau [data-viec="menu"]').setAttribute("aria-expanded", mo); if (mo) ($("#ben [aria-current]") || $("#ben a")).focus({ preventScroll: true }); }
  /* Nội dung mới hiện lên nhẹ khi đổi mục; không chạy khi máy bật giảm chuyển động. */
  const hien = el => { if (el && el.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: "cubic-bezier(.2,.7,.2,1)" }); };
  const thongBao = () => (laThu() ? `<div class="bao"><b>Đang dùng dữ liệu thử.</b> Web chưa nối Google Sheet, mẫu THU-… là mẫu giả và kết quả chỉ lưu trên máy này.</div>` : "") + (loiTai ? `<div class="bao loi" role="alert">${e(loiTai)} <button class="nut" data-viec="tailai">Tải lại</button></div>` : "");

  function trangChu() {
    $("#chinh").innerHTML = thongBao() + `<div id="bang"></div>`;
    DASHBOARD.ve($("#bang"), { CT, LOAI, e, hop, hien, muc, goi, laThu, doiMuc: () => tabs(), moNhom, duLieu, homNay: homNay() });
  }

  /* ---------- Trạng thái một mẻ ---------- */
  const KHOA = ct ? "lab.nhap." + ct.id : "";
  const macDinh = () => Object.fromEntries((ct.fields || []).map(f => [f.k, f.def]).concat(ct.loai === "uv" ? [["doc", ""]] : []));
  const homNay = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  function moiMe() {
    const cu = kho.get("lab.nguoi") || {}, dc = kho.get("lab.dc." + ct.id);
    return { me: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), info: { cb: cu.cb || "", th: cu.th || "", ngay: homNay(), nhan: "", xong: "", nop: "", moTa: "" }, dien: {}, bo: {}, rows: {}, params: Object.fromEntries((ct.params || []).map(p => [p.k, p.def])),
      blanks: ct.loai === "mpn" ? [] : [macDinh()], ccsRow: macDinh(), lap: macDinh(), sp: macDinh(), ccs: ct.ccs, spike: ct.spike, bk: { lb: Array(6).fill(""), bg: Array(6).fill(""), dau: "", ghi: "" }, spBasis: "c", qcOf: "", mode: "c", dc: dc || ct.duongChuan || {}, u: { lb1: "", lb2: "", bg1: "", bg2: "", lbT: "", bgT: "" }, s2: { i1: "", i2: "", i3: "", s1: "", s2: "", s3: "", s4: "" } };
  }
  function dongBo() {
    cho(ct.id).forEach(m => { if (!st.rows[m.code]) st.rows[m.code] = ct.loai === "mpn" ? { nen: T.nenTuMa(m.code), lb: Array(6).fill(""), bg: Array(6).fill(""), dau: "", ghi: "" } : Object.assign(macDinh(), { nen: T.nenTuMa(m.code), ghi: "" }); });
    if (!chon().includes(st.qcOf)) st.qcOf = chon()[0] || "";
  }
  const chon = () => maCo || cho(ct.id).map(m => m.code).filter(m => !st.bo[m]);
  const luu = () => { if (ct && goc) { goc.ban.sua = luuPhieu(goc.ban, goc.ban.sua, true) || goc.ban.sua; return; } if (ct) { kho.set(KHOA, st); kho.set("lab.nguoi", { cb: st.info.cb, th: st.info.th }); if (ct.loai === "uv") kho.set("lab.dc." + ct.id, st.dc); } };
  const o = (nhan, duong, gt, them) => `<label class="o">${nhan}<input data-p="${e(JSON.stringify(duong))}" value="${e(so1(gt))}" ${them || 'inputmode="decimal"'}></label>`;
  const oChon = (duong, gt, ds, aria) => `<select data-p="${e(JSON.stringify(duong))}" data-ve="1" aria-label="${e(aria)}">${ds.map(([v, n]) => `<option value="${e(v)}" ${String(v) === String(gt) ? "selected" : ""}>${e(n)}</option>`).join("")}</select>`;

  function trangChiTieu() {
    const keo = $(".nhapso .cuon"), traiCu = keo ? keo.scrollLeft : 0;
    const ds = cho(ct.id), sel = chon(), links = duLieu && duLieu.links && duLieu.links[ct.cot] || [];
    $("#chinh").className = ct.loai;
    $("#chinh").innerHTML = thongBao() + `<div class="tieude"><div><h1>${ct.tenDay}${ct.ten !== ct.tenDay ? " (" + ct.ten + ")" : ""}</h1><p><span class="kieu">${LOAI[ct.loai]}</span>, ${ct.method}${ct.buocSong ? ", bước sóng " + ct.buocSong : ""}</p></div>
      <div class="hang">${links.map(l => `<a class="nut" target="_blank" rel="noopener" href="${e(/^https:\/\//.test(l.url) ? l.url : "#")}">${e(l.name)}</a>`).join("")}<button class="nut" data-viec="tailai">Tải lại danh sách</button></div></div>
      ${ct.canhBao ? `<div class="bao">${ct.canhBao}</div>` : ""}<div id="tin" role="status"></div>
      <div class="xem" role="tablist" aria-label="Chế độ xem">${[["nhap", "Nhập số liệu"], ["bb", "BBXLM"], ["bc", "BCTN"], ["luu", "Đã lưu (" + dsPhieu().length + ")"]].map(([k, n]) => `<button role="tab" data-xem="${k}" aria-selected="${xem === k}" ${k === "nhap" && goc ? "disabled" : ""}>${n}</button>`).join("")}</div>
      ${goc ? `<div class="bao tot">Đang xem phiếu đã hoàn thành: <b>${e(goc.ban.ten)}</b>. <button class="nut" data-viec="vememoi">Về mẻ đang nhập</button></div>` : ""}
      <div id="than"></div>`;
    $("#than").innerHTML = xem === "nhap" ? `<section class="khoi"><h2>Mẫu chưa phân tích</h2>${!duLieu ? "<p>Chưa tải được danh sách.</p>" : !ds.length ? "<p>Không còn mẫu nào chờ chỉ tiêu này.</p>" : `<div class="chips">${ds.map(m => `<label class="chip"><input type="checkbox" data-mau="${e(m.code)}" ${st.bo[m.code] ? "" : "checked"}><span>${e(m.code)} <small>${e(m.name)}</small></span></label>`).join("")}</div><p class="phu">Bỏ chọn mẫu không chạy trong mẻ này.</p>`}</section>
      ${!sel.length ? "" : khoiMe() + (ct.loai === "mpn" ? khoiMPN(sel) : khoiDo(sel))}` : xem === "luu" ? khoiLuu() : !coForm() ? `<div class="bao">Chưa có biểu mẫu ${xem === "bb" ? "BBXLM" : "BCTN"} của ${ct.tenDay} trong thư mục Drive nên chưa hiển thị và xuất được.</div>` : !sel.length ? "<p>Không còn mẫu nào chờ chỉ tiêu này. Phiếu đã hoàn thành nằm ở mục Đã lưu.</p>" : `<p class="phu ghichu">Số liệu lấy từ phần Nhập số liệu. Bấm vào chỗ chấm có nền vàng để điền ngày pha, thể tích hút chuẩn.</p><div class="bm-cuon"><div id="phieu">Đang dựng biểu mẫu…</div></div>`;
    const nut = (v, n, c) => `<button class="nut ${c || ""}" data-viec="${v}">${n}</button>`, xuat = coForm() ? nut("excel", "Xuất Excel") + nut("pdf", "Xuất PDF") : "";
    $("#chan").innerHTML = sel.length && xem !== "luu" ? `<div class="chan"><div><p id="tiendo"></p>${goc ? xuat : (xem === "nhap" ? nut("xoa", "Xoá số đã nhập") : "") + nut("nhap", "Lưu nháp") + xuat + nut("xong", "Hoàn thành mẫu", "chinh")}</div></div>` : "";
    if (sel.length && coForm() && (xem === "bb" || xem === "bc")) vePhieu();
    if (sel.length) capNhat();
    const moi = $(".nhapso .cuon"); if (moi) moi.scrollLeft = traiCu;
  }
  function khoiMe() {
    let h = `<section class="khoi"><h2>Thông tin mẻ</h2><div class="hang">${o("Người chuẩn bị mẫu", ["info", "cb"], st.info.cb, 'autocomplete="off"')}${o("Người thực hiện", ["info", "th"], st.info.th, 'autocomplete="off"')}${o("Ngày nhận mẫu", ["info", "nhan"], st.info.nhan, 'type="date"')}${o("Ngày thử nghiệm", ["info", "ngay"], st.info.ngay, 'type="date"')}${o("Ngày hoàn tất", ["info", "xong"], st.info.xong, 'type="date"')}${o("Ngày nộp BCTN", ["info", "nop"], st.info.nop, 'type="date"')}${o("Mô tả mẫu", ["info", "moTa"], st.info.moTa, 'autocomplete="off"')}</div>`;
    if (ct.loai === "mpn") {
      const u = (k, n, t) => o(n, ["u", k], st.u[k], t ? 'type="datetime-local"' : undefined);
      return h + `<div class="hang" style="margin-top:.75rem">${u("lbT", "Nhiệt độ ủ LB (37 ± 0,5 °C)")}${u("lb1", "LB bắt đầu", 1)}${u("lb2", "LB kết thúc", 1)}${u("bgT", "Nhiệt độ ủ BGBL (37 ± 0,5 °C)")}${u("bg1", "BGBL bắt đầu", 1)}${u("bg2", "BGBL kết thúc", 1)}</div></section>`;
    }
    h += `<div class="hang" style="margin-top:.75rem">${(ct.params || []).map(p => o(p.label, ["params", p.k], st.params[p.k])).join("")}${o("Nồng độ CCS (" + ct.donVi + ")", ["ccs"], st.ccs)}${o("Nồng độ spike (" + ct.donVi + ")", ["spike"], st.spike)}</div>`;
    if (ct.loai === "uv") h += `<div class="hang" style="margin-top:.75rem"><label class="o rong">Số đọc trên máy UV${oChon(["mode"], st.mode, [["c", "Nồng độ C đo (mg/L)"], ["abs", "Độ hấp thu Abs"]], "Số đọc trên máy UV")}</label>${st.mode === "abs" ? o("Hệ số a", ["dc", "a"], st.dc.a) + o("Hệ số b", ["dc", "b"], st.dc.b) : ""}</div>${st.mode === "abs" ? `<p class="phu">Abs = a × C + b. ${ct.duongChuan.nguon ? "Giá trị ban đầu lấy từ đường chuẩn " + ct.duongChuan.nguon + " trong file BCTN; " : ""}nhập lại khi dựng đường chuẩn mới.</p>` : ""}`;
    return h + `<p class="phu">${ct.congThuc}</p>${ct.goiY ? `<p class="phu">${ct.goiY}</p>` : ""}</section>${khoiDien()}${ct.chuanHoaS2 ? khoiS2() : ""}`;
  }
  const khoiS2 = () => `<section class="khoi"><h2>Xác định lại nồng độ I₂ và S²⁻ chuẩn</h2><div class="hang">${o("V I₂ phân tích (mL)", ["s2", "i1"], st.s2.i1)}${o("V Na₂S₂O₃ (mL)", ["s2", "i2"], st.s2.i2)}${o("N Na₂S₂O₃ (N)", ["s2", "i3"], st.s2.i3)}<p style="margin:0 0 .5rem">N I₂ = <b id="ni2">–</b></p></div>
    <div class="hang" style="margin-top:.75rem">${o("V I₂ (mL)", ["s2", "s1"], st.s2.s1)}${o("V S²⁻ phân tích (mL)", ["s2", "s2"], st.s2.s2)}${o("V Na₂S₂O₃ (mL)", ["s2", "s3"], st.s2.s3)}${o("N Na₂S₂O₃ (N)", ["s2", "s4"], st.s2.s4)}<p style="margin:0 0 .5rem">S²⁻ = <b id="cs2">–</b></p></div></section>`;

  /* Các chỗ ...... trên BBXLM và BCTN: [nhóm, nhãn, khoá trong biểu mẫu, kiểu d ngày / n số / t chữ]. Nồng độ CCS và spike tự lấy từ Thông tin mẻ. */
  const phaChuan = (a, b, n) => [["ccs", "V hút dung dịch chuẩn (mL)", [a + ":1"], "n"], ["ccs", "Nồng độ dung dịch chuẩn (mg/L)", [a + ":2"], "n"], ["ccs", "Ngày pha chuẩn", [a + ":3"], "d"], ["ccs", "V định mức (mL)", [a + ":4"], "n"],
    ["spike", "V hút dung dịch chuẩn (mL)", [`${b}:${n + 1}`], "n"], ["spike", "Nồng độ dung dịch chuẩn (mg/L)", [`${b}:${n + 2}`], "n"], ["spike", "V mẫu (mL)", [`${b}:${n + 3}`], "n"]];
  const DIEN = {
    cl: [["hc", "Ngày pha AgNO₃ 0,0141 N", ["cl_bc:14,0:0"], "d"], ["hc", "Ngày pha NaCl 0,0141 M (Cl⁻ 500 mg/L)", ["cl_bc:14,0:1"], "d"]],
    docung: [["hc", "Ngày pha EDTA 0,01 M", ["docung_bc:12,0:0"], "d"], ["hc", "Ngày pha canxi chuẩn 1000 mg/L (0,01 M)", ["docung_bc:12,0:1"], "d"]],
    s2: phaChuan("s2_bb:17,0", "s2_bb:18,0", 0),
    cl2: [["hc", "Ngày pha Na₂S₂O₃ 10 mmol/L", ["cl2_bc:10,0:0"], "d"], ["hc", "Ngày pha KIO₃ 10 mmol/L", ["cl2_bc:10,0:1"], "d"]].concat(phaChuan("cl2_bb:6,0", "cl2_bb:6,0", 5)),
    so4: phaChuan("so4_bb:6,0", "so4_bb:6,0", 5),
    chdbm: [["hc", "LAS chuẩn (BCTN)", ["chdbm_bc:10,0:0"], "t"], ["hc", "Chuẩn LAS gốc", ["chdbm_bb:6,0:0", "chdbm_bb_abs:6,0:0"], "t"], ["hc", "Chuẩn LAS làm việc", ["chdbm_bb:6,0:1", "chdbm_bb_abs:6,0:1"], "t"]],
    f: [["hc", "Dung dịch chuẩn gốc F⁻ 100 µg/mL", ["f_bc:10,0:0"], "t"], ["hc", "Mẻ mẫu", ["f_bb:1,0:0"], "t"]]
  };
  const TU = { s2: ["s2_bb:17,0:0", "s2_bb:18,0:0"], cl2: ["cl2_bb:6,0:0", "cl2_bb:6,0:5"], so4: ["so4_bb:6,0:0", "so4_bb:6,0:5"] };
  function dienPhieu(sel) {
    const tu = {}; if (TU[ct.id]) { tu[TU[ct.id][0]] = so1(st.ccs); tu[TU[ct.id][1]] = so1(st.spike); }
    if (ct.id === "f") tu["f_bb:1,0:0"] = [...new Set(sel.map(m => m.split("-")[0]))].join(", ");
    Object.keys(tu).forEach(k => { tu[k] = String(tu[k] || "").replace(".", ","); if (!tu[k]) delete tu[k]; });
    return Object.assign(tu, st.dien);
  }
  function khoiDien() {
    const ds = DIEN[ct.id]; if (!ds) return "";
    const oD = ([, nhan, k, loai]) => { const v = st.dien[k[0]] || "", m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(v), ngay = loai === "d" && (!v || m); return `<label class="o">${nhan}<input data-cd="${e(JSON.stringify(k))}" data-loai="${ngay ? "d" : loai === "n" ? "n" : "t"}" value="${e(ngay ? (m ? `${m[3]}-${m[2]}-${m[1]}` : "") : v)}" ${ngay ? 'type="date"' : loai === "n" ? 'inputmode="decimal"' : ""} autocomplete="off"></label>`; };
    return `<section class="khoi"><h2>Thông tin ghi trên biểu mẫu</h2>${[["hc", "Hoá chất, dung dịch chuẩn"], ["ccs", "Pha mẫu CCS"], ["spike", "Pha mẫu + spike"]].filter(([n]) => ds.some(d => d[0] === n)).map(([n, t]) => `<h3>${t}${n === "hc" ? "" : ` <span data-tu="${n}"></span> ${ct.donVi}`}</h3><div class="hang">${ds.filter(d => d[0] === n).map(oD).join("")}</div>`).join("")}<p class="phu">Các ô này điền vào chỗ chấm (......) trên BBXLM và BCTN.${TU[ct.id] ? " Nồng độ CCS và spike lấy từ Thông tin mẻ." : ""}</p></section>`;
  }

  /* Danh sách dòng của bảng đo: [khoá kết quả, nhãn, đường dẫn state, dữ liệu, là dòng QC] */
  function dong(sel) {
    const r = st.blanks.map((b, i) => ["b" + i, st.blanks.length > 1 ? "Blank " + (i + 1) : "Blank", ["blanks", i], b, 1]);
    r.push(["ccs", "CCS " + String(st.ccs).replace(".", ",") + " " + ct.donVi, ["ccsRow"], st.ccsRow, 1]);
    sel.forEach(m => { r.push(["m:" + m, m, ["rows", m], st.rows[m], 0]); if (m === st.qcOf) { r.push(["lap", m + " LẶP", ["lap"], st.lap, 1]); r.push(["sp", m + " + SP " + String(st.spike).replace(".", ","), ["sp"], st.sp, 1]); } });
    return r;
  }
  const MU = "⁰¹²³⁴⁵⁶⁷⁸⁹", luy = i => "10" + String(1 - i).replace(/\d/g, x => MU[x]).replace("-", "⁻");
  const ketQua = (kq, k) => k[0] === "b" ? kq.blanks[+k.slice(1)] : k.slice(0, 2) === "m:" ? kq.mau[k.slice(2)] : kq[k];
  const cotDo = () => ct.fields.concat(ct.loai === "uv" ? [{ k: "doc", label: st.mode === "abs" ? "Abs" : "C đo (mg/L)", chinh: 1 }] : []);
  function khoiDo(sel) {
    const cot = cotDo();
    return `<section class="khoi nhapso"><h2>Số liệu thử nghiệm</h2><div class="hang" style="margin-bottom:.9rem"><label class="o rong">Mẫu làm lặp và thêm chuẩn${oChon(["qcOf"], st.qcOf, sel.map(m => [m, m]), "Mẫu làm lặp và thêm chuẩn")}</label>
      ${ct.loai === "uv" || ct.id === "cl" ? `<label class="o rong">Thu hồi spike tính trên${oChon(["spBasis"], st.spBasis, [["c", "Nồng độ trong mẫu gốc"], ["raw", "Dung dịch đo, sau pha loãng"]], "Thu hồi spike tính trên")}</label>` : ""}${ct.nhieuBlank ? `<button class="nut" data-viec="themblank">Thêm blank</button>${st.blanks.length > 1 ? '<button class="nut" data-viec="botblank">Bớt blank</button>' : ""}` : ""}</div>
      <p class="phu keo">Kéo ngang bảng để xem hết các cột.</p><div class="cuon"><table class="nhap"><thead><tr><th>Mã mẫu</th><th>Nền</th>${cot.map(f => `<th>${f.label}</th>`).join("")}<th>Kết quả<br>${ct.donVi}</th><th>Báo cáo</th><th>Ghi chú</th></tr></thead><tbody>
      ${dong(sel).map(([k, n, p, v, qc]) => `<tr class="${qc ? "qc" : ""}"><td>${lien(n)}</td><td>${qc ? "" : oChon(p.concat("nen"), v.nen, Object.entries(NEN), "Nền mẫu " + n)}</td>${cot.map(f => `<td>${f.k === "f" && k[0] === "b" && k !== "lap" ? "" : `<input ${f.time ? 'type="time"' : 'inputmode="decimal"'} class="${f.chinh ? "chinhnhap" : ""}" data-p="${e(JSON.stringify(p.concat(f.k)))}" value="${e(so1(v[f.k]))}" aria-label="${e(n + ", " + f.label)}" autocomplete="off">`}</td>`).join("")}<td class="kq" data-kq="${e(k)}"></td><td data-bc="${e(k)}"></td><td><input class="ghi" data-p="${e(JSON.stringify(p.concat("ghi")))}" value="${e(v.ghi)}" aria-label="${e("Ghi chú " + n)}"></td></tr>`).join("")}</tbody></table></div>
      <p class="phu">Không làm mẫu lặp hoặc mẫu spike thì để trống dòng đó.</p></section><section class="khoi"><h2>Kiểm soát chất lượng</h2><div id="qc"></div></section>`;
  }
  const lien = n => String(n).split(" ").map(x => `<span class="lien">${e(x)}</span>`).join(" "); /* không ngắt dòng giữa mã mẫu */
  function khoiMPN(sel) {
    const dong2 = (ten, r, p, kq, tra) => {
      const ip = (a, t) => T.MUC.map((_, i) => `<td class="ong ${a}"><input inputmode="numeric" maxlength="1" class="${a === "bg" ? "chinhnhap" : ""}" data-p="${e(JSON.stringify(p.concat(a, i)))}" value="${e(r[a][i])}" aria-label="${e(ten + ", " + t + ", " + luy(i) + " mL")}" autocomplete="off"></td>`).join("");
      return `<tbody class="${kq === "qcblank" ? "qc" : ""}"><tr><td class="ma" rowspan="2">${lien(ten)}${kq === "qcblank" ? " <small>Kiểm soát chất lượng</small>" : ""}</td><td class="mt lb">LB</td>${ip("lb", "LB")}<td class="cuoi" rowspan="2">${oChon(p.concat("dau"), r.dau, [["", "Tự chọn"]].concat([0, 1, 2, 3].map(i => [i, luy(i) + " mL"])), "Dãy đầu " + ten)}</td><td class="cuoi" rowspan="2" data-tra="${e(tra)}"></td><td rowspan="2" class="kq cuoi" data-kq="${e(kq)}"></td><td class="cuoi" rowspan="2"><input class="kqbc" data-p="${e(JSON.stringify(p.concat("bc")))}" data-kbc="${e(kq)}" value="${e(r.bc || "")}" aria-label="KQ báo cáo ${e(ten)}" autocomplete="off"><small class="phu"></small></td><td class="cuoi" rowspan="2"><input class="ghi" data-p="${e(JSON.stringify(p.concat("ghi")))}" value="${e(r.ghi)}" aria-label="Ghi chú ${e(ten)}"></td></tr><tr><td class="mt bg">BGBL</td>${ip("bg", "BGBL")}</tr></tbody>`;
    };
    return `<section class="khoi nhapso"><h2>Số ống dương tính (trên 5 ống)</h2><p class="phu keo">Kéo ngang bảng để xem hết các cột.</p><div class="cuon"><table class="nhap mpn5"><thead><tr><th rowspan="2">Mã mẫu</th><th rowspan="2">Môi trường</th><th colspan="6">Thể tích mẫu cấy (mL)</th><th rowspan="2">Dãy đầu để tra</th><th rowspan="2">Tra bảng</th><th rowspan="2">${ct.donVi}</th><th rowspan="2">KQ báo cáo</th><th rowspan="2">Ghi chú</th></tr><tr>${T.MUC.map((_, i) => `<th>${luy(i)}</th>`).join("")}</tr></thead>
      ${dong2("Blank", st.bk, ["bk"], "qcblank", "")}${sel.map(m => dong2(m, st.rows[m], ["rows", m], "m:" + m, m)).join("")}</table></div>
      <p class="phu">Kết quả = MPN tra bảng (5 ống × 3 nồng độ) × 10 / V mẫu ở dãy đầu, tính theo ống BGBL. Tự chọn lấy dãy pha loãng cao nhất còn đủ 5/5 ống dương và hai dãy kế tiếp. Với Blank, ống LB âm tính không cần nhập BGBL.</p><p class="phu">KQ báo cáo tự điền theo kết quả; kết quả &lt;1,8 ghi là KPH. Có thể sửa tay. Đổi số ống hoặc dãy đầu thì ô này tự điền lại.</p></section><section class="khoi"><h2>Kiểm soát chất lượng</h2><div id="qc"></div></section>`;
  }

  /* ---------- Tính lại ---------- */
  const tuBC = k => k && k.c !== undefined ? k.text === "<1,8" ? "KPH" : k.text : "", baoCaoMPN = (k, r) => k && k.c !== undefined ? String(r.bc || "").trim() || tuBC(k) : "";
  function tinh() {
    const sel = chon();
    if (ct.loai !== "mpn") return T.tinhMe(ct, st, sel);
    const kq = { mau: {}, bc: {}, qc: [] }, B = st.bk, coB = x => String(x === undefined ? "" : x).trim() !== "";
    /* Blank: ống LB âm tính không cần cấy chuyền nên ô BGBL trống được tính là 0 */
    kq.qcblank = T.mpn(B.bg.map((x, i) => !coB(x) && T.so(B.lb[i]) === 0 ? "0" : x), B.dau);
    if (B.lb.concat(B.bg).some(coB)) {
      const l = B.lb.map(T.so), g = B.bg.map(T.so), sai = B.lb.concat(B.bg).some(x => coB(x) && !/^[0-5]$/.test(String(x).trim())), duong = l.concat(g).some(x => x > 0), du = l.some(x => x !== null) && l.every((x, i) => x !== null || g[i] === null);
      kq.qc.push({ ten: "Blank", giaTri: sai ? "Số ống phải là 0 đến 5" : duong ? `LB ${l.reduce((a, x) => a + (x || 0), 0)} ống, BGBL ${g.reduce((a, x) => a + (x || 0), 0)} ống dương tính` : "0 ống dương tính", gioiHan: "Không có ống dương tính", dat: sai ? null : duong ? false : du ? true : null });
    }
    sel.forEach(m => {
      const r = st.rows[m]; let k = T.mpn(r.bg, r.dau);
      if (k.c !== undefined && r.bg.some((x, i) => T.so(x) !== null && T.so(r.lb[i]) !== null && T.so(x) > T.so(r.lb[i]))) k = { loi: "BGBL nhiều hơn LB" };
      kq.mau[m] = k; if (k.c !== undefined) kq.bc[m] = { c: k.c, text: baoCaoMPN(k, r) };
    });
    return kq;
  }
  const dKq = () => Math.max(ct.dec, 2) + (ct.dec > 1 ? 1 : 0);
  const nhanQC = q => q.dat === null ? '<span class="tag chua">Chưa đánh giá</span>' : q.dat ? '<span class="tag dat">Đạt</span>' : '<span class="tag kdat">Không đạt</span>';
  function bangQC(kq) {
    if (!kq.qc.length) return ct.loai === "mpn" ? "<p>Nhập số ống dương tính của Blank để đánh giá.</p>" : "<p>Nhập blank, CCS, mẫu lặp hoặc mẫu spike để đánh giá.</p>";
    return `<div class="cuon"><table><thead><tr><th>Mẫu kiểm soát</th><th>Giá trị</th><th>Giới hạn</th><th>Đánh giá</th></tr></thead><tbody>${kq.qc.map(q => `<tr><td>${e(q.ten)}</td><td>${e(q.giaTri)}</td><td>${e(q.gioiHan || "Không có tiêu chí")}</td><td>${nhanQC(q)}</td></tr>`).join("")}</tbody></table></div>${ct.loai === "mpn" ? "" : `<p class="phu">Tiêu chí theo nền ${NEN[kq.nenQC].toLowerCase()}${kq.tieuChi ? "" : ": file BCTN chưa có tiêu chí cho nền này"}.</p>`}`;
  }
  /* Mỗi ô rộng vừa đủ để thấy trọn số đang có; cột lấy theo ô rộng nhất. */
  function vuaO() {
    document.querySelectorAll(".nhapso .nhap input:not([type=time]):not([maxlength])").forEach(i => { const n = i.value.length; i.style.minWidth = n > 3 ? `calc(${Math.min(n, 40) + 1}ch + .8rem + 2px)` : ""; });
    document.querySelectorAll(".nhapso").forEach(k => { const c = k.querySelector(".cuon"); k.classList.toggle("conkeo", c.scrollWidth > c.clientWidth + 1); });
  }
  addEventListener("resize", vuaO);
  function capNhat() {
    const kq = tinh(), sel = chon();
    document.querySelectorAll("[data-kq]").forEach(td => {
      const r = ketQua(kq, td.dataset.kq) || {};
      td.innerHTML = r.loi ? `<small>${e(r.loi)}</small>` : r.c === undefined ? "" : e(ct.loai === "mpn" ? r.text : T.hien(r.c, dKq()));
    });
    document.querySelectorAll("[data-bc]").forEach(td => { const k = td.dataset.bc, b = k.slice(0, 2) === "m:" && kq.bc[k.slice(2)]; td.innerHTML = b ? `<b>${e(b.text)}</b>${b.mdl === null ? '<br><small class="phu">chưa có MDL</small>' : ""}` : ""; });
    document.querySelectorAll("[data-tra]").forEach(td => { const r = kq.mau[td.dataset.tra] || kq.qcblank; td.textContent = r.ma ? r.ma.split("").join("-") + (r.tra ? " → " + r.tra : "") : ""; });
    document.querySelectorAll("[data-kbc]").forEach(i => { const q = i.dataset.kbc, k = q === "qcblank" ? kq.qcblank : kq.mau[q.slice(2)], r = q === "qcblank" ? st.bk : st.rows[q.slice(2)], tay = String(r.bc || "").trim(), tu = tuBC(k); if (i !== document.activeElement) i.value = tay || tu; i.nextElementSibling.textContent = tay && tay !== tu ? "Sửa tay" + (tu ? ", tự tính là " + tu : "") : ""; });
    if ($("#qc")) $("#qc").innerHTML = bangQC(kq);
    document.querySelectorAll("[data-tu]").forEach(x => { x.textContent = so1(st[x.dataset.tu]) || "…"; });
    if ($("#ni2")) {
      const n = T.nI2(st.s2.i1, st.s2.i2, st.s2.i3), c = n === null ? null : T.cS2(st.s2.s1, n, st.s2.s2, st.s2.s3, st.s2.s4);
      $("#ni2").textContent = n === null ? "–" : T.hien(n, 4) + " N"; $("#cs2").textContent = c === null ? "–" : T.hien(c, 2) + " mg/L";
    }
    vuaO();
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
    if (ct.loai === "mpn" && !kq.qc.length) cb.push("Chưa có mẫu Blank");
    if (ct.loai !== "mpn" && !kq.tieuChi) cb.push("Chưa có tiêu chí QC cho nền này");
    hop(`<h2>Hoàn thành ${ma.length} mẫu ${ct.ten}?</h2><ul>${ma.map(m => `<li>${e(m)}: <b>${e(kq.bc[m].text)}</b> ${ct.donVi}</li>`).join("")}</ul><p class="phu">Kết quả được lưu và ô ${e(ct.cot)} của các mẫu này được tích trong Google Sheet. Mẫu đã tích sẽ không hiện lại trên web.</p>
      ${cb.length ? `<div class="bao loi" style="margin-top:.75rem"><b>Cần xem lại</b><ul>${cb.map(x => `<li>${e(x)}</li>`).join("")}</ul><label class="xn"><input type="checkbox" id="xn"><span>Tôi đã xem và vẫn muốn lưu</span></label></div>` : ""}<div id="loigui" role="alert"></div>
      <div class="hang"><button class="nut" data-viec="dong">Quay lại</button><button class="nut chinh" data-viec="gui" ${cb.length ? "disabled" : ""}>Hoàn thành ${ma.length} mẫu</button></div>`);
  }
  function goiTin(kq) {
    const ma = Object.keys(kq.bc), qcTxt = kq.qc.map(q => `${q.ten}: ${q.giaTri} [${q.dat === null ? "chưa đánh giá" : q.dat ? "đạt" : "không đạt"}]`).join("; ");
    const chung = [st.info.cb, st.info.th, st.info.nhan, st.info.ngay], dau = ["Người chuẩn bị", "Người thực hiện", "Ngày nhận mẫu", "Ngày thử nghiệm"];
    if (ct.loai === "mpn") return { ct: ct.id, column: ct.cot, codes: ma, batch: st.me, headers: ["Mã mẫu"].concat(dau, ["Nhiệt độ LB", "LB bắt đầu", "LB kết thúc", "Nhiệt độ BGBL", "BGBL bắt đầu", "BGBL kết thúc"], T.MUC.map((_, i) => "LB " + luy(i) + " mL"), T.MUC.map((_, i) => "BGBL " + luy(i) + " mL"), ["Tổ hợp tra", "Kết quả (MPN/100 mL)", "Ghi chú"]),
      rows: (kq.qc.length ? ["Blank"] : []).concat(ma).map((m, i) => { const bl = kq.qc.length && !i, r = bl ? st.bk : st.rows[m], k = bl ? kq.qcblank : kq.mau[m], n = x => T.so(x) === null ? "" : T.so(x); return [m].concat(chung, [n(st.u.lbT), st.u.lb1, st.u.lb2, n(st.u.bgT), st.u.bg1, st.u.bg2], r.lb.map(n), r.bg.map(n), [(k.ma || "").split("").join(" - ") + (k.tra ? " → " + k.tra + ", tính được " + k.text : ""), baoCaoMPN(k, r), bl ? [kq.qc[0].dat === null ? "Blank chưa đánh giá" : kq.qc[0].dat ? "Blank đạt" : "Blank không đạt", r.ghi].filter(Boolean).join("; ") : r.ghi]); }) };
    const cot = ct.fields.concat(ct.loai === "uv" ? [{ k: "doc", label: "Số đọc máy UV" }] : []);
    const thamSo = (ct.params || []).map(p => p.label + " = " + st.params[p.k]).concat("CCS = " + st.ccs, "Spike = " + st.spike, ct.loai === "uv" ? (st.mode === "abs" ? "Đọc Abs, a = " + st.dc.a + ", b = " + st.dc.b : "Đọc C đo") : [], ct.chuanHoaS2 && $("#ni2") ? "N I2: " + $("#ni2").textContent + ", S2- chuẩn: " + $("#cs2").textContent : [], (DIEN[ct.id] || []).filter(d => st.dien[d[2][0]]).map(d => (d[0] === "ccs" ? "CCS, " : d[0] === "spike" ? "Spike, " : "") + d[1] + ": " + st.dien[d[2][0]])).join("; ");
    const rows = dong(chon()).map(([k, n, p, v, qc]) => { const r = ketQua(kq, k) || {}, b = !qc && kq.bc[n]; return r.c === undefined ? null : [n].concat(chung, [qc ? "QC" : v.nen], cot.map(f => f.k === "f" && /^b\d/.test(k) ? "" : T.so(v[f.k]) === null ? String(v[f.k] || "") : T.so(v[f.k])), [+r.c.toFixed(5), b ? b.text : "", v.ghi || "", thamSo, qcTxt]); }).filter(Boolean);
    return { ct: ct.id, column: ct.cot, codes: ma, batch: st.me, headers: ["Mã mẫu"].concat(dau, ["Nền"], cot.map(f => f.label), ["Kết quả (" + ct.donVi + ")", "Kết quả báo cáo", "Ghi chú", "Thông số mẻ", "Đánh giá QC"]), rows };
  }
  async function gui(nut) {
    if (dangGui) return;
    dangGui = true; nut.disabled = true; nut.textContent = "Đang lưu…";
    try {
      const g = goiTin(tinh()); luu();
      const r = await goi("complete", g);
      luuPhieu({ id: g.batch, xong: true, ma: g.codes, st: chep(st) }, st.ban);
      const me = moiMe(); me.params = st.params; me.dc = st.dc; me.mode = st.mode; me.info = st.info; me.u = st.u; me.s2 = st.s2; me.dien = st.dien;
      Object.keys(st.rows).forEach(m => { if (!g.codes.includes(m)) me.rows[m] = st.rows[m]; }); me.bo = st.bo;
      st = me; luu();
      if (duLieu) duLieu.samples.forEach(s => { if (g.codes.includes(s.code)) s.cts = s.cts.filter(c => c !== ct.cot); });
      $("#hop").close(); xem = "nhap"; await tai(); dongBo(); tabs(); trangChiTieu();
      $("#tin").innerHTML = `<div class="bao tot">Đã hoàn thành ${r.done.length} mẫu: ${e(r.done.join(", "))}. ${coForm() ? "BBXLM và BCTN của mẻ này nằm ở mục Đã lưu." : ""}</div>`; scrollTo(0, 0);
    } catch (x) {
      nut.disabled = false; nut.textContent = "Thử lưu lại";
      $("#loigui").innerHTML = `<div class="bao loi" style="margin-top:.75rem">Chưa lưu được (${e(x.message === "SAI_MA" ? "mã truy cập chưa đúng" : x.message)}). Số liệu vẫn còn trên máy này; lưu lại không tạo dòng trùng.</div>`;
    }
    dangGui = false;
  }

  /* ---------- BBXLM và BCTN theo biểu mẫu ---------- */
  const FORM = () => ({ bb: ct.id === "chdbm" && st.mode === "abs" ? "chdbm_bb_abs" : ct.id + "_bb", bc: ct.id + "_bc" });
  const coForm = () => !!window.PHIEU && PHIEU.co(ct.id + "_bb") && PHIEU.co(ct.id + "_bc");
  const ngayVN = d => d ? d.split("-").reverse().join("/") : "";
  function duLieuPhieu(loai) {
    const kq = tinh(), sel = chon(), n = x => { const v = T.so(x); return v === null ? String(x === undefined || x === null ? "" : x) : { n: v }; }, so = (v, d) => v === null || v === undefined || !isFinite(v) ? "" : { n: v, d };
    const nen = [...new Set(sel.map(m => NEN[st.rows[m].nen]))].join(", "), i = st.info, P = k => T.so(st.params[k]);
    const put = { cb: i.cb, th: i.th, ngay: ngayVN(i.ngay), nhan: ngayVN(i.nhan), xong: ngayVN(i.xong), nop: ngayVN(i.nop), moTa: i.moTa, loai: nen, maMe: [...new Set(sel.map(m => m.split("-")[0]))] };
    Object.keys(st.params).forEach(k => { put["P." + k] = n(st.params[k]); }); Object.keys(st.s2).forEach(k => { put["S." + k] = n(st.s2[k]); });
    const ce = ct.id === "docung" && P("ao") > 0 ? P("cca") * P("vca") / P("ao") : null; put.cEDTA = so(ce, 4);
    if (ct.chuanHoaS2) { const x = T.nI2(st.s2.i1, st.s2.i2, st.s2.i3); put.nI2 = so(x, 4); put.cS2 = so(x === null ? null : T.cS2(st.s2.s1, x, st.s2.s2, st.s2.s3, st.s2.s4), 2); }
    if (ct.loai === "mpn") return phieuMPN(kq, sel, put);
    const co = k => { const r = ketQua(kq, k); return r && r.c !== undefined ? r : null; }, dat = t => { const q = kq.qc.find(x => x.ten.startsWith(t)); return q && q.dat !== null ? q.dat : null; };
    let ds = dong(sel).filter(([k]) => co(k) || (k !== "lap" && k !== "sp")); ds = ds.filter(([k]) => k === "b0").concat(ds.filter(([k]) => !/^b\d/.test(k)), ds.filter(([k]) => /^b[1-9]/.test(k)));
    const A0 = T.so(st.blanks[0].v), N = P("N"), D = dKq();
    const d = ds.map(([k, ten, , v, qc]) => {
      const r = co(k) || {}, bl = /^b\d/.test(k), V = T.so(v.v), vm = T.so(v.vm), x = { code: bl ? "Blank" : ten, nen: qc ? "" : NEN[v.nen] };
      ct.fields.forEach(f => { x[f.k] = n(v[f.k]); });
      if (bl) { if (ct.id === "cl") x.f = { n: 1 }; }
      x.vBlank = bl ? n(v.v) : ""; x.vMau = bl ? (ct.id === "cl" ? "-" : "") : n(v.v); x.doc = n(v.doc); x.cdo = st.mode === "abs" ? so(r.cdo, 4) : n(v.doc); x.c = so(r.c, D); x.ghi = v.ghi || "";
      if (ct.loai === "uv" && st.mode === "abs" && ct.id !== "chdbm" && String(v.doc || "").trim()) x.ghi = "Abs = " + String(v.doc).replace(".", ",") + (x.ghi ? "; " + x.ghi : "");
      if (ct.id === "cl" && V !== null && vm > 0 && N > 0) x.cTho = so(V * N * 35450 * (bl ? 1 : T.so(v.f) || 1) / vm, 2);
      if (ct.id === "docung") { x.vTru = V === null || (!bl && A0 === null) ? "" : so(bl ? V : V - A0, 2); x.bEDTA = V === null ? "" : so(ce === null ? null : ce * 100, 2); }
      if (ct.id === "cl2") { x.c1 = n(st.params.c1); x.c2 = n(st.params.c2); }
      return x;
    });
    const lap = !!co("lap");
    const kph = m => { const b = kq.bc[m]; if (!b) return ""; if (b.text === "KPH") return ct.id === "cl" || ct.id === "docung" ? "KPH (MDL=" + String(b.mdl).replace(".", ",") + ")" : "KPH"; return /^[\d,]+$/.test(b.text) ? { n: T.so(b.text), d: (b.text.split(",")[1] || "").length } : b.text; };
    const ev = ds.map(([k, ten, , v, qc]) => {
      const r = co(k) || {}, x = { code: /^b\d/.test(k) ? "Blank" : ten, loai: qc ? "" : NEN[v.nen], c: so(r.c, D) }, laQC = k === "m:" + st.qcOf; let q = null;
      if (/^b\d/.test(k)) { const t = kq.qc.filter(y => y.ten.startsWith("Blank")), j = kq.blanks.slice(0, +k.slice(1)).filter(y => y.c !== undefined).length; q = r.c === undefined ? null : t[j].dat; }
      else if (k === "ccs") { x.hsth = so(r.hsth, 1); q = dat("CCS"); }
      else if (k === "sp") { x.spThu = so(kq.spThu, D); x.hsth = so(kq.spHsth, 1); q = dat("Thêm chuẩn"); }
      else if (k === "lap" ? BIEUMAU.F[ct.id + "_bc"].rpd === "lap" : laQC && lap && BIEUMAU.F[ct.id + "_bc"].rpd !== "lap") { x.rpd = so(kq.rpd, 2); q = dat("Mẫu lặp"); }
      if (!qc) { x.bc = kph(ten); if (laQC && lap) x.gop = 1; }
      x.dat = q === true ? "x" : ""; x.kdat = q === false ? "x" : ""; return x;
    });
    return { put, d, e: ev, g: [], dien: dienPhieu(sel) };
  }
  function phieuMPN(kq, sel, put) {
    const M = i => [["", "10"], ["^", String(1 - i).replace("-", "−")]], ong = (i, x) => M(i).concat([["", "\n(" + x + "/5)"]]), u = st.u, co = x => String(x === undefined ? "" : x).trim() !== "", gio = s => s ? s.slice(11, 16) + "\n" + s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(2, 4) : "";
    const h = (a, b) => { const x = (new Date(b) - new Date(a)) / 36e5; return a && b && x > 0 ? { n: +x.toFixed(1) } : ""; }, nh = x => { const v = T.so(x); return v === null ? null : Math.abs(v - 37) <= .5; };
    const d = [], g = [];
    (kq.qc.length ? [null] : []).concat(sel).forEach(ma => {
      const m = ma || "Blank", r = ma ? st.rows[ma] : st.bk, k = ma ? kq.mau[ma] : kq.qcblank, muc = [0, 1, 2, 3, 4, 5].filter(i => co(r.lb[i]) || co(r.bg[i])), nhom = [];
      for (let i = 0; i < muc.length || !i; i += 3) nhom.push(muc.slice(i, i + 3));
      nhom.forEach((ds, i) => { const x = { code: i ? m + " (tiếp)" : m, lb1: gio(u.lb1), lb2: gio(u.lb2), bg1: gio(u.bg1), bg2: gio(u.bg2) }, a = nh(u.lbT), b = nh(u.bgT); x.lD = a ? "x" : ""; x.lK = a === false ? "x" : ""; x.bD = b ? "x" : ""; x.bK = b === false ? "x" : ""; ds.forEach((l, j) => { x["l" + j] = co(r.lb[l]) ? ong(l, r.lb[l]) : ""; x["b" + j] = co(r.bg[l]) ? ong(l, r.bg[l]) : ""; }); d.push(x); });
      const c5 = muc.length > 5 ? muc.slice(k.i ? 1 : 0).slice(0, 5) : muc, o = { "0,0": m, "0,7": h(u.lb1, u.lb2), "2,7": h(u.bg1, u.bg2), "0,8": k.ma ? k.ma.split("").join(" - ") + (k.tra ? "\n" + k.tra : "") : "", "0,10": baoCaoMPN(k, r) };
      c5.forEach((l, j) => { o["0," + (j + 2)] = M(l); o["1," + (j + 2)] = co(r.lb[l]) ? { n: +r.lb[l] } : ""; o["2," + (j + 2)] = co(r.bg[l]) ? { n: +r.bg[l] } : ""; }); g.push(o);
    });
    return { put, d, e: [], g, dien: st.dien };
  }
  const phieu = k => Object.assign(PHIEU.dung(FORM()[k], duLieuPhieu(k)), { ten: k === "bb" ? "BBXLM" : "BCTN" });
  const coTrang = () => { const p = $("#phieu"), t = p && p.querySelector(".bm-trang"); if (t) p.style.zoom = Math.max(.6, Math.min(1, p.parentElement.clientWidth / t.offsetWidth)); };
  async function vePhieu() { const p = $("#phieu"); p.style.zoom = 1; await PHIEU.trang(phieu(xem), p, true); coTrang(); }
  addEventListener("resize", coTrang);
  const baoTin = (t, loi) => { const h = $("#tin"); h.innerHTML = `<div class="bao ${loi ? "loi" : "tot"}">${t}</div>`; h.scrollIntoView({ block: "nearest" }); };
  let fileCho = null;
  async function xuat(kieu, nut) {
    if (dangXuat) return; dangXuat = true; const cu = nut.textContent; nut.disabled = true; nut.textContent = "Đang xuất…";
    try {
      const b = await PHIEU[kieu]([phieu("bb"), phieu("bc")]), a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = `BBXLM-BCTN ${ct.tenDay} ${[...new Set(chon().map(m => m.split("-")[0]))].slice(0, 3).join("_")} ${st.info.ngay || homNay()}.${kieu === "pdf" ? "pdf" : "xlsx"}`.replace(/[\\/:*?"<>|]/g, "-");
      /* Ứng dụng đã cài trên iPhone, iPad không có mục Tải về: đưa file qua bảng Chia sẻ để lưu vào Tệp, in hoặc gửi đi. */
      const f = new File([b], a.download, { type: kieu === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      if (daCai && laIOS && navigator.canShare && navigator.canShare({ files: [f] })) { fileCho = f; hop(`<h2>File đã sẵn sàng</h2><p>${e(f.name)}</p><div class="hang"><button class="nut" data-viec="dong">Đóng</button><button class="nut chinh" data-viec="chiase">Lưu hoặc chia sẻ</button></div>`); }
      else a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
      baoTin(`Đã xuất ${e(a.download)}.${b.phong === "Tinos" ? " Trình duyệt này không cho đọc phông Times New Roman, nên PDF dùng phông Tinos có cùng cỡ và độ rộng chữ. Để có đúng Times New Roman, hãy xuất bằng Chrome hoặc Edge trên máy tính và bấm Cho phép khi được hỏi về phông chữ." : ""}`);
    } catch (x) { baoTin(`Chưa xuất được: ${e(x.message)}. Kiểm tra mạng rồi thử lại.`, 1); }
    nut.disabled = false; nut.textContent = cu; dangXuat = false;
  }

  /* ---------- Bản nháp và phiếu đã hoàn thành: giữ trên máy rồi đồng bộ với sheet ĐÃ LƯU ----------
     sua: mã phiên bản; goc: các phiên bản mà bản này dựa trên; cho: còn chờ gửi; gui: đã từng gửi; xoa: đã xoá, chờ báo cho Sheet.
     Bản cũ trên Sheet chỉ giữ tên ở máy này, số liệu tải khi mở. */
  const maMoi = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8), khoaP = id => "lab.phieu." + id;
  function dsTho(id) {
    const ds = kho.get(khoaP(id)) || []; let doi = false;
    ds.forEach(b => { if (!b.sua) { b.sua = maMoi(); b.goc = []; b.cho = 1; doi = true; } }); /* bản lưu từ trước khi có đồng bộ */
    if (doi) kho.set(khoaP(id), ds); return ds;
  }
  const dsPhieu = () => dsTho(ct.id).filter(b => !b.xoa).sort((a, b) => a.luc < b.luc ? 1 : -1);
  let ttLuu = "", dangDB = null, henDB = 0, banCho = null;
  /* goc0: phiên bản đang mở mà số liệu này dựa trên. Trả về mã phiên bản mới, hoặc "" khi bộ nhớ đầy. */
  function luuPhieu(b, goc0, giuGio) {
    const ds = dsTho(ct.id), i = ds.findIndex(x => x.id === b.id), cu = ds[i], noi = cu && cu.cho && cu.sua === goc0 && !cu.xoa;
    const x = { id: b.id, xong: b.xong, ma: b.ma, st: b.st, ten: b.ma.join(", "), th: b.st.info.th, luc: giuGio && b.luc || new Date().toISOString(), cho: 1, sua: noi && !cu.gui ? cu.sua : maMoi(), goc: noi ? cu.gui ? cu.goc.concat(cu.sua) : cu.goc : goc0 ? [goc0] : [] };
    if (i < 0) ds.unshift(x); else ds[i] = x;
    if (!kho.set(khoaP(ct.id), ds)) return "";
    clearTimeout(henDB); henDB = setTimeout(dongBoPhieu, giuGio ? 1500 : 0); return x.sua;
  }
  const chuaCap = "Apps Script chưa có phần đồng bộ bản lưu. Hãy cập nhật Code.gs; trong lúc đó các bản chỉ nằm trên máy này.";
  function dongBoPhieu() {
    if (laThu() || !coQuyen()) return Promise.resolve();
    if (dangDB) { dangDB.lai = true; return dangDB.viec; }
    const d = dangDB = { lai: false }; ttLuu = "Đang đồng bộ với Google Sheet…"; veTTLuu();
    return d.viec = (async () => {
      try {
        const ids = Object.keys(CT).filter(id => ct && id === ct.id || (kho.get(khoaP(id)) || []).some(b => b.cho || !b.sua));
        for (const id of ids) for (let lan = 0; lan < 30 && await motLuot(id); lan++);
        ttLuu = "Đã đồng bộ với Google Sheet lúc " + new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) + ".";
      } catch (x) { ttLuu = x.message === "Yêu cầu không hợp lệ" ? chuaCap : x.message === "SAI_MA" ? "Chưa đồng bộ được: mã truy cập chưa đúng." : x.message === "DAY" ? "Bộ nhớ trình duyệt đã đầy nên chưa cập nhật được danh sách." : "Chưa đồng bộ được, web sẽ thử lại khi có mạng. (" + x.message + ")"; }
      dangDB = null; veLuu(); if (d.lai) return dongBoPhieu();
    })();
  }
  /* Gửi tối đa 10 bản đang chờ và nhận danh sách mới. Trả về true nếu còn bản phải gửi. */
  async function motLuot(id) {
    let ds = dsTho(id); const gui = ds.filter(b => b.cho).slice(0, 10), gs = Object.fromEntries(gui.map(b => [b.id, b.sua]));
    gui.forEach(b => { b.gui = 1; }); if (gui.length) kho.set(khoaP(id), ds);
    const r = await goi("luu", { ct: id, items: gui.map(b => b.xoa ? { id: b.id, xoa: 1, goc: b.goc, sua: b.sua } : { id: b.id, xong: b.xong, ma: b.ma, ten: b.ten, luc: b.luc, th: b.th, sua: b.sua, goc: b.goc, st: b.st }) });
    ds = dsTho(id); const may = Object.fromEntries(ds.map(b => [b.id, b])), ra = [], o = ct && ct.id === id;
    r.khac.forEach(k => { /* máy khác đã sửa trước: giữ bản của máy này thành một bản riêng; bản xoá thì bỏ lệnh xoá */
      const b = may[k]; if (!b) return; delete may[k]; if (b.xoa) return;
      const moi = Object.assign({}, b, { id: maMoi(), sua: maMoi(), goc: [], cho: 1, ten: b.ma.join(", ") + (b.xong ? "" : " (bản sửa song song)") }); delete moi.gui;
      if (!b.xong) { moi.st = Object.assign({}, b.st, { me: moi.id }); const x = goc ? goc.st : st; if (o && x && x.me === k) { x.me = moi.id; x.ban = moi.sua; kho.set(KHOA, x); } }
      if (o && goc && goc.ban.id === k) { goc.ban.id = moi.id; goc.ban.sua = moi.sua; }
      ra.push(moi);
    });
    const tren = new Set(r.ds.map(x => x.id));
    ds.forEach(b => { if (may[b.id] && b.cho && !tren.has(b.id) && !(b.id in gs && b.xoa) && !(b.sua === gs[b.id])) ra.push(b); }); /* vừa lưu trong lúc gửi */
    r.ds.forEach(x => {
      const b = may[x.id];
      if (!b) return ra.push(x);
      if (b.cho && b.sua !== x.sua) return ra.push(b);
      ra.push(b.sua === x.sua && b.st ? Object.assign({}, x, { ma: b.ma, st: b.st }) : x);
    });
    ra.sort((a, b) => a.luc < b.luc ? 1 : -1); let giu = 0; ra.forEach(b => { if (!b.cho && b.st && ++giu > 15) { delete b.st; delete b.ma; } });
    if (!kho.set(khoaP(id), ra)) { ra.forEach(b => { if (!b.cho) { delete b.st; delete b.ma; } }); if (!kho.set(khoaP(id), ra)) throw new Error("DAY"); }
    if (o) veLuu(); return ra.some(b => b.cho);
  }
  function veTTLuu() { const t = $("#ttluu"); if (t) t.textContent = ttLuu; }
  function veLuu() {
    if (!ct) return; const t = $('[data-xem="luu"]'); if (t) t.textContent = "Đã lưu (" + dsPhieu().length + ")";
    const k = $("#khoiluu"); if (k && !dangXuat && !k.querySelector("button[disabled]")) { const f = k.contains(document.activeElement) && document.activeElement.dataset, v = f && f.viec, i = f && f.id; k.outerHTML = khoiLuu(); if (v) { const n = [...document.querySelectorAll("#khoiluu [data-viec]")].find(x => x.dataset.viec === v && x.dataset.id === i); if (n) n.focus({ preventScroll: true }); } }
    veTTLuu();
  }
  setInterval(() => { if (ct && xem === "luu" && !document.hidden) dongBoPhieu(); }, 45000);
  addEventListener("online", () => dongBoPhieu());
  document.addEventListener("visibilitychange", () => { if (!document.hidden && ct) dongBoPhieu(); });
  function khoiLuu() {
    const ds = dsPhieu(), gio = s => { const d = new Date(s); return isNaN(d) ? s : d.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }); };
    return `<section class="khoi" id="khoiluu"><h2>Bản nháp và phiếu đã hoàn thành</h2><p class="phu" id="ttluu" role="status">${e(ttLuu)}</p>${!ds.length ? "<p>Chưa có bản nào. Bấm Lưu nháp khi đang nhập số liệu để giữ lại BBXLM và BCTN.</p>" : `<ul class="ds">${ds.map(b => `<li><div><b>${e(b.ten)}</b><span class="tag ${b.xong ? "dat" : "chua"}">${b.xong ? "Đã hoàn thành" : "Bản nháp"}</span><small>Lưu lúc ${e(gio(b.luc))}${b.th ? ", " + e(b.th) : ""}${b.cho ? ". Chưa gửi lên Google Sheet" : ""}</small></div><div class="hang">${`<button class="nut" data-viec="mo" data-id="${e(b.id)}">${b.xong ? "Xem phiếu" : "Mở để nhập tiếp"}</button>`}${coForm() ? `<button class="nut" data-viec="excel" data-id="${e(b.id)}">Xuất Excel</button><button class="nut" data-viec="pdf" data-id="${e(b.id)}">Xuất PDF</button>` : ""}<button class="nut" data-viec="xoaphieu" data-id="${e(b.id)}">Xoá</button></div></li>`).join("")}</ul>`}<p class="phu">${laThu() ? "Các bản này chỉ lưu trên trình duyệt đang dùng." : "Các bản này dùng chung cho mọi máy đã nhập mã truy cập. Số đang nhập dở chỉ nằm trên máy này cho đến khi bạn bấm Lưu nháp."}</p></section>`;
  }
  const tim = id => dsPhieu().find(b => b.id === id), chep = x => JSON.parse(JSON.stringify(x));
  /* Bản đủ số liệu; bản từ máy khác thì tải từ Sheet. */
  async function layPhieu(id) {
    const b = tim(id); if (!b) throw new Error("Bản này đã bị xoá ở máy khác"); if (b.st) return b;
    const x = (await goi("luu", { ct: ct.id, lay: id })).ban, ds = dsTho(ct.id), i = ds.findIndex(y => y.id === id); if (i >= 0 && !ds[i].cho) { ds[i] = x; kho.set(khoaP(ct.id), ds); }
    return x;
  }
  async function voiPhieu(nut, viec) {
    const cu = nut.textContent; nut.disabled = true; nut.textContent = "Đang mở…"; let b = null;
    try { b = await layPhieu(nut.dataset.id); } catch (x) { baoTin(`Chưa mở được bản này: ${e(x.message)}.`, 1); }
    nut.disabled = false; nut.textContent = cu; if (b) await viec(b); else veLuu();
  }
  const hopSt = x => { const m = moiMe(); return Object.assign({}, m, x, { info: Object.assign({}, m.info, x.info), dien: x.dien || {} }); };
  function veMeMoi() { if (goc) { st = goc.st; maCo = null; goc = null; } }
  function moPhieu(b, chac) {
    if (b.xong) { veMeMoi(); goc = { st, ban: b }; b.st = st = hopSt(b.st); maCo = b.ma; xem = "bc"; return trangChiTieu(); }
    veMeMoi();
    if (!chac && st.me !== b.id && coSo(st)) { banCho = b; return hop(`<h2>Mở bản nháp này?</h2><p>Số liệu đang nhập dở sẽ được thay bằng bản nháp. Muốn giữ lại, hãy bấm Lưu nháp trước.</p><div class="hang"><button class="nut" data-viec="dong">Quay lại</button><button class="nut chinh" data-viec="mothat">Mở bản nháp</button></div>`); }
    st = hopSt(chep(b.st)); st.me = b.id; st.ban = b.sua; dongBo(); luu(); xem = "nhap"; trangChiTieu();
    const mat = b.ma.filter(m => !chon().includes(m)); if (mat.length) baoTin(`Các mẫu ${e(mat.join(", "))} không còn trong danh sách chờ nên không hiện.`, 1);
  }
  const coSo = x => ct.loai === "mpn" ? Object.values(x.rows).concat(x.bk || []).some(r => r.lb.concat(r.bg).some(v => v !== "")) : x.blanks.concat(x.ccsRow, x.lap, x.sp, Object.values(x.rows)).some(r => String(r[ct.loai === "uv" ? "doc" : "v"] || "") !== "");
  async function xuatNut(kieu, nut) {
    if (!nut.dataset.id) return xuat(kieu, nut);
    if (dangXuat) return;
    await voiPhieu(nut, async b => { const cu = [st, maCo]; st = hopSt(chep(b.st)); maCo = b.ma; try { await xuat(kieu, nut); } finally { [st, maCo] = cu; veLuu(); } });
  }

  /* ---------- Sự kiện ---------- */
  /* Màn hình đăng nhập: che cả trang cho đến khi máy chủ nhận mã gửi qua email. Số đang nhập dở vẫn nằm trên máy. */
  const nhoCua = { get() { try { return JSON.parse(sessionStorage.getItem("lab.cua")) || {}; } catch (_) { return {}; } }, set(x) { try { sessionStorage.setItem("lab.cua", JSON.stringify(x)); } catch (_) { } } };
  function moCua(tin, dangXuatHan) {
    const cu = kho.get("lab.caidat") || {}, tkCu = dangXuatHan ? "" : cu.tk || cu.tkCu || "";
    kho.set("lab.caidat", { url: caiDat().url, tkCu, luc: cu.luc, emailCu: (kho.get("lab.caidat") || {}).email || (kho.get("lab.caidat") || {}).emailCu || "" }); dem.set({}); duLieu = null;
    if ($("#hop").open) $("#hop").close();
    document.body.classList.remove("momenu"); document.body.classList.add("khoacua");
    if (!$("#cua")) document.body.insertAdjacentHTML("beforeend", '<div id="cua"></div>');
    veCua(tin); clearInterval(henCua); if (tkCu) henCua = setInterval(thuPhienCu, 20000);
  }
  /* Phiên vừa bị từ chối được giữ lại và thử lại khi đang ở màn hình đăng nhập; máy chủ nhận thì vào thẳng, không phải xin mã. */
  let henCua = 0;
  async function thuPhienCu() {
    const c = kho.get("lab.caidat") || {}; if (!$("#cua")) return clearInterval(henCua);
    if (c.tk) return vaoLai(); if (!c.tkCu) return clearInterval(henCua); if (document.hidden) return;
    try {
      const j = await (await fetch(caiDat().url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "list", tk: c.tkCu }) })).json(), n = kho.get("lab.caidat") || {};
      if (j.ok && $("#cua") && !n.tk && n.tkCu === c.tkCu) { kho.set("lab.caidat", { url: c.url, tk: c.tkCu, email: c.emailCu, luc: c.luc }); vaoLai(); }
    } catch (_) { }
  }
  function vaoLai() { clearInterval(henCua); nhoCua.set({}); if ($("#cua")) $("#cua").remove(); document.body.classList.remove("khoacua"); tenNut(); moTrang(); }
  function veCua(tin) {
    const n = nhoCua.get(), buoc2 = n.email && Date.now() - n.luc < 6e5;
    $("#cua").innerHTML = `<form class="khoi" novalidate><p class="hieu2">Sổ thử nghiệm nước</p><h1>${buoc2 ? "Nhập mã trong email" : "Đăng nhập"}</h1>
      ${buoc2 ? `<p>Đã gửi mã 6 số đến <b>${e(n.email)}</b>. Mã dùng được trong 10 phút. Nếu chưa thấy, hãy xem cả mục thư rác.</p><label class="o">Mã 6 số<input id="cma" inputmode="numeric" autocomplete="one-time-code" maxlength="7"></label>`
        : `<p>Dùng Gmail đã được cấp quyền. Web sẽ gửi mã đăng nhập đến hộp thư đó.</p><label class="o">Địa chỉ Gmail<input id="cemail" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" value="${e(n.email || (kho.get("lab.caidat") || {}).emailCu || "")}"></label>`}
      <div id="cloi" role="alert">${tin ? `<div class="bao loi">${e(tin)}</div>` : ""}</div>
      <button class="nut chinh" type="submit">${buoc2 ? "Đăng nhập" : "Gửi mã"}</button>${buoc2 ? '<button class="nut" type="button" data-cua="lai">Dùng email khác hoặc xin mã mới</button>' : daCai ? "" : '<button class="nut" type="button" data-viec="cai">Cài ứng dụng</button>'}</form>`;
    $("#cua input").focus();
  }
  document.addEventListener("click", ev => { if (ev.target.closest('[data-cua="lai"]')) { nhoCua.set({ email: nhoCua.get().email, luc: 0 }); veCua(); } });
  document.addEventListener("submit", async ev => {
    if (!ev.target.closest("#cua")) return; ev.preventDefault();
    const nut = $("#cua .chinh"), o1 = $("#cemail"), o2 = $("#cma"), bao = t => { $("#cloi").innerHTML = `<div class="bao loi">${e(t)}</div>`; (o1 || o2).focus(); }; if (nut.disabled) return;
    const gt = (o1 || o2).value.trim();
    if (o1 && !/^\S+@\S+\.\S+$/.test(gt)) return bao("Nhập đầy đủ địa chỉ email, ví dụ ten@gmail.com.");
    if (o2 && gt.replace(/\D/g, "").length !== 6) return bao("Mã gồm 6 số.");
    const chu = nut.textContent; nut.disabled = true; nut.textContent = o1 ? "Đang gửi mã…" : "Đang kiểm tra…";
    try {
      if (o1) { await goi("xinma", { email: gt }); nhoCua.set({ email: gt, luc: Date.now() }); return veCua(); }
      const r = await goi("dangnhap", { email: nhoCua.get().email, ma: gt });
      if (!kho.set("lab.caidat", { url: caiDat().url, tk: r.tk, email: r.email, luc: Date.now() })) return bao("Trình duyệt đang chặn lưu dữ liệu nên không giữ được đăng nhập. Hãy tắt chế độ ẩn danh.");
      try { sessionStorage.setItem("lab.moivao", "1"); navigator.storage.persist().catch(() => { }); } catch (_) { } // xin trình duyệt không tự dọn dữ liệu đăng nhập
      vaoLai();
    } catch (x) { bao(x instanceof TypeError || x instanceof SyntaxError ? "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại." : x.message); }
    finally { nut.disabled = false; nut.textContent = chu; }
  });
  const tenNut = () => { const n = $('[data-viec="ketnoi"]'); if (n) n.textContent = caiDat().tk ? "Tài khoản" : "Kết nối"; };
  function ketNoi() {
    const c = caiDat();
    if (c.tk) return hop(`<h2>Tài khoản</h2><p>Đang đăng nhập bằng <b>${e(c.email)}</b>.</p><p class="phu">Đăng xuất không xoá số đang nhập dở và các bản đã lưu trên máy này.</p><div class="hang"><button class="nut" data-viec="dong">Đóng</button><button class="nut chinh" data-viec="dangxuat">Đăng xuất</button></div>`);
    hop(`<h2>Kết nối Google Sheet</h2>${window.API_URL ? "" : `<label class="o">URL Web App của Apps Script<input id="kurl" value="${e(c.url)}" placeholder="https://script.google.com/macros/s/…/exec"></label>`}<label class="o">Mã truy cập<input id="kpin" type="password" value="${e(c.pin)}" autocomplete="off"></label><p class="phu">${window.API_URL ? "Mã chỉ lưu trên trình duyệt này, mỗi máy nhập một lần." : "Hai mục này chỉ lưu trên trình duyệt này. Để trống URL thì web chạy bằng dữ liệu thử."}</p><div id="loigui" role="alert"></div><div class="hang"><button class="nut" data-viec="dong">Đóng</button><button class="nut chinh" data-viec="luuketnoi">Lưu và kết nối</button></div>`);
  }
  const dungTrang = () => { if (ct) { veMeMoi(); if (!st) st = hopSt(kho.get(KHOA) || {}); dongBo(); } tabs(); ct ? trangChiTieu() : trangChu(); };
  async function ve() { if (await tai()) dungTrang(); dongBoSo(); dongBoPhieu(); }
  const dongBoSo = () => { if (window.SO && !ct) SO.dongBo({ goi, laThu, e, hop, hien, muc, doiMuc: () => tabs(), CT, duLieu, homNay: homNay() }); };
  const batNguoi = () => { if (window.NGUOI) NGUOI.bat({ goi, laThu, caiDat, e, hop, hien, muc, doiMuc: () => tabs(), nha: h => (ct ? "index.html" : "") + "#" + h }); };
  async function moTrang() {
    if (!laThu() && !coQuyen()) { try { await goi("chedo", {}); return moCua(); } catch (x) { if (x.message !== "SAI_MA") return moCua("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); } }
    batNguoi(); dongBoSo(); setTimeout(dongBoPhieu, 0);
    const co = tuDem(); if (co || window.NGUOI && NGUOI.co(muc())) dungTrang();
    const cu = JSON.stringify(duLieu);
    if (!await tai()) return;
    if (co && JSON.stringify(duLieu) === cu) return tabs();
    if (co && goc) return tabs();
    const dg = document.activeElement, p = co && dg && dg.dataset.p, vt = p && dg.selectionStart;
    if (co && ct && $("#hop").open) $("#hop").close();
    dungTrang();
    if (p) { const o2 = [...document.querySelectorAll("[data-p]")].find(x => x.dataset.p === p); if (o2) { o2.focus({ preventScroll: true }); if (typeof vt === "number") o2.setSelectionRange(vt, vt); } }
    if (!co) hien($("#chinh"));
  }
  document.addEventListener("click", ev => {
    const tab = ev.target.closest("[data-xem]"); if (tab) { xem = tab.dataset.xem; if (xem === "nhap" || xem === "luu") veMeMoi(); if (xem === "luu") dongBoPhieu(); trangChiTieu(); hien($("#than")); const t2 = $(`[data-xem="${xem}"]`); if (t2) t2.focus({ preventScroll: true }); return; }
    if (ev.target.closest("#ben a")) menu(false);
    const b = ev.target.closest("[data-viec]"); if (!b) return;
    ({
      bung: () => { const s = b.closest("[data-nhom]"), mo = !s.classList.contains("mo"); bung(s.dataset.nhom, mo); kho.set("lab.menu", Object.fromEntries([...document.querySelectorAll("[data-nhom]")].map(x => [x.dataset.nhom, x.classList.contains("mo")]))); }, menu: () => menu(!document.body.classList.contains("momenu")), ketnoi: () => { menu(false); ketNoi(); }, cai: () => { menu(false); cai(); }, chiase: () => { const f = fileCho; if (f) navigator.share({ files: [f] }).then(() => { $("#hop").close(); fileCho = null; }, () => { }); }, dong: () => $("#hop").close(), tailai: ve, xong, gui: () => gui(b), excel: () => xuatNut("excel", b), pdf: () => xuatNut("pdf", b),
      nhap: () => { const ok = luuPhieu({ id: st.me, xong: false, ma: chon(), st: chep(st) }, st.ban); if (ok) { st.ban = ok; luu(); } trangChiTieu(); baoTin(ok ? "Đã lưu nháp BBXLM và BCTN. Mở lại ở mục Đã lưu" + (laThu() ? "." : ", trên máy này hoặc máy khác.") : "Chưa lưu được nháp vì bộ nhớ trình duyệt đã đầy hoặc bị chặn. Hãy xuất Excel để giữ số liệu.", !ok); },
      mo: () => voiPhieu(b, x => moPhieu(x)), mothat: () => { $("#hop").close(); if (banCho) moPhieu(banCho, 1); banCho = null; }, vememoi: () => { veMeMoi(); xem = "nhap"; dongBo(); trangChiTieu(); },
      xoaphieu: () => hop(`<h2>Xoá bản đã lưu?</h2><p>${e(tim(b.dataset.id).ten)}. ${laThu() ? "Bản này" : "Bản này sẽ mất trên mọi máy và"} không khôi phục được. Kết quả đã hoàn thành trong Google Sheet không thay đổi.</p><div class="hang"><button class="nut" data-viec="dong">Giữ lại</button><button class="nut chinh" data-viec="xoaphieuthat" data-id="${e(b.dataset.id)}">Xoá bản này</button></div>`),
      xoaphieuthat: () => { const ds = dsTho(ct.id), i = ds.findIndex(x => x.id === b.dataset.id), x = ds[i]; if (i >= 0) { if (laThu()) ds.splice(i, 1); else ds[i] = { id: x.id, xoa: 1, cho: 1, luc: x.luc, sua: maMoi(), goc: (x.goc || []).concat(x.sua) }; kho.set(khoaP(ct.id), ds); dongBoPhieu(); }
        $("#hop").close(); if (goc && goc.ban.id === b.dataset.id) veMeMoi(); xem = "luu"; trangChiTieu(); },
      themblank: () => { st.blanks.push(Object.assign(macDinh(), { vm: 50 })); luu(); trangChiTieu(); },
      botblank: () => { st.blanks.pop(); luu(); trangChiTieu(); },
      xoa: () => hop(`<h2>Xoá số đã nhập?</h2><p>Toàn bộ số liệu đang nhập dở của ${ct.tenDay} trên máy này sẽ mất. Google Sheet không thay đổi.</p><div class="hang"><button class="nut" data-viec="dong">Giữ lại</button><button class="nut chinh" data-viec="xoathat">Xoá số đã nhập</button></div>`),
      xoathat: () => { kho.del(KHOA); st = moiMe(); dongBo(); $("#hop").close(); trangChiTieu(); },
      dangxuat: async () => { b.disabled = true; try { await goi("dangxuat", {}); } catch (_) { } kho.del("lab.chat"); if (window.caches) caches.delete("lab-anh").catch(() => { }); moCua("", 1); },
      luuketnoi: () => {
        const u = window.API_URL ? "" : $("#kurl").value.trim();
        if (u && !/^https:\/\/script\.google\.com\/.+\/exec$/.test(u)) { $("#loigui").innerHTML = '<div class="bao loi">URL phải bắt đầu bằng https://script.google.com/ và kết thúc bằng /exec.</div>'; return; }
        kho.set("lab.caidat", { url: u, pin: $("#kpin").value.trim() }); $("#hop").close(); dem.set({}); ve();
      }
    })[b.dataset.viec]();
  });
  function ghi(t) { const p = JSON.parse(t.dataset.p); let x = st; p.slice(0, -1).forEach(k => { x = x[k]; }); x[p[p.length - 1]] = t.value; if (ct.loai === "mpn" && p.some(k => k === "lb" || k === "bg" || k === "dau") && p[0] !== "u") (p[0] === "bk" ? st.bk : st.rows[p[1]]).bc = ""; luu(); }
  document.addEventListener("input", ev => {
    const t = ev.target;
    if (t.dataset.dien) { const v = t.textContent.replace(/\s+/g, " ").trim(); if (v && v !== t.dataset.goc) st.dien[t.dataset.dien] = v; else delete st.dien[t.dataset.dien]; luu(); return; }
    if (t.dataset.cd) { const x = t.value.trim(), v = t.dataset.loai === "d" ? ngayVN(x) : t.dataset.loai === "n" ? x.replace(".", ",") : x; JSON.parse(t.dataset.cd).forEach(k => { if (v) st.dien[k] = v; else delete st.dien[k]; }); luu(); return; }
    if (t.id === "xn") { $('[data-viec="gui"]').disabled = !t.checked; return; }
    if (t.dataset.p && !t.dataset.ve) { ghi(t); capNhat(); }
  });
  document.addEventListener("change", ev => {
    const t = ev.target;
    if (t.dataset.mau) { if (t.checked) delete st.bo[t.dataset.mau]; else st.bo[t.dataset.mau] = 1; dongBo(); luu(); trangChiTieu(); }
    else if (t.dataset.ve) { const cu = t.dataset.p; ghi(t); if (cu === '["qcOf"]') { st.lap = macDinh(); st.sp = macDinh(); luu(); } trangChiTieu(); const m = [...document.querySelectorAll("select[data-p]")].find(x => x.dataset.p === cu); if (m) m.focus({ preventScroll: true }); }
  });
  document.addEventListener("focusin", ev => { const t = ev.target; if (t.dataset.dien && t.textContent === t.dataset.goc) t.textContent = ""; });
  document.addEventListener("focusout", ev => { const t = ev.target; if (t.dataset.dien && !t.textContent.trim()) t.textContent = t.dataset.goc; });
  document.addEventListener("keydown", ev => { if (ev.target.dataset && ev.target.dataset.dien && ev.key === "Enter") { ev.preventDefault(); ev.target.blur(); } });
  document.addEventListener("keydown", ev => { if (ev.key === "Escape" && document.body.classList.contains("momenu")) { menu(false); $('.dau [data-viec="menu"]').focus(); } });
  /* Hồ sơ và chat có ở mọi trang; tải lỗi thì phần còn lại vẫn chạy */
  const ng = document.createElement("script"); ng.src = "assets/nguoi.js"; ng.onload = ng.onerror = moTrang;
  khung(); tenNut(); document.head.append(ng);
})();
