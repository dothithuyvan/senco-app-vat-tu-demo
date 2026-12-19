/* Lớp trình bày nâng cao: tổng quan điều hành, Base Request mô phỏng dạng hộp thư,
   hành trình phiếu, bảng sắp xếp và lọc, tìm nhanh, tooltip, hiệu ứng. */
(function (A) {
  const V = A.V; const ACT = A.ACT; const esc = A.esc;
  const UI = (A.UI = A.UI || {});

  // ===== tiện ích hiển thị
  const TONES = ['n', 'g', 'b', 'o', 'v', 't'];
  A.initials = (name) => String(name || '?').trim().split(/\s+/).slice(-2).map((w) => w[0]).join('').toUpperCase();
  A.avatar = (name, size) => { const h = [...String(name || '')].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length; return '<span class="av av-' + TONES[h] + (size ? ' ' + size : '') + '" aria-hidden="true">' + esc(A.initials(name)) + '</span>'; };
  const SVG = {
    money: 'M3 7h18v10H3z M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5 M6 10v4 M18 10v4',
    gauge: 'M4 15a8 8 0 1 1 16 0 M12 15l4-5 M8 19h8',
    clock: 'M12 7v5l3 2 M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18',
    box: 'M3 8l9-5 9 5v8l-9 5-9-5z M3 8l9 5 9-5 M12 13v8',
    alert: 'M12 3l10 18H2z M12 10v5 M12 18h.01',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14 M21 21l-5-5',
    inbox: 'M3 13l3-8h12l3 8v6H3z M3 13h5l1 2h6l1-2h5',
    check: 'M5 12l5 5 9-10',
    doc: 'M6 3h9l4 4v14H6z M14 3v5h5',
    cart: 'M3 5h3l2 10h10l2-7H7 M9 20h.01 M17 20h.01',
    truck: 'M3 7h11v9H3z M14 10h4l3 3v3h-7 M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4 M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
    out: 'M4 12h12 M12 6l6 6-6 6 M20 4v16',
    file: 'M6 3h9l4 4v14H6z M9 13l2 2 4-4',
    base: 'M4 5h16v14H4z M4 9h16 M8 13h5',
    spark: 'M12 3v4 M12 17v4 M3 12h4 M17 12h4 M6 6l2.5 2.5 M15.5 15.5 18 18 M6 18l2.5-2.5 M15.5 8.5 18 6'
  };
  A.ico = (k, cls) => '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (SVG[k] || '') + '"/></svg>';
  A.empty = (msg, icon) => '<div class="empty">' + A.ico(icon || 'inbox', 'big') + '<p>' + esc(msg) + '</p></div>';
  const ago = (d) => { const days = Math.round((new Date(A.today()) - new Date(String(d).slice(0, 10))) / 864e5); return days <= 0 ? 'hôm nay' : days === 1 ? 'hôm qua' : days + ' ngày trước'; };
  A.ago = ago;
  const prettyDate = () => { const d = new Date(); const w = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][d.getDay()]; return w + ', ' + A.d(A.today()); };

  // ===== số liệu điều hành
  A.overview = () => {
    const S = A.S; const projs = []; const groups = {}; const over = [];
    S.projects.filter((p) => A.inScope(p.id)).forEach((p) => {
      const o = { p, dt: 0, xuat: 0, cho: 0, giu: 0, n: 0 }; const seen = {};
      A.estLines(p.id).forEach((l) => {
        const k = l.goi + '|' + l.code; if (seen[k]) return; seen[k] = 1; o.n += 1;
        const led = A.ledger(p.id, l.goi, l.code); const pr = A.dtPrice(p.id, l.goi, l.code);
        const used = Math.min(led.xuat, led.duyet + led.giu); const cho = Math.max(0, led.duyet - used);
        o.dt += led.dt * pr; o.xuat += used * pr; o.cho += cho * pr; o.giu += led.giu * pr;
        const g = (A.mat(l.code) || {}).g || '?';
        const G = groups[g] || (groups[g] = { g, dt: 0, cam: 0 }); G.dt += led.dt * pr; G.cam += (led.duyet + led.giu) * pr;
        if (led.conlai < -0.0001) over.push({ p: p.id, g: l.goi, code: l.code, led });
      });
      projs.push(o);
    });
    return { projs, groups: Object.values(groups).filter((g) => g.dt > 0).sort((a, b) => b.cam / b.dt - a.cam / a.dt), over };
  };
  const shortages = () => {
    const st = A.stock(); const out = [];
    A.S.projects.filter((p) => A.inScope(p.id)).forEach((p) => {
      const khos = A.S.kho.filter((k) => k.proj === p.id).map((k) => k.id); const seen = {};
      A.estLines(p.id).forEach((l) => {
        const led = A.ledger(p.id, l.goi, l.code); if (!(led.duyet > 0)) return;
        const k = l.code; const onHand = khos.reduce((s, kk) => s + A.onHand(st, kk, l.code), 0);
        const pend = Math.max(0, led.dat - led.nhap);
        const need = Math.max(0, led.duyet - led.xuat);
        if (need > 0 && onHand + pend < need * 0.5 && !seen[k]) { seen[k] = 1; out.push({ p: p.id, g: l.goi, code: l.code, onHand, need, pend }); }
      });
    });
    return out;
  };

  const kpiTile = (icon, label, value, note, tone, count) => '<div class="kpx ' + (tone || '') + '"><div class="kpi-ico">' + A.ico(icon) + '</div><div><span>' + label + '</span><b' + (count != null ? ' data-count="' + count + '"' : '') + '>' + value + '</b>' + (note ? '<small>' + note + '</small>' : '') + '</div></div>';

  function projChart(ov) {
    if (!ov.projs.length) return A.empty('Vai trò này không gắn với dự án nào', 'box');
    const max = Math.max.apply(null, ov.projs.map((o) => Math.max(o.dt, o.xuat + o.cho + o.giu)));
    const seg = (cls, v, total, label) => (v > 0 ? '<i class="' + cls + '" style="width:' + (v / max * 100).toFixed(2) + '%" data-tip="' + esc(label + ': ' + (A.canPrice() ? A.moneyRaw(v) + ' đ · ' : '') + A.pct(v / total * 100) + ' dự toán') + '"></i>' : '');
    const rows = ov.projs.map((o) => {
      const cam = o.xuat + o.cho + o.giu; const pc = o.dt ? cam / o.dt * 100 : 0;
      return '<a class="pbar" href="#du-toan/' + o.p.id + '"><div class="pbar-h"><b>' + esc(o.p.short) + '</b><span class="mut">' + esc(o.p.name) + '</span><em class="' + (pc > 100 ? 'neg' : '') + '">' + A.pct(pc) + ' đã cam kết</em></div>' +
        '<div class="track"><div class="fill">' + seg('s1', o.xuat, o.dt, 'Đã xuất dùng') + seg('s2', o.cho, o.dt, 'Đã duyệt, chưa xuất') + seg('s3', o.giu, o.dt, 'Đang giữ chờ duyệt') + '</div><span class="cap" style="left:' + (o.dt / max * 100).toFixed(2) + '%" data-tip="Dự toán ' + (A.canPrice() ? A.moneyRaw(o.dt) + ' đ' : '') + '"></span></div>' +
        '<div class="pbar-f"><span>Dự toán <b>' + A.short(o.dt) + '</b></span><span>Đã xuất <b>' + A.short(o.xuat) + '</b></span><span>Còn được xin <b>' + A.short(Math.max(0, o.dt - cam)) + '</b></span></div></a>';
    }).join('');
    return '<div class="legend lg"><span><i class="sw1"></i>Đã xuất dùng</span><span><i class="sw2"></i>Đã duyệt, chưa xuất</span><span><i class="sw3"></i>Đang giữ chờ duyệt</span><span><i class="swc"></i>Mức dự toán</span></div>' + rows;
  }
  function groupChart(ov) {
    if (!ov.groups.length) return A.empty('Chưa có dự toán', 'box');
    return '<ul class="gbars">' + ov.groups.slice(0, 9).map((g) => {
      const pc = g.cam / g.dt * 100; const name = (A.GROUPS.find((x) => x.id === g.g) || { name: g.g }).name;
      const tone = pc > 100 ? 'r' : pc >= 85 ? 'y' : '';
      const tag = pc > 100 ? '<span class="fl fl-r">Vượt</span>' : pc >= 85 ? '<span class="fl fl-y">Sắp chạm</span>' : '';
      return '<li data-tip="' + esc(name + ': cam kết ' + A.pct(pc) + ' dự toán' + (A.canPrice() ? ' · ' + A.moneyRaw(g.cam) + ' / ' + A.moneyRaw(g.dt) + ' đ' : '')) + '"><span class="gl"><b>' + esc(g.g) + '</b> ' + esc(name) + '</span><span class="gt"><i class="' + tone + '" style="width:' + Math.min(100, pc).toFixed(1) + '%"></i></span><span class="gv">' + A.pct(pc) + tag + '</span></li>';
    }).join('') + '</ul>';
  }
  function pipeline() {
    const S = A.S; const inS = (x) => A.inScope(x.proj);
    const reqs = S.requests.filter(inS);
    const draft = reqs.filter((r) => ['Nháp', 'Trả lại'].includes(r.status)).length;
    const wait = reqs.filter((r) => ['Chờ duyệt', 'Chờ gửi Base'].includes(r.status)).length;
    const pool = A.pool().filter(inS).length;
    const pos = S.pos.filter((p) => inS(p) && ['Chờ duyệt', 'Đã duyệt', 'Đã gửi NCC', 'Giao một phần'].includes(p.status)).length;
    const rec = S.receipts.filter((r) => r.kind === 'Nhập theo đơn' && A.khoScope(r.kho)).length;
    const iss = S.issues.filter((r) => A.khoScope(r.kho)).length;
    const misa = S.issues.filter((r) => !r.misa).length + S.receipts.filter((r) => !r.misa && r.kind === 'Nhập theo đơn').length;
    const st = (href, icon, where, title, n, unit, tone) => '<a class="pl-st ' + (tone || '') + '" href="#' + href + '"><span class="pl-where">' + where + '</span><span class="pl-ico">' + A.ico(icon) + '</span><b>' + title + '</b><em data-count="' + n + '">' + n + '</em><small>' + unit + '</small></a>';
    const ln = (label) => '<span class="pl-ln"><i></i><small>' + label + '</small></span>';
    return '<div class="pl">' +
      st('de-nghi', 'doc', 'App vật tư', 'Lập đề nghị', draft, 'phiếu nháp', '') + ln('API') +
      st('base', 'base', 'Base Request', 'Duyệt', wait, 'đề nghị đang chờ duyệt', 'base') + ln('Webhook') +
      st('bao-gia', 'cart', 'App vật tư', 'Hỏi giá, đặt hàng', pool + pos, 'dòng và đơn đang chạy', '') + ln('') +
      st('kho/nhap', 'truck', 'App vật tư', 'Nhập kho', rec, 'phiếu nhập theo đơn', '') + ln('') +
      st('kho/xuat', 'out', 'App vật tư', 'Xuất dùng', iss, 'phiếu xuất', '') + ln('File Excel') +
      st('misa', 'file', 'MISA', 'Hạch toán', misa, 'phiếu chờ sang MISA', 'misa') + '</div>';
  }
  function pendingBase() {
    const S = A.S; const list = S.base.filter((b) => b.status === 'Chờ duyệt').slice(0, 6);
    if (!list.length) return A.empty('Không có phiếu nào đang chờ duyệt', 'check');
    return '<ul class="plist">' + list.map((b) => {
      const cur = b.steps.find((s) => s.status === 'Chờ duyệt') || b.steps[b.steps.length - 1]; const who = A.roleById(cur.role) || A.role(); const mine = cur.role === A.S.role;
      return '<li><a href="#base/' + b.id + '">' + A.avatar(who.person) + '<div><b>' + esc(b.title) + '</b><span>Chờ ' + esc(who.name) + ' · ' + esc(who.person) + ' · lập ' + ago(b.date) + '</span></div>' + (mine ? '<span class="bd bd-amber">Tới lượt bạn</span>' : '<span class="bd bd-gray">' + b.id + '</span>') + '</a></li>';
    }).join('') + '</ul>';
  }
  function alertItems(ov) {
    const S = A.S; const out = [];
    S.pos.filter((p) => A.inScope(p.proj) && ['Đã gửi NCC', 'Giao một phần'].includes(p.status) && p.due < A.today()).forEach((p) => out.push(['r', 'truck', 'Đơn ' + p.id + ' giao trễ', A.ncc(p.ncc).name + ' · hẹn ' + A.d(p.due), 'don-hang/' + p.id]));
    ov.over.slice(0, 3).forEach((x) => out.push(['r', 'alert', x.code + ' vượt dự toán gói ' + x.g, A.matName(x.code) + ' · vượt ' + A.n(-x.led.conlai) + ' ' + A.uom(x.code), 'du-toan/' + x.p + '/so/' + x.g]));
    (A.can('dt') ? shortages() : []).slice(0, 4).forEach((x) => out.push(['y', 'box', 'Sắp thiếu ' + x.code + ' ở ' + A.proj(x.p).short, A.matName(x.code) + ' · tồn ' + A.n(x.onHand) + ', đang về ' + A.n(x.pend) + ', còn phải cấp ' + A.n(x.need), 'kho']));
    S.loans.filter((x) => A.inScope(x.proj) && x.status === 'Đã duyệt' && x.to < A.today()).forEach((x) => out.push(['y', 'clock', 'Máy quá hạn trả · ' + ((S.machines.find((m) => m.id === x.m) || {}).name || x.m), 'Hạn ' + A.d(x.to), 'may-moc/muon']));
    if (S.queue.length) out.push(['r', 'base', S.queue.length + ' phiếu chưa gửi được sang Base', 'Đang tự thử lại', 'dong-bo']);
    return out;
  }
  function alerts(out) {
    if (!out.length) return A.empty('Không có cảnh báo nào', 'check');
    return '<ul class="alist">' + out.slice(0, 7).map(([t, ic, h, s, href]) => '<li class="' + t + '"><a href="#' + href + '">' + A.ico(ic) + '<div><b>' + esc(h) + '</b><span>' + esc(s) + '</span></div></a></li>').join('') + '</ul>';
  }
  function activity() {
    const list = A.S.audit.slice(0, 7);
    if (!list.length) return A.empty('Chưa có hoạt động nào', 'clock');
    return '<ul class="feed">' + list.map((x) => { const name = String(x.who).split(' · ')[0]; return '<li>' + A.avatar(name, 'sm') + '<div><b>' + esc(name) + '</b> ' + esc(x.act.toLowerCase()) + ' <b>' + esc(x.obj) + '</b>' + (x.after ? ' <span class="mut">→ ' + esc(x.after) + '</span>' : '') + '<small>' + esc(x.at) + '</small></div></li>'; }).join('') + '</ul>';
  }

  const oldHome = V['tong-quan'];
  V['tong-quan'] = (arg) => {
    const r = A.role(); const S = A.S;
    const base = oldHome(arg);
    const todo = (base.match(/<section class="card"><div class="chead"><h2>Cần bạn làm[\s\S]*?<\/section>/) || [''])[0];
    const canDt = A.can('dt');
    const ov = canDt ? A.overview() : { projs: [], groups: [], over: [] };
    const tot = ov.projs.reduce((a, o) => ({ dt: a.dt + o.dt, cam: a.cam + o.xuat + o.cho + o.giu }), { dt: 0, cam: 0 });
    const pend = S.base.filter((b) => b.status === 'Chờ duyệt').length; const mine = A.pendingFor(r.id).length;
    const st = A.stock(); let sv = 0, sc = 0; Object.values(st.bal).forEach((b) => { if (A.khoScope(b.k) && b.q > 0) { sv += b.v; sc += 1; } });
    const al = alertItems(ov); const warn = al.length;
    const pc = tot.dt ? tot.cam / tot.dt * 100 : 0;
    const kp = '<div class="kpx-row">' +
      (canDt ? (A.canPrice() ? kpiTile('money', 'Dự toán vật tư', A.short(tot.dt), ov.projs.length + ' dự án trong phạm vi', '') : kpiTile('money', 'Mã vật tư trong dự toán', String(ov.projs.reduce((a, o) => a + o.n, 0)), ov.projs.length + ' dự án trong phạm vi', '', ov.projs.reduce((a, o) => a + o.n, 0))) : '') +
      (canDt ? kpiTile('gauge', 'Đã cam kết so với dự toán', A.pct(pc), 'gồm đã duyệt và đang giữ', pc > 90 ? 'warn' : 'ok') : '') +
      kpiTile('clock', 'Phiếu chờ duyệt trên Base', String(pend), mine ? mine + ' phiếu tới lượt bạn' : 'không phiếu nào tới lượt bạn', mine ? 'warn' : '', pend) +
      kpiTile('box', A.canPrice() ? 'Giá trị tồn kho' : 'Mã đang có tồn', A.canPrice() ? A.short(sv) : String(sc), A.canPrice() ? sc + ' mã đang có tồn' : 'trong các kho bạn xem', '', A.canPrice() ? null : sc) +
      kpiTile('alert', 'Cảnh báo', String(warn), warn ? 'cần xem ở mục Cảnh báo bên dưới' : 'không có gì cần lo', warn ? 'bad' : 'ok', warn) + '</div>';
    const hero = '<div class="hero"><div><span class="hero-d">' + prettyDate() + '</span><h1>Xin chào, ' + esc(r.person) + '</h1><p>' + esc(r.name) + ' · ' + esc(r.scope) + (r.price ? '' : ' · vai trò này không xem giá') + '</p></div><div class="hero-a"><button class="btn hero-b" data-act="qs-open">' + A.ico('search') + 'Tìm nhanh <kbd>Ctrl K</kbd></button><button class="btn hero-w" data-act="open-drawer">' + A.ico('spark') + 'Kịch bản demo</button></div></div>';
    const flow = '<section class="card"><div class="chead"><div><h2>Hành trình một phiếu vật tư</h2><span class="mut">App vật tư lo sổ sách, Base lo duyệt, MISA lo hạch toán. Bấm một chặng để mở.</span></div></div><div class="pad">' + pipeline() + '</div></section>';
    const charts = canDt ? '<div class="dgrid"><section class="card"><div class="chead"><div><h2>Dự toán và mức dùng theo dự án</h2><span class="mut">Tính theo đơn giá dự toán</span></div><a class="link" href="#du-toan">Xem sổ luỹ kế</a></div><div class="pad">' + projChart(ov) + '</div></section>' +
      '<section class="card"><div class="chead"><div><h2>Mức cam kết theo nhóm vật tư</h2><span class="mut">Đã duyệt và đang giữ so với dự toán</span></div></div><div class="pad">' + groupChart(ov) + '</div></section></div>' : '';
    const row2 = '<div class="dgrid"><section class="card"><div class="chead"><h2>Phiếu đang chờ duyệt</h2><a class="link" href="#base">Mở Base Request</a></div>' + pendingBase() + '</section><section class="card"><div class="chead"><h2>Cảnh báo</h2></div>' + alerts(al) + '</section></div>';
    const row3 = '<div class="dgrid">' + todo + '<section class="card"><div class="chead"><h2>Hoạt động gần đây</h2><a class="link" href="#nhat-ky">Nhật ký</a></div>' + activity() + '</section></div>';
    return '<div class="page">' + hero + kp + flow + charts + row2 + row3 + '</div>';
  };

  // ===== hành trình của một đề nghị
  A.journey = (r) => {
    const S = A.S;
    const poLines = []; S.pos.filter((p) => !['Huỷ', 'Từ chối'].includes(p.status)).forEach((p) => p.lines.forEach((l, i) => { if (l.dn === r.id) poLines.push({ p, l, i }); }));
    const pas = S.priceApprovals.filter((p) => p.lines.some((l) => l.dn === r.id) && !['Huỷ', 'Từ chối'].includes(p.status));
    const codes = r.lines.map((l) => l.code);
    const recv = poLines.filter((x) => A.received(x.p.id, x.i) > 0);
    const full = poLines.length && poLines.every((x) => A.received(x.p.id, x.i) >= x.l.qty * 0.98);
    const iss = S.issues.filter((x) => x.proj === r.proj && x.goi === r.goi && x.date >= r.date && x.lines.some((l) => codes.includes(l.code)));
    const st = [];
    const s = (state, title, sub) => st.push({ state, title, sub });
    const draft = ['Nháp', 'Trả lại'].includes(r.status);
    s(draft ? 'now' : 'done', 'Lập trên app', draft ? (r.status === 'Trả lại' ? 'Bị trả lại, đang sửa' : 'Đang soạn') : A.d(r.date) + ' · ' + r.by);
    if (r.status === 'Từ chối') s('bad', 'Duyệt trên Base', 'Bị từ chối' + (r.base ? ' · ' + r.base : ''));
    else if (r.status === 'Đã duyệt') { const b = S.base.find((x) => x.id === r.base); const last = b ? b.steps[b.steps.length - 1] : null; s('done', 'Duyệt trên Base', (r.base || '') + (last && last.at ? ' · ' + A.d(last.at) : '')); }
    else if (['Chờ duyệt', 'Chờ gửi Base'].includes(r.status)) { const b = S.base.find((x) => x.id === r.base); const cur = b && b.steps.find((x) => x.status === 'Chờ duyệt'); s('now', 'Duyệt trên Base', r.status === 'Chờ gửi Base' ? 'Chờ gửi lại sang Base' : 'Chờ ' + (cur ? A.roleById(cur.role).name : '')); }
    else s('todo', 'Duyệt trên Base', 'Base Request');
    const ok = r.status === 'Đã duyệt';
    if (!ok) s('todo', 'Hỏi giá, đặt hàng', '');
    else if (poLines.length) s(poLines.length >= r.lines.filter((l) => l.code && A.inEst(r.proj, r.goi, l.code)).length ? 'done' : 'now', 'Hỏi giá, đặt hàng', [...new Set(poLines.map((x) => x.p.id))].join(', '));
    else if (pas.length) s('now', 'Hỏi giá, đặt hàng', pas.map((p) => p.id + ' · ' + p.status).join(', '));
    else s('now', 'Hỏi giá, đặt hàng', 'Chờ phòng mua gom vào phiếu giá');
    s(full ? 'done' : recv.length ? 'now' : 'todo', 'Nhập kho', full ? 'Đã nhận đủ' : recv.length ? 'Đã nhận một phần' : '');
    s(iss.length ? 'done' : 'todo', 'Xuất dùng', iss.length ? iss.map((x) => x.id).slice(0, 2).join(', ') : '');
    const misa = iss.length && iss.every((x) => x.misa);
    s(misa ? 'done' : iss.length ? 'now' : 'todo', 'Sang MISA', misa ? 'Đã xuất file' : iss.length ? 'Chờ kế toán xuất file' : '');
    const curI = st.findIndex((x) => x.state === 'now' || x.state === 'bad');
    return '<div class="jr" role="list" aria-label="Hành trình phiếu">' + st.map((x, i) => '<div role="listitem" class="jr-s ' + x.state + (i === curI ? ' cur' : '') + '"><span class="jr-d">' + (x.state === 'done' ? A.ico('check') : x.state === 'bad' ? '✕' : i + 1) + '</span><b>' + x.title + '</b><small>' + esc(x.sub || ' ') + '</small></div>').join('') + '</div>';
  };

  // ===== Base Request mô phỏng dạng hộp thư
  const FILTERS = [['cho-toi', 'Chờ tôi duyệt'], ['dang-cho', 'Đang chờ duyệt'], ['da-duyet', 'Đã duyệt'], ['tra-lai', 'Trả lại, từ chối'], ['tat-ca', 'Tất cả']];
  const fList = (f) => {
    const S = A.S;
    if (f === 'cho-toi') return A.pendingFor(A.S.role);
    if (f === 'dang-cho') return S.base.filter((b) => b.status === 'Chờ duyệt');
    if (f === 'da-duyet') return S.base.filter((b) => b.status === 'Đã duyệt');
    if (f === 'tra-lai') return S.base.filter((b) => ['Trả lại', 'Từ chối'].includes(b.status));
    return S.base;
  };
  const creator = (b) => { const s = b.steps[0]; return s.who || A.roleById(s.role).person; };
  V['base'] = (arg) => {
    const S = A.S; let f = UI.bf || 'cho-toi'; let sel = null;
    if (arg && arg.startsWith('BR-')) sel = arg; else if (arg) { f = arg; UI.bf = f; }
    if (FILTERS.every((x) => x[0] !== f)) f = 'tat-ca';
    let list = fList(f).slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.t || 0) - (a.t || 0)));
    if (sel && !list.some((b) => b.id === sel)) { f = 'tat-ca'; UI.bf = f; list = fList(f).slice().sort((a, b) => (a.date < b.date ? 1 : -1)); }
    const cur = sel ? S.base.find((b) => b.id === sel) : list[0];
    const me = A.role();
    const nav = FILTERS.map(([id, l]) => { const n = fList(id).length; return '<a href="#base/' + id + '" class="' + (id === f ? 'on' : '') + '">' + l + '<em class="' + (id === 'cho-toi' && n ? 'hot' : '') + '">' + n + '</em></a>'; }).join('');
    const items = list.length ? list.map((b) => { const c = creator(b); const s = b.steps.find((x) => x.status === 'Chờ duyệt'); return '<a class="bi' + (cur && cur.id === b.id ? ' on' : '') + '" href="#base/' + b.id + '">' + A.avatar(c) + '<div class="bi-m"><div class="bi-t"><b>' + esc(c) + '</b><time>' + ago(b.date) + '</time></div><p>' + esc(b.title) + '</p><div class="bi-f"><span class="bapp ' + b.app.toLowerCase() + '">' + b.app + '</span>' + A.badge(b.status) + (s ? '<span class="mut sm">· ' + esc(A.roleById(s.role).name) + '</span>' : '') + '</div></div></a>'; }).join('') : A.empty('Không có phiếu nào trong mục này', 'inbox');
    const detail = cur ? baseDetail(cur) : '<div class="bd-empty">' + A.empty('Chọn một phiếu để xem', 'inbox') + '</div>';
    return '<div class="page wide"><div class="phead"><div><h1>Base Request và Workflow <span class="sim">mô phỏng</span></h1><p class="sub">Màn này đóng vai Base: app vật tư gửi phiếu sang bằng API, người duyệt bấm ở đây, kết quả bắn webhook về app. Luồng và con số theo BA, chỉ phần gọi API là giả lập.</p></div></div>' +
      '<div class="bwin"><div class="bwin-top"><span class="bdot"></span><span class="bdot"></span><span class="bdot"></span><span class="burl">senco.base.vn/request</span><span class="bme">' + A.avatar(me.person, 'sm') + esc(me.person) + '</span></div>' +
      '<div class="bapp-bar"><span class="blogo2">B</span><b>Request</b><span class="mut">Vật tư công trường</span></div>' +
      '<div class="bx' + (sel ? ' has-sel' : '') + '"><nav class="bx-nav" aria-label="Lọc phiếu">' + nav + '</nav><div class="bx-list">' + items + '</div><div class="bx-det">' + detail + '</div></div></div></div>';
  };
  function baseDetail(b) {
    const S = A.S; const obj = A.findObj(b.kind, b.ref); const me = A.role();
    const cur = b.steps.find((s) => s.status === 'Chờ duyệt'); const c = creator(b);
    const tone = { 'Đã duyệt': 'done', 'Đã lập': 'done', 'Đề xuất': 'done', 'Chờ duyệt': 'now', 'Trả lại': 'ret', 'Từ chối': 'rej' };
    const flow = '<ol class="bflow">' + b.steps.map((s) => { const p = s.who || A.roleById(s.role).person; return '<li class="' + (tone[s.status] || '') + '">' + A.avatar(p, 'sm') + '<div><b>' + esc(p) + '</b><span>' + esc(A.roleById(s.role).name) + '</span>' + A.badge(s.status) + '</div></li>'; }).join('') + '</ol>';
    let act = '';
    if (cur) {
      if (cur.role === me.id) act = '<div class="bact2"><textarea id="brNote" rows="2" placeholder="Ý kiến của bạn (bắt buộc khi trả lại hoặc từ chối)"></textarea><div class="row"><button class="btn green" data-act="br" data-a="approve" data-id="' + b.id + '">' + A.ico('check') + 'Duyệt</button><button class="btn ghost" data-act="br" data-a="return" data-id="' + b.id + '">Trả lại</button><button class="btn danger" data-act="br" data-a="reject" data-id="' + b.id + '">Từ chối</button></div></div>';
      else act = '<div class="hint">Bước này đang chờ ' + esc(A.roleById(cur.role).name) + ' · ' + esc(A.roleById(cur.role).person) + '. <button class="link" data-act="as-role" data-role="' + cur.role + '">Chuyển sang vai trò này để duyệt</button></div>';
    }
    // dòng hoạt động: tạo qua API, các bước, webhook
    const ev = [];
    ev.push(['api', 'App vật tư', 'tạo phiếu qua API', b.date]);
    b.steps.slice(1).forEach((s) => { if (s.at && s.status !== 'Chờ duyệt' && s.status !== 'Chưa tới') ev.push(['p', s.who || A.roleById(s.role).person, ({ 'Đã duyệt': 'đã duyệt', 'Trả lại': 'trả lại phiếu', 'Từ chối': 'từ chối phiếu' }[s.status] || s.status.toLowerCase()), s.at, s.note]); });
    S.sync.filter((x) => x.ref === b.ref && x.how === 'WEBHOOK').slice(0, 4).reverse().forEach((x) => ev.push(['hook', 'Base', 'gửi webhook về app: ' + x.msg, x.at]));
    const feed = '<ul class="bfeed">' + ev.map(([k, who, what, at, note]) => '<li class="' + k + '">' + (k === 'p' ? A.avatar(who, 'sm') : '<span class="av sys">' + (k === 'api' ? 'API' : 'WH') + '</span>') + '<div><b>' + esc(who) + '</b> ' + esc(what) + '<small>' + esc(String(at).length <= 10 ? A.d(at) : at) + '</small>' + (note ? '<p class="bnote">' + esc(note) + '</p>' : '') + '</div></li>').join('') + '</ul>';
    const back = obj ? '<a class="btn ghost sm" href="#' + A.appLink(b.kind, b.ref) + '">Mở phiếu gốc trong app vật tư</a>' : '';
    return '<a class="bx-back" href="#base/' + (UI.bf || 'cho-toi') + '">← Danh sách</a><div class="bd-h">' + A.avatar(c, 'lg') + '<div><h2>' + esc(b.title) + '</h2><p class="mut">' + esc(c) + ' · ' + b.id + ' · ' + A.d(b.date) + ' · tạo tự động từ app vật tư</p></div>' + A.badge(b.status) + '</div>' +
      A.baseFields(b, obj) + '<h3 class="bh3">Luồng duyệt</h3>' + flow + act + '<h3 class="bh3">Hoạt động</h3>' + feed +
      '<div class="row">' + back + '</div><details class="json"><summary>Dành cho IT: dữ liệu app gửi sang Base</summary><pre>' + esc(JSON.stringify(b.payload || { ref: b.ref, note: 'Phiếu mẫu có sẵn, không lưu payload' }, null, 2)) + '</pre></details>' + (b.hook ? '<details class="json"><summary>Dành cho IT: webhook Base bắn về app</summary><pre>' + esc(JSON.stringify(b.hook, null, 2)) + '</pre></details>' : '');
  }

  // ===== tìm nhanh
  const qsItems = () => {
    const S = A.S; const out = [];
    S.requests.filter((x) => A.inScope(x.proj)).forEach((x) => out.push(['Đề nghị', x.id, A.goiLabel(x.proj, x.goi) + ' · ' + x.status, 'de-nghi/' + x.id]));
    if (A.navOK('po')) S.pos.forEach((x) => out.push(['Đơn hàng', x.id, A.ncc(x.ncc).name + ' · ' + x.status, 'don-hang/' + x.id]));
    if (A.navOK('po')) S.priceApprovals.forEach((x) => out.push(['Duyệt giá', x.id, A.proj(x.proj).short + ' · ' + x.status, 'bao-gia/' + x.id]));
    S.base.forEach((x) => out.push(['Base', x.id, x.title + ' · ' + x.status, 'base/' + x.id]));
    S.materials.forEach((m) => out.push(['Vật tư', m.code, m.name, 'danh-muc']));
    A.NAV.forEach((s) => s.items.filter((it) => A.navOK(it[3])).forEach((it) => out.push(['Màn hình', it[1], s.sec, it[0]])));
    return out;
  };
  const qsRender = (q) => {
    const all = qsItems(); const t = q.trim().toLowerCase();
    const hit = (t ? all.filter((x) => (x[1] + ' ' + x[2] + ' ' + x[0]).toLowerCase().includes(t)) : all.filter((x) => x[0] === 'Màn hình' || x[0] === 'Base')).slice(0, 12);
    UI.qsHits = hit; UI.qsI = 0;
    const box = document.getElementById('qsRes'); if (!box) return;
    box.innerHTML = hit.length ? hit.map((x, i) => '<a href="#' + esc(x[3]) + '" class="qs-i' + (i === 0 ? ' on' : '') + '" data-i="' + i + '"><span class="qs-k">' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b><span class="mut">' + esc(x[2]) + '</span></a>').join('') : '<p class="mut pad">Không thấy kết quả nào</p>';
  };
  ACT['qs-open'] = () => {
    A.modal('Tìm nhanh', '<div class="qs"><div class="qs-in">' + A.ico('search') + '<input id="qsIn" type="search" placeholder="Gõ số phiếu, mã vật tư, nhà cung cấp hoặc tên màn hình" autocomplete="off"></div><div id="qsRes" class="qs-res"></div></div>', '', false);
    qsRender('');
  };
  document.addEventListener('input', (e) => { if (e.target.id === 'qsIn') qsRender(e.target.value); });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); ACT['qs-open'](); return; }
    if (e.target.id === 'qsIn' && UI.qsHits) {
      const n = UI.qsHits.length; if (!n) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); UI.qsI = (UI.qsI + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; document.querySelectorAll('.qs-i').forEach((a, i) => a.classList.toggle('on', i === UI.qsI)); }
      if (e.key === 'Enter') { e.preventDefault(); const x = UI.qsHits[UI.qsI]; A.close(); A.go(x[3]); }
    }
  });
  document.addEventListener('click', (e) => { const a = e.target.closest('.qs-i'); if (a) { A.close(); } });

  // ===== bảng: sắp xếp và lọc nhanh
  const numOf = (s) => {
    const t = s.replace(/\s|đ|%|tr|tỷ/g, '');
    const dm = t.match(/^(\d{2})\/(\d{2})\/(\d{4})/); if (dm) return +(dm[3] + dm[2] + dm[1]);
    if (/^-?[\d.]+(,\d+)?$/.test(t)) return parseFloat(t.replace(/\./g, '').replace(',', '.'));
    return null;
  };
  const enhance = () => {
    const main = document.getElementById('main'); if (!main) return;
    main.querySelectorAll('table.t').forEach((t) => {
      if (t.dataset.ux) return; t.dataset.ux = '1';
      const body = t.tBodies[0]; if (!body) return;
      const rows = Array.from(body.rows);
      const plain = rows.length >= 4 && !body.querySelector('tr.grp,tr.meta,tr.tot,input,select,textarea') && !t.classList.contains('cmp');
      if (plain) {
        t.classList.add('sortable');
        Array.from(t.tHead.rows[0].cells).forEach((th, ci) => {
          if (!th.textContent.trim()) return;
          th.tabIndex = 0; th.setAttribute('role', 'button'); th.dataset.ci = ci; th.title = 'Bấm để sắp xếp';
        });
      }
      const card = t.closest('.card');
      if (plain && rows.length >= 6 && card && !card.querySelector('.toolbar,.search,.tfind') && !t.closest('#modal')) {
        const box = document.createElement('div'); box.className = 'tfind';
        box.innerHTML = A.ico('search') + '<input type="search" placeholder="Lọc nhanh trong bảng" aria-label="Lọc nhanh trong bảng"><span class="mut sm">' + rows.length + ' dòng</span>';
        const sc = t.closest('.scroll'); sc.parentNode.insertBefore(box, sc);
        const inp = box.querySelector('input'); const cnt = box.querySelector('span');
        inp.addEventListener('input', () => { const q = inp.value.trim().toLowerCase(); let n = 0; rows.forEach((tr) => { const ok = !q || tr.textContent.toLowerCase().includes(q); tr.hidden = !ok; if (ok) n++; }); cnt.textContent = n + ' / ' + rows.length + ' dòng'; });
      }
    });
    main.querySelectorAll('[data-count]').forEach((el) => {
      const to = +el.dataset.count; if (!(to > 0) || !window.requestAnimationFrame || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      const fin = el.textContent; const t0 = performance.now(); const dur = 650;
      const step = (now) => { const k = Math.min(1, (now - t0) / dur); el.textContent = k < 1 ? String(Math.round(to * (1 - Math.pow(1 - k, 3)))) : fin; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  };
  const sortBy = (th) => {
    const t = th.closest('table'); const ci = +th.dataset.ci; const body = t.tBodies[0];
    const dir = th.getAttribute('aria-sort') === 'ascending' ? -1 : 1;
    t.querySelectorAll('th[aria-sort]').forEach((x) => x.removeAttribute('aria-sort'));
    th.setAttribute('aria-sort', dir === 1 ? 'ascending' : 'descending');
    const rows = Array.from(body.rows);
    rows.sort((a, b) => {
      const x = (a.cells[ci] || {}).textContent || ''; const y = (b.cells[ci] || {}).textContent || '';
      const nx = numOf(x.trim()); const ny = numOf(y.trim());
      if (nx != null && ny != null) return (nx - ny) * dir;
      return x.localeCompare(y, 'vi', { numeric: true }) * dir;
    });
    rows.forEach((r) => body.appendChild(r));
  };
  document.addEventListener('click', (e) => { const th = e.target.closest('table.sortable th[data-ci]'); if (th) sortBy(th); });
  document.addEventListener('keydown', (e) => { const th = e.target.closest && e.target.closest('table.sortable th[data-ci]'); if (th && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sortBy(th); } });

  // ===== tooltip
  let tip = null;
  const showTip = (el) => {
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    tip.textContent = el.dataset.tip; tip.hidden = false;
    const r = el.getBoundingClientRect(); const w = tip.offsetWidth;
    let x = r.left + r.width / 2 - w / 2; x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
    tip.style.left = x + 'px'; tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + 'px';
  };
  document.addEventListener('mouseover', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) showTip(el); else if (tip) tip.hidden = true; });
  document.addEventListener('focusin', (e) => { const el = e.target.closest && e.target.closest('[data-tip]'); if (el) showTip(el); });
  document.addEventListener('scroll', () => { if (tip) tip.hidden = true; }, true);

  // ===== gắn vào vòng vẽ
  const baseRender = A.render;
  A.render = () => {
    const main = document.getElementById('main');
    baseRender();
    if (tip) tip.hidden = true;
    const v = A.route().view + '/' + A.route().arg;
    if (main && UI.lastView !== v) { main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter'); UI.lastView = v; }
    const crumb = document.getElementById('crumb');
    if (crumb) { let it = null, sec = ''; A.NAV.forEach((s) => s.items.forEach((x) => { if (x[0] === A.route().view) { it = x; sec = s.sec; } })); crumb.innerHTML = it ? '<span>' + esc(sec) + '</span><b>' + esc(it[1]) + '</b>' : ''; }
    enhance();
  };
})(window.A);
