/* Dựng BBXLM và BCTN theo khung trong bieu-mau.js, rồi xuất ra web, Excel và PDF từ cùng một mô hình. */
(function (g) {
  const BM = g.BIEUMAU, PX = 96 / 72;
  const CDN = "https://cdn.jsdelivr.net/npm/", PHONG = CDN + "@expo-google-fonts/tinos@0.2.3/Tinos_";
  const KIEU = [["400Regular", "normal", "normal"], ["700Bold", "bold", "normal"], ["400Regular_Italic", "normal", "italic"], ["700Bold_Italic", "bold", "italic"]];
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; };
  const chuSo = v => v && typeof v === "object" && "n" in v ? (v.d === undefined ? String(+v.n.toPrecision(12)) : v.n.toFixed(v.d).replace(/^-(0[.0]*)$/, "$1")).replace(".", ",") : String(v === undefined || v === null ? "" : v);

  /* ---------- Phông chữ: Tinos cùng số đo với Times New Roman ---------- */
  let nap = null; const byte = {}, thuoc = document.createElement("canvas").getContext("2d");
  function phong() {
    return nap = nap || Promise.all(KIEU.map(async ([t, w, s]) => {
      const r = await fetch(PHONG + t + ".ttf"); if (!r.ok) throw new Error("Không tải được phông chữ");
      byte[t] = await r.arrayBuffer();
      document.fonts.add(await new FontFace("Tinos", byte[t].slice(0), { weight: w, style: s }).load());
    })).catch(x => { nap = null; throw x; });
  }

  /* PDF nhúng phông Times New Roman thật nếu trình duyệt cho đọc phông trên máy (Chrome, Edge trên máy tính).
     Không được thì dùng Tinos, phông có cùng độ rộng chữ. Không đưa tệp Times New Roman lên web vì phông có bản quyền. */
  const TNR = { "400Regular": "TimesNewRomanPSMT", "700Bold": "TimesNewRomanPS-BoldMT", "400Regular_Italic": "TimesNewRomanPS-ItalicMT", "700Bold_Italic": "TimesNewRomanPS-BoldItalicMT" };
  let tnr = null;
  async function phongMay() {
    if (tnr || !g.queryLocalFonts) return tnr;
    try {
      const ds = await g.queryLocalFonts({ postscriptNames: Object.values(TNR) }), ra = {};
      for (const k of Object.keys(TNR)) { const f = ds.find(x => x.postscriptName === TNR[k]); if (!f) return null; ra[k] = await (await f.blob()).arrayBuffer(); if (new DataView(ra[k]).getUint32(0) !== 0x00010000) return null; }
      tnr = ra;
    } catch (_) { }
    return tnr;
  }

  /* ---------- Công thức ở mục "Công thức tính" ---------- */
  const s = (t, sub, sup) => ({ t, sub, sup }), fr = (a, b) => ({ a, b });
  const CT = {
    cl: ["Clorua", s("", "", "−"), " (mg/L) = ", fr(["(", s("V", "1"), " − ", s("V", "0"), ") × 0,0141 × 35450 × f"], [s("V", "m")])],
    cl2: ["C = ", fr(["(", s("V", "1"), " × ", s("C", "1"), " − ", s("V", "2"), " × ", s("C", "2"), ") × 35,453"], [s("V", "0")])],
    s2: ["C = ", s("C", "đo"), " × ", fr([s("V", "đm")], [s("V", "m")]), " (mg/L)"],
    s2w: ["mgS", s("", "", "2−"), "/l = ", fr(["[(A × B) − (C × D)] × 16000"], ["V"])],
    so4: ["C(SO", s("", "4", "2−"), ") = C × ", fr([s("V", "đm")], [s("V", "m")]), " (mg/L)"],
    chdbm: ["C (", fr(["mg"], ["L"]), " LAS) = ", fr([s("V", "đm"), " × ", s("C", "đo")], ["V"])],
    f: [s("C", "F−"), " (mg/L) = ", fr(["a.", s("V", "sp")], ["V"])],
    dc1: ["C = ", fr(["A × B × 1000"], [s("V", "m")])],
    dc2: [s("C", "EDTA"), " = ", fr([s("C", "Ca"), " × ", s("V", "Ca")], ["Ao"])],
    dc3: ["B = ", s("C", "EDTA"), " × ", s("M", "CaCO3")]
  };
  function veCongThuc(k, cao) {
    const Z = 4, H = cao * Z, f = Math.min(16 * Z, H / (CT[k].some(x => x.a) ? 2.45 : 1.6)), c = document.createElement("canvas"), x = c.getContext("2d");
    const font = z => { x.font = `italic ${z}px "Times New Roman",Tinos,serif`; };
    const rong = (p, z) => p.reduce((w, q) => { font(z); if (typeof q === "string") return w + x.measureText(q).width; if (q.a) return w + Math.max(rong(q.a, z), rong(q.b, z)) + z * .3; const a = x.measureText(q.t).width; font(z * .65); return w + a + Math.max(x.measureText(q.sub || "").width, x.measureText(q.sup || "").width) + z * .05; }, 0);
    const ve = (p, z, X, y) => p.forEach(q => {
      font(z);
      if (typeof q === "string") { x.fillText(q, X, y); X += x.measureText(q).width; return; }
      if (q.a) { const w = Math.max(rong(q.a, z), rong(q.b, z)) + z * .2, m = y - z * .3; ve(q.a, z, X + (w - rong(q.a, z)) / 2, m - z * .36); ve(q.b, z, X + (w - rong(q.b, z)) / 2, m + z * .92); x.fillRect(X, m, w, Math.max(1, z * .055)); X += w + z * .1; return; }
      x.fillText(q.t, X, y); X += x.measureText(q.t).width; font(z * .65);
      if (q.sub) x.fillText(q.sub, X, y + z * .22); if (q.sup) x.fillText(q.sup, X, y - z * .42);
      X += Math.max(x.measureText(q.sub || "").width, x.measureText(q.sup || "").width) + z * .05;
    });
    c.width = Math.ceil(rong(CT[k], f) + 8 * Z); c.height = Math.ceil(H);
    x.fillStyle = "#000"; ve(CT[k], f, 2 * Z, H / 2 + f * .3);
    return { url: c.toDataURL("image/png"), w: c.width / Z, h: cao };
  }

  /* ---------- Mô hình: khung + số liệu ----------
     ct = { put, d, e, g, dien }; d, e: danh sách dòng { cột: giá trị }; dòng e có gop = 1 thì gộp ô "Kết quả BC" với dòng dưới. */
  function dung(id, ct) {
    const F = BM.F[id], m = { id, w: F.w, rows: [], cells: [], eq: [], o: F.o, ft: F.ft, hd: F.hd || 0 }, viTri = {};
    const maMe = Object.keys(F.put).filter(k => /^maMe/.test(F.put[k])).length, me = (ct.put.maMe || []).slice();
    const giaTri = k => { const t = /^maMe(\d*)$/.exec(k); if (!t) return ct.put[k]; const i = +(t[1] || 0); return i === maMe - 1 ? me.slice(i).join(", ") : me[i]; };
    const khoi = (R, ds) => {
      const n = Math.max(R.n, ds.length);
      for (let i = 0; i < n; i++) {
        const d = ds[i] || {}, r = m.rows.length; m.rows.push({ h: R.h });
        R.c.forEach(([c, cs, st]) => { const k = R.m[c]; if (k === "bc" && i && (ds[i - 1] || {}).gop) return; m.cells.push({ r, c, rs: k === "bc" && d.gop ? 2 : 1, cs, v: k ? d[k] : "", s: st }); });
      }
    };
    F.rows.forEach((x, i) => {
      viTri[i] = m.rows.length;
      if (x) return m.rows.push({ h: x[0], brk: x[1] });
      if (F.d && F.d.at === i) khoi(F.d, ct.d); else if (F.e && F.e.at === i) khoi(F.e, ct.e);
      else if (F.g) for (let k = 0; k < Math.max(F.g.n, ct.g.length); k++) {
        const r = m.rows.length, d = ct.g[k] || {};
        F.g.h.forEach(h => m.rows.push({ h }));
        F.g.cells.forEach(([a, c, rs, cs, t, st]) => { const v = d[a + "," + c]; m.cells.push({ r: r + a, c, rs, cs, v: v === undefined ? t : v, s: st, xoay: c === 0 }); });
      }
    });
    F.cells.forEach(([r, c, rs, cs, t, st]) => { const k = F.put[r + "," + c]; m.cells.push({ r: viTri[r], c, rs, cs, v: k ? giaTri(k) : t, s: st, dien: k ? "" : id + ":" + r + "," + c }); });
    F.eq.forEach(([r, c, k, x, y, h]) => m.eq.push({ r: viTri[r], c, k, x, y, h }));
    m.dien = ct.dien || {};
    m.cells.forEach(o => { o.doan = doan(o, m.dien); });
    return m;
  }
  /* Tách chữ thành đoạn { t, f, k }; k là chỗ chấm để điền. */
  const CHAM = /⟦|…+\.*|\.{4,}/g;
  function doan(o, dien) {
    const ra = []; let n = 0;
    (Array.isArray(o.v) ? o.v : [["", chuSo(o.v)]]).forEach(([f, t]) => {
      if (!o.dien) { if (t) ra.push({ t, f }); return; }
      let i = 0;
      t.replace(CHAM, (x, at) => { if (at > i) ra.push({ t: t.slice(i, at), f }); const k = o.dien + ":" + n++; ra.push({ t: dien[k] || (x === "⟦" ? "" : x), f, k, goc: x === "⟦" ? "" : x, co: !!dien[k] }); i = at + x.length; });
      if (i < t.length) ra.push({ t: t.slice(i), f });
    });
    return ra;
  }

  /* ---------- Vẽ ra trang A4 ---------- */
  function oTd(m, o, sua) {
    const S = BM.S[o.s], td = el("td"), bd = S.bd || "0000", z = (S.z || 11) * PX;
    if (o.rs > 1) td.rowSpan = o.rs; if (o.cs > 1) td.colSpan = o.cs;
    td.style.cssText = `font-size:${z}px;text-align:${{ c: "center", r: "right" }[S.h] || (typeof o.v === "object" && o.v && "n" in o.v && !S.h ? "right" : "left")};vertical-align:${{ c: "middle", t: "top" }[S.v] || "bottom"};` + ["top", "right", "bottom", "left"].map((n, i) => +bd[i] ? `border-${n}:${bd[i] === "2" ? 1.6 : 1}px solid #000;` : "").join("");
    if (typeof o.v === "object" && o.v && "n" in o.v) { /* số không xuống dòng; cột hẹp thì thu nhỏ chữ */
      thuoc.font = `${S.b ? "bold " : ""}${z}px "Times New Roman",Tinos,serif`; const rong = m.w.slice(o.c, o.c + o.cs).reduce((a, b) => a + b, 0) - 8, w = thuoc.measureText(chuSo(o.v)).width;
      td.style.whiteSpace = "nowrap"; if (w > rong) td.style.fontSize = z * rong / w + "px";
    }
    const hop = o.xoay ? td.appendChild(el("span", "xoay")) : td;
    o.doan.forEach(d => {
      const sp = el(/_/.test(d.f) ? "sub" : /\^/.test(d.f) ? "sup" : "span", "", d.t);
      if (S.b || /b/.test(d.f)) sp.style.fontWeight = "bold"; if (S.i) sp.style.fontStyle = "italic";
      if (d.k && sua) { sp.className = "cham"; sp.contentEditable = "true"; sp.dataset.dien = d.k; sp.dataset.goc = d.goc; sp.setAttribute("role", "textbox"); sp.setAttribute("aria-label", "Điền vào chỗ chấm"); }
      hop.appendChild(sp);
    });
    m.eq.filter(q => q.r === o.r && q.c === o.c).forEach(q => { td.style.position = "relative"; const a = q.anh = q.anh || veCongThuc(q.k, q.h), hep = m.w.slice(o.c, o.c + o.cs).reduce((x, y) => x + y, 0) - q.x - 4; if (a.w > hep) { a.h *= hep / a.w; a.w = hep; } const i = el("img"); i.src = a.url; i.alt = "Công thức tính"; i.style.cssText = `position:absolute;left:${q.x}px;top:${q.y}px;width:${a.w}px;height:${a.h}px`; td.appendChild(i); });
    return td;
  }
  function bang(m, ds, cao, sua) {
    const t = el("table", "bm"), cg = t.appendChild(el("colgroup")), tb = t.appendChild(el("tbody"));
    t.style.width = m.w.reduce((a, b) => a + b, 0) + "px";
    m.w.forEach(w => { cg.appendChild(el("col")).style.width = w + "px"; });
    const o = {}, che = new Set();
    m.cells.forEach(c => { o[c.r + "," + c.c] = c; for (let i = 0; i < c.rs; i++) for (let j = 0; j < c.cs; j++) if (i || j) che.add(c.r + i + "," + (c.c + j)); });
    ds.forEach(r => { const tr = tb.appendChild(el("tr")); tr.style.height = (cao ? cao[r] : m.rows[r].h * PX) + "px"; m.w.forEach((_, c) => { const k = r + "," + c; if (che.has(k)) return; tr.appendChild(o[k] ? oTd(m, o[k], sua) : el("td")); }); });
    return t;
  }
  async function trang(m, cho, sua) {
    try { await phong(); } catch (_) { }
    const doc = m.o !== "l", RW = doc ? 794 : 1123, RH = doc ? 1123 : 794, le = 34, W = RW - 2 * le, H = RH - le - 46, all = m.rows.map((_, i) => i);
    const thu = el("div", "bm-do"); document.body.appendChild(thu);
    const t0 = thu.appendChild(bang(m, all)); m.cao = [...t0.rows].map(r => r.getBoundingClientRect().height); thu.remove();
    const tong = m.w.reduce((a, b) => a + b, 0), cs = a => a.reduce((x, r) => x + m.cao[r], 0), dau = all.slice(0, m.hd);
    const phan = [[]]; all.slice(m.hd).forEach(r => { if (m.rows[r].brk && phan[phan.length - 1].length) phan.push([]); phan[phan.length - 1].push(r); });
    let k = Math.min(1, W / tong);
    phan.forEach(p => { const v = H / (cs(dau) + cs(p)); if (v < k && v >= .74) k = v; });
    const dinh = new Set(); m.cells.forEach(c => { for (let i = 1; i < c.rs; i++) dinh.add(c.r + i); });
    const tr = []; const mo = () => { tr.push(dau.slice()); };
    phan.forEach(p => { mo(); for (let i = 0; i < p.length;) { let j = i + 1; while (j < p.length && dinh.has(p[j])) j++; const nhom = p.slice(i, j), c = tr[tr.length - 1]; if (c.length > dau.length && (cs(c) + cs(nhom)) * k > H) mo(); tr[tr.length - 1].push(...nhom); i = j; } });
    m.tl = Math.max(10, Math.floor(k * 100) - 3); m.ngat = tr.slice(1).map(x => x[dau.length]);
    cho.textContent = "";
    return tr.map((ds, i) => {
      const p = el("div", "bm-trang"), b = el("div", "bm-ruot"); p.style.cssText = `width:${RW}px;height:${RH}px`;
      b.style.cssText = `left:${(RW - tong * k) / 2}px;top:${le}px;width:${tong}px;transform:scale(${k})`; b.appendChild(bang(m, ds, m.cao, sua)); p.appendChild(b);
      const ch = p.appendChild(el("div", "bm-chan")); ch.appendChild(el("span", "", m.ft)); ch.appendChild(el("span", "", `Trang: ${i + 1}/${tr.length}`));
      p.dataset.k = k; cho.appendChild(p); return p;
    });
  }
  async function ngoai(viec) { const h = el("div", "bm-do"); document.body.appendChild(h); try { return await viec(h); } finally { h.remove(); } }

  /* ---------- PDF ---------- */
  let thuVien = null;
  const napPdf = () => thuVien = thuVien || new Promise((ok, loi) => {
    const x = el("script"); x.src = CDN + "jspdf@3.0.1/dist/jspdf.umd.min.js"; x.integrity = "sha384-ytX5osgYad9GPnagB0k+CxKTir/bsE7AfpzvCnQ7owfeWuDd+2l2y0PSIqRK+z/2"; x.crossOrigin = "anonymous";
    x.onload = () => ok(g.jspdf.jsPDF); x.onerror = () => { thuVien = null; x.remove(); loi(new Error("Không tải được thư viện PDF")); }; document.head.appendChild(x);
  });
  const b64 = a => { const u = new Uint8Array(a); let r = ""; for (let i = 0; i < u.length; i += 32768) r += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(r); };
  async function pdf(ms) {
    const may = await phongMay(), P = (await Promise.all([napPdf(), phong()]))[0], TEN = may ? "TimesNewRoman" : "Tinos", tep = may || byte; let d = null; const q = 72 / 96;
    await ngoai(async h => {
      for (const m of ms) {
        const cho = h.appendChild(el("div")), ds = await trang(m, cho);
        for (const p of ds) {
          const o = m.o === "l" ? "landscape" : "portrait";
          if (!d) { d = new P({ unit: "pt", format: "a4", orientation: o, compress: true }); KIEU.forEach(([t, w, s]) => { d.addFileToVFS(t + ".ttf", b64(tep[t])); d.addFont(t + ".ttf", TEN, w === "bold" ? (s === "italic" ? "bolditalic" : "bold") : s); }); } else d.addPage("a4", o);
          const R = p.getBoundingClientRect(), k = +p.dataset.k, X = x => (x - R.left) * q, Y = y => (y - R.top) * q;
          p.querySelectorAll("td").forEach(td => {
            const c = getComputedStyle(td), b = td.getBoundingClientRect();
            [["Top", b.left, b.top, b.right, b.top], ["Right", b.right, b.top, b.right, b.bottom], ["Bottom", b.left, b.bottom, b.right, b.bottom], ["Left", b.left, b.top, b.left, b.bottom]].forEach(([n, a, e, f, i]) => { if (!td.style["border" + n + "Style"]) return; d.setLineWidth(parseFloat(td.style["border" + n + "Width"]) > 1.2 ? 1.1 : .6); d.line(X(a), Y(e), X(f), Y(i)); });
          });
          p.querySelectorAll("img").forEach(i => { const b = i.getBoundingClientRect(); d.addImage(i.src, "PNG", X(b.left), Y(b.top), b.width * q, b.height * q); });
          const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), r = document.createRange();
          for (let n; (n = w.nextNode());) {
            const e = n.parentElement, c = getComputedStyle(e), trong = e.closest(".bm-ruot"), z = parseFloat(c.fontSize) * (trong ? k : 1), dam = +c.fontWeight >= 600, ng = c.fontStyle === "italic";
            d.setFont(TEN, dam ? (ng ? "bolditalic" : "bold") : ng ? "italic" : "normal"); d.setFontSize(z * q);
            const xo = e.closest(".xoay");
            if (xo) { const b = xo.getBoundingClientRect(); d.text(n.data, X(b.left + b.width / 2) + z * q * .32, Y(b.bottom), { angle: 90 }); continue; }
            n.data.replace(/[^\s]+/g, (t, at) => {
              /* từ dài có thể bị ngắt giữa chừng: gom ký tự theo dòng */
              r.setStart(n, at); r.setEnd(n, at + t.length); const rs = r.getClientRects(); if (!rs.length) return;
              if (rs.length === 1) return void d.text(t, X(rs[0].left), Y(rs[0].top + (rs[0].height - z * 1.107) / 2) + z * q * .891);
              let dong = "", tr = null;
              const day = () => { if (dong) d.text(dong, X(tr.left), Y(tr.top + (tr.height - z * 1.107) / 2) + z * q * .891); };
              for (let i = 0; i < t.length; i++) { r.setStart(n, at + i); r.setEnd(n, at + i + 1); const b = r.getBoundingClientRect(); if (!tr || Math.abs(b.top - tr.top) > 2) { day(); dong = ""; tr = b; } dong += t[i]; }
              day();
            });
          }
        }
      }
    });
    const b = d.output("blob"); b.phong = may ? "Times New Roman" : "Tinos"; return b;
  }

  /* ---------- Excel ---------- */
  const xe = t => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const cot = i => { let r = ""; for (i++; i; i = Math.floor((i - 1) / 26)) r = String.fromCharCode(65 + (i - 1) % 26) + r; return r; };
  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  function zip(files) {
    const enc = new TextEncoder(), ra = [], muc = []; let vt = 0;
    const so = (n, b) => { const a = new Uint8Array(b); for (let i = 0; i < b; i++) a[i] = (n >>> (8 * i)) & 255; return a; };
    const day = (ds, x) => x.forEach(a => ds.push(a));
    files.forEach(([ten, nd]) => {
      const t = enc.encode(ten), b = typeof nd === "string" ? enc.encode(nd) : nd; let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); c = ~c >>> 0;
      const chung = [so(20, 2), so(2048, 2), so(0, 2), so(0, 2), so(33, 2), so(c, 4), so(b.length, 4), so(b.length, 4), so(t.length, 2), so(0, 2)];
      day(ra, [so(0x04034b50, 4)].concat(chung, [t, b])); day(muc, [so(0x02014b50, 4), so(20, 2)].concat(chung, [so(0, 2), so(0, 2), so(0, 2), so(0, 4), so(vt, 4), t])); vt += 30 + t.length + b.length;
    });
    const cd = muc.reduce((a, b) => a + b.length, 0);
    return new Blob(ra.concat(muc, [so(0x06054b50, 4), so(0, 4), so(files.length, 2), so(files.length, 2), so(cd, 4), so(vt, 4), so(0, 2)]), { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  async function excel(ms) {
    await ngoai(async h => { for (const m of ms) await trang(m, h.appendChild(el("div"))); });
    const DAU = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = "http://schemas.openxmlformats.org/", REL = NS + "officeDocument/2006/relationships";
    const phongs = ['<font><sz val="11"/><name val="Times New Roman"/><family val="1"/></font>'], viens = ["<border><left/><right/><top/><bottom/><diagonal/></border>"], xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'], fmts = [];
    const them = (a, x) => { const i = a.indexOf(x); return i < 0 ? a.push(x) - 1 : i; };
    const font = (S, f, z) => `${S.b || /b/.test(f) ? "<b/>" : ""}${S.i ? "<i/>" : ""}<sz val="${z}"/>`;
    const xf = (o) => {
      const S = BM.S[o.s], bd = S.bd || "0000", c = (n, v) => +v ? `<${n} style="${v === "2" ? "medium" : "thin"}"><color auto="1"/></${n}>` : `<${n}/>`, so = o.v && typeof o.v === "object" && "n" in o.v;
      const f = them(phongs, `<font>${font(S, "", S.z || 11)}<name val="Times New Roman"/><family val="1"/></font>`), b = them(viens, `<border>${c("left", bd[3])}${c("right", bd[1])}${c("top", bd[0])}${c("bottom", bd[2])}<diagonal/></border>`);
      const n = so && o.v.d !== undefined ? 164 + them(fmts, o.v.d ? "0." + "0".repeat(o.v.d) : "0") : 0;
      const a = [S.h && `horizontal="${{ c: "center", r: "right" }[S.h]}"`, `vertical="${{ c: "center", t: "top" }[S.v] || "bottom"}"`, o.xoay ? 'textRotation="90"' : so ? 'shrinkToFit="1"' : 'wrapText="1"'].filter(Boolean).join(" ");
      return them(xfs, `<xf numFmtId="${n}" fontId="${f}" fillId="0" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment ${a}/></xf>`);
    };
    const tep = [], ten = ms.map(m => m.ten), dn = [];
    ms.forEach((m, si) => {
      const hang = m.rows.map(() => ({})), gop = [], cuoi = cot(m.w.length - 1);
      m.cells.forEach(o => {
        const st = xf(o), S = BM.S[o.s], ref = cot(o.c) + (o.r + 1);
        for (let i = 0; i < o.rs; i++) for (let j = 0; j < o.cs; j++) hang[o.r + i][o.c + j] = `<c r="${cot(o.c + j)}${o.r + i + 1}" s="${st}"/>`;
        if (o.rs * o.cs > 1) gop.push(`<mergeCell ref="${ref}:${cot(o.c + o.cs - 1)}${o.r + o.rs}"/>`);
        if (o.v && typeof o.v === "object" && "n" in o.v) hang[o.r][o.c] = `<c r="${ref}" s="${st}"><v>${o.v.n}</v></c>`;
        else if (o.doan.some(d => d.t)) hang[o.r][o.c] = `<c r="${ref}" s="${st}" t="inlineStr"><is>${o.doan.filter(d => d.t).map(d => `<r><rPr>${font(S, d.f, S.z || 11)}<rFont val="Times New Roman"/><family val="1"/>${/_/.test(d.f) ? '<vertAlign val="subscript"/>' : /\^/.test(d.f) ? '<vertAlign val="superscript"/>' : ""}</rPr><t xml:space="preserve">${xe(d.t)}</t></r>`).join("")}</is></c>`;
      });
      const brk = m.ngat, n = si + 1, cao = (r, c) => { let x = 0; for (let i = 0; i < c; i++) x += m.w[i]; return x; };
      tep.push([`xl/worksheets/sheet${n}.xml`, `${DAU}<worksheet xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${REL}"><dimension ref="A1:${cuoi}${m.rows.length}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${m.w.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${((w - 5) / 7).toFixed(2)}" customWidth="1"/>`).join("")}</cols><sheetData>${hang.map((h, r) => `<row r="${r + 1}" ht="${Math.min(409, m.cao[r] / PX).toFixed(2)}" customHeight="1">${Object.keys(h).sort((a, b) => a - b).map(c => h[c]).join("")}</row>`).join("")}</sheetData>${gop.length ? `<mergeCells count="${gop.length}">${gop.join("")}</mergeCells>` : ""}<printOptions horizontalCentered="1"/><pageMargins left="0.35" right="0.35" top="0.35" bottom="0.5" header="0.2" footer="0.25"/><pageSetup paperSize="9" scale="${m.tl}" orientation="${m.o === "l" ? "landscape" : "portrait"}"/><headerFooter><oddFooter>&amp;L&amp;"Times New Roman,Regular"&amp;10${xe(m.ft.replace(/&/g, "&&").replace(/^(?=\d)/, " "))}&amp;R&amp;"Times New Roman,Regular"&amp;10Trang: &amp;P/&amp;N</oddFooter></headerFooter>${brk.length ? `<rowBreaks count="${brk.length}" manualBreakCount="${brk.length}">${brk.map(b => `<brk id="${b}" max="16383" man="1"/>`).join("")}</rowBreaks>` : ""}${m.eq.length ? '<drawing r:id="rId1"/>' : ""}</worksheet>`]);
      dn.push(`<definedName name="_xlnm.Print_Area" localSheetId="${si}">'${ten[si]}'!$A$1:$${cuoi}$${m.rows.length}</definedName>`); if (m.hd) dn.push(`<definedName name="_xlnm.Print_Titles" localSheetId="${si}">'${ten[si]}'!$1:$${m.hd}</definedName>`);
      if (m.eq.length) {
        const E = 9525, rel = (t, d) => `<Relationship Id="${t}" ${d}/>`;
        tep.push([`xl/worksheets/_rels/sheet${n}.xml.rels`, `${DAU}<Relationships xmlns="${NS}package/2006/relationships">${rel("rId1", `Type="${REL}/drawing" Target="../drawings/drawing${n}.xml"`)}</Relationships>`]);
        tep.push([`xl/drawings/_rels/drawing${n}.xml.rels`, `${DAU}<Relationships xmlns="${NS}package/2006/relationships">${m.eq.map((q, i) => rel("rId" + (i + 1), `Type="${REL}/image" Target="../media/ct${n}_${i + 1}.png"`)).join("")}</Relationships>`]);
        tep.push([`xl/drawings/drawing${n}.xml`, `${DAU}<xdr:wsDr xmlns:xdr="${NS}drawingml/2006/spreadsheetDrawing" xmlns:a="${NS}drawingml/2006/main" xmlns:r="${REL}">${m.eq.map((q, i) => { let c = q.c, x = q.x; while (x > m.w[c]) x -= m.w[c++]; return `<xdr:oneCellAnchor><xdr:from><xdr:col>${c}</xdr:col><xdr:colOff>${Math.round(x * E)}</xdr:colOff><xdr:row>${q.r}</xdr:row><xdr:rowOff>${Math.round(q.y * E)}</xdr:rowOff></xdr:from><xdr:ext cx="${Math.round(q.anh.w * E)}" cy="${Math.round(q.anh.h * E)}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${i + 2}" name="Cong thuc ${i + 1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${i + 1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${Math.round(q.anh.w * E)}" cy="${Math.round(q.anh.h * E)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`; }).join("")}</xdr:wsDr>`]);
        m.eq.forEach((q, i) => tep.push([`xl/media/ct${n}_${i + 1}.png`, Uint8Array.from(atob(q.anh.url.split(",")[1]), c => c.charCodeAt(0))]));
      }
    });
    const ct = NS + "package/2006/content-types", MT = "application/vnd.openxmlformats-officedocument.";
    tep.unshift(
      ["[Content_Types].xml", `${DAU}<Types xmlns="${ct}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="${MT}spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${MT}spreadsheetml.styles+xml"/>${ms.map((m, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${MT}spreadsheetml.worksheet+xml"/>${m.eq.length ? `<Override PartName="/xl/drawings/drawing${i + 1}.xml" ContentType="${MT}drawing+xml"/>` : ""}`).join("")}</Types>`],
      ["_rels/.rels", `${DAU}<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ["xl/workbook.xml", `${DAU}<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${REL}"><sheets>${ten.map((t, i) => `<sheet name="${xe(t)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><definedNames>${dn.join("")}</definedNames></workbook>`],
      ["xl/_rels/workbook.xml.rels", `${DAU}<Relationships xmlns="${NS}package/2006/relationships">${ten.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${ten.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
      ["xl/styles.xml", `${DAU}<styleSheet xmlns="${NS}spreadsheetml/2006/main">${fmts.length ? `<numFmts count="${fmts.length}">${fmts.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${f}"/>`).join("")}</numFmts>` : ""}<fonts count="${phongs.length}">${phongs.join("")}</fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="${viens.length}">${viens.join("")}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`]);
    return zip(tep);
  }
  g.PHIEU = { dung, trang, pdf, excel, co: id => !!BM.F[id] };
})(window);
