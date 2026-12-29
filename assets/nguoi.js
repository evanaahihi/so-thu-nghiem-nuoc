/* Hồ sơ cá nhân và chat giữa các tài khoản được cấp quyền.
   Tin chờ gửi nằm trên máy cho đến khi Apps Script nhận. Khi mở Chat thì hỏi tin mới mỗi 6 giây, ở trang khác mỗi phút, ẩn trang thì dừng. */
(function (g) {
  const TEN = { chat: "Chat", "ho-so": "Hồ sơ" }, KHOA = "lab.chat", $ = s => document.querySelector(s);
  const p2 = n => String(n).padStart(2, "0"), ANH = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
  let c = null, goc = null, phong = "", nhap = {}, dang = null, hen = 0, hong = "", cuLoi = 0, anhMoi, tenMoi = null, doi = 0;
  const e = s => c.e(s);

  /* ---------- Kho ---------- */
  const TRONG = () => ({ e: "", sau: 0, hsv: "", nguoi: [], doc: {}, tin: [], cho: [], thu: [] });
  function doc() { let d; try { d = JSON.parse(localStorage.getItem(KHOA)); } catch (_) { } const toi = c.caiDat().email; return d && d.e === toi ? Object.assign(TRONG(), d) : Object.assign(TRONG(), { e: toi }); }
  const ghi = d => { try { localStorage.setItem(KHOA, JSON.stringify(d)); return true; } catch (_) { return false; } };
  const sua = f => { const d = doc(); f(d); return ghi(d); };
  const phongCua = (m, toi) => m.den === "chung" ? "chung" : m.tu === toi ? m.den : m.tu;
  const nguoi = (d, x) => d.nguoi.find(n => n.e === x), tenCua = (d, x) => { const n = nguoi(d, x); return n && n.ten || String(x).split("@")[0]; };
  const chuaDoc = (d, ph) => d.tin.filter(m => m.tu !== d.e && !m.x && (!ph || phongCua(m, d.e) === ph) && m.l > (d.doc[phongCua(m, d.e)] || 0)).length;
  const taoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10).padEnd(6, "0");

  /* ---------- Ảnh trong chat ----------
     Ảnh chờ gửi và ảnh đã xem nằm trong kho "lab-anh" của trình duyệt, không chiếm chỗ của bản nháp. */
  const KHOANH = "lab-anh", bo = new Map(), dangTai = new Map(), hangDoi = [], kem = {}; let soTai = 0, moTin = "", canh = null;
  const urlAnh = id => "https://anh.chat/" + id;
  async function catAnh(id, s) { const k = await caches.open(KHOANH); await k.put(urlAnh(id), new Response(s)); }
  async function layAnh(id) { try { const r = await (await caches.open(KHOANH)).match(urlAnh(id)); return r ? await r.text() : ""; } catch (_) { return ""; } }
  const xoaAnh = id => { const u = bo.get(id); if (u) URL.revokeObjectURL(u); bo.delete(id); if (window.caches) caches.open(KHOANH).then(k => k.delete(urlAnh(id))).catch(() => { }); };
  function nho(id, s) { if (!ANH.test(s)) throw new Error("KHONG_CO_ANH"); const b = atob(s.slice(s.indexOf(",") + 1)), m = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) m[i] = b.charCodeAt(i); const u = URL.createObjectURL(new Blob([m], { type: "image/jpeg" })); bo.set(id, u); return u; }
  /* Lấy ảnh: bộ nhớ, rồi máy này, rồi máy chủ (tối đa 3 ảnh một lúc) */
  function taiAnh(id) {
    if (bo.has(id)) return Promise.resolve(bo.get(id)); if (dangTai.has(id)) return dangTai.get(id);
    const v = (async () => {
      const co = await layAnh(id); if (co) return nho(id, co);
      if (soTai >= 3) await new Promise(x => hangDoi.push(x)); soTai++;
      try { const r = await c.goi("anh", { id }), u = nho(id, r.anh); catAnh(id, r.anh).catch(() => { }); return u; } finally { soTai--; if (hangDoi.length) hangDoi.shift()(); }
    })().finally(() => dangTai.delete(id));
    dangTai.set(id, v); return v;
  }
  function hienAnh(o) {
    const id = o.dataset.id; o.classList.remove("hongtai"); o.removeAttribute("data-cho");
    return taiAnh(id).then(u => { o.innerHTML = `<img src="${u}" alt="Ảnh trong chat">`; }).catch(x => { o.classList.add("hongtai"); o.textContent = x.message === "KHONG_CO_ANH" ? "Ảnh không còn" : "Chưa tải được ảnh. Bấm để thử lại."; });
  }
  function canhAnh(t) {
    if (canh) canh.disconnect(); canh = new IntersectionObserver(ds => ds.forEach(x => { if (x.isIntersecting) { canh.unobserve(x.target); hienAnh(x.target); } }), { root: t, rootMargin: "300px" });
    t.querySelectorAll("[data-cho]").forEach(x => canh.observe(x));
  }

  /* ---------- Đồng bộ ---------- */
  const dungDuoc = () => c && !c.laThu() && c.caiDat().tk && !document.body.classList.contains("khoacua");
  const xemChat = () => goc && goc.isConnected && c.muc() === "chat";
  function henLai(ms) { clearTimeout(hen); hen = 0; if (!document.hidden && hong !== "cu") hen = setTimeout(dongBo, ms || (cuLoi ? Math.min(120, 15 * 2 ** cuLoi) * 1000 : xemChat() ? 6000 : 60000)); }
  function dongBo() {
    if (dang) { dang = 2; return; } if (!dungDuoc()) return;
    dang = 1; clearTimeout(hen);
    const d = doc(), cho = d.cho.filter(x => !x.loi), thu = d.thu.slice(0, 10);
    const dauAnh = cho.findIndex(x => x.a), gui = dauAnh < 0 ? cho.slice(0, 10) : dauAnh ? cho.slice(0, Math.min(10, dauAnh)) : cho.slice(0, 1); // ảnh gửi từng tấm, đúng thứ tự với chữ
    if (gui.length < cho.length) dang = 2;
    Promise.all(gui.map(async x => { const o = { id: x.id, den: x.den, nd: x.nd }; if (x.a) { o.anh = await layAnh(x.id); o.w = x.a[0]; o.h = x.a[1]; if (!o.anh) { sua(n => { n.cho.forEach(y => { if (y.id === x.id) y.loi = "ảnh không còn trên máy này"; }); }); ve2(); return null; } } return o; })).then(ds => c.goi("chat", { sau: d.sau, hsv: d.hsv, doc: d.doc, gui: ds.filter(Boolean), thu })).then(r => {
      hong = ""; cuLoi = 0; let doiNguoi = false, moi = false;
      sua(n => {
        if (n.e !== r.toi) return;
        const loi = Object.fromEntries(r.loi.map(x => [x.id, x.loi]));
        n.cho = n.cho.filter(x => loi[x.id] || x.loi || !gui.some(y => y.id === x.id)).map(x => loi[x.id] ? Object.assign(x, { loi: loi[x.id] }) : x);
        n.thu = n.thu.filter(x => !thu.includes(x));
        if (r.tin.length) { const t = Object.fromEntries(n.tin.map(x => [x.id, x])); r.tin.forEach(x => { t[x.id] = x; }); n.tin = Object.values(t).sort((a, b) => a.l - b.l).slice(-600); moi = true; }
        n.sau = r.sau; Object.keys(r.doc).forEach(k => { n.doc[k] = Math.max(n.doc[k] || 0, r.doc[k]); });
        if (r.nguoi) { doiNguoi = true; n.nguoi = r.nguoi; } n.hsv = r.hsv; n.gianh = r.gianh;
      });
      r.tin.forEach(x => { if (x.x) xoaAnh(x.id); });
      if (moi || doiNguoi || gui.length || thu.length) ve2();
      veToi(); veLoi(); if (doiNguoi) datTen();
    }).catch(x => {
      hong = x.message === "Yêu cầu không hợp lệ" || x.message === "SAI_MA" ? "cu" : "mang"; cuLoi = Math.min(cuLoi + 1, 4); veLoi();
    }).finally(() => { const lai = dang === 2; dang = null; if (lai && !cuLoi) dongBo(); else henLai(); });
  }
  const baoCu = "Phần hồ sơ và chat cần bản <b>Code.gs</b> mới. Dán mã mới vào dự án Apps Script, rồi vào <b>Triển khai &gt; Quản lý các bản triển khai</b>, bấm bút chì, chọn <b>Phiên bản mới</b> và <b>Triển khai</b>.";
  function veLoi() { const x = goc && goc.isConnected && goc.querySelector("#ngloi"); if (x) x.innerHTML = hong ? `<div class="bao">${hong === "cu" ? baoCu : "Chưa kết nối được. Tin đang chờ sẽ tự gửi khi có mạng."}</div>` : ""; }
  /* Tên trong hồ sơ điền sẵn cho các ô người làm còn trống; mới đăng nhập mà chưa có tên thì mời điền. */
  function datTen() {
    const d = doc(), t = nguoi(d, d.e); if (!t) return;
    try {
      if (t.ten) { if (!localStorage.getItem("lab.ten")) localStorage.setItem("lab.ten", t.ten); }
      else if (sessionStorage.getItem("lab.moivao") && c.muc() !== "ho-so" && !$("#hop").open) c.hop(`<h2>Tạo hồ sơ của bạn</h2><p>Điền tên và chọn ảnh đại diện để mọi người nhận ra bạn khi chat.</p><div class="hang"><button class="nut" data-viec="dong">Để sau</button><a class="nut chinh" href="index.html#ho-so" data-ng="denhs">Tạo hồ sơ</a></div>`);
      sessionStorage.removeItem("lab.moivao");
    } catch (_) { }
  }

  /* ---------- Vẽ ---------- */
  function avatar(ten, anh, lop) {
    const t = String(ten || "?").trim().split(/\s+/), chu = (t.length > 1 ? t[0][0] + t[t.length - 1][0] : t[0].slice(0, 1)).toUpperCase();
    return `<span class="av ${lop || ""}" aria-hidden="true">${anh && ANH.test(anh) ? `<img src="${anh}" alt="">` : e(chu)}</span>`;
  }
  const avCua = (d, x, lop) => avatar(tenCua(d, x), (nguoi(d, x) || {}).anh, lop);
  /* Thẻ hồ sơ ở cuối menu và số tin chưa đọc */
  function veToi() {
    const cho = $("#toi"); if (!cho) return; const d = doc(), co = dungDuoc() && nguoi(d, d.e);
    const nut = $('.ben > [data-viec="ketnoi"]'); if (nut) nut.hidden = !!co;
    cho.innerHTML = co ? `<a href="${c.nha("ho-so")}" ${c.muc() === "ho-so" ? 'aria-current="page"' : ""}>${avCua(d, d.e)}<span><b>${e(tenCua(d, d.e))}</b><small>${nguoi(d, d.e).ten ? "Xem hồ sơ" : "Điền tên của bạn"}</small></span></a>` : "";
    const n = dungDuoc() ? chuaDoc(d) : 0, m = $("#chatdau"); if (m) { m.hidden = !n; m.textContent = `Chat (${n})`; m.setAttribute("aria-label", `Chat, ${n} tin chưa đọc`); }
    c.doiMuc();
  }
  const ngayVN = l => { const d = new Date(l), n = new Date(), h = new Date(n - 864e5), k = x => x.toDateString(); return k(d) === k(n) ? "Hôm nay" : k(d) === k(h) ? "Hôm qua" : `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const gio = l => { const d = new Date(l); return p2(d.getHours()) + ":" + p2(d.getMinutes()); };

  function dsPhong(d) {
    const cuoi = {}; d.tin.concat(d.cho.map(x => Object.assign({ tu: d.e }, x))).forEach(m => { const k = phongCua(m, d.e); if (!cuoi[k] || cuoi[k].l <= m.l) cuoi[k] = m; });
    const ds = [...new Set(d.nguoi.map(n => n.e).concat(Object.keys(cuoi)))].filter(x => x !== d.e && x !== "chung").sort((a, b) => ((cuoi[b] || {}).l || 0) - ((cuoi[a] || {}).l || 0) || tenCua(d, a).localeCompare(tenCua(d, b), "vi"));
    return ["chung", ...ds].map(k => { const m = cuoi[k], n = chuaDoc(d, k), chu = !m ? k === "chung" ? "Mọi người đều đọc được" : nguoi(d, k) && nguoi(d, k).ten ? k : "Chưa có tin nhắn" : (m.tu === d.e ? "Bạn: " : k === "chung" ? tenCua(d, m.tu) + ": " : "") + (m.x ? "Tin đã thu hồi" : m.nd || (m.a ? "Ảnh" : ""));
      return `<button data-ng="phong" data-k="${e(k)}" ${k === phong ? 'aria-current="true"' : ""}>${k === "chung" ? '<span class="av chung" aria-hidden="true">#</span>' : avCua(d, k)}<span class="tt"><b>${k === "chung" ? "Phòng chung" : e(tenCua(d, k))}</b><small>${e(chu)}</small></span><span class="ph">${m ? `<small>${ngayVN(m.l) === "Hôm nay" ? gio(m.l) : ngayVN(m.l)}</small>` : ""}${n ? `<b class="moi" aria-label="${n} tin chưa đọc">${n}</b>` : ""}</span></button>`; }).join("");
  }
  function dsTin(d) {
    const l = d.tin.filter(m => phongCua(m, d.e) === phong).concat(d.cho.filter(x => x.den === phong).map(x => Object.assign({ tu: d.e, cho: 1 }, x))); let ngay = "", truoc = "";
    if (!l.length) return `<p class="trong">${phong === "chung" ? "Chưa có tin nào. Tin gửi ở đây thì mọi người có tài khoản đều đọc được." : `Chưa có tin nào với ${e(tenCua(d, phong))}.`}</p>`;
    const cuoi = l[l.length - 1].id;
    return l.map(m => {
      const n = ngayVN(m.l), cua = m.tu === d.e, dau = n !== ngay ? `<p class="ngaychat"><span>${n}</span></p>` : "", doiNg = dau || truoc !== m.tu; ngay = n; truoc = m.tu;
      return `${dau}<div class="tin ${cua ? "cua" : ""} ${doiNg ? "dautin" : ""}">${cua ? "" : doiNg ? avCua(d, m.tu, "nho") : '<span class="av nho rong"></span>'}<div>${!cua && doiNg && phong === "chung" ? `<b class="tentin">${e(tenCua(d, m.tu))}</b>` : ""}${m.a && !m.x ? khungAnh(m) : `<p class="bong ${m.x ? "thuhoi" : ""}" role="button" tabindex="0" data-ng="chitin" data-id="${e(m.id)}" aria-expanded="${m.id === moTin}">${m.x ? "Tin đã thu hồi" : e(m.nd)}</p>`}${m.loi || m.cho || m.id === cuoi || m.id === moTin ? `<small>${m.loi ? `Chưa gửi được: ${e(m.loi)}. <button class="lk" data-ng="bo" data-id="${e(m.id)}">Bỏ tin</button>` : m.cho ? "Đang gửi…" : `${gio(m.l)}${cua && !m.x && m.id === moTin ? ` <button class="lk" data-ng="thu" data-id="${e(m.id)}">${d.thu.includes(m.id) ? "Đang thu hồi…" : "Thu hồi"}</button>` : ""}`}</small>` : ""}</div></div>`;
    }).join("");
  }
  function khungAnh(m) {
    const w = +m.a[0] || 4, h = +m.a[1] || 3, r = Math.max(90, Math.round(w * Math.min(240 / w, 300 / h, 1))), u = bo.get(m.id);
    return `<button class="anhtin" data-ng="xemanh" data-id="${e(m.id)}" aria-label="Xem ảnh lớn" style="width:${r}px;aspect-ratio:${w}/${h}" ${u ? "" : "data-cho"}>${u ? `<img src="${u}" alt="Ảnh trong chat">` : "Đang tải ảnh…"}</button>`;
  }
  /* Vẽ lại danh sách mà giữ ô đang gõ và chỗ đang xem */
  function ve2(xuong) {
    if (!goc || !goc.isConnected) return; if (c.muc() === "ho-so") { if (!goc.querySelector("form")) ve(goc, c); return; } if (c.muc() !== "chat") return;
    const d = doc(), p = goc.querySelector("#dsphong"), t = goc.querySelector("#dstin"); if (!p) return;
    if (phong && !document.hidden) { const m = d.tin.filter(x => phongCua(x, d.e) === phong && x.tu !== d.e).pop(); if (m && m.l > (d.doc[phong] || 0)) { d.doc[phong] = m.l; sua(x => { x.doc[phong] = m.l; }); } }
    const fk = p.contains(document.activeElement) && document.activeElement.dataset.k; p.innerHTML = d.nguoi.length || d.tin.length ? dsPhong(d) : hong ? "" : '<p class="trong">Đang tải…</p>';
    if (fk) { const b = [...p.querySelectorAll("button")].find(x => x.dataset.k === fk); if (b) b.focus({ preventScroll: true }); }
    if (t) { const day = xuong || t.scrollHeight - t.scrollTop - t.clientHeight < 60, cu = t.scrollTop; const ft = t.contains(document.activeElement) && document.activeElement.dataset, fi = ft && ft.id, fg = ft && ft.ng; t.innerHTML = dsTin(d); t.scrollTop = day ? t.scrollHeight : cu; canhAnh(t); if (fi) { const x = [...t.querySelectorAll("[data-ng]")].find(y => y.dataset.id === fi && y.dataset.ng === fg); if (x) x.focus({ preventScroll: true }); } }
    veToi();
  }
  function moPhong(k, tapTrung) {
    if (phong !== k) moTin = ""; phong = k; const d = doc(), o = goc.querySelector("#khungtin"), con = k === "chung" || nguoi(d, k); goc.querySelector(".chat").classList.toggle("motin", !!k);
    if (!k) { o.innerHTML = '<p class="trong">Chọn phòng chung hoặc một người để bắt đầu.</p>'; return ve2(); }
    o.innerHTML = `<header><button class="nut ve" data-ng="ve" aria-label="Về danh sách">‹</button>${k === "chung" ? '<span class="av chung" aria-hidden="true">#</span>' : avCua(d, k)}<div><h2>${k === "chung" ? "Phòng chung" : e(tenCua(d, k))}</h2><small>${k === "chung" ? `${d.nguoi.length} người` : e(k)}</small></div></header><div id="dstin" role="log" aria-label="Tin nhắn" tabindex="0"></div>
      ${con ? `<div id="kemanh"></div><form data-ngf="gui"><button type="button" class="tron" data-ng="chup" aria-label="Chụp ảnh" title="Chụp ảnh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/></svg></button><button type="button" class="tron" data-ng="chon" aria-label="Chọn ảnh có sẵn" title="Chọn ảnh có sẵn"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l4.8-4 3.2 2.6 3.6-3.6 4.6 4.4"/></svg></button><input type="file" accept="image/*" capture="environment" hidden data-tep="chup"><input type="file" accept="image/*" multiple hidden data-tep="chon"><textarea name="nd" rows="1" maxlength="1900" aria-label="Nội dung tin nhắn" placeholder="Nhập tin nhắn">${e(nhap[k] || "")}</textarea><button class="nut chinh">Gửi</button></form>` : '<p class="trong">Người này không còn được cấp quyền nên không gửi tin được.</p>'}`;
    veKem(); ve2(1); const x = o.querySelector("textarea"); if (x) { cao(x); if (tapTrung && !matchMedia("(pointer:coarse)").matches) x.focus({ preventScroll: true }); }
  }
  const cao = x => { x.style.height = "auto"; x.style.height = Math.min(x.scrollHeight + 2, 140) + "px"; };

  function trangHoSo() {
    const d = doc(), t = nguoi(d, d.e); if (!t) return hong ? "" : '<p class="phu">Đang tải hồ sơ…</p>';
    const anh = anhMoi === undefined ? t.anh : anhMoi, ten = tenMoi === null ? t.ten : tenMoi;
    return `<form class="khoi hoso" data-ngf="hoso"><div class="hang dau2"><div id="xemanh">${avatar(ten || d.e, anh, "to")}</div><div><label class="nut chonanh">Chọn ảnh<input type="file" accept="image/*" data-anh></label> <button type="button" class="nut" data-ng="xoaanh" ${anh ? "" : "hidden"}>Xoá ảnh</button><p class="phu">Ảnh được cắt vuông ở giữa và thu nhỏ trước khi lưu.</p></div></div>
      <label class="o">Tên hiển thị<input name="ten" maxlength="60" autocomplete="name" value="${e(ten)}"></label><p class="phu">Gmail đăng nhập: <b>${e(d.e)}</b></p><div class="loiform" role="alert"></div><div class="hang nutform"><button class="nut chinh">Lưu hồ sơ</button></div></form>
      <section class="khoi"><h2>Đăng xuất</h2><p>Số đang nhập dở và các bản đã lưu vẫn ở trên máy này. Tin nhắn đã tải về máy sẽ được xoá.</p><button class="nut" data-viec="dangxuat">Đăng xuất khỏi máy này</button></section>`;
  }
  function ve(el, ctx) {
    goc = el; c = Object.assign(c || {}, ctx); const m = c.muc(); document.title = TEN[m]; const dg = document.activeElement, dgo = dg && dg.closest && dg.closest('[data-ngf="gui"]');
    if (m === "ho-so") { goc.innerHTML = `<div class="tieude"><div><h1>Hồ sơ</h1></div></div><div id="ngloi"></div>${trangHoSo()}`; veLoi(); veToi(); if (!nguoi(doc(), doc().e)) dongBo(); return; }
    goc.innerHTML = `<h1 class="sr">Chat</h1><div id="ngloi"></div><div class="chat"><nav id="dsphong" aria-label="Các cuộc trò chuyện"></nav><section id="khungtin"></section></div>`;
    if (!phong && matchMedia("(min-width:761px)").matches) phong = "chung";
    moPhong(phong, dgo); veLoi(); dongBo();
  }

  /* Cắt vuông và nén đến khi vừa một ô của Sheet */
  async function moTep(f) {
    const u = URL.createObjectURL(f), i = new Image();
    try { await new Promise((ok, k) => { i.onload = ok; i.onerror = k; i.src = u; }); } catch (_) { throw new Error("Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG."); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
    return i;
  }
  async function thuNho(f) {
    const i = await moTep(f), w = i.naturalWidth, h = i.naturalHeight, s = Math.min(w, h); if (!s) throw new Error("Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG.");
    for (const [n, q] of [[192, .85], [192, .7], [160, .65], [128, .6], [96, .5]]) {
      const k = document.createElement("canvas"); k.width = k.height = n; const x = k.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, n, n); x.imageSmoothingQuality = "high"; x.drawImage(i, (w - s) / 2, (h - s) / 2, s, s, 0, 0, n, n);
      const r = k.toDataURL("image/jpeg", q); if (r.length <= 30000 && ANH.test(r)) return r;
    }
    throw new Error("Ảnh quá phức tạp để thu nhỏ. Hãy chọn ảnh khác.");
  }

  /* Ảnh chat giữ nguyên khung hình, cạnh dài tối đa 1280 điểm */
  async function nenAnh(f) {
    const i = f instanceof HTMLCanvasElement ? f : await moTep(f), w = i.naturalWidth || i.width, h = i.naturalHeight || i.height; if (!w || !h) throw new Error("Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG.");
    for (const [n, q] of [[1280, .78], [1280, .62], [1100, .6], [960, .55], [800, .5], [640, .45]]) {
      const t = Math.min(1, n / Math.max(w, h)), k = document.createElement("canvas"); k.width = Math.max(1, Math.round(w * t)); k.height = Math.max(1, Math.round(h * t));
      const x = k.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, k.width, k.height); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, k.width, k.height);
      const s = k.toDataURL("image/jpeg", q); if (s.length <= 300000 && ANH.test(s)) return { id: taoId(), s, w: k.width, h: k.height };
    }
    throw new Error("Ảnh quá phức tạp để thu nhỏ. Hãy chọn ảnh khác.");
  }
  const baoChat = t => { const x = goc && goc.querySelector("#ngloi"); if (x) x.innerHTML = t ? `<div class="bao loi" role="alert">${e(t)}</div>` : ""; };
  function veKem() {
    const o = goc.querySelector("#kemanh"); if (!o) return; const ds = kem[phong] || [];
    o.innerHTML = ds.map(x => `<span><img src="${x.s}" alt="Ảnh sắp gửi"><button type="button" data-ng="bokem" data-id="${x.id}" aria-label="Bỏ ảnh này">×</button></span>`).join("");
  }
  async function themAnh(tep) {
    const k = phong; baoChat("");
    for (const f of tep) {
      if ((kem[k] || []).length >= 10) { baoChat("Mỗi lần gửi tối đa 10 ảnh."); break; }
      try { const a = await nenAnh(f); (kem[k] = kem[k] || []).push(a); } catch (x) { baoChat(x.message); }
    }
    if (phong === k && c.muc() === "chat") veKem();
  }
  const coAnh = () => { if (!doc().gianh) { baoChat("Gửi ảnh cần bản Code.gs mới. Hãy cập nhật Apps Script rồi tải lại web."); return false; } if (!window.caches) { baoChat("Trình duyệt này không lưu được ảnh. Hãy tắt chế độ ẩn danh hoặc dùng trình duyệt khác."); return false; } return true; };
  /* Máy tính: mở camera ngay trên web. Điện thoại, iPad: mở ứng dụng camera của máy. */
  async function chup() {
    if (matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 1 || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return goc.querySelector('[data-tep="chup"]').click();
    const h = $("#hop"); let luong = null, dong = false;
    c.hop(`<h2>Chụp ảnh</h2><div class="ongkinh"><p>Đang mở camera…</p></div><div class="hang"><button class="nut" data-viec="dong">Huỷ</button><button class="nut chinh" id="bam" disabled>Chụp</button></div>`);
    const nut = $("#bam"), o = h.querySelector(".ongkinh"), tat = () => { dong = true; if (luong) luong.getTracks().forEach(x => x.stop()); };
    h.addEventListener("close", tat, { once: true });
    try {
      luong = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, facingMode: "environment" } }); if (dong) return tat();
      const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.srcObject = luong; o.replaceChildren(v); await v.play(); nut.disabled = false; nut.focus();
      nut.onclick = () => { const k = document.createElement("canvas"); k.width = v.videoWidth; k.height = v.videoHeight; k.getContext("2d").drawImage(v, 0, 0); h.close(); themAnh([k]); };
    } catch (x) { if (dong) return; tat(); o.innerHTML = `<p>${x.name === "NotAllowedError" ? "Trình duyệt đang chặn camera. Hãy cho phép camera với trang này rồi thử lại." : x.name === "NotFoundError" ? "Máy này không có camera." : "Không mở được camera. Có thể ứng dụng khác đang dùng camera."} Bạn vẫn có thể chọn ảnh có sẵn.</p>`; }
  }
  async function moAnhLon(id) {
    const d = doc(), m = d.tin.concat(d.cho).find(x => x.id === id), o = [...goc.querySelectorAll(".anhtin")].find(x => x.dataset.id === id); if (!m) return;
    if (!bo.has(id)) { if (o) await hienAnh(o); if (!bo.has(id) || !goc.isConnected) return; }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1, cua = !m.tu || m.tu === d.e;
    c.hop(`<div class="anhlon"><img src="${bo.get(id)}" alt="Ảnh trong chat"></div><p class="phu">${e(cua ? "Bạn" : tenCua(d, m.tu))}, ${ngayVN(m.l).toLowerCase()} ${gio(m.l)}${ios ? ". Nhấn giữ ảnh để lưu." : ""}</p><div class="hang">${m.tu === d.e ? `<button class="nut" data-ng="thu" data-id="${e(id)}">Thu hồi</button>` : ""}${ios ? "" : `<a class="nut" href="${bo.get(id)}" download="anh-chat-${e(id)}.jpg">Tải về</a>`}<button class="nut chinh" data-viec="dong">Đóng</button></div>`);
  }

  /* ---------- Sự kiện ---------- */
  async function gui(f) {
    const o = f.elements.nd, nd = o.value.trim(), k = phong, anh = kem[k] || []; if (!nd && !anh.length) return o.focus();
    if (anh.length) {
      kem[k] = []; veKem();
      try { for (const x of anh) { await catAnh(x.id, x.s); nho(x.id, x.s); } } catch (_) { kem[k] = anh; veKem(); return baoChat("Chưa gửi được ảnh vì bộ nhớ trình duyệt đã đầy hoặc bị chặn."); }
      sua(d => { anh.forEach((x, i) => d.cho.push({ id: x.id, l: Date.now() + i, den: k, nd: "", a: [x.w, x.h] })); });
    }
    if (!nd) { ve2(1); cuLoi = 0; return dongBo(); }
    if (!sua(d => { d.cho.push({ id: taoId(), l: Date.now() + anh.length, den: k, nd }); })) { goc.querySelector("#ngloi").innerHTML = '<div class="bao loi">Chưa gửi được vì bộ nhớ trình duyệt đã đầy hoặc bị chặn.</div>'; return; }
    o.value = ""; delete nhap[k]; cao(o); o.focus(); ve2(1); cuLoi = 0; dongBo();
  }
  document.addEventListener("submit", async ev => {
    const f = ev.target; if (!f.dataset.ngf) return; ev.preventDefault(); if (f.dataset.ngf === "gui") return gui(f);
    const ten = f.elements.ten.value.trim(), nut = f.querySelector(".nut.chinh"), bao = (t, tot) => { const x = goc.querySelector(".hoso .loiform"); if (x) x.innerHTML = `<div class="bao ${tot ? "tot" : "loi"}">${e(t)}</div>`; };
    if (!ten) { bao("Điền tên của bạn."); return f.elements.ten.focus(); }
    nut.disabled = true; nut.textContent = "Đang lưu…";
    try {
      const r = await c.goi("hoso", anhMoi === undefined ? { ten } : { ten, anh: anhMoi });
      sua(d => { d.nguoi = r.nguoi; d.hsv = r.hsv; }); anhMoi = undefined; tenMoi = null;
      try { localStorage.setItem("lab.ten", ten); } catch (_) { }
      veToi(); bao("Đã lưu hồ sơ.", 1);
    } catch (x) { bao(x.message === "Yêu cầu không hợp lệ" ? "Apps Script chưa có phần hồ sơ. Hãy cập nhật Code.gs." : x instanceof TypeError || x instanceof SyntaxError ? "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại." : x.message); }
    nut.disabled = false; nut.textContent = "Lưu hồ sơ";
  });
  document.addEventListener("click", ev => {
    const b = ev.target.closest("[data-ng]"); if (!b) return; if (b.dataset.ng === "chitin" && String(getSelection())) return; const id = b.dataset.id;
    ({
      phong: () => { moPhong(b.dataset.k, 1); if (matchMedia("(max-width:760px)").matches) c.hien($("#khungtin")); dongBo(); }, ve: () => moPhong(""), denhs: () => $("#hop").close(),
      chitin: () => { moTin = moTin === id ? "" : id; ve2(); }, xemanh: () => moAnhLon(id), chup: () => { if (coAnh()) chup(); }, chon: () => { if (coAnh()) goc.querySelector('[data-tep="chon"]').click(); },
      bokem: () => { kem[phong] = (kem[phong] || []).filter(x => x.id !== id); veKem(); },
      bo: () => { xoaAnh(id); sua(d => { d.cho = d.cho.filter(x => x.id !== id); }); ve2(); },
      thu: () => { const m = doc().tin.find(x => x.id === id); if (m) c.hop(`<h2>Thu hồi tin này?</h2>${m.a ? `<div class="anhlon be"><img src="${bo.get(id) || ""}" alt="Ảnh sắp thu hồi"></div>` : `<p class="nd">${e(m.nd.slice(0, 200))}</p>`}<p>${m.a ? "Ảnh" : "Nội dung"} sẽ bị xoá với mọi người và trong Google Sheet.</p><div class="hang"><button class="nut" data-viec="dong">Giữ lại</button><button class="nut chinh" data-ng="thuthat" data-id="${e(id)}">Thu hồi</button></div>`); },
      thuthat: () => { $("#hop").close(); sua(d => { if (!d.thu.includes(id)) d.thu.push(id); }); ve2(); dongBo(); },
      xoaanh: () => { anhMoi = ""; veAnh(); }
    })[b.dataset.ng]();
  });
  function veAnh() { const d = doc(), t = nguoi(d, d.e) || {}, a = anhMoi === undefined ? t.anh : anhMoi; goc.querySelector("#xemanh").innerHTML = avatar(goc.querySelector('[name="ten"]').value || d.e, a, "to"); goc.querySelector('[data-ng="xoaanh"]').hidden = !a; }
  document.addEventListener("change", async ev => {
    const t = ev.target; if (t.dataset.tep) { const ds = [...t.files]; t.value = ""; return themAnh(ds); }
    if (t.dataset.anh === undefined || !t.files[0]) return; const lan = ++doi, f = t.files[0], x = goc.querySelector(".hoso .loiform"); x.innerHTML = ""; t.value = "";
    try { const r = await thuNho(f); if (lan === doi && c.muc() === "ho-so") { anhMoi = r; veAnh(); } } catch (l) { x.innerHTML = `<div class="bao loi">${e(l.message)}</div>`; }
  });
  document.addEventListener("input", ev => { const t = ev.target, f = t.closest && t.closest("[data-ngf]"); if (!f) return; if (t.name === "nd") { nhap[phong] = t.value; cao(t); } else if (t.name === "ten") tenMoi = t.value; });
  document.addEventListener("paste", ev => { const ds = [...(ev.clipboardData && ev.clipboardData.files || [])].filter(f => f.type.startsWith("image/")); if (!ds.length || ev.target.name !== "nd" || !ev.target.closest('[data-ngf="gui"]')) return; ev.preventDefault(); if (coAnh()) themAnh(ds); });
  document.addEventListener("keydown", ev => { if ((ev.key === "Enter" || ev.key === " ") && ev.target.dataset && ev.target.dataset.ng === "chitin") { ev.preventDefault(); return ev.target.click(); } if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing && ev.target.name === "nd" && ev.target.closest('[data-ngf="gui"]') && !matchMedia("(pointer:coarse)").matches) { ev.preventDefault(); gui(ev.target.form); } });
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearTimeout(hen); else if (c) { ve2(); dongBo(); } });
  addEventListener("online", () => { if (c) { cuLoi = 0; dongBo(); } });
  addEventListener("hashchange", () => { if (c) veToi(); });
  g.NGUOI = { co: m => !!TEN[m], ve, bat(ctx) { c = Object.assign(c || {}, ctx); veToi(); dongBo(); }, chuaDoc: () => c && dungDuoc() ? chuaDoc(doc()) : 0 };
})(window);
