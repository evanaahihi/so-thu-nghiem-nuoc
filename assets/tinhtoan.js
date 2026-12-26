/* Phần tính toán thuần, không phụ thuộc giao diện. Đối chiếu số liệu BCTN: kiem-tra.html */
(function (g) {
  const so = x => {
    if (typeof x === "number") return isFinite(x) ? x : null;
    const s = String(x === undefined || x === null ? "" : x).trim().replace(",", ".");
    return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : null;
  };
  const tron = (x, d) => { const m = Math.pow(10, d); return Math.sign(x) * Math.round(Math.abs(x) * m + 1e-7) / m; };
  const hien = (x, d) => x === null || x === undefined ? "" : (tron(x, d) + 0).toFixed(d).replace(".", ",");
  const nenTuMa = ma => { const m = String(ma).toUpperCase().match(/-(NT|NM|NN|NC)/); return m ? m[1] : "NT"; };
  const tb = (a, b) => (a + b) / 2;

  /* Nồng độ một dòng. Trả về {c, raw} hoặc {loi} hoặc {} nếu chưa nhập kết quả đo.
     raw = nồng độ trước khi nhân hệ số pha loãng. */
  function nongDo(ct, v, st, laBlank) {
    const P = k => so(st.params[k]);
    if (ct.loai === "uv") {
      const doc = so(v.doc);
      if (doc === null) return String(v.doc || "").trim() ? { loi: "Kết quả đo không phải số" } : {};
      let raw = doc;
      if (st.mode === "abs") {
        const a = so(st.dc.a), b = so(st.dc.b);
        if (!a || b === null) return { loi: "Thiếu hệ số đường chuẩn a, b" };
        raw = (doc - b) / a;
      }
      const vm = so(v.vm), vdm = so(v.vdm);
      if (!(vm > 0) || !(vdm > 0)) return { loi: "Thiếu thể tích" };
      return { raw, cdo: raw, c: raw * vdm / vm };
    }
    const V = so(v.v);
    if (V === null) return String(v.v || "").trim() ? { loi: "Thể tích chuẩn độ không phải số" } : {};
    if (V < 0) return { loi: "Thể tích chuẩn độ âm" };
    const vm = so(v.vm);
    if (!(vm > 0)) return { loi: "Thiếu thể tích mẫu" };
    if (ct.id === "cl") {
      const N = P("N"), f = laBlank ? 1 : so(v.f);
      if (!(N > 0) || !(f > 0)) return { loi: "Thiếu N hoặc f" };
      let v0 = 0;
      if (!laBlank) {
        const b = st.blanks.find(x => so(x.vm) === vm && so(x.v) !== null);
        if (!b) return { loi: "Cần blank Vm = " + String(vm).replace(".", ",") + " mL" };
        v0 = so(b.v);
      }
      const raw = (V - v0) * N * 35450 / vm;
      return { raw, c: raw * f };
    }
    if (ct.id === "cl2") {
      const c1 = P("c1"), c2 = P("c2"), v1 = so(v.v1);
      if (!(c1 > 0) || !(c2 > 0) || v1 === null) return { loi: "Thiếu V₁, C₁ hoặc C₂" };
      const c = (v1 * c1 - V * c2) * 35.453 / vm;
      return { raw: c, c };
    }
    if (ct.id === "docung") {
      const cca = P("cca"), vca = P("vca"), ao = P("ao");
      if (!(cca > 0) || !(vca > 0) || !(ao > 0)) return { loi: "Thiếu số liệu chuẩn lại EDTA" };
      let A = 0;
      if (!laBlank) { A = so(st.blanks[0].v); if (A === null) return { loi: "Cần nhập blank" }; }
      const c = (V - A) * (cca * vca / ao) * 100 * 1000 / vm;
      return { raw: c, c };
    }
    return { loi: "Chưa có công thức" };
  }

  const mdlCua = (ct, nen) => ct.mdl[nen] !== undefined ? ct.mdl[nen] : (ct.mdl["*"] !== undefined ? ct.mdl["*"] : null);
  function baoCao(ct, c, nen) {
    const mdl = mdlCua(ct, nen);
    if (mdl !== null && c < mdl) return "KPH";
    if (ct.loq && c < ct.loq) return "<" + String(ct.loq).replace(".", ",");
    return hien(c, ct.dec);
  }

  /* Tính cả mẻ: nồng độ từng dòng, kết quả báo cáo, đánh giá QC. */
  function tinhMe(ct, st, maChon) {
    const kq = { blanks: st.blanks.map(b => nongDo(ct, b, st, true)), ccs: nongDo(ct, st.ccsRow, st), mau: {}, lap: {}, sp: {}, bc: {}, qc: [] };
    maChon.forEach(m => { kq.mau[m] = nongDo(ct, st.rows[m], st); });
    const goc = maChon.includes(st.qcOf) ? st.qcOf : null, nen = goc ? st.rows[goc].nen : (maChon[0] ? st.rows[maChon[0]].nen : "NT");
    const tc = ct.qc[nen] || null;
    kq.nenQC = nen; kq.tieuChi = tc;
    if (goc) { kq.lap = nongDo(ct, st.lap, st); kq.sp = nongDo(ct, st.sp, st); }
    const co = r => r && r.c !== undefined;
    maChon.forEach(m => {
      if (!co(kq.mau[m])) return;
      const c = m === goc && co(kq.lap) ? tb(kq.mau[m].c, kq.lap.c) : kq.mau[m].c;
      kq.bc[m] = { c, text: baoCao(ct, c, st.rows[m].nen), mdl: mdlCua(ct, st.rows[m].nen) };
    });
    const them = (ten, giaTri, gioiHan, dat) => kq.qc.push({ ten, giaTri, gioiHan, dat });
    const khoang = r => hien(r[0], 1) + " – " + hien(r[1], 1) + " %";
    const trong = (x, r) => x >= r[0] - 1e-9 && x <= r[1] + 1e-9;
    const dBlank = Math.max(ct.dec, 2);
    kq.blanks.forEach((b, i) => {
      if (co(b)) them("Blank" + (kq.blanks.length > 1 ? " " + (i + 1) : ""), hien(b.c, dBlank) + " " + ct.donVi, tc ? "0 ± " + String(tc.blank).replace(".", ",") : "", tc ? Math.abs(b.c) <= tc.blank : null);
    });
    const cc = so(st.ccs);
    if (co(kq.ccs) && cc > 0) { kq.ccs.hsth = kq.ccs.c / cc * 100; them("CCS, thu hồi", hien(kq.ccs.hsth, 1) + " %", tc ? khoang(tc.ccs) : "", tc ? trong(kq.ccs.hsth, tc.ccs) : null); }
    if (goc && co(kq.mau[goc])) {
      const m = kq.mau[goc];
      if (co(kq.lap)) {
        const t = tb(m.c, kq.lap.c);
        kq.rpd = t > 0 ? Math.abs(m.c - kq.lap.c) / t * 100 : (m.c === kq.lap.c ? 0 : null);
        const duoi = kq.bc[goc].text === "KPH";
        them("Mẫu lặp, RPD", kq.rpd === null ? "Không tính được" : hien(kq.rpd, 1) + " %", duoi ? "Không xét, mẫu KPH" : tc ? "≤ " + hien(tc.rpd, 2) + " %" : "", duoi || !tc || kq.rpd === null ? null : kq.rpd <= tc.rpd + 1e-9);
      }
      const cs = so(st.spike);
      if (co(kq.sp) && cs > 0) {
        const theoRaw = st.spBasis === "raw", k = theoRaw ? "raw" : "c";
        const lech = theoRaw && Math.abs(m.c * kq.sp.raw - kq.sp.c * m.raw) > 1e-6 * Math.max(1, Math.abs(m.c * kq.sp.raw));
        if (lech) them("Thêm chuẩn, thu hồi", "Không tính được", "Mẫu và mẫu spike phải cùng độ pha loãng", null);
        else {
          const nenC = co(kq.lap) ? tb(m[k], kq.lap[k]) : m[k];
          kq.spThu = kq.sp[k] - nenC; kq.spHsth = kq.spThu / cs * 100;
          them("Thêm chuẩn, thu hồi", hien(kq.spHsth, 1) + " %", tc ? khoang(tc.sp) : "", tc ? trong(kq.spHsth, tc.sp) : null);
        }
      }
    }
    return kq;
  }

  /* Bảng MPN 5 ống × 3 dãy (10; 1; 0,1 mL), sheet "B.Đọc SMEWW" trong BCTN Coliform. */
  const MPN = {};
  ("000<1.8 0011.8 0101.8 0113.6 0203.7 0215.5 0305.6 1002 1014 1026 1104 1116.1 1128.1 1206.1 1218.2 1308.3 13110 14011 " +
   "2004.5 2016.8 2029.1 2106.8 2119.2 21212 2209.3 22112 22214 23012 23114 24015 3007.8 30111 30213 31011 31114 31217 32014 32117 32220 33017 33121 33224 34021 34124 35025 " +
   "40013 40117 40221 40325 41017 41121 41226 41331 42022 42126 42232 42338 43027 43133 43239 44034 44140 44247 45041 45148 " +
   "50023 50131 50243 50358 51033 51146 51263 51384 52049 52170 52294 523120 524150 53079 531110 532140 533170 534210 540130 541170 542220 543280 544350 545430 550240 551350 552540 553920 5541600 555>1600")
    .split(" ").forEach(x => { MPN[x.slice(0, 3)] = x.slice(3); });
  const MUC = [10, 1, 0.1, 0.01, 0.001, 0.0001];

  /* bgbl: 6 giá trị ống dương tính (rỗng nếu không cấy); batDau: "" = tự chọn, hoặc vị trí dãy đầu. */
  function mpn(bgbl, batDau) {
    const n = bgbl.map(so);
    if (n.some((x, i) => (x === null && String(bgbl[i] || "").trim()) || (x !== null && (x < 0 || x > 5 || x % 1)))) return { loi: "Số ống phải là 0 đến 5" };
    const du = [0, 1, 2, 3].filter(i => n[i] !== null && n[i + 1] !== null && n[i + 2] !== null);
    if (!du.length) return n.every(x => x === null) ? {} : { loi: "Cần 3 nồng độ liên tiếp" };
    let i;
    if (batDau !== "" && batDau !== undefined && batDau !== null) { i = +batDau; if (!du.includes(i)) return { loi: "Dãy đã chọn chưa đủ 3 nồng độ" }; }
    else { const nam = du.filter(j => n[j] === 5); i = nam.length ? nam[nam.length - 1] : du[0]; }
    const ma = "" + n[i] + n[i + 1] + n[i + 2], t = MPN[ma];
    if (t === undefined) return { ma, i, loi: "Tổ hợp " + ma.split("").join("-") + " không có trong bảng tra" };
    const dau = /^[<>]/.test(t) ? t[0] : "", gt = +(parseFloat(t.replace(/^[<>]/, "")) * 10 / MUC[i]).toPrecision(4);
    return { ma, i, tra: t.replace(".", ","), c: gt, text: dau + String(gt).replace(".", ",") };
  }
  const nI2 = (vI2, vThio, nThio) => so(vI2) > 0 && so(vThio) !== null && so(nThio) > 0 ? so(vThio) * so(nThio) / so(vI2) : null;
  const cS2 = (vI2, n, vS2, vThio, nThio) => so(vI2) > 0 && n > 0 && so(vS2) > 0 && so(vThio) !== null && so(nThio) > 0 ? (so(vI2) * n - so(vThio) * so(nThio)) * 16000 / so(vS2) : null;
  g.TINH = { so, hien, nenTuMa, nongDo, tinhMe, baoCao, mpn, MPN, MUC, nI2, cS2 };
})(typeof window !== "undefined" ? window : globalThis);
