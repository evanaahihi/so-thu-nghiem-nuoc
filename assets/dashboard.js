/* Tổng quan: số lượng mẫu, số lượng theo chỉ tiêu, bảng danh sách mẫu; và trang Phân tích & Báo cáo. */
(function (g) {
  const TEN = { mau: "Số lượng mẫu tổng", "chi-tieu": "Số lượng theo chỉ tiêu", "danh-sach": "Bảng danh sách mẫu", xong: "Mẫu đã hoàn thành", chua: "Mẫu chưa hoàn thành", "phan-tich": "Phân tích & Báo cáo" };
  let c = null, goc = null, kieu = "thang", moc = "", locNgay = true, tim = "", loc = "", hien = 100;
  const muc = () => c.muc();
  const vn = d => d ? d.split("-").reverse().join("/") : "";
  const cts = () => Object.values(c.CT);
  const dem = m => { const k = Object.values(m.cts); return { tong: k.length, xong: k.filter(Boolean).length }; };
  const xongHet = m => { const d = dem(m); return d.tong > 0 && d.xong === d.tong; };
  const mau = () => c.duLieu.bang.mau;
  const kq = (m, cot) => c.duLieu.bang.kq.find(x => x.code === m.code && x.cot === cot);
  const nhanTT = m => { const d = dem(m); return !d.tong ? '<span class="tag chua">Chưa có chỉ tiêu</span>' : d.xong === d.tong ? '<span class="tag dat">Đã xong</span>' : `<span class="tag cho">Còn ${d.tong - d.xong}/${d.tong}</span>`; };

  function khung() {
    if (window.NGUOI && NGUOI.co(c.muc())) { NGUOI.ve(goc, c); return; }
    if (window.SO && SO.co(c.muc())) { SO.ve(goc, c); return; }
    const co = c.duLieu && c.duLieu.bang, ds = co ? mau() : [], m = muc();
    const so = !c.duLieu ? "" : m === "phan-tich" ? `${c.duLieu.samples.reduce((a, s) => a + cts().filter(x => s.cts.includes(x.cot)).length, 0)} phép thử đang chờ` : !co ? "" : m === "mau" ? `${ds.length} mẫu trong Google Sheet, ${ds.filter(xongHet).length} mẫu đã xong` : `${ds.filter(xongHet).length}/${ds.length} mẫu đã xong hết chỉ tiêu`;
    document.title = TEN[m];
    goc.innerHTML = `<div class="tieude"><div><h1>${TEN[m]}</h1><p>${so}</p></div><button class="nut" data-viec="tailai">Tải lại dữ liệu</button></div><div id="nd"></div>`;
    noiDung();
  }
  /* Cột và thanh mọc lên khi đổi kỳ */
  function moc2() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const k = { duration: 420, easing: "cubic-bezier(.2,.7,.2,1)" };
    goc.querySelectorAll(".cotbd i").forEach(i => i.animate([{ transform: "scaleY(0)" }, { transform: "none" }], k));
    goc.querySelectorAll(".ngang1 i, .tien i").forEach(i => i.animate([{ transform: "scaleX(0)" }, { transform: "none" }], k));
  }
  function noiDung() {
    const nd = goc.querySelector("#nd"), m = muc();
    if (!c.duLieu) { nd.innerHTML = ""; return; }
    if (m === "phan-tich") { nd.innerHTML = phanTich(); return; }
    if (!c.duLieu.bang) { nd.innerHTML = '<div class="bao">Mục này cần bản <b>Code.gs</b> mới. Dán mã mới vào dự án Apps Script, rồi vào <b>Triển khai &gt; Quản lý các bản triển khai</b>, bấm bút chì, chọn <b>Phiên bản mới</b> và <b>Triển khai</b>.</div>'; return; }
    nd.innerHTML = m === "mau" || m === "chi-tieu" ? soLuong(m === "chi-tieu") : ketQua();
    if (!["mau", "chi-tieu"].includes(m)) bangKq();
  }

  /* ---------- Số lượng mẫu ---------- */
  const DAI = { nam: 4, thang: 7, ngay: 10 }, p2 = n => String(n).padStart(2, "0");
  const ky = () => moc.slice(0, DAI[kieu]);
  const tenKy = k => k.length === 4 ? "năm " + k : k.length === 7 ? "tháng " + k.slice(5) + "/" + k.slice(0, 4) : "ngày " + vn(k);
  function doi(n) {
    const [y, m, d] = moc.split("-").map(Number);
    if (kieu === "ngay") moc = new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
    else { const x = new Date(Date.UTC(y + (kieu === "nam" ? n : 0), m - 1 + (kieu === "thang" ? n : 0), 1)); moc = x.toISOString().slice(0, 10); }
  }
  function cot(ds) {
    const k = ky(), n = kieu === "nam" ? 12 : new Date(Date.UTC(+k.slice(0, 4), +k.slice(5), 0)).getUTCDate();
    const o = Array.from({ length: n }, (_, i) => { const key = k + "-" + p2(i + 1), x = ds.filter(m => m.ngay.startsWith(key)); return { key, n: x.length, xong: x.filter(xongHet).length }; }), max = Math.max(1, ...o.map(x => x.n));
    return `<h3>Mẫu nhận theo ${kieu === "nam" ? "tháng" : "ngày"}</h3><div class="cuon"><div class="cotbd ${kieu}">${o.map((x, i) => `<button data-ky="${x.key}" ${x.n ? "" : "disabled"} aria-label="${tenKy(x.key)}: ${x.n} mẫu, ${x.xong} đã xong" data-goi="${tenKy(x.key)}: ${x.n} mẫu, ${x.xong} đã xong"><span class="gt">${x.n || ""}</span><i style="height:${x.n / max * 150}px"></i><span class="nh">${kieu === "nam" ? "T" + (i + 1) : i + 1}</span></button>`).join("")}</div></div><p class="phu">Bấm vào một cột để xem ${kieu === "nam" ? "tháng" : "ngày"} đó.</p>`;
  }
  function soLuong(ct) {
    const tat = mau(), khong = tat.filter(m => !m.ngay), ds = locNgay ? tat.filter(m => m.ngay.startsWith(ky())) : khong, xong = ds.filter(xongHet).length;
    const theo = cts().map(x => { const l = ds.filter(m => x.cot in m.cts); return [x, l.length, l.filter(m => m.cts[x.cot]).length]; }), max = Math.max(1, ...theo.map(x => x[1]));
    const chonO = kieu === "nam" ? `<input type="number" data-moc min="2000" max="2100" value="${ky()}" aria-label="Năm">` : `<input type="${kieu === "ngay" ? "date" : "month"}" data-moc value="${ky()}" aria-label="${kieu === "ngay" ? "Ngày" : "Tháng"}">`;
    return `<section class="khoi"><div class="hang loc"><div class="xem" role="group" aria-label="Đếm theo">${[["ngay", "Ngày"], ["thang", "Tháng"], ["nam", "Năm"]].map(([k, n]) => `<button data-kieu="${k}" aria-pressed="${locNgay && kieu === k}">${n}</button>`).join("")}</div>
      <div class="chonky"><button class="nut" data-doi="-1" aria-label="Kỳ trước">‹</button>${chonO}<button class="nut" data-doi="1" aria-label="Kỳ sau">›</button></div></div>
      ${khong.length ? `<div class="bao">${khong.length} mẫu chưa rõ ngày nhận nên không nằm trong số đếm theo ngày, tháng, năm. <button class="nut" data-khong="${locNgay ? 1 : 0}">${locNgay ? "Xem các mẫu này" : "Quay lại đếm theo kỳ"}</button></div>` : ""}
      <div class="solon"><div><strong>${ds.length}</strong><span>mẫu ${locNgay ? "nhận " + tenKy(ky()) : "chưa rõ ngày nhận"}</span></div><div><strong>${xong}</strong><span>đã xong</span></div><div><strong>${ds.length - xong}</strong><span>chưa xong</span></div></div>
      ${!ct && locNgay && kieu !== "ngay" && ds.length ? cot(ds) : ""}
      ${ct ? `<h3>Số mẫu theo chỉ tiêu</h3><div class="cuon"><table class="theoct"><thead><tr><th>Chỉ tiêu</th><th>Số mẫu</th><th class="rongct"><span class="sr">Tỉ lệ</span></th><th>Đã xong</th><th>Chưa xong</th></tr></thead><tbody>${theo.map(([x, n, d]) => `<tr><td>${x.ten}</td><td><b>${n}</b></td><td><div class="ngang1"><i style="width:${n / max * 100}%"></i></div></td><td>${d}</td><td>${n - d}</td></tr>`).join("")}</tbody></table></div>` : ""}</section>
      ${ct || (locNgay && kieu !== "ngay") ? "" : `<section class="khoi"><h2>Danh sách mẫu</h2>${ds.length ? `<div class="cuon"><table class="dsmau"><thead><tr><th>Mã mẫu</th><th>Tên mẫu</th><th>Ngày nhận</th><th>Chỉ tiêu</th><th>Tình trạng</th></tr></thead><tbody>${ds.slice(0, hien).map(m => `<tr><td><button class="lk" data-chitiet="${c.e(m.code)}">${c.e(m.code)}</button></td><td>${c.e(m.name)}</td><td>${vn(m.ngay)}</td><td>${cts().filter(x => x.cot in m.cts).map(x => x.ten).join(", ")}</td><td>${nhanTT(m)}</td></tr>`).join("")}</tbody></table></div>${them(ds)}` : `<p>Không có mẫu nào nhận trong ${tenKy(ky())}.</p>`}</section>`}`;
  }
  const them = ds => ds.length > hien ? `<p class="phu">Đang hiện ${hien}/${ds.length} mẫu. <button class="nut" data-them>Hiện thêm</button></p>` : "";

  /* ---------- Phân tích & báo cáo ---------- */
  function phanTich() {
    return ["chuando", "uv", "mpn"].map(l => `<h2 class="nhom ${l}">${c.LOAI[l]}</h2><div class="luoi">${cts().filter(x => x.loai === l).map(x => {
      const cho = c.duLieu.samples.filter(s => s.cts.includes(x.cot)).length, tong = c.duLieu.bang ? mau().filter(m => x.cot in m.cts).length : null;
      return `<article class="the2 ${l}"><div><b>${x.ten}</b><strong>${cho}</strong></div><p>${x.tenDay !== x.ten ? x.tenDay + ": " : ""}${cho ? "mẫu chờ phân tích" : tong === 0 ? "chưa có mẫu" : "không còn mẫu chờ"}</p>${tong ? `<div class="tien" role="img" aria-label="Đã xong ${tong - cho} trên ${tong} mẫu"><i style="width:${(tong - cho) / tong * 100}%"></i></div><small>Đã xong ${tong - cho}/${tong} mẫu</small>` : ""}<div class="hang"><a class="nut" href="${x.page}">Phân tích</a>${x.id === "phenol" ? "" : `<a class="nut" href="${x.page}#bb">BBXLM</a><a class="nut" href="${x.page}#bc">BCTN</a>`}</div></article>`;
    }).join("")}</div>`).join("");
  }

  /* ---------- Kết quả tổng hợp ---------- */
  function ketQua() {
    return `<section class="khoi"><div class="hang loc"><label class="o rong">Tìm mã hoặc tên mẫu<input type="search" data-tim value="${c.e(tim)}" autocomplete="off"></label>
      <label class="o">Chỉ tiêu<select data-loc><option value="">Tất cả</option>${cts().map(x => `<option value="${x.cot}" ${x.cot === loc ? "selected" : ""}>${x.ten}</option>`).join("")}</select></label></div><div id="bkq"></div></section>`;
  }
  const oKq = (m, x) => { if (!(x.cot in m.cts)) return '<td class="kg">–</td>'; const r = kq(m, x.cot); if (!m.cts[x.cot]) return '<td><span class="tag cho">Chờ</span></td>'; return r ? `<td class="gtr">${c.e(r.kq)}${r.qc ? ' <span class="tag kdat" title="Có tiêu chí QC không đạt">QC</span>' : ""}</td>` : '<td><span class="tag chua">Chưa có số</span></td>'; };
  function bangKq() {
    const t = tim.trim().toUpperCase(), ds = mau().filter(m => (!t || (m.code + " " + m.name).toUpperCase().includes(t)) && (!["xong", "chua"].includes(muc()) || xongHet(m) === (muc() === "xong")) && (!loc || loc in m.cts));
    goc.querySelector("#bkq").innerHTML = ds.length ? `<p class="phu">${ds.length} mẫu. Bấm vào mã mẫu để xem chi tiết.</p><div class="cuon"><table class="tonghop"><thead><tr><th>Mã mẫu</th><th>Ngày nhận</th>${cts().map(x => `<th>${x.ten}<small>${x.donVi}</small></th>`).join("")}<th>Tình trạng</th></tr></thead><tbody>${ds.slice(0, hien).map(m => `<tr><td><button class="lk" data-chitiet="${c.e(m.code)}">${c.e(m.code)}</button>${m.name ? `<small>${c.e(m.name)}</small>` : ""}</td><td>${vn(m.ngay)}</td>${cts().map(x => oKq(m, x)).join("")}<td>${nhanTT(m)}</td></tr>`).join("")}</tbody></table></div>${them(ds)}<p class="phu">–: không yêu cầu. Chưa có số: ô đã tích trong Sheet nhưng kết quả không nhập qua web. QC: mẻ có tiêu chí QC không đạt.</p>` : "<p>Không có mẫu nào khớp.</p>";
  }
  function chiTiet(ma) {
    const m = mau().find(x => x.code === ma), ds = cts().filter(x => x.cot in m.cts);
    c.hop(`<h2>${c.e(m.code)}</h2><p>${m.name ? c.e(m.name) + ". " : ""}Ngày nhận: ${vn(m.ngay) || "chưa rõ"}</p>${ds.length ? `<ul class="ds">${ds.map(x => { const r = kq(m, x.cot); return `<li><div><b>${x.ten}</b>${!m.cts[x.cot] ? '<span class="tag cho">Chờ phân tích</span>' : r ? `<span>${c.e(r.kq)}${/\d/.test(r.kq) ? " " + x.donVi : ""}</span>${r.qc ? '<span class="tag kdat">QC không đạt</span>' : ""}<small>${[r.ngay && "Thử nghiệm " + vn(r.ngay), c.e(r.th)].filter(Boolean).join(", ")}</small>` : '<span class="tag chua">Chưa có số</span>'}</div>${m.cts[x.cot] ? "" : `<a class="nut" href="${x.page}">Phân tích</a>`}</li>`; }).join("")}</ul>` : "<p>Mẫu này chưa có chỉ tiêu nào.</p>"}<div class="hang"><button class="nut" data-viec="dong">Đóng</button></div>`);
  }

  document.addEventListener("click", ev => {
    const t = ev.target.closest("[data-kieu],[data-doi],[data-ky],[data-khong],[data-them],[data-chitiet]"); if (!t) return; const d = t.dataset;
    if (d.chitiet !== undefined) return chiTiet(d.chitiet);
    if (d.them !== undefined) { hien += 200; ["mau", "chi-tieu"].includes(muc()) ? noiDung() : bangKq(); return; }
    hien = 100;
    if (d.kieu) { kieu = d.kieu; locNgay = true; } else if (d.doi) { doi(+d.doi); locNgay = true; } else if (d.ky) { moc = d.ky.length === 7 ? d.ky + "-01" : d.ky; kieu = d.ky.length === 7 ? "thang" : "ngay"; } else locNgay = d.khong === "0";
    noiDung(); moc2(); const n = goc.querySelector(d.kieu ? `[data-kieu="${kieu}"]` : d.doi ? `[data-doi="${d.doi}"]` : "[aria-pressed=true]"); if (n) n.focus({ preventScroll: true });
  });
  document.addEventListener("input", ev => { if (ev.target.dataset.tim !== undefined) { tim = ev.target.value; hien = 100; bangKq(); } });
  document.addEventListener("change", ev => {
    const t = ev.target;
    if (t.dataset.loc !== undefined) { loc = t.value; bangKq(); }
    else if (t.dataset.moc !== undefined) { if (/^\d{4}(-\d\d){0,2}$/.test(t.value)) { moc = (t.value + "-01-01").slice(0, 10); locNgay = true; } noiDung(); moc2(); }
  });
  addEventListener("hashchange", () => {
    if (!goc || !goc.isConnected) return;
    const lam = () => { hien = 100; c.moNhom(); c.doiMuc(); khung(); scrollTo(0, 0); moc2(); };
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) { const t = document.startViewTransition(lam); t.ready.catch(() => { }); t.finished.catch(() => { }); } else lam();
  });
  g.DASHBOARD = { ve(el, ctx) { goc = el; c = ctx; const dau = !moc; moc = moc || ctx.homNay; khung(); if (dau) moc2(); } };
})(window);
