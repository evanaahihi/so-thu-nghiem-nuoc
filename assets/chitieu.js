/* Cấu hình 9 chỉ tiêu, lấy từ các file BBXLM và BCTN của phòng thí nghiệm.
   nen: NT nước thải, NM nước mặt, NN nước ngầm, NC nước sạch.
   qc[nen]: blank = ±mg/L; ccs, sp = [min, max] %; rpd = max %. */
(function (g) {
  const pm = (tb, d) => [+(tb - d).toFixed(3), +(tb + d).toFixed(3)];
  const F = (k, label, def, o) => Object.assign({ k, label, def: def === undefined ? "" : def }, o || {});
  const tuyChon = { opt: 1 };

  const CT = {
    s2: {
      page: "sulfua.html", ten: "S²⁻", tenDay: "Sulfua", cot: "S2-", loai: "uv",
      method: "SMEWW 4500-S²⁻ B&D:2023", buocSong: "664 nm, cuvet 1 cm",
      dec: 3, mdl: { NN: 0.04, NT: 0.03 }, ccs: 0.1, spike: 0.1,
      congThuc: "C = C đo × Vđm / Vm",
      duongChuan: { a: 0.74574, b: 0.00252, nguon: "T11/2025" },
      fields: [F("vm", "V mẫu Vm (mL)", 10), F("amine", "Amine-sulfuric (mL)", 0.5, tuyChon), F("fecl3", "FeCl₃ (mL)", 0.15, tuyChon),
        F("dap", "(NH₄)₂HPO₄ (mL)", 1.6, tuyChon), F("vdm", "V định mức (mL)", 10)],
      qc: { NN: { blank: 0.04, ccs: pm(98.5, 9.1), sp: pm(99.4, 14.1), rpd: 8.7 }, NT: { blank: 0.03, ccs: pm(98.8, 9.2), sp: pm(98.6, 16), rpd: 8.9 } },
      chuanHoaS2: true
    },
    cl: {
      page: "clorua.html", ten: "Cl⁻", tenDay: "Clorua", cot: "CL-", loai: "chuando",
      method: "SMEWW 4500-Cl⁻ B:2023", dec: 0, mdl: { "*": 5 }, loq: 15, ccs: 50, spike: 50,
      congThuc: "C = (V₁ − V₀) × N × 35450 × f / Vm; V₀ lấy từ blank có cùng Vm",
      params: [F("N", "Nồng độ AgNO₃ (N)", 0.0141)],
      nhieuBlank: true,
      fields: [F("f", "HSPL f", 1), F("vm", "V mẫu Vm (mL)", 10), F("ph0", "pH ban đầu", "", tuyChon), F("ph1", "pH sau điều chỉnh", "", tuyChon),
        F("v", "V AgNO₃ chuẩn độ (mL)", "", { chinh: 1 })],
      qc: { NT: { blank: 5, ccs: [95.8, 104.2], sp: [82, 114], rpd: 3.02 }, NM: { blank: 5, ccs: [95.8, 104.2], sp: [81, 117], rpd: 11.21 }, NN: { blank: 5, ccs: [95.8, 104.2], sp: [83, 114], rpd: 4.11 } }
    },
    cl2: {
      page: "clo-du.html", ten: "Cl₂", tenDay: "Clo dư", cot: "CL2", loai: "chuando",
      method: "TCVN 6225-3:2011", maBB: "BM02-HD91-PT-Nước-Cl2/02", dec: 2, mdl: { "*": 0.3 }, loq: 0.9, ccs: 2, spike: 2,
      congThuc: "C = (V₁ × C₁ − V₂ × C₂) × 35,453 / V₀",
      params: [F("c1", "C₁ Na₂S₂O₃ (mmol/L)", 10), F("c2", "C₂ KIO₃ (mmol/L)", 10)],
      fields: [F("vm", "V mẫu V₀ (mL)", 500), F("v1", "V₁ Na₂S₂O₃ (mL)", 10), F("ki", "KI (g)", 1, tuyChon), F("h3po4", "H₃PO₄ (mL)", 2, tuyChon),
        F("tb", "Hồ tinh bột (mL)", 1, tuyChon), F("v", "V₂ KIO₃ chuẩn độ (mL)", "", { chinh: 1 }), F("tg", "Thời gian", "", { opt: 1, time: 1 })],
      qc: { NT: { blank: 0.3, ccs: pm(99.6, 10.5), sp: pm(99.2, 17.2), rpd: 10.3 } }
    },
    coliform: {
      page: "coliform.html", ten: "Coliform", tenDay: "Coliform", cot: "COLIFORM", loai: "mpn", donVi: "MPN/100 mL",
      method: "SMEWW 9221B:2023", maBB: "BM02-HD55-PT-Coliform/01",
      congThuc: "Kết quả = MPN tra bảng (5 ống × 3 nồng độ) × 10 / V mẫu ở dãy đầu"
    },
    docung: {
      page: "do-cung.html", ten: "Độ cứng", tenDay: "Độ cứng", cot: "ĐỘ CỨNG", loai: "chuando", donVi: "mg CaCO₃/L",
      method: "SMEWW 2340C:2023", dec: 0, mdl: { "*": 5 }, ccs: 20, spike: 50,
      congThuc: "C = (B − A) × C EDTA × 100 × 1000 / Vm; C EDTA = C Ca × V Ca / Ao",
      params: [F("cca", "C Ca chuẩn (mol/L)", 0.01), F("vca", "V Ca chuẩn (mL)", 10), F("ao", "V EDTA chuẩn độ chuẩn, Ao (mL)", 10)],
      fields: [F("vm", "V mẫu Vm (mL)", 50), F("ph0", "pH ban đầu", "", tuyChon), F("ph1", "pH sau điều chỉnh", "", tuyChon), F("v", "V EDTA chuẩn độ (mL)", "", { chinh: 1 })],
      qc: { NN: { blank: 5, ccs: [91, 109], sp: [85, 113], rpd: 5.19 } }
    },
    so4: {
      page: "sunfat.html", ten: "SO₄²⁻", tenDay: "Sunfat", cot: "SO42-", loai: "uv",
      method: "SMEWW 4500-SO₄²⁻ E:2023", maBB: "BM02-HD50-PT-SO42-/02", buocSong: "420 nm, cuvet 1 cm",
      dec: 0, mdl: { NN: 4.5, NM: 4 }, loq: 12, ccs: 20, spike: 20,
      congThuc: "C = C đo × Vđm / Vm",
      duongChuan: { a: 0.00683, b: 0.00681, nguon: "T05/2025" },
      fields: [F("vm", "V mẫu Vm (mL)", 25), F("vdm", "V định mức (mL)", 25), F("dem", "Dung dịch đệm (mL)", "", tuyChon), F("bacl2", "BaCl₂ (g)", "", tuyChon)],
      qc: { NN: { blank: 4.5, ccs: pm(98.5, 8.1), sp: pm(98.5, 15.5), rpd: 8.2 }, NM: { blank: 4, ccs: pm(97.8, 7.5), sp: pm(99, 17), rpd: 9.3 } }
    },
    chdbm: {
      page: "chat-hoat-dong-be-mat.html", ten: "CHĐBM", tenDay: "Chất hoạt động bề mặt", cot: "CHĐBM", loai: "uv",
      method: "SMEWW 5540 B&C:2023", maBB: "BM02-HD53-PT-Chất hoạt động bề mặt/03", buocSong: "652 nm, cuvet 5 cm",
      dec: 2, mdl: { NT: 0.035, NM: 0.03 }, ccs: 2, spike: 1,
      congThuc: "C = C đo × Vđm / V mẫu trước chiết",
      goiY: "Chọn V mẫu theo nồng độ dự đoán: 0,025–0,080 mg/L lấy 400 mL; 0,08–0,40 lấy 250 mL; 0,4–2,0 lấy 100 mL.",
      duongChuan: { a: 0.18718, b: 0.00438, nguon: "BCTN 26101903" },
      fields: [F("vm", "V mẫu trước chiết (mL)", 100), F("ch1", "CHCl₃ lần 1 (mL)", "", tuyChon), F("ch2", "CHCl₃ lần 2 (mL)", "", tuyChon), F("ch3", "CHCl₃ lần 3 (mL)", "", tuyChon),
        F("mb", "Methylene xanh (mL)", "", tuyChon), F("rua", "DD rửa (mL)", "", tuyChon), F("vpt", "V mẫu đem PT (mL)", "", tuyChon), F("vdm", "V định mức (mL)", 100)],
      qc: { NT: { blank: 0.035, ccs: [80, 120], sp: pm(97.5, 17.08), rpd: 8.07 }, NM: { blank: 0.03, ccs: [80, 120], sp: [81, 115], rpd: 9 } }
    },
    phenol: {
      page: "phenol.html", ten: "Phenol", tenDay: "Phenol", cot: "PHENOL", loai: "uv",
      method: "Chưa khai báo", dec: 4, mdl: {}, ccs: "", spike: "",
      congThuc: "C = C đo × Vđm / Vm (tạm dùng công thức UV chung)",
      canhBao: "Chưa có BBXLM và BCTN của Phenol trong thư mục Drive. Trang này tạm dùng khung đo UV chung, chưa có MDL và tiêu chí QC nên không tự kết luận KPH hay Đạt.",
      duongChuan: { a: "", b: "", nguon: "" },
      fields: [F("vm", "V mẫu Vm (mL)", ""), F("vdm", "V định mức (mL)", "")],
      qc: {}
    },
    f: {
      page: "florua.html", ten: "F⁻", tenDay: "Florua", cot: "F-", loai: "uv",
      method: "SMEWW 4500-F⁻ B&D:2023", maBB: "BM02-HD63-PT-NƯỚC-F/03", buocSong: "570 nm",
      dec: 2, mdl: { NT: 0.2, NM: 0.18, NN: 0.19 }, ccs: 1, spike: 1,
      congThuc: "C = C đo × V sau chưng cất / V mẫu",
      duongChuan: { a: -0.19522, b: 0.70342, nguon: "T11/2026" },
      fields: [F("vm", "V mẫu (mL)", 300), F("vdm", "V sau chưng cất (mL)", 500), F("vpt", "V đem lên màu (mL)", 10, tuyChon)],
      qc: { NT: { blank: 0.2, ccs: pm(100, 9.3), sp: pm(93.95, 20.19), rpd: 10.51 }, NM: { blank: 0.18, ccs: pm(100, 9.3), sp: pm(87.68, 9.22), rpd: 11.98 }, NN: { blank: 0.19, ccs: pm(100, 9.3), sp: pm(91.79, 17.22), rpd: 9.92 } }
    }
  };
  Object.keys(CT).forEach(id => { CT[id].id = id; CT[id].donVi = CT[id].donVi || "mg/L"; });
  g.CHITIEU = CT;
  g.NEN = { NT: "Nước thải", NM: "Nước mặt", NN: "Nước ngầm", NC: "Nước sạch" };
  g.LOAI = { chuando: "Chuẩn độ", uv: "Đo UV-VIS", mpn: "Đếm ống MPN" };
})(typeof window !== "undefined" ? window : globalThis);
