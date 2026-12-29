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

  /* ---------- Đồng bộ ---------- */
  const dungDuoc = () => c && !c.laThu() && c.caiDat().tk && !document.body.classList.contains("khoacua");
  const xemChat = () => goc && goc.isConnected && c.muc() === "chat";
  function henLai(ms) { clearTimeout(hen); hen = 0; if (!document.hidden && hong !== "cu") hen = setTimeout(dongBo, ms || (cuLoi ? Math.min(120, 15 * 2 ** cuLoi) * 1000 : xemChat() ? 6000 : 60000)); }
  function dongBo() {
    if (dang) { dang = 2; return; } if (!dungDuoc()) return;
    dang = 1; clearTimeout(hen);
    const d = doc(), gui = d.cho.filter(x => !x.loi).slice(0, 10), thu = d.thu.slice(0, 10);
    c.goi("chat", { sau: d.sau, hsv: d.hsv, doc: d.doc, gui: gui.map(x => ({ id: x.id, den: x.den, nd: x.nd })), thu }).then(r => {
      hong = ""; cuLoi = 0; let doiNguoi = false, moi = false;
      sua(n => {
        if (n.e !== r.toi) return;
        const loi = Object.fromEntries(r.loi.map(x => [x.id, x.loi]));
        n.cho = n.cho.filter(x => loi[x.id] || !gui.some(y => y.id === x.id)).map(x => loi[x.id] ? Object.assign(x, { loi: loi[x.id] }) : x);
        n.thu = n.thu.filter(x => !thu.includes(x));
        if (r.tin.length) { const t = Object.fromEntries(n.tin.map(x => [x.id, x])); r.tin.forEach(x => { t[x.id] = x; }); n.tin = Object.values(t).sort((a, b) => a.l - b.l).slice(-600); moi = true; }
        n.sau = r.sau; Object.keys(r.doc).forEach(k => { n.doc[k] = Math.max(n.doc[k] || 0, r.doc[k]); });
        if (r.nguoi) { doiNguoi = true; n.nguoi = r.nguoi; } n.hsv = r.hsv;
      });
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
    return ["chung", ...ds].map(k => { const m = cuoi[k], n = chuaDoc(d, k), chu = !m ? k === "chung" ? "Mọi người đều đọc được" : nguoi(d, k) && nguoi(d, k).ten ? k : "Chưa có tin nhắn" : (m.tu === d.e ? "Bạn: " : k === "chung" ? tenCua(d, m.tu) + ": " : "") + (m.x ? "Tin đã thu hồi" : m.nd);
      return `<button data-ng="phong" data-k="${e(k)}" ${k === phong ? 'aria-current="true"' : ""}>${k === "chung" ? '<span class="av chung" aria-hidden="true">#</span>' : avCua(d, k)}<span class="tt"><b>${k === "chung" ? "Phòng chung" : e(tenCua(d, k))}</b><small>${e(chu)}</small></span><span class="ph">${m ? `<small>${ngayVN(m.l) === "Hôm nay" ? gio(m.l) : ngayVN(m.l)}</small>` : ""}${n ? `<b class="moi" aria-label="${n} tin chưa đọc">${n}</b>` : ""}</span></button>`; }).join("");
  }
  function dsTin(d) {
    const l = d.tin.filter(m => phongCua(m, d.e) === phong).concat(d.cho.filter(x => x.den === phong).map(x => Object.assign({ tu: d.e, cho: 1 }, x))); let ngay = "", truoc = "";
    if (!l.length) return `<p class="trong">${phong === "chung" ? "Chưa có tin nào. Tin gửi ở đây thì mọi người có tài khoản đều đọc được." : `Chưa có tin nào với ${e(tenCua(d, phong))}.`}</p>`;
    return l.map(m => {
      const n = ngayVN(m.l), cua = m.tu === d.e, dau = n !== ngay ? `<p class="ngaychat"><span>${n}</span></p>` : "", doiNg = dau || truoc !== m.tu; ngay = n; truoc = m.tu;
      return `${dau}<div class="tin ${cua ? "cua" : ""} ${doiNg ? "dautin" : ""}">${cua ? "" : doiNg ? avCua(d, m.tu, "nho") : '<span class="av nho rong"></span>'}<div>${!cua && doiNg && phong === "chung" ? `<b class="tentin">${e(tenCua(d, m.tu))}</b>` : ""}<p class="bong ${m.x ? "thuhoi" : ""}">${m.x ? "Tin đã thu hồi" : e(m.nd)}</p><small>${m.loi ? `Chưa gửi được: ${e(m.loi)}. <button class="lk" data-ng="bo" data-id="${e(m.id)}">Bỏ tin</button>` : m.cho ? "Đang gửi…" : `${gio(m.l)}${cua && !m.x ? ` <button class="lk" data-ng="thu" data-id="${e(m.id)}">${d.thu.includes(m.id) ? "Đang thu hồi…" : "Thu hồi"}</button>` : ""}`}</small></div></div>`;
    }).join("");
  }
  /* Vẽ lại danh sách mà giữ ô đang gõ và chỗ đang xem */
  function ve2(xuong) {
    if (!goc || !goc.isConnected) return; if (c.muc() === "ho-so") { if (!goc.querySelector("form")) ve(goc, c); return; } if (c.muc() !== "chat") return;
    const d = doc(), p = goc.querySelector("#dsphong"), t = goc.querySelector("#dstin"); if (!p) return;
    if (phong && !document.hidden) { const m = d.tin.filter(x => phongCua(x, d.e) === phong && x.tu !== d.e).pop(); if (m && m.l > (d.doc[phong] || 0)) { d.doc[phong] = m.l; sua(x => { x.doc[phong] = m.l; }); } }
    const fk = p.contains(document.activeElement) && document.activeElement.dataset.k; p.innerHTML = d.nguoi.length || d.tin.length ? dsPhong(d) : hong ? "" : '<p class="trong">Đang tải…</p>';
    if (fk) { const b = [...p.querySelectorAll("button")].find(x => x.dataset.k === fk); if (b) b.focus({ preventScroll: true }); }
    if (t) { const day = xuong || t.scrollHeight - t.scrollTop - t.clientHeight < 60, cu = t.scrollTop; t.innerHTML = dsTin(d); t.scrollTop = day ? t.scrollHeight : cu; }
    veToi();
  }
  function moPhong(k, tapTrung) {
    phong = k; const d = doc(), o = goc.querySelector("#khungtin"), con = k === "chung" || nguoi(d, k); goc.querySelector(".chat").classList.toggle("motin", !!k);
    if (!k) { o.innerHTML = '<p class="trong">Chọn phòng chung hoặc một người để bắt đầu.</p>'; return ve2(); }
    o.innerHTML = `<header><button class="nut ve" data-ng="ve" aria-label="Về danh sách">‹</button>${k === "chung" ? '<span class="av chung" aria-hidden="true">#</span>' : avCua(d, k)}<div><h2>${k === "chung" ? "Phòng chung" : e(tenCua(d, k))}</h2><small>${k === "chung" ? `${d.nguoi.length} người` : e(k)}</small></div></header><div id="dstin" role="log" aria-label="Tin nhắn" tabindex="0"></div>
      ${con ? `<form data-ngf="gui"><textarea name="nd" rows="1" maxlength="1900" aria-label="Nội dung tin nhắn" placeholder="Nhập tin nhắn">${e(nhap[k] || "")}</textarea><button class="nut chinh">Gửi</button></form>` : '<p class="trong">Người này không còn được cấp quyền nên không gửi tin được.</p>'}`;
    ve2(1); const x = o.querySelector("textarea"); if (x) { cao(x); if (tapTrung && !matchMedia("(pointer:coarse)").matches) x.focus({ preventScroll: true }); }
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
  async function thuNho(f) {
    const u = URL.createObjectURL(f), i = new Image();
    try { await new Promise((ok, k) => { i.onload = ok; i.onerror = k; i.src = u; }); } catch (_) { throw new Error("Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG."); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
    const w = i.naturalWidth, h = i.naturalHeight, s = Math.min(w, h); if (!s) throw new Error("Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG.");
    for (const [n, q] of [[192, .85], [192, .7], [160, .65], [128, .6], [96, .5]]) {
      const k = document.createElement("canvas"); k.width = k.height = n; const x = k.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, n, n); x.imageSmoothingQuality = "high"; x.drawImage(i, (w - s) / 2, (h - s) / 2, s, s, 0, 0, n, n);
      const r = k.toDataURL("image/jpeg", q); if (r.length <= 30000 && ANH.test(r)) return r;
    }
    throw new Error("Ảnh quá phức tạp để thu nhỏ. Hãy chọn ảnh khác.");
  }

  /* ---------- Sự kiện ---------- */
  function gui(f) {
    const o = f.elements.nd, nd = o.value.trim(); if (!nd) return o.focus();
    if (!sua(d => { d.cho.push({ id: taoId(), l: Date.now(), den: phong, nd }); })) { goc.querySelector("#ngloi").innerHTML = '<div class="bao loi">Chưa gửi được vì bộ nhớ trình duyệt đã đầy hoặc bị chặn.</div>'; return; }
    o.value = ""; delete nhap[phong]; cao(o); o.focus(); ve2(1); cuLoi = 0; dongBo();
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
    const b = ev.target.closest("[data-ng]"); if (!b) return; const id = b.dataset.id;
    ({
      phong: () => { moPhong(b.dataset.k, 1); if (matchMedia("(max-width:760px)").matches) c.hien($("#khungtin")); dongBo(); }, ve: () => moPhong(""), denhs: () => $("#hop").close(),
      bo: () => { sua(d => { d.cho = d.cho.filter(x => x.id !== id); }); ve2(); },
      thu: () => { const m = doc().tin.find(x => x.id === id); if (m) c.hop(`<h2>Thu hồi tin này?</h2><p class="nd">${e(m.nd.slice(0, 200))}</p><p>Nội dung sẽ bị xoá với mọi người và trong Google Sheet.</p><div class="hang"><button class="nut" data-viec="dong">Giữ lại</button><button class="nut chinh" data-ng="thuthat" data-id="${e(id)}">Thu hồi</button></div>`); },
      thuthat: () => { $("#hop").close(); sua(d => { if (!d.thu.includes(id)) d.thu.push(id); }); ve2(); dongBo(); },
      xoaanh: () => { anhMoi = ""; veAnh(); }
    })[b.dataset.ng]();
  });
  function veAnh() { const d = doc(), t = nguoi(d, d.e) || {}, a = anhMoi === undefined ? t.anh : anhMoi; goc.querySelector("#xemanh").innerHTML = avatar(goc.querySelector('[name="ten"]').value || d.e, a, "to"); goc.querySelector('[data-ng="xoaanh"]').hidden = !a; }
  document.addEventListener("change", async ev => {
    const t = ev.target; if (t.dataset.anh === undefined || !t.files[0]) return; const lan = ++doi, f = t.files[0], x = goc.querySelector(".hoso .loiform"); x.innerHTML = ""; t.value = "";
    try { const r = await thuNho(f); if (lan === doi && c.muc() === "ho-so") { anhMoi = r; veAnh(); } } catch (l) { x.innerHTML = `<div class="bao loi">${e(l.message)}</div>`; }
  });
  document.addEventListener("input", ev => { const t = ev.target, f = t.closest && t.closest("[data-ngf]"); if (!f) return; if (t.name === "nd") { nhap[phong] = t.value; cao(t); } else if (t.name === "ten") tenMoi = t.value; });
  document.addEventListener("keydown", ev => { if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing && ev.target.name === "nd" && ev.target.closest('[data-ngf="gui"]') && !matchMedia("(pointer:coarse)").matches) { ev.preventDefault(); gui(ev.target.form); } });
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearTimeout(hen); else if (c) { ve2(); dongBo(); } });
  addEventListener("online", () => { if (c) { cuLoi = 0; dongBo(); } });
  addEventListener("hashchange", () => { if (c) veToi(); });
  g.NGUOI = { co: m => !!TEN[m], ve, bat(ctx) { c = Object.assign(c || {}, ctx); veToi(); dongBo(); }, chuaDoc: () => c && dungDuoc() ? chuaDoc(doc()) : 0 };
})(window);
