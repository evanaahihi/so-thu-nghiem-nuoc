/* Đối chiếu công thức với số đã có sẵn trong các file BCTN của phòng. */
(function (g) {
  g.doiChieu = function () {
    const T = g.TINH, C = g.CHITIEU, r = [];
    const st = (id, o) => Object.assign({ params: Object.fromEntries((C[id].params || []).map(p => [p.k, p.def])), blanks: [{}], ccsRow: {}, lap: {}, sp: {}, rows: {}, ccs: C[id].ccs, spike: C[id].spike, spBasis: "c", mode: "c", dc: C[id].duongChuan, qcOf: "M" }, o);
    const ss = (ten, tinh, mong, sai) => r.push({ ten, tinh: typeof tinh === "number" ? +tinh.toFixed(4) : String(tinh), mong, ok: typeof mong === "number" ? Math.abs(tinh - mong) <= (sai || 0.006) : tinh === mong });
    const nn = v => ({ M: Object.assign({ nen: "NN" }, v) }), nt = v => ({ M: Object.assign({ nen: "NT" }, v) });
    let k;
    k = T.tinhMe(C.cl, st("cl", { blanks: [{ vm: 10, v: "0,05" }, { vm: 50, v: 0.2 }], ccsRow: { vm: 10, f: 1, v: 1.1 }, rows: Object.assign(nn({ vm: 10, f: 1, v: 3.2 }), { K: { nen: "NN", vm: 50, f: 1, v: 2.85 } }), lap: { vm: 10, f: 1, v: 3.15 }, sp: { vm: 10, f: 1, v: 4.1 } }), ["M", "K"]);
    ss("Cl⁻ blank 10 mL", k.blanks[0].c, 2.5); ss("Cl⁻ blank 50 mL", k.blanks[1].c, 2); ss("Cl⁻ CCS", k.ccs.c, 52.48); ss("Cl⁻ 26052701-NN1", k.mau.M.c, 157.45); ss("Cl⁻ mẫu lặp", k.lap.c, 154.95); ss("Cl⁻ RPD", k.rpd, 1.6, 0.06); ss("Cl⁻ spike thu được", k.spThu, 46.24); ss("Cl⁻ báo cáo", k.bc.M.text, "156"); ss("Cl⁻ 26052501-NN1 (50 mL)", k.mau.K.c, 26.49);
    k = T.tinhMe(C.cl2, st("cl2", { blanks: [{ vm: 500, v1: 10, v: 10 }], ccsRow: { vm: 200, v1: 10, v: 8.9 }, rows: nt({ vm: 500, v1: 10, v: 9.9 }), lap: { vm: 500, v1: 10, v: 9.9 }, sp: { vm: 500, v1: 10, v: 7.15 } }), ["M"]);
    ss("Cl₂ CCS", k.ccs.c, 1.95); ss("Cl₂ 26111804-NT1", k.mau.M.c, 0.07); ss("Cl₂ + spike", k.sp.c, 2.02); ss("Cl₂ thu hồi spike", k.spHsth, 97.5, 0.06); ss("Cl₂ báo cáo", k.bc.M.text, "KPH");
    k = T.tinhMe(C.docung, st("docung", { blanks: [{ vm: 50, v: 0 }], ccsRow: { vm: 50, v: 1 }, rows: nn({ vm: 50, v: 1.5 }), lap: { vm: 50, v: 1.45 }, sp: { vm: 50, v: 4 } }), ["M"]);
    ss("Độ cứng 26120302-NN1", k.mau.M.c, 30); ss("Độ cứng RPD", k.rpd, 3.4, 0.06); ss("Độ cứng thu hồi spike", k.spHsth, 101); ss("Độ cứng báo cáo", k.bc.M.text, "30");
    k = T.tinhMe(C.so4, st("so4", { blanks: [{ vm: 25, vdm: 25, doc: 0.4654 }], ccsRow: { vm: 25, vdm: 25, doc: 18.5497 }, rows: nn({ vm: 25, vdm: 25, doc: 1.5934 }), lap: { vm: 25, vdm: 25, doc: 1.9336 }, sp: { vm: 25, vdm: 25, doc: 20.0527 } }), ["M"]);
    ss("SO₄²⁻ thu hồi CCS", k.ccs.hsth, 92.7, 0.06); ss("SO₄²⁻ RPD", k.rpd, 19.3, 0.06); ss("SO₄²⁻ thu hồi spike", k.spHsth, 91.4, 0.06); ss("SO₄²⁻ báo cáo", k.bc.M.text, "KPH");
    ss("SO₄²⁻ pha loãng 5→25 mL", T.nongDo(C.so4, { vm: 5, vdm: 25, doc: 25.6925 }, st("so4")).c, 128.463);
    k = T.tinhMe(C.chdbm, st("chdbm", { mode: "abs", blanks: [{ vm: 400, vdm: 100, doc: 0.0284 }], ccsRow: { vm: 100, vdm: 100, doc: 0.3643 }, rows: nt({ vm: 50, vdm: 100, doc: 0.2432 }), lap: { vm: 50, vdm: 100, doc: 0.2346 } }), ["M"]);
    ss("CHĐBM blank từ Abs", k.blanks[0].c, 0.032); ss("CHĐBM CCS từ Abs", k.ccs.c, 1.923); ss("CHĐBM 26101903-NT1", k.mau.M.c, 2.551); ss("CHĐBM RPD", k.rpd, 3.6, 0.1); ss("CHĐBM báo cáo", k.bc.M.text, "2,51");
    k = T.tinhMe(C.f, st("f", { blanks: [{ vm: 300, vdm: 500, doc: 0.0315 }], ccsRow: { vm: 300, vdm: 500, doc: 0.5705 }, rows: nn({ vm: 300, vdm: 500, doc: 0.1516 }), sp: { vm: 300, vdm: 500, doc: 0.7681 } }), ["M"]);
    ss("F⁻ blank", k.blanks[0].c, 0.053); ss("F⁻ CCS", k.ccs.c, 0.951); ss("F⁻ 26111602-NN1", k.mau.M.c, 0.253); ss("F⁻ thu hồi spike", k.spHsth, 102.8, 0.06); ss("F⁻ báo cáo", k.bc.M.text, "0,25");
    ss("S²⁻ đường chuẩn T11/2025, Abs 0,1508", T.nongDo(C.s2, { vm: 10, vdm: 10, doc: 0.1508 }, st("s2", { mode: "abs" })).c, 0.198, 0.002);
    ss("S²⁻ nồng độ I₂ 6/4/2026", T.nI2(5, 4.8, 0.1), 0.096); ss("S²⁻ chuẩn gốc 6/4/2026", T.cS2(5, 0.096, 10, 3.2, 0.1), 256);
    ss("MPN 0-0-0", T.mpn([0, 0, 0, "", "", ""], "").text, "<1,8"); ss("MPN 5-2-1", T.mpn([5, 2, 1, "", "", ""], "").text, "70");
    ss("MPN 5-5-5-3-1-0 tự chọn 5-3-1", T.mpn([5, 5, 5, 3, 1, 0], "").text, "11000"); ss("MPN 5-5-5", T.mpn([5, 5, 5, "", "", ""], "").text, ">1600");
    ss("Số tổ hợp trong bảng MPN", Object.keys(T.MPN).length, 95, 0);
    return r;
  };
})(typeof window !== "undefined" ? window : globalThis);
