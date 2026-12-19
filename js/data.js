/* Dữ liệu mẫu cho bản demo App vật tư SENCO.
   Mọi tên người, nhà cung cấp, dự án và con số là minh hoạ, lấy theo các nhóm vật tư trong dự toán. */
window.A = window.A || {};
(function (A) {
  const day = (n) => {
    const d = new Date(); d.setHours(9, 0, 0, 0); d.setDate(d.getDate() + n);
    const p = (x) => String(x).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
  A.day = day;

  A.ROLES = [
    { id: 'tgd', name: 'Tổng Giám đốc', person: 'Võ Thanh Sơn', scope: 'Mọi dự án', projects: '*', kho: '*', p: { dm: 'X', dt: 'X', dn: 'X', po: 'X', kho: 'X', may: 'X' }, price: true, approves: 'Vượt dự toán · dự toán · giá và đơn vượt ngưỡng' },
    { id: 'gdda', name: 'Giám đốc dự án', person: 'Đặng Hữu Phúc', scope: 'Dự án A', projects: ['A'], kho: ['KCT-A1', 'KCT-A2'], p: { dm: 'X', dt: 'X', dn: 'X', po: 'X', kho: 'X', may: 'X' }, price: true, approves: 'Đề nghị · điều chuyển · hao hụt · quyết toán thầu phụ' },
    { id: 'pda', name: 'P. Dự án – Đấu thầu', person: 'Ngô Thị Hạnh', scope: 'Mọi dự án', projects: '*', kho: '*', p: { dm: 'X', dt: 'Q', dn: 'X', po: 'X', kho: 'X', may: '-' }, price: true, approves: 'Đề nghị vượt dự toán · điều chỉnh dự toán' },
    { id: 'cht', name: 'Chỉ huy trưởng', person: 'Bùi Văn Khoa', scope: 'Dự án A', projects: ['A'], kho: ['KCT-A1', 'KCT-A2'], p: { dm: 'X', dt: 'X*', dn: 'L', po: '-', kho: 'X', may: 'L' }, price: false, approves: 'Bước đầu của đề nghị' },
    { id: 'kt', name: 'Kỹ thuật công trường', person: 'Hồ Minh Trí', scope: 'Dự án A', projects: ['A'], kho: ['KCT-A1', 'KCT-A2'], p: { dm: 'X', dt: 'X*', dn: 'L', po: '-', kho: 'X', may: 'L' }, price: false, approves: 'Dùng chung quyền Chỉ huy trưởng' },
    { id: 'thukho', name: 'Thủ kho công trường', person: 'Trần Quốc Việt', scope: 'Kho CT A2 · Tuyến ống', projects: ['A'], kho: ['KCT-A2'], p: { dm: 'X', dt: '-', dn: 'X', po: 'X', kho: 'L', may: 'L' }, price: false, approves: '—' },
    { id: 'pvt', name: 'Phòng Vật tư', person: 'Lý Thu Trang', scope: 'Mọi kho', projects: '*', kho: '*', p: { dm: 'Q', dt: 'X', dn: 'X', po: 'X', kho: 'X', may: '-' }, price: true, approves: 'Cấp mã vật tư mới' },
    { id: 'mua', name: 'Mua hàng · P. Đầu tư', person: 'Phan Ngọc Ánh', scope: 'Mọi dự án', projects: '*', kho: '*', p: { dm: 'X', dt: 'X', dn: 'X', po: 'Q', kho: 'X', may: '-' }, price: true, approves: 'Duyệt giá dưới ngưỡng' },
    { id: 'ketoan', name: 'Kế toán', person: 'Đoàn Thị Mai', scope: 'Mọi dự án', projects: '*', kho: '*', p: { dm: 'X', dt: 'X', dn: 'X', po: 'X', kho: 'X', may: 'X' }, price: true, approves: 'Thanh toán · kiểm kê · điều chỉnh tồn' },
    { id: 'qltb', name: 'Quản lý thiết bị', person: 'Châu Văn Tài', scope: 'Mọi máy', projects: '*', kho: '*', p: { dm: 'X', dt: '-', dn: '-', po: '-', kho: '-', may: 'Q' }, price: false, approves: 'Phiếu mượn máy' },
    { id: 'qt', name: 'Quản trị app (IT)', person: 'Mạc Gia Huy', scope: 'Toàn app', projects: '*', kho: '*', p: { dm: 'C', dt: 'C', dn: 'C', po: 'C', kho: 'C', may: 'C' }, price: false, approves: '—' }
  ];

  A.GROUPS = [
    { id: '101', name: 'Thép' }, { id: '203', name: 'Ống HDPE' }, { id: '205', name: 'Phụ kiện bích' },
    { id: '206', name: 'Phụ kiện van' }, { id: '301', name: 'Dây cáp điện' }, { id: '401', name: 'Hoá chất' },
    { id: '501', name: 'Bơm, máy thổi khí' }, { id: '601', name: 'Tủ điện' }, { id: '602', name: 'Scada, đo lường' }
  ];

  const M = (code, name, uom, price, extra) => Object.assign({ code, g: code.slice(0, 3), name, uom, price, alt: [], st: 'Đang dùng' }, extra || {});
  const seedMaterials = () => [
    M('101.01', 'Thép cuộn D6 – D8 (CB240T)', 'kg', 15800, { alt: [{ u: 'tấn', f: 1000 }] }),
    M('101.02', 'Thép thanh D10 – D12 (CB400V)', 'kg', 16200, { alt: [{ u: 'tấn', f: 1000 }] }),
    M('101.04', 'Thép cán D14 – D32 (SD390/CB400V)', 'kg', 16500, { alt: [{ u: 'tấn', f: 1000 }] }),
    M('101.06', 'Thép hình I200', 'kg', 21000, { alt: [{ u: 'tấn', f: 1000 }] }),
    M('101.08', 'Thép tấm dày 10 mm', 'kg', 19500, { alt: [{ u: 'tấn', f: 1000 }] }),
    M('203.03', 'Ống HDPE OD110 PN10', 'm', 145000, { alt: [{ u: 'cây 6 m', f: 6 }] }),
    M('203.05', 'Ống HDPE OD200 PN8', 'm', 410000, { alt: [{ u: 'cây 6 m', f: 6 }] }),
    M('203.07', 'Ống HDPE OD315 PN8', 'm', 980000, { alt: [{ u: 'cây 6 m', f: 6 }] }),
    M('203.09', 'Ống HDPE OD560 PN6 dày 21,4 mm', 'm', 2650000, { alt: [{ u: 'cây 6 m', f: 6 }] }),
    M('203.11', 'Ống HDPE OD630 PN6', 'm', 3350000, { alt: [{ u: 'cây 6 m', f: 6 }] }),
    M('203.99', 'Dự phòng ống HDPE (không đặt hàng)', 'm', 2650000, { reserve: true }),
    M('205.04', 'Bích thép D200', 'cái', 850000),
    M('205.08', 'Bích thép D400', 'cái', 2100000),
    M('205.12', 'Bích thép đặc D600', 'cái', 3900000),
    M('205.15', 'Đầu nối bích HDPE OD560', 'cái', 4600000),
    M('205.20', 'Gioăng cao su D600', 'cái', 320000),
    M('206.05', 'Van bướm D200 PN10', 'cái', 6800000),
    M('206.11', 'Van cổng ty chìm D300', 'cái', 18500000),
    M('206.17', 'Van cổng ty chìm D400', 'cái', 29000000),
    M('206.21', 'Van một chiều D400', 'cái', 34500000),
    M('206.25', 'Van xả khí D100', 'cái', 7200000),
    M('301.02', 'Cáp CXV 3x16 + 1x10', 'm', 285000, { alt: [{ u: 'cuộn 500 m', f: 500 }] }),
    M('301.05', 'Cáp CXV 3x50 + 1x25', 'm', 690000, { alt: [{ u: 'cuộn 500 m', f: 500 }] }),
    M('301.09', 'Cáp CXV 3x120 + 1x70', 'm', 1580000),
    M('301.12', 'Cáp tín hiệu chống nhiễu 2x1,5', 'm', 38000, { alt: [{ u: 'cuộn 200 m', f: 200 }] }),
    M('401.01', 'PAC 31%', 'kg', 14500, { lot: true, alt: [{ u: 'bao 25 kg', f: 25 }] }),
    M('401.03', 'Polymer anion', 'kg', 98000, { lot: true }),
    M('401.05', 'Clo bột 70%', 'kg', 52000, { lot: true }),
    M('401.07', 'Xút NaOH 32%', 'kg', 7800, { lot: true }),
    M('501.03', 'Bơm chìm nước thải 15 kW', 'bộ', 168000000, { serial: true }),
    M('501.05', 'Bơm trục ngang 30 kW', 'bộ', 245000000, { serial: true }),
    M('501.08', 'Bơm định lượng hoá chất', 'bộ', 38000000, { serial: true }),
    M('501.10', 'Máy thổi khí 22 kW', 'bộ', 196000000, { serial: true }),
    M('601.02', 'Tủ điện động lực MCC', 'bộ', 420000000, { serial: true }),
    M('601.04', 'Tủ điều khiển bơm biến tần 30 kW', 'bộ', 186000000, { serial: true }),
    M('601.06', 'Tủ phân phối tổng MSB', 'bộ', 650000000, { serial: true }),
    M('602.01', 'Bộ PLC trung tâm', 'bộ', 310000000, { serial: true }),
    M('602.03', 'Đồng hồ đo lưu lượng điện từ D400', 'bộ', 98000000, { serial: true }),
    M('602.05', 'Cảm biến mức siêu âm', 'bộ', 32000000, { serial: true })
  ];

  // dòng dự toán: [gói, mã, khối lượng, hao hụt %]
  const L = (goi, code, kl, hh) => ({ goi, code, kl, hh: hh || 0 });
  const estA = [
    L('01-TO', '203.03', 800, 1.5), L('01-TO', '203.07', 1500, 1.5), L('01-TO', '203.09', 3941, 1.5), L('01-TO', '203.99', 200),
    L('01-TO', '205.08', 80), L('01-TO', '205.12', 120), L('01-TO', '205.15', 60), L('01-TO', '205.20', 140),
    L('01-TO', '206.11', 24), L('01-TO', '206.17', 40), L('01-TO', '206.21', 12), L('01-TO', '206.25', 30),
    L('01-TO', '101.04', 52000),
    L('02-BE', '101.01', 18000, 2), L('02-BE', '101.02', 36000, 2), L('02-BE', '101.04', 20000, 2), L('02-BE', '101.06', 8000), L('02-BE', '101.08', 3500),
    L('03-TB', '501.05', 6), L('03-TB', '501.08', 4), L('03-TB', '501.10', 3), L('03-TB', '401.01', 20000), L('03-TB', '401.03', 1500), L('03-TB', '401.05', 3000), L('03-TB', '206.05', 16),
    L('04-DL', '301.02', 1200, 2), L('04-DL', '301.05', 800, 2), L('04-DL', '301.09', 400, 2), L('04-DL', '301.12', 2000, 2),
    L('04-DL', '601.02', 2), L('04-DL', '601.04', 6), L('04-DL', '601.06', 1), L('04-DL', '602.01', 1), L('04-DL', '602.03', 4), L('04-DL', '602.05', 6)
  ];
  const estB = [
    L('01-TO', '203.05', 2200, 1.5), L('01-TO', '203.07', 1800, 1.5), L('01-TO', '205.04', 90), L('01-TO', '205.08', 60),
    L('01-TO', '206.11', 18), L('01-TO', '206.25', 20),
    Object.assign(L('01-TO', null, 16), { tmpName: 'Khớp nối mềm EPDM D400', tmpUom: 'cái', tmpPrice: 5200000 }),
    L('02-BE', '101.02', 42000, 2), L('02-BE', '101.04', 38000, 2), L('02-BE', '101.06', 6000),
    L('03-TB', '501.03', 8), L('03-TB', '501.10', 4), L('03-TB', '501.08', 3), L('03-TB', '401.01', 15000), L('03-TB', '401.07', 12000),
    L('04-DL', '301.02', 900, 2), L('04-DL', '301.05', 600, 2), L('04-DL', '301.12', 1500, 2), L('04-DL', '601.02', 1), L('04-DL', '601.04', 8), L('04-DL', '602.01', 1), L('04-DL', '602.05', 4)
  ];

  A.seed = function () {
    let t = Date.now() - 90 * 864e5;
    const tick = (d) => { t += 60000; return t; };
    const mats = seedMaterials();
    const price = (c) => (mats.find((m) => m.code === c) || {}).price || 0;
    const mk = (arr) => arr.map((l, i) => ({ id: 'L' + (i + 1), goi: l.goi, code: l.code, kl: l.kl, hh: l.hh, price: l.code ? price(l.code) : l.tmpPrice, tmpName: l.tmpName, tmpUom: l.tmpUom }));

    const S = {
      v: 2,
      cfg: { vuot: 5, dnTGD: 500e6, poDuyet: 200e6, dungSai: 2, chuaMa: 5, hhThauPhu: 1.5, baseFail: false, giaXuat: 'Bình quân gia quyền tức thời', retry: [1, 5, 15, 60, 60, 60] },
      role: 'cht',
      seq: { DN: 147, DG: 16, PO: 35, PN: 56, PX: 89, DC: 10, KK: 5, TL: 2, ML: 14, BR: 2310, QT: 2, TT: 3, MA: 4, MS: 12 },
      materials: mats,
      projects: [
        { id: 'A', code: 'SC-A', name: 'Dự án A · Trạm xử lý nước cấp 30.000 m³/ngày', short: 'Dự án A', start: day(-120),
          goi: [{ id: '01-TO', hm: 'CN', name: 'Tuyến ống' }, { id: '02-BE', hm: 'XD', name: 'Bể lắng lọc' }, { id: '03-TB', hm: 'CN', name: 'Thiết bị công nghệ' }, { id: '04-DL', hm: 'ĐI', name: 'Điện động lực và Scada' }] },
        { id: 'B', code: 'SC-B', name: 'Dự án B · Nhà máy xử lý nước thải 12.000 m³/ngày', short: 'Dự án B', start: day(-80),
          goi: [{ id: '01-TO', hm: 'CN', name: 'Tuyến ống thu gom' }, { id: '02-BE', hm: 'XD', name: 'Bể sinh học' }, { id: '03-TB', hm: 'CN', name: 'Thiết bị công nghệ' }, { id: '04-DL', hm: 'ĐI', name: 'Điện động lực' }] }
      ],
      HM: { XD: 'Xây dựng', CN: 'Công nghệ', 'ĐI': 'Điện' },
      kho: [
        { id: 'KT', name: 'Kho tổng', type: 'Kho tổng', proj: null, keeper: 'Phạm Văn Lộc', open: true },
        { id: 'KCT-A1', name: 'Kho CT A1 · Nhà máy', type: 'Kho công trường', proj: 'A', keeper: 'Nguyễn Văn Hải', open: true },
        { id: 'KCT-A2', name: 'Kho CT A2 · Tuyến ống', type: 'Kho công trường', proj: 'A', keeper: 'Trần Quốc Việt', open: true },
        { id: 'KCT-B', name: 'Kho CT B', type: 'Kho công trường', proj: 'B', keeper: 'Lê Thành Đạt', open: true }
      ],
      ncc: [
        { id: 'N1', name: 'Công ty TNHH Ống nhựa Phương Nam', mst: '0310000101', groups: ['203', '205'], contact: 'Anh Thịnh', term: '30 ngày', debt: 1240000000, rank: 'A' },
        { id: 'N2', name: 'Công ty CP Van và Phụ kiện Đông Á', mst: '0310000102', groups: ['205', '206'], contact: 'Chị Loan', term: '45 ngày', debt: 0, rank: 'A' },
        { id: 'N3', name: 'Công ty TNHH Thép Tân Long', mst: '0310000103', groups: ['101'], contact: 'Anh Quân', term: '15 ngày', debt: 827540000, rank: 'B' },
        { id: 'N4', name: 'Công ty CP Cơ điện Hải Minh', mst: '0310000104', groups: ['301', '601', '602'], contact: 'Anh Kiên', term: '30 ngày', debt: 0, rank: 'A' },
        { id: 'N5', name: 'Công ty TNHH Bơm và Thiết bị Trường An', mst: '0310000105', groups: ['501'], contact: 'Chị Nhi', term: '30 ngày', debt: 0, rank: 'B' },
        { id: 'N6', name: 'Công ty TNHH Hoá chất Nước Sạch Việt', mst: '0310000106', groups: ['401'], contact: 'Anh Tuấn', term: '15 ngày', debt: 0, rank: 'B' },
        { id: 'N7', name: 'Công ty TNHH Ống nhựa Thuận Phong', mst: '0310000107', groups: ['203', '205'], contact: 'Anh Bảo', term: '30 ngày', debt: 0, rank: 'B' },
        { id: 'N8', name: 'Công ty TNHH Vật tư Kim Phát', mst: '0310000108', groups: ['101', '205'], contact: 'Anh Lực', term: '7 ngày', debt: 0, rank: 'C', black: true, note: 'Giao trễ 3 đơn liên tiếp, hàng không đạt QC' }
      ],
      estimates: [
        { proj: 'A', versions: [{ v: 1, status: 'Đã khoá', date: day(-75), kind: 'Ban đầu', note: 'Theo Bảng 10 dự toán trúng thầu', base: 'BR-2180', lines: mk(estA) }] },
        { proj: 'B', versions: [{ v: 1, status: 'Đã khoá', date: day(-60), kind: 'Ban đầu', note: 'Theo Bảng 10 dự toán trúng thầu', base: 'BR-2201', lines: mk(estB) }] }
      ],
      ps: [], // dòng phát sinh đã duyệt cộng vào dự toán hiệu lực
      requests: [], priceApprovals: [], pos: [], receipts: [], issues: [], transfers: [], counts: [], disposals: [],
      contracts: [
        { id: 'HĐK-2026-03', ncc: 'N2', from: day(-100), to: day(140), note: 'Van và phụ kiện cho các dự án 2026', prices: [{ code: '206.11', price: 17900000 }, { code: '206.17', price: 28200000 }, { code: '206.21', price: 33800000 }, { code: '206.25', price: 7000000 }, { code: '205.08', price: 2050000 }] },
        { id: 'HĐK-2026-05', ncc: 'N6', from: day(-60), to: day(20), note: 'Hoá chất xử lý nước', prices: [{ code: '401.01', price: 14100000 / 1000 }, { code: '401.03', price: 95000 }, { code: '401.05', price: 50500 }, { code: '401.07', price: 7600 }] }
      ],
      priceHistory: [
        { code: '203.09', ncc: 'N1', price: 2540000, date: day(-150), proj: 'Dự án cũ' },
        { code: '203.07', ncc: 'N1', price: 960000, date: day(-150), proj: 'Dự án cũ' },
        { code: '205.12', ncc: 'N2', price: 3750000, date: day(-130), proj: 'Dự án cũ' },
        { code: '206.17', ncc: 'N2', price: 28400000, date: day(-110), proj: 'Dự án cũ' },
        { code: '101.04', ncc: 'N3', price: 15900000 / 1000, date: day(-95), proj: 'Dự án cũ' },
        { code: '205.08', ncc: 'N2', price: 2080000, date: day(-120), proj: 'Dự án cũ' }
      ],
      invoices: [],
      machines: [
        { id: 'M-001', name: 'Máy đào bánh xích 0,8 m³', kind: 'Tài sản cố định', kh: '35%', serial: 'EX-08-2291', year: 2022, value: 2850000000, state: 'Tốt', loc: 'A', insp: day(200) },
        { id: 'M-002', name: 'Máy hàn ống HDPE đối đầu D630', kind: 'Công cụ dụng cụ', kh: '50%', serial: 'HW-630-118', year: 2023, value: 465000000, state: 'Tốt', loc: 'KT', insp: day(90) },
        { id: 'M-003', name: 'Máy bơm hút nước hố móng 7,5 kW', kind: 'Công cụ dụng cụ', kh: '100%', serial: 'SP-75-044', year: 2024, value: 38000000, state: 'Tốt', loc: 'B', insp: day(300) },
        { id: 'M-004', name: 'Cẩu bánh lốp 25 tấn', kind: 'Máy thuê ngoài', kh: 'Theo hợp đồng thuê', serial: 'CR-25-707', year: 2019, value: 0, state: 'Tốt', loc: 'A', insp: day(-3) },
        { id: 'M-005', name: 'Máy phát điện 125 kVA', kind: 'Tài sản cố định', kh: '35%', serial: 'GE-125-310', year: 2021, value: 620000000, state: 'Tốt', loc: 'KT', insp: day(150) },
        { id: 'M-006', name: 'Giàn giáo khung (bộ 100 khung)', kind: 'Giàn giáo', kh: '25%', serial: 'GG-100-12', year: 2023, value: 185000000, state: 'Tốt', loc: 'A', insp: day(60) }
      ],
      loans: [],
      settlements: [],
      payments: [],
      newCodes: [],
      base: [], sync: [], queue: [], audit: [], misaBatches: [], notes: []
    };

    // ===== đề nghị vật tư
    const dn = (id, proj, goi, status, date, by, lines, extra) => Object.assign({ id, proj, goi, status, date, by, need: day(5), urg: 'Thường', lines: lines.map(([code, qty, reason]) => ({ code, qty, reason: reason || '' })), rev: 0, hist: [{ at: date, who: by, act: 'Lập phiếu' }], t: tick() }, extra || {});
    S.requests.push(
      dn('ĐNVT-0139', 'A', '01-TO', 'Đã duyệt', day(-40), 'Bùi Văn Khoa', [['203.09', 900], ['205.12', 60], ['101.04', 30000], ['206.17', 10]], { base: 'BR-2240', type: 'Đề nghị vật tư', snap: day(-40) }),
      dn('ĐNVT-0140', 'B', '02-BE', 'Đã duyệt', day(-30), 'Lê Hoàng Nam', [['101.04', 15000]], { base: 'BR-2251', type: 'Đề nghị vật tư' }),
      dn('ĐNVT-0141', 'A', '01-TO', 'Đã duyệt', day(-25), 'Bùi Văn Khoa', [['203.09', 700], ['205.12', 35], ['101.04', 21400], ['206.17', 8]], { base: 'BR-2262', type: 'Đề nghị vật tư' }),
      dn('ĐNVT-0142', 'A', '04-DL', 'Đã duyệt', day(-20), 'Hồ Minh Trí', [['301.05', 300], ['301.12', 800], ['601.04', 2]], { base: 'BR-2270', type: 'Đề nghị vật tư' }),
      dn('ĐNVT-0143', 'B', '01-TO', 'Đã duyệt', day(-18), 'Lê Hoàng Nam', [['203.07', 600], ['206.11', 8], ['205.08', 30]], { base: 'BR-2274', type: 'Đề nghị vật tư' }),
      dn('ĐNVT-0144', 'A', '03-TB', 'Chờ duyệt', day(-2), 'Hồ Minh Trí', [['401.01', 5000], ['401.03', 300]], { base: 'BR-2301', type: 'Đề nghị vật tư', snap: day(-2) }),
      dn('ĐNVT-0145', 'A', '02-BE', 'Trả lại', day(-3), 'Bùi Văn Khoa', [['101.02', 12000], ['101.01', 6000]], { base: 'BR-2298', type: 'Đề nghị vật tư', rev: 1, retNote: 'Tách hai đợt giao theo lịch đổ bê tông đáy bể, đợt 2 sau ngày 10.' }),
      dn('ĐNVT-0146', 'A', '01-TO', 'Chờ gửi Base', day(-1), 'Bùi Văn Khoa', [['203.03', 200]], { type: 'Đề nghị vật tư', snap: day(-1) }),
      dn('ĐNVT-0147', 'A', '01-TO', 'Nháp', day(0), 'Bùi Văn Khoa', [
        ['203.09', 1200], ['206.17', 14],
        ['205.12', 60, 'Thi công phát sinh mối nối tại nút giao K7'],
        ['101.04', 8000, 'Gia cố gối đỡ đoạn qua kênh, có biên bản hiện trường'],
        ['501.03', 2, 'Thay thế bơm hỏng trạm bơm tăng áp, có biên bản hiện trường']
      ], { need: day(9), urg: 'Khẩn', note: 'Phục vụ hạ ống đoạn K5 – K7' })
    );

    // ===== duyệt giá
    S.priceApprovals.push(
      { id: 'DG-0012', proj: 'A', status: 'Đã duyệt', date: day(-36), by: 'Phan Ngọc Ánh', base: 'BR-2244', t: tick(),
        lines: [{ dn: 'ĐNVT-0139', proj: 'A', goi: '01-TO', code: '203.09', qty: 900 }, { dn: 'ĐNVT-0139', proj: 'A', goi: '01-TO', code: '205.12', qty: 60 }],
        quotes: { N1: { p: { '203.09': 2590000, '205.12': 3850000 }, vat: 8, ship: 0, lead: 7, term: '30 ngày' }, N7: { p: { '203.09': 2560000, '205.12': 4050000 }, vat: 8, ship: 0, lead: 21, term: '30 ngày' } },
        chosen: 'N1', reason: 'Thuận Phong cần 21 ngày mới giao, Phương Nam giao trong 7 ngày, kịp hạ ống đoạn K3 – K5.' },
      { id: 'DG-0013', proj: 'A', status: 'Đã duyệt', date: day(-23), by: 'Phan Ngọc Ánh', base: 'BR-2264', t: tick(),
        lines: [{ dn: 'ĐNVT-0139', proj: 'A', goi: '01-TO', code: '101.04', qty: 30000 }, { dn: 'ĐNVT-0141', proj: 'A', goi: '01-TO', code: '101.04', qty: 21400 }],
        quotes: { N3: { p: { '101.04': 16100 }, vat: 10, ship: 0, lead: 5, term: '15 ngày' }, N8: { p: { '101.04': 15600 }, vat: 10, ship: 0, lead: 10, term: '7 ngày' } },
        chosen: 'N3', reason: 'Kim Phát đang trong danh sách đen, không được chọn.' },
      { id: 'DG-0014', proj: 'A', status: 'Nháp', date: day(-1), by: 'Phan Ngọc Ánh', t: tick(),
        lines: [{ dn: 'ĐNVT-0141', proj: 'A', goi: '01-TO', code: '203.09', qty: 700 }, { dn: 'ĐNVT-0141', proj: 'A', goi: '01-TO', code: '205.12', qty: 35 }],
        quotes: { N1: { p: { '203.09': 2720000, '205.12': 3980000 }, vat: 8, ship: 0, lead: 7, term: '30 ngày' }, N7: { p: { '203.09': 2610000, '205.12': 4100000 }, vat: 8, ship: 12000000, lead: 14, term: '30 ngày' } },
        chosen: null, reason: '' },
      { id: 'DG-0015', proj: 'B', status: 'Đã duyệt', date: day(-16), by: 'Phan Ngọc Ánh', base: 'BR-2280', t: tick(),
        lines: [{ dn: 'ĐNVT-0143', proj: 'B', goi: '01-TO', code: '203.07', qty: 600 }, { dn: 'ĐNVT-0143', proj: 'B', goi: '01-TO', code: '205.08', qty: 30 }],
        quotes: { N1: { p: { '203.07': 950000, '205.08': 2050000 }, vat: 8, ship: 0, lead: 10, term: '30 ngày' }, N7: { p: { '203.07': 975000, '205.08': 2150000 }, vat: 8, ship: 0, lead: 12, term: '30 ngày' } },
        chosen: 'N1', reason: '' }
    );

    // ===== đơn hàng
    const pol = (dg, proj, goi, code, qty, p, dnId) => ({ code, qty, price: p, proj, goi, dn: dnId });
    S.pos.push(
      { id: 'PO-0031', ncc: 'N1', proj: 'A', kho: 'KCT-A2', src: 'DG-0012', status: 'Giao một phần', date: day(-34), due: day(-5), base: 'BR-2246', ver: 1, sent: day(-33), t: tick(),
        lines: [pol('DG-0012', 'A', '01-TO', '203.09', 900, 2590000, 'ĐNVT-0139'), pol('DG-0012', 'A', '01-TO', '205.12', 60, 3850000, 'ĐNVT-0139')] },
      { id: 'PO-0032', ncc: 'N3', proj: 'A', kho: 'KCT-A2', src: 'DG-0013', status: 'Hoàn thành', date: day(-22), due: day(-17), base: 'BR-2266', ver: 1, sent: day(-22), t: tick(),
        lines: [pol('DG-0013', 'A', '01-TO', '101.04', 51400, 16100, 'ĐNVT-0139')] },
      { id: 'PO-0033', ncc: 'N1', proj: 'B', kho: 'KCT-B', src: 'DG-0015', status: 'Chờ duyệt', date: day(-2), due: day(12), base: 'BR-2303', ver: 1, t: tick(),
        lines: [pol('DG-0015', 'B', '01-TO', '203.07', 600, 950000, 'ĐNVT-0143'), pol('DG-0015', 'B', '01-TO', '205.08', 30, 2050000, 'ĐNVT-0143')] },
      { id: 'PO-0034', ncc: 'N2', proj: 'B', kho: 'KCT-B', src: 'HĐK-2026-03', status: 'Đã gửi NCC', date: day(-3), due: day(6), ver: 1, sent: day(-3), t: tick(),
        lines: [pol('HĐK', 'B', '01-TO', '206.11', 8, 17900000, 'ĐNVT-0143')] }
    );

    // ===== kho: phiếu nhập, xuất, điều chuyển, kiểm kê
    const pn = (id, date, kho, po, lines, extra) => Object.assign({ id, date, kho, po, lines: lines.map(([code, qty, price, poi]) => ({ code, qty, price, poi })), status: 'Hoàn tất', bb: true, by: 'Thủ kho', t: tick() }, extra || {});
    S.receipts.push(
      pn('PN-0049', day(-60), 'KT', null, [['203.09', 150, 2480000], ['101.04', 5000, 16200], ['205.12', 10, 3700000], ['401.01', 2000, 14000], ['301.12', 500, 36000], ['206.17', 4, 28000000], ['203.03', 300, 140000]], { kind: 'Tồn đầu kỳ' }),
      pn('PN-0050', day(-60), 'KCT-A2', null, [['203.09', 20, 2500000], ['101.04', 50, 16200], ['206.17', 2, 28400000]], { kind: 'Tồn đầu kỳ' }),
      pn('PN-0052', day(-60), 'KCT-A1', null, [['401.01', 800, 14200], ['101.02', 3000, 16000]], { kind: 'Tồn đầu kỳ' }),
      pn('PN-0051', day(-25), 'KCT-A2', 'PO-0031', [['203.09', 600, 2590000, 0], ['205.12', 60, 3850000, 1]], { kind: 'Nhập theo đơn', giver: 'Xe giao hàng Phương Nam' }),
      pn('PN-0053', day(-18), 'KCT-A2', 'PO-0032', [['101.04', 51400, 16100, 0]], { kind: 'Nhập theo đơn', giver: 'Thép Tân Long' }),
      pn('PN-0055', day(-12), 'KCT-A2', 'PO-0031', [['203.09', 200, 2590000, 0]], { kind: 'Nhập theo đơn', giver: 'Xe giao hàng Phương Nam' })
    );
    const px = (id, date, kho, proj, goi, rt, recv, lines, extra) => Object.assign({ id, date, kho, proj, goi, rt, recv, lines: lines.map(([code, qty]) => ({ code, qty })), status: 'Hoàn tất', bb: true, by: 'Trần Quốc Việt', t: tick() }, extra || {});
    S.issues.push(
      px('PX-0081', day(-22), 'KCT-A2', 'A', '01-TO', 'Tổ đội', 'Tổ đội ống số 1', [['203.09', 520], ['205.12', 60]], { misa: 'MS-0010' }),
      px('PX-0084', day(-15), 'KCT-A2', 'A', '01-TO', 'Thầu phụ', 'Công ty TNHH Xây lắp Minh Tiến', [['101.04', 45000]], { misa: 'MS-0011' }),
      px('PX-0086', day(-8), 'KCT-A2', 'A', '01-TO', 'Tổ đội', 'Tổ đội ống số 2', [['203.09', 180]]),
      px('PX-0088', day(-3), 'KCT-A2', 'A', '01-TO', 'Thầu phụ', 'Công ty TNHH Xây lắp Minh Tiến', [['101.04', 5200]])
    );
    S.transfers.push(
      { id: 'DC-0007', kind: 'Điều chuyển', date: day(-6), from: 'KT', to: 'KCT-A2', lines: [{ code: '203.03', qty: 100 }], reason: 'Cấp ống nhánh cho tuyến ống đoạn K2', status: 'Hoàn tất', out: day(-6), in: day(-5), t: tick() },
      { id: 'DC-0009', kind: 'Điều chuyển', date: day(-1), from: 'KT', to: 'KCT-B', lines: [{ code: '101.04', qty: 2000 }], reason: 'Cấp thép cho bể sinh học trong lúc chờ đơn', status: 'Đang đi', out: day(-1), t: tick() }
    );
    S.counts.push({ id: 'KK-0004', date: day(-10), kho: 'KCT-A1', status: 'Hoàn tất', base: 'BR-2286', lines: [{ code: '401.01', book: 800, real: 785, reason: 'HH · Hao hụt do bao rách khi bốc xếp' }, { code: '101.02', book: 3000, real: 3000, reason: '' }], t: tick() });

    // ===== hoá đơn đã nhập từ MISA (tuần trước)
    S.invoices.push(
      { id: 'HĐ 0004127', ncc: 'N3', date: day(-16), po: 'PO-0032', lines: [{ code: '101.04', qty: 51400, price: 16100 }], vat: 10, paid: false, batch: 'Tuần trước' },
      { id: 'HĐ 0009311', ncc: 'N1', date: day(-23), po: 'PO-0031', lines: [{ code: '203.09', qty: 600, price: 2610000 }, { code: '205.12', qty: 60, price: 3850000 }], vat: 8, paid: false, batch: 'Tuần trước' },
      { id: 'HĐ 0009402', ncc: 'N1', date: day(-9), po: null, lines: [{ code: '203.05', qty: 40, price: 415000 }], vat: 8, paid: false, batch: 'Tuần trước' }
    );

    // ===== máy
    S.loans.push(
      { id: 'ML-0011', m: 'M-001', proj: 'A', from: day(-12), to: day(10), by: 'Bùi Văn Khoa', acc: 'Gầu 0,8 m³, búa phá', status: 'Đã duyệt', base: 'BR-2276', t: tick(), out: day(-11) },
      { id: 'ML-0013', m: 'M-002', proj: 'A', from: day(2), to: day(15), by: 'Bùi Văn Khoa', acc: 'Bộ gá kẹp OD560, dao vát', status: 'Chờ duyệt', base: 'BR-2305', t: tick() }
    );

    S.settlements.push({ id: 'QT-0001', proj: 'A', goi: '01-TO', tp: 'Công ty TNHH Xây lắp Minh Tiến', code: '101.04', used: 48900, hh: 1.5, status: 'Nháp', date: day(0), t: tick() });

    S.newCodes.push({ id: 'MA-0003', name: 'Khớp nối mềm EPDM D400', spec: 'PN10, mặt bích hai đầu', uom: 'cái', g: '205', price: 5200000, by: 'Lê Hoàng Nam', proj: 'B', status: 'Chờ duyệt', base: 'BR-2299', date: day(-4), t: tick() });

    // ===== phiếu trên Base Request / Workflow
    const st = (role, who, status, at, note) => ({ role, who, status, at, note: note || '' });
    const br = (id, app, kind, ref, title, date, steps, status, extra) => Object.assign({ id, app, kind, ref, title, date, steps, status, t: tick() }, extra || {});
    S.base.push(
      br('BR-2180', 'Request', 'dt', 'A:1', 'Duyệt dự toán vật tư · Dự án A v1', day(-76), [st('pda', 'Ngô Thị Hạnh', 'Đã lập', day(-76)), st('gdda', 'Đặng Hữu Phúc', 'Đã duyệt', day(-76)), st('tgd', 'Võ Thanh Sơn', 'Đã duyệt', day(-75))], 'Đã duyệt'),
      br('BR-2201', 'Request', 'dt', 'B:1', 'Duyệt dự toán vật tư · Dự án B v1', day(-61), [st('pda', 'Ngô Thị Hạnh', 'Đã lập', day(-61)), st('gdda', 'Giám đốc dự án B', 'Đã duyệt', day(-61)), st('tgd', 'Võ Thanh Sơn', 'Đã duyệt', day(-60))], 'Đã duyệt'),
      br('BR-2240', 'Request', 'dn', 'ĐNVT-0139', 'Đề nghị vật tư · ĐNVT-0139', day(-40), [st('cht', 'Bùi Văn Khoa', 'Đã lập', day(-40)), st('gdda', 'Đặng Hữu Phúc', 'Đã duyệt', day(-40)), st('pda', 'Ngô Thị Hạnh', 'Đã duyệt', day(-39)), st('tgd', 'Võ Thanh Sơn', 'Đã duyệt', day(-39))], 'Đã duyệt'),
      br('BR-2301', 'Request', 'dn', 'ĐNVT-0144', 'Đề nghị vật tư · ĐNVT-0144', day(-2), [st('kt', 'Hồ Minh Trí', 'Đã lập', day(-2)), st('gdda', '', 'Chờ duyệt', '')], 'Chờ duyệt'),
      br('BR-2298', 'Request', 'dn', 'ĐNVT-0145', 'Đề nghị vật tư · ĐNVT-0145', day(-3), [st('cht', 'Bùi Văn Khoa', 'Đã lập', day(-3)), st('gdda', 'Đặng Hữu Phúc', 'Trả lại', day(-2), 'Tách hai đợt giao theo lịch đổ bê tông đáy bể, đợt 2 sau ngày 10.')], 'Trả lại'),
      br('BR-2303', 'Request', 'po', 'PO-0033', 'Duyệt đơn hàng · PO-0033 · Ống nhựa Phương Nam', day(-2), [st('mua', 'Phan Ngọc Ánh', 'Đã lập', day(-2)), st('tgd', '', 'Chờ duyệt', '')], 'Chờ duyệt'),
      br('BR-2305', 'Request', 'mm', 'ML-0013', 'Mượn máy · M-002 Máy hàn ống HDPE D630', day(-1), [st('cht', 'Bùi Văn Khoa', 'Đã lập', day(-1)), st('qltb', '', 'Chờ duyệt', '')], 'Chờ duyệt'),
      br('BR-2299', 'Workflow', 'ma', 'MA-0003', 'Cấp mã vật tư mới · Khớp nối mềm EPDM D400', day(-4), [st('cht', 'Lê Hoàng Nam', 'Đề xuất', day(-4)), st('pvt', '', 'Chờ duyệt', '')], 'Chờ duyệt')
    );
    S.base.forEach((b) => { b.payload = null; });

    S.queue.push({ id: 'Q-1', ref: 'ĐNVT-0146', kind: 'dn', tries: 3, last: day(-1), err: 'HTTP 503 · Base Request không phản hồi', next: 'sau 15 phút' });
    S.sync.push(
      { at: day(-2) + ' 08:14', dir: 'App → Base Request', how: 'POST', ref: 'ĐNVT-0144', ok: true, msg: 'Tạo phiếu BR-2301' },
      { at: day(-2) + ' 10:02', dir: 'App → Base Request', how: 'POST', ref: 'PO-0033', ok: true, msg: 'Tạo phiếu BR-2303' },
      { at: day(-2) + ' 16:40', dir: 'Base Request → App', how: 'WEBHOOK', ref: 'ĐNVT-0145', ok: true, msg: 'Trả lại · app mở phiếu cho sửa' },
      { at: day(-1) + ' 07:55', dir: 'App → Base Request', how: 'POST', ref: 'ĐNVT-0146', ok: false, msg: 'HTTP 503 · thử lại lần 1' },
      { at: day(-1) + ' 08:01', dir: 'App → Base Request', how: 'POST', ref: 'ĐNVT-0146', ok: false, msg: 'HTTP 503 · thử lại lần 2' },
      { at: day(-1) + ' 08:16', dir: 'App → Base Request', how: 'POST', ref: 'ĐNVT-0146', ok: false, msg: 'HTTP 503 · thử lại lần 3' },
      { at: day(-7) + ' 17:30', dir: 'MISA → App', how: 'FILE', ref: 'Báo cáo tuần', ok: true, msg: 'Nhập 3 hoá đơn đầu vào, 1 chưa gắn đơn' }
    );
    S.misaBatches.push({ id: 'MS-0010', date: day(-21), rows: 2, value: 0, issues: ['PX-0081'] }, { id: 'MS-0011', date: day(-14), rows: 1, value: 0, issues: ['PX-0084'] });
    S.audit.push(
      { at: day(-75) + ' 15:20', who: 'Hệ thống', act: 'Khoá dự toán', obj: 'Dự án A v1', before: 'Chờ duyệt', after: 'Đã khoá' },
      { at: day(-10) + ' 16:05', who: 'Đoàn Thị Mai', act: 'Áp điều chỉnh kiểm kê', obj: 'KK-0004', before: '401.01 · 800 kg', after: '785 kg' },
      { at: day(-3) + ' 09:12', who: 'Mạc Gia Huy', act: 'Đổi ngưỡng', obj: 'Ngưỡng vượt dự toán', before: '—', after: '5%' }
    );
    S.t = t;
    return S;
  };
})(window.A);
