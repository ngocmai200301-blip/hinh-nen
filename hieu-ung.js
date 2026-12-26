/* Hiệu ứng động vẽ trên canvas: tuyết, mưa, lá, cánh hoa, đom đóm, sao băng, cực quang... và các tương tác chuột. */
(function () {
  var cv, ctx, W = 0, H = 0, DPR = 1;
  var hat = [], suKien = [], vetSang = [], chomSao = [], gonSong = [];
  var lop = [];            // các hiệu ứng đang chạy liên tục
  var lopTam = {};         // hiệu ứng thêm tạm thời: id -> hết hạn (ms)
  var matDo = 1, dungLai = false, tocDo = 1, tuaDen = 0;
  var gio = 0, thoiGian = 0, chuot = { x: -999, y: -999, vx: 0, vy: 0, t: 0 };
  var namCham = null, fpsMax = 60, lanVeTruoc = 0, tietKiem = false;
  var hen = { saobang: 0, chim: 0, phaohoa: 0, set: 0 }, chop = 0;

  var R = Math.random, PI2 = Math.PI * 2;
  function rnd(a, b) { return a + R() * (b - a); }
  function chon(arr) { return arr[(R() * arr.length) | 0]; }

  // ---------- ảnh mẫu dựng sẵn (cho nhanh) ----------
  var mau = {};
  function taoMau(ten, w, h, ve) { var c = document.createElement('canvas'); c.width = w; c.height = h; ve(c.getContext('2d'), w, h); mau[ten] = c; return c; }
  function quangSang(ten, mauSac) {
    return taoMau(ten, 64, 64, function (g, w) {
      var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, mauSac[0]); gr.addColorStop(0.25, mauSac[1]); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    });
  }
  function dungMau() {
    quangSang('trang', ['rgba(255,255,255,1)', 'rgba(255,255,255,.55)']);
    quangSang('domdom', ['rgba(250,255,190,1)', 'rgba(200,255,90,.5)']);
    quangSang('cam', ['rgba(255,236,180,1)', 'rgba(255,150,40,.55)']);
    quangSang('vang', ['rgba(255,250,220,1)', 'rgba(255,220,120,.4)']);
    taoMau('may', 512, 220, function (g) {
      for (var i = 0; i < 26; i++) {
        var x = rnd(90, 420), y = rnd(80, 150), r = rnd(40, 95);
        var gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, PI2); g.fill();
      }
    });
    taoMau('suong', 256, 256, function (g) {
      var gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    });
    ['#4cff9a', '#3ad1ff', '#b26bff', '#ff6bb5'].forEach(function (c, i) {
      taoMau('cq' + i, 4, 256, function (g) {
        var gr = g.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.55, c); gr.addColorStop(0.7, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
      });
    });
  }

  // ---------- định nghĩa từng loại hạt ----------
  var MAU_LA = ['#d9480f', '#e8590c', '#f08c00', '#c92a2a', '#fab005', '#a61e4d', '#e67700'];
  var MAU_HOA = ['#ffc9de', '#fcc2d7', '#ffdeeb', '#f8a5c2', '#fff0f6', '#faa2c1'];
  var MAU_BUOM = [['#ff922b', '#212529'], ['#74c0fc', '#1864ab'], ['#ffd43b', '#5c3b00'], ['#f783ac', '#862e9c'], ['#ffffff', '#495057']];
  var MAU_PHAO = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#da77f2', '#ffa94d', '#ffffff', '#f783ac'];

  var LOAI = {
    tuyet: { so: 190, tao: function (p, dau) { p.z = R(); p.x = rnd(-50, W + 50); p.y = dau ? rnd(-H, H) : -10; p.s = 1 + p.z * 3.2; p.a = 0.45 + p.z * 0.5; p.ph = R() * 9; },
      cap: function (p, dt) { p.vy += (20 + 65 * p.z - p.vy) * dt * 2; p.vx += (gio * 40 * p.z + Math.sin(p.ph + thoiGian * 0.8) * 14 - p.vx) * dt * 2; },
      ve: function (p) { veMau('trang', p.x, p.y, p.s * 2.6, p.a); }, ra: 'duoi' },
    mua: { so: 280, tao: function (p, dau) { p.z = R(); p.x = rnd(-100, W + 100); p.y = dau ? rnd(-H, H) : rnd(-60, -10); p.l = 10 + p.z * 22; p.a = 0.18 + p.z * 0.3; },
      cap: function (p, dt) { p.vy = 650 + p.z * 500; p.vx = gio * 140 - 40; },
      ve: function (p) { ctx.strokeStyle = 'rgba(210,225,255,' + p.a + ')'; ctx.lineWidth = 0.6 + p.z; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * p.l / p.vy, p.y - p.l); ctx.stroke(); },
      ra: 'duoi', khiRa: function (p) { if (R() < 0.25) gonSong.push({ x: p.x, y: H - rnd(0, H * 0.12), r: 1, a: 0.35, nho: 1 }); } },
    la: { so: 42, tao: function (p, dau) { p.z = R(); p.x = rnd(-50, W + 50); p.y = dau ? rnd(-H, H) : -30; p.s = 7 + p.z * 11; p.c = chon(MAU_LA); p.r = R() * PI2; p.vr = rnd(-2, 2); p.ph = R() * 9; },
      cap: function (p, dt) { p.vy += (35 + 50 * p.z - p.vy) * dt * 1.5; p.vx += (gio * 60 + Math.sin(p.ph + thoiGian * 1.3) * 45 - p.vx) * dt * 1.5; p.r += p.vr * dt; },
      ve: function (p) { veLa(p); }, ra: 'duoi' },
    canhhoa: { so: 60, tao: function (p, dau) { p.z = R(); p.x = rnd(-50, W + 50); p.y = dau ? rnd(-H, H) : -20; p.s = 4 + p.z * 7; p.c = chon(MAU_HOA); p.r = R() * PI2; p.vr = rnd(-3, 3); p.ph = R() * 9; },
      cap: function (p, dt) { p.vy += (28 + 40 * p.z - p.vy) * dt * 1.5; p.vx += (gio * 60 + 20 + Math.sin(p.ph + thoiGian) * 35 - p.vx) * dt * 1.5; p.r += p.vr * dt; },
      ve: function (p) { veCanhHoa(p); }, ra: 'duoi' },
    domdom: { so: 45, tao: function (p) { p.z = R(); p.x = rnd(0, W); p.y = rnd(H * 0.3, H); p.s = 3 + p.z * 4; p.ph = R() * 9; p.vx = rnd(-15, 15); p.vy = rnd(-15, 15); },
      cap: function (p, dt) { p.vx += rnd(-40, 40) * dt; p.vy += rnd(-40, 40) * dt; p.vx *= 0.99; p.vy *= 0.99; if (p.y < H * 0.2) p.vy += 20 * dt; },
      ve: function (p) { var a = 0.5 + 0.5 * Math.sin(thoiGian * 2.2 + p.ph); veMau('domdom', p.x, p.y, p.s * 6, a * a); }, ra: 'quan' },
    bui: { so: 90, tao: function (p) { p.z = R(); p.x = rnd(0, W); p.y = rnd(0, H); p.s = 0.6 + p.z * 1.8; p.ph = R() * 9; p.vx = rnd(4, 16); p.vy = rnd(-4, 4); },
      cap: function (p, dt) { p.vx += (gio * 20 + 8 - p.vx) * dt * 0.3; p.vy += Math.sin(thoiGian + p.ph) * dt * 3; },
      ve: function (p) { veMau('vang', p.x, p.y, p.s * 5, 0.35 + 0.25 * Math.sin(thoiGian * 1.5 + p.ph)); }, ra: 'quan' },
    suong: { so: 12, tao: function (p, dau) { p.z = R(); p.s = rnd(260, 520); p.x = dau ? rnd(-p.s, W) : -p.s; p.y = rnd(H * 0.45, H * 1.05); p.a = rnd(0.07, 0.16); },
      cap: function (p) { p.vx = 8 + p.z * 10 + gio * 10; p.vy = 0; },
      ve: function (p) { veMau('suong', p.x, p.y, p.s, p.a, true); }, ra: 'phai' },
    bongbong: { so: 50, tao: function (p, dau) { p.z = R(); p.x = rnd(0, W); p.y = dau ? rnd(0, H) : H + 20; p.s = 2 + p.z * 9; p.ph = R() * 9; },
      cap: function (p, dt) { p.vy = -(30 + 60 * p.z); p.vx = Math.sin(thoiGian * 2 + p.ph) * 18; },
      ve: function (p) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.25 + p.z * 0.35) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, PI2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(p.x - p.s * 0.35, p.y - p.s * 0.35, p.s * 0.22, 0, PI2); ctx.fill(); }, ra: 'tren' },
    lapanh: { so: 70, tao: function (p) { p.x = rnd(0, W); p.y = rnd(H * 0.55, H); p.s = rnd(3, 9); p.ph = R() * 9; p.tg = rnd(0.6, 2.2); p.age = 0; },
      cap: function (p, dt) { p.age += dt; if (p.age > p.tg) { p.chet = true; } },
      ve: function (p) { var a = Math.sin(Math.PI * p.age / p.tg); veSaoChop(p.x, p.y, p.s * a, a * 0.9); } },
    sao: { so: 170, tao: function (p) { p.x = rnd(0, W); p.y = rnd(0, H * 0.7) * rnd(0.3, 1); p.s = R() < 0.08 ? rnd(1.6, 2.6) : rnd(0.4, 1.3); p.ph = R() * 9; p.sp = rnd(0.6, 3); },
      cap: function (p) { p.vx = 0; p.vy = 0; },
      ve: function (p) { var a = 0.45 + 0.55 * Math.abs(Math.sin(thoiGian * p.sp + p.ph)); if (p.s > 1.5) veSaoChop(p.x, p.y, p.s * 3, a * 0.8); else { ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; ctx.fillRect(p.x, p.y, p.s, p.s); } } },
    longden: { so: 30, tao: function (p, dau) { p.z = R(); p.x = rnd(0, W); p.y = dau ? rnd(0, H) : H + 30; p.s = 5 + p.z * 12; p.ph = R() * 9; },
      cap: function (p) { p.vy = -(12 + 28 * p.z); p.vx = gio * 15 + Math.sin(thoiGian * 0.5 + p.ph) * 8; },
      ve: function (p) { var nhap = 0.85 + 0.15 * Math.sin(thoiGian * 6 + p.ph); veMau('cam', p.x, p.y, p.s * 5, 0.55 * nhap);
        ctx.fillStyle = 'rgba(255,170,70,' + (0.75 * nhap) + ')'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.s * 0.55, p.s * 0.75, 0, 0, PI2); ctx.fill(); }, ra: 'tren' },
    tim: { so: 40, tao: function (p, dau) { p.z = R(); p.x = rnd(0, W); p.y = dau ? rnd(0, H) : H + 20; p.s = 6 + p.z * 12; p.ph = R() * 9; p.c = chon(['#ff6b8b', '#ff8fab', '#ffb3c6', '#e64980', '#ffffff']); },
      cap: function (p) { p.vy = -(25 + 45 * p.z); p.vx = Math.sin(thoiGian * 1.5 + p.ph) * 25; },
      ve: function (p) { veTim(p.x, p.y, p.s, p.c, 0.5 + p.z * 0.4); }, ra: 'tren' },
    phaogiay: { so: 150, tao: function (p, dau) { p.x = rnd(0, W); p.y = dau ? rnd(-H, 0) : -10; p.s = rnd(4, 9); p.c = chon(MAU_PHAO); p.r = R() * PI2; p.vr = rnd(-6, 6); p.ph = R() * 9; },
      cap: function (p, dt) { p.vy = 90 + Math.sin(p.ph) * 30; p.vx = gio * 40 + Math.sin(thoiGian * 3 + p.ph) * 40; p.r += p.vr * dt; },
      ve: function (p) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(thoiGian * 5 + p.ph)); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }, ra: 'duoi' },
    tanlua: { so: 60, tao: function (p, dau) { p.x = rnd(0, W); p.y = dau ? rnd(0, H) : H + 10; p.s = rnd(1, 3); p.ph = R() * 9; },
      cap: function (p, dt) { p.vy = -rnd(40, 90); p.vx = Math.sin(thoiGian * 3 + p.ph) * 30 + gio * 20; },
      ve: function (p) { veMau('cam', p.x, p.y, p.s * 6, 0.5 + 0.5 * Math.sin(thoiGian * 9 + p.ph)); }, ra: 'tren' },
    bocongan: { so: 26, tao: function (p, dau) { p.z = R(); p.x = dau ? rnd(0, W) : -20; p.y = rnd(0, H * 0.85); p.s = 5 + p.z * 7; p.ph = R() * 9; p.r = 0; },
      cap: function (p, dt) { p.vx = 25 + gio * 40 + p.z * 20; p.vy = Math.sin(thoiGian * 0.9 + p.ph) * 14 - 3; p.r = Math.sin(thoiGian + p.ph) * 0.4; },
      ve: function (p) { veBoCongAnh(p); }, ra: 'phai' },
    cat: { so: 140, tao: function (p, dau) { p.z = R(); p.x = dau ? rnd(0, W) : -30; p.y = rnd(H * 0.45, H); p.l = 6 + p.z * 26; p.a = 0.1 + p.z * 0.2; },
      cap: function (p) { p.vx = 220 + p.z * 380 + gio * 120; p.vy = rnd(-10, 10); },
      ve: function (p) { ctx.strokeStyle = 'rgba(255,225,170,' + p.a + ')'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.l, p.y); ctx.stroke(); }, ra: 'phai' },
    buom: { so: 10, tao: function (p) { p.z = R(); p.x = rnd(0, W); p.y = rnd(H * 0.2, H * 0.9); p.s = 6 + p.z * 8; p.c = chon(MAU_BUOM); p.ph = R() * 9; p.vx = rnd(-30, 30); p.vy = rnd(-20, 20); p.huong = R() * PI2; },
      cap: function (p, dt) { p.huong += rnd(-2.5, 2.5) * dt;
        if (chuot.x > 0 && thoiGian - chuot.t > 1.5) { var dx = chuot.x - p.x, dy = chuot.y - p.y; var d = Math.hypot(dx, dy); if (d < 400 && d > 30) p.huong += (Math.atan2(dy, dx) - p.huong) * dt * 0.8; }
        p.vx += (Math.cos(p.huong) * 45 - p.vx) * dt; p.vy += (Math.sin(p.huong) * 30 - p.vy) * dt;
        if (p.x < 20) p.huong = 0; if (p.x > W - 20) p.huong = Math.PI; if (p.y < 40) p.huong = 1.5; if (p.y > H - 40) p.huong = -1.5; },
      ve: function (p) { veBuom(p); } }
  };
  LOAI.set = { so: 0 }; LOAI.saobang = { so: 0 }; LOAI.muasaobang = { so: 0 }; LOAI.cucquang = { so: 0 }; LOAI.may = { so: 0 }; LOAI.chim = { so: 0 }; LOAI.phaohoa = { so: 0 }; LOAI.nang = { so: 0 };

  // ---------- hàm vẽ phụ ----------
  function veMau(ten, x, y, d, a, canGiua) { if (a <= 0) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(mau[ten], x - d / 2, y - d / 2, d, d); ctx.globalAlpha = 1; }
  function veSaoChop(x, y, s, a) {
    if (s <= 0 || a <= 0) return;
    veMau('trang', x, y, s * 2.2, a * 0.8);
    ctx.strokeStyle = 'rgba(255,255,255,' + a + ')'; ctx.lineWidth = 0.8; ctx.beginPath();
    ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); ctx.stroke();
  }
  function veLa(p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(thoiGian * 2 + p.ph) * 0.6 + 0.4);
    ctx.fillStyle = p.c; ctx.globalAlpha = 0.9; ctx.beginPath();
    ctx.moveTo(-p.s, 0); ctx.quadraticCurveTo(-p.s * 0.2, -p.s * 0.65, p.s, 0); ctx.quadraticCurveTo(-p.s * 0.2, p.s * 0.65, -p.s, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(80,30,0,.45)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-p.s * 1.2, 0); ctx.lineTo(p.s * 0.9, 0); ctx.stroke();
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function veCanhHoa(p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(thoiGian * 2.5 + p.ph) * 0.5 + 0.5);
    ctx.fillStyle = p.c; ctx.globalAlpha = 0.92; ctx.beginPath();
    ctx.moveTo(0, p.s); ctx.bezierCurveTo(-p.s, p.s * 0.3, -p.s * 0.7, -p.s, -p.s * 0.15, -p.s * 0.8);
    ctx.lineTo(0, -p.s * 0.45); ctx.lineTo(p.s * 0.15, -p.s * 0.8);
    ctx.bezierCurveTo(p.s * 0.7, -p.s, p.s, p.s * 0.3, 0, p.s); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
  }
  function veTim(x, y, s, c, a) {
    ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s, y - s * 0.35, x - s * 0.45, y - s, x, y - s * 0.45);
    ctx.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.35, x, y + s * 0.35); ctx.fill(); ctx.globalAlpha = 1;
  }
  function veBuom(p) {
    var f = Math.abs(Math.sin(thoiGian * 11 + p.ph)) * 0.8 + 0.2, goc = Math.atan2(p.vy, p.vx);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(goc + Math.PI / 2);
    ctx.fillStyle = p.c[0]; ctx.strokeStyle = p.c[1]; ctx.lineWidth = 1;
    [-1, 1].forEach(function (b) {
      ctx.beginPath(); ctx.ellipse(b * p.s * 0.55 * f, -p.s * 0.2, p.s * 0.6 * f, p.s * 0.55, b * 0.5, 0, PI2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(b * p.s * 0.4 * f, p.s * 0.4, p.s * 0.4 * f, p.s * 0.35, -b * 0.4, 0, PI2); ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle = p.c[1]; ctx.fillRect(-0.8, -p.s * 0.5, 1.6, p.s); ctx.restore();
  }
  function veBoCongAnh(p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 0.6; ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, p.s * 1.4);
    for (var i = 0; i < 9; i++) { var g = -Math.PI / 2 + (i - 4) * 0.33; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(g) * p.s, Math.sin(g) * p.s); }
    ctx.stroke(); ctx.restore();
  }

  // ---------- quản lý hạt ----------
  function soMucTieu(loai) { var n = (LOAI[loai] && LOAI[loai].so) || 0; return Math.round(n * matDo * (tietKiem ? 0.55 : 1) * (W * H / (1440 * 900)) ** 0.5); }
  // Trên màn hình chỉ được có tối đa 3 hiệu ứng cùng lúc (giữ những cái mới bật gần nhất)
  var TOI_DA = 3;
  function dangChay() { var ds = lop.slice(); var now = performance.now(); for (var k in lopTam) if (lopTam[k] > now) { if (ds.indexOf(k) < 0) ds.push(k); } else delete lopTam[k]; return ds.length > TOI_DA ? ds.slice(ds.length - TOI_DA) : ds; }
  function bomHat(dt) {
    var ds = dangChay(), dem = {};
    hat.forEach(function (p) { dem[p.t] = (dem[p.t] || 0) + 1; });
    ds.forEach(function (t) {
      var can = soMucTieu(t) - (dem[t] || 0); if (can <= 0) return;
      var dau = !dem[t];
      var them = dau ? can : Math.min(can, Math.max(1, Math.ceil(can * dt * 1.5)));
      for (var i = 0; i < them; i++) { var p = { t: t, vx: 0, vy: 0 }; LOAI[t].tao(p, dau); hat.push(p); }
    });
    // bỏ bớt hạt của hiệu ứng đã tắt
    hat = hat.filter(function (p) { return p.tu || ds.indexOf(p.t) >= 0 || (p.thoat = true, p.y > -50 && p.y < H + 50 && p.x > -60 && p.x < W + 60 && R() > dt * 0.6); });
  }

  function capNhat(dt) {
    thoiGian += dt;
    gio = Math.sin(thoiGian * 0.07) * 0.6 + Math.sin(thoiGian * 0.23) * 0.3;
    bomHat(dt);
    var ds = dangChay();
    for (var i = hat.length - 1; i >= 0; i--) {
      var p = hat[i], L = LOAI[p.t];
      if (p.tu) { // hạt nổ tự do
        p.age += dt; p.vy += (p.g || 0) * dt; p.vx *= (1 - dt * (p.can || 0)); p.vy *= (1 - dt * (p.can || 0));
        p.x += p.vx * dt; p.y += p.vy * dt; if (p.age > p.tg) hat.splice(i, 1); continue;
      }
      if (!p.thoat) L.cap(p, dt);
      // gió từ chuột
      if (chuot.x > -900) {
        var dx = p.x - chuot.x, dy = p.y - chuot.y, d2 = dx * dx + dy * dy;
        if (d2 < 22000 && (Math.abs(chuot.vx) + Math.abs(chuot.vy)) > 200) { p.dx = (p.dx || 0) + chuot.vx * 0.9 * dt * 8; p.dy = (p.dy || 0) + chuot.vy * 0.9 * dt * 8; }
      }
      if (namCham) {
        var mx = namCham.x - p.x, my = namCham.y - p.y, d = Math.hypot(mx, my) + 30, luc = Math.min(1, (thoiGian - namCham.t) / 1.2) * 90000 / d;
        p.dx = (p.dx || 0) + (mx / d * luc - my / d * luc * 0.6) * dt; p.dy = (p.dy || 0) + (my / d * luc + mx / d * luc * 0.6) * dt;
        var gioiHan = 600; p.dx = Math.max(-gioiHan, Math.min(gioiHan, p.dx)); p.dy = Math.max(-gioiHan, Math.min(gioiHan, p.dy));
      }
      if (p.dx) { p.dx *= (1 - Math.min(1, dt * (namCham ? 0.5 : 1.8))); p.dy *= (1 - Math.min(1, dt * (namCham ? 0.5 : 1.8))); }
      p.x += (p.vx + (p.dx || 0)) * dt; p.y += (p.vy + (p.dy || 0)) * dt;
      if (p.chet) { hat.splice(i, 1); continue; }
      var ra = L.ra;
      if (ra === 'duoi' && p.y > H + 30) { if (L.khiRa) L.khiRa(p); if (p.thoat) { hat.splice(i, 1); continue; } L.tao(p, false); p.dx = p.dy = 0; }
      else if (ra === 'tren' && p.y < -40) { if (p.thoat) { hat.splice(i, 1); continue; } L.tao(p, false); p.dx = p.dy = 0; }
      else if (ra === 'phai' && p.x > W + (p.s || 40) + 20) { if (p.thoat) { hat.splice(i, 1); continue; } L.tao(p, false); p.dx = p.dy = 0; }
      else if (ra === 'quan') { if (p.x < -20) p.x = W + 10; if (p.x > W + 20) p.x = -10; if (p.y < -20) p.y = H + 10; if (p.y > H + 20) p.y = -10; }
      if (p.x < -400 || p.x > W + 600 || p.y < -H - 200 || p.y > H + 400) { if (p.thoat) hat.splice(i, 1); else { L.tao(p, false); p.dx = p.dy = 0; } }
    }
    // sự kiện thỉnh thoảng
    var co = function (t) { return ds.indexOf(t) >= 0; };
    var giayNay = thoiGian;
    if (co('saobang') || co('muasaobang')) {
      if (giayNay > hen.saobang) { taoSaoBang(); hen.saobang = giayNay + (co('muasaobang') ? rnd(0.25, 1.2) : rnd(4, 12)) / Math.max(0.3, matDo); }
    }
    if (co('chim') && giayNay > hen.chim) { taoDanChim(); hen.chim = giayNay + rnd(18, 45); }
    if (co('phaohoa') && giayNay > hen.phaohoa) { banPhaoHoa(); hen.phaohoa = giayNay + rnd(0.6, 2.2) / Math.max(0.3, matDo); }
    if (co('set') && giayNay > hen.set) { chop = 1; hen.set = giayNay + rnd(7, 20); }
    if (co('may') && !suKien.some(function (e) { return e.loai === 'may'; })) for (var m = 0; m < 6; m++) suKien.push({ loai: 'may', x: rnd(-300, W), y: rnd(-40, H * 0.32), s: rnd(0.8, 2.2), v: rnd(4, 12), a: rnd(0.25, 0.55) });
    suKien = suKien.filter(function (e) { return capSuKien(e, dt, ds); });
    gonSong = gonSong.filter(function (g) { g.r += dt * (g.nho ? 30 : 140); g.a -= dt * (g.nho ? 0.9 : 0.55); return g.a > 0; });
    vetSang = vetSang.filter(function (v) { return thoiGian - v.t < 2.6; });
    chomSao = chomSao.filter(function (c) { return thoiGian - c.t < 25; });
    if (chop > 0) chop -= dt * 2.5;
  }

  function capSuKien(e, dt, ds) {
    if (e.loai === 'may') { if (ds.indexOf('may') < 0) return false; e.x += (e.v + gio * 8) * dt; if (e.x > W + 50) { e.x = -512 * e.s - 50; e.y = rnd(-40, H * 0.32); } return true; }
    if (e.loai === 'saobang') { e.age += dt; e.x += e.vx * dt; e.y += e.vy * dt; return e.age < e.tg; }
    if (e.loai === 'chim') { e.x += e.vx * dt; e.y += Math.sin(thoiGian * 0.7 + e.ph) * 6 * dt; return e.x < W + 200 && e.x > -400; }
    if (e.loai === 'rocket') { e.age += dt; e.y += e.vy * dt; e.vy += 140 * dt; if (e.vy > -60 || e.age > e.tg) { noPhaoHoa(e.x, e.y, e.c); return false; } return true; }
    return false;
  }

  function taoSaoBang(x, y) {
    var goc = rnd(0.35, 0.75), v = rnd(700, 1200), trai = R() < 0.5;
    suKien.push({ loai: 'saobang', x: x != null ? x : rnd(W * 0.1, W * 1.0), y: y != null ? y : rnd(-20, H * 0.35), vx: (trai ? -1 : 1) * Math.cos(goc) * v, vy: Math.sin(goc) * v, age: 0, tg: rnd(0.6, 1.3), l: rnd(90, 220) });
  }
  function taoDanChim() {
    var trai = R() < 0.5, n = 4 + (R() * 7 | 0), y0 = rnd(H * 0.08, H * 0.4), v = rnd(50, 95) * (trai ? 1 : -1), s = rnd(0.7, 1.4);
    for (var i = 0; i < n; i++) suKien.push({ loai: 'chim', x: (trai ? -60 : W + 60) - i * 28 * Math.sign(v) - rnd(0, 40) * Math.sign(v), y: y0 + Math.abs(i - n / 2) * 14 + rnd(-6, 6), vx: v, ph: R() * 9, s: s * rnd(0.85, 1.15) });
  }
  function banPhaoHoa(x) { suKien.push({ loai: 'rocket', x: x != null ? x : rnd(W * 0.1, W * 0.9), y: H + 10, vy: -rnd(520, 760), age: 0, tg: rnd(1.2, 2), c: chon(MAU_PHAO) }); }
  function noPhaoHoa(x, y, c) {
    var n = 70 + (R() * 50 | 0), c2 = chon(MAU_PHAO);
    for (var i = 0; i < n; i++) { var g = R() * PI2, v = rnd(60, 260); hat.push({ tu: 1, kieu: 'dom', x: x, y: y, vx: Math.cos(g) * v, vy: Math.sin(g) * v, g: 90, can: 1.2, age: 0, tg: rnd(1.2, 2.2), c: R() < 0.7 ? c : c2, s: rnd(1.5, 2.8) }); }
  }

  // ---------- vẽ ----------
  function ve() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var ds = dangChay(), co = function (t) { return ds.indexOf(t) >= 0; };
    if (co('nang')) veTiaNang();
    if (co('cucquang')) veCucQuang();
    suKien.forEach(function (e) { if (e.loai === 'may') veMau2('may', e.x, e.y, 512 * e.s, 220 * e.s, e.a); });
    ctx.globalCompositeOperation = 'source-over';
    for (var i = 0; i < hat.length; i++) {
      var p = hat[i];
      if (p.tu) { veHatTuDo(p); continue; }
      LOAI[p.t].ve(p);
    }
    suKien.forEach(function (e) {
      if (e.loai === 'saobang') veSaoBang(e);
      else if (e.loai === 'chim') veChim(e);
      else if (e.loai === 'rocket') { veMau('vang', e.x, e.y, 14, 1); ctx.strokeStyle = 'rgba(255,220,150,.5)'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x, e.y - e.vy * 0.08); ctx.stroke(); }
    });
    gonSong.forEach(function (g) { ctx.strokeStyle = 'rgba(255,255,255,' + g.a + ')'; ctx.lineWidth = g.nho ? 0.7 : 1.6; ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r, g.r * (g.nho ? 0.3 : 0.55), 0, 0, PI2); ctx.stroke(); });
    veVetSang(); veChomSao();
    if (namCham) { var r = 18 + 6 * Math.sin(thoiGian * 8); veMau('trang', namCham.x, namCham.y, r * 4, 0.35); }
    if (chop > 0) { ctx.fillStyle = 'rgba(235,240,255,' + Math.max(0, chop * 0.55 * (R() < 0.7 ? 1 : 0.3)) + ')'; ctx.fillRect(0, 0, W, H); }
  }
  function veMau2(ten, x, y, w, h, a) { ctx.globalAlpha = a; ctx.drawImage(mau[ten], x, y, w, h); ctx.globalAlpha = 1; }
  function veHatTuDo(p) {
    var a = Math.max(0, 1 - p.age / p.tg);
    if (p.kieu === 'dom') { ctx.fillStyle = p.c; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, PI2); ctx.fill(); veMau('trang', p.x, p.y, p.s * 5, a * 0.35); ctx.globalAlpha = 1; }
    else if (p.kieu === 'la') veLa(p); else if (p.kieu === 'hoa') veCanhHoa(p);
    else if (p.kieu === 'tim') veTim(p.x, p.y, p.s, p.c, a);
    else if (p.kieu === 'tuyet') veMau('trang', p.x, p.y, p.s * 3, a);
    else veSaoChop(p.x, p.y, p.s * a + 1, a);
    if (p.kieu === 'la' || p.kieu === 'hoa') { p.r += (p.vr || 2) * 0.016; }
  }
  function veSaoBang(e) {
    var a = Math.sin(Math.PI * e.age / e.tg), sp = Math.hypot(e.vx, e.vy), tx = e.x - e.vx / sp * e.l, ty = e.y - e.vy / sp * e.l;
    var gr = ctx.createLinearGradient(e.x, e.y, tx, ty); gr.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(1, 'rgba(160,200,255,0)');
    ctx.strokeStyle = gr; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(tx, ty); ctx.stroke(); veMau('trang', e.x, e.y, 10, a);
  }
  function veChim(e) {
    var f = Math.sin(thoiGian * 9 + e.ph) * 5 * e.s, s = 9 * e.s;
    ctx.strokeStyle = 'rgba(25,25,35,.75)'; ctx.lineWidth = 1.5 * e.s; ctx.beginPath();
    ctx.moveTo(e.x - s, e.y - f); ctx.quadraticCurveTo(e.x - s * 0.4, e.y - f * 0.4 - 2, e.x, e.y); ctx.quadraticCurveTo(e.x + s * 0.4, e.y - f * 0.4 - 2, e.x + s, e.y - f); ctx.stroke();
  }
  function veTiaNang() {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var ox = W * 0.12, oy = -H * 0.15;
    for (var i = 0; i < 7; i++) {
      var g = 0.45 + i * 0.13 + Math.sin(thoiGian * 0.15 + i) * 0.03, w = 0.035 + 0.02 * Math.sin(thoiGian * 0.3 + i * 2), a = 0.05 + 0.035 * Math.sin(thoiGian * 0.4 + i * 1.7);
      var dai = Math.hypot(W, H) * 1.2, gr = ctx.createLinearGradient(ox, oy, ox + Math.cos(g) * dai, oy + Math.sin(g) * dai);
      gr.addColorStop(0, 'rgba(255,245,210,' + a * 2 + ')'); gr.addColorStop(1, 'rgba(255,245,210,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(g - w) * dai, oy + Math.sin(g - w) * dai); ctx.lineTo(ox + Math.cos(g + w) * dai, oy + Math.sin(g + w) * dai); ctx.fill();
    }
    ctx.restore();
  }
  function veCucQuang() {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var buoc = Math.max(4, Math.round(W / 300));
    for (var b = 0; b < 3; b++) {
      var y0 = H * (0.12 + b * 0.09), amp = H * (0.05 + b * 0.02), cao = H * (0.28 - b * 0.05), anh = mau['cq' + (b === 2 ? 2 : b)];
      for (var x = 0; x < W; x += buoc) {
        var y = y0 + Math.sin(x * 0.004 + thoiGian * (0.25 + b * 0.1) + b * 2) * amp + Math.sin(x * 0.011 - thoiGian * 0.4) * amp * 0.35;
        var a = (0.13 + 0.09 * Math.sin(x * 0.02 + thoiGian * 1.4 + b)) * (0.6 + 0.4 * Math.sin(thoiGian * 0.2 + b));
        ctx.globalAlpha = Math.max(0, a); ctx.drawImage(anh, x, y, buoc + 1, cao);
      }
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function veVetSang() {
    if (vetSang.length < 2) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (var i = 1; i < vetSang.length; i++) {
      var a = vetSang[i - 1], b = vetSang[i]; if (b.moi) continue;
      var tuoi = 1 - (thoiGian - b.t) / 2.6; if (tuoi <= 0) continue;
      ctx.strokeStyle = 'hsla(' + b.h + ',100%,70%,' + (tuoi * 0.35) + ')'; ctx.lineWidth = 14 * tuoi; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = 'hsla(' + b.h + ',100%,92%,' + tuoi + ')'; ctx.lineWidth = 2.5 * tuoi; ctx.stroke();
    }
    ctx.restore();
  }
  function veChomSao() {
    for (var i = 0; i < chomSao.length; i++) {
      var c = chomSao[i], a = Math.min(1, (25 - (thoiGian - c.t)) / 4);
      veSaoChop(c.x, c.y, 7, a);
      var n = chomSao[i + 1];
      if (n && n.t - c.t < 8) { ctx.strokeStyle = 'rgba(190,215,255,' + 0.55 * a + ')'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(n.x, n.y); ctx.stroke(); ctx.setLineDash([]); }
    }
  }

  // ---------- vòng lặp ----------
  var truoc = 0, lanVongCuoi = 0;
  // Khi chạy làm hình nền trên Mac, macOS có thể coi trang là bị che và dừng requestAnimationFrame.
  // Lúc đó dùng đồng hồ dự phòng để hiệu ứng vẫn chạy.
  setInterval(function () { if (window.__laHinhNen && performance.now() - lanVongCuoi > 250) buoc(performance.now()); }, 33);
  function vong(t) {
    requestAnimationFrame(vong);
    lanVongCuoi = performance.now();
    if (document.hidden && !window.__laHinhNen) { truoc = t; return; }
    buoc(t);
  }
  function buoc(t) {
    var cach = 1000 / fpsMax;
    if (t - lanVeTruoc < cach - 2) return;
    lanVeTruoc = t;
    var dt = Math.min(0.05, (t - (truoc || t)) / 1000); truoc = t;
    var tl = performance.now() < tuaDen ? 4 : 1;
    if (!dungLai) capNhat(dt * tocDo * tl);
    ve();
  }
  function coGian() {
    DPR = Math.min(window.devicePixelRatio || 1, tietKiem ? 1 : 1.5);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  }

  // ---------- giao diện công khai ----------
  var MUA_FX = { xuan: 'canhhoa', ha: 'buom', thu: 'la', dong: 'tuyet' };
  window.HieuUng = {
    DANH_SACH: ['tuyet', 'mua', 'la', 'canhhoa', 'domdom', 'bui', 'suong', 'bongbong', 'lapanh', 'sao', 'saobang', 'muasaobang', 'cucquang', 'may', 'chim', 'buom', 'longden', 'phaohoa', 'tim', 'phaogiay', 'nang', 'tanlua', 'bocongan', 'set', 'cat'],
    TEN: { tuyet: 'Tuyết rơi', mua: 'Mưa', la: 'Lá rơi', canhhoa: 'Cánh hoa', domdom: 'Đom đóm', bui: 'Bụi nắng', suong: 'Sương mù', bongbong: 'Bong bóng nước', lapanh: 'Mặt nước lấp lánh', sao: 'Sao lấp lánh', saobang: 'Sao băng', muasaobang: 'Mưa sao băng', cucquang: 'Cực quang', may: 'Mây trôi', chim: 'Chim bay', buom: 'Bướm', longden: 'Đèn lồng', phaohoa: 'Pháo hoa', tim: 'Trái tim', phaogiay: 'Pháo giấy', nang: 'Tia nắng', tanlua: 'Tàn lửa', bocongan: 'Hoa bồ công anh', set: 'Mưa giông', cat: 'Gió cát' },
    khoiDong: function (canvas) { cv = canvas; ctx = cv.getContext('2d'); dungMau(); coGian(); addEventListener('resize', coGian); requestAnimationFrame(vong); },
    dat: function (ds, mua) {
      var moi = [];
      ds.forEach(function (f) { if (f === 'mua-nay') f = MUA_FX[mua] || 'bui'; if (f === 'set' && moi.indexOf('mua') < 0) moi.push('mua'); if (LOAI[f] && moi.indexOf(f) < 0) moi.push(f); });
      lop = moi; suKien = suKien.filter(function (e) { return e.loai !== 'may'; });
      return moi;
    },
    dangCo: function () { return dangChay(); },
    toiDa: function (n) { if (n != null) TOI_DA = Math.max(1, n | 0); return TOI_DA; },
    them: function (id, giay) { if (!LOAI[id]) return; lopTam[id] = performance.now() + (giay || 20) * 1000; if (id === 'phaohoa') hen.phaohoa = 0; if (id === 'saobang' || id === 'muasaobang') hen.saobang = 0; if (id === 'chim') hen.chim = 0; if (id === 'set') hen.set = 0; },
    matDo: function (v) { if (v != null) matDo = Math.max(0, Math.min(2.5, v)); return matDo; },
    tietKiem: function (b) { tietKiem = !!b; fpsMax = b ? 30 : 60; coGian(); },
    dung: function (b) { dungLai = b == null ? !dungLai : !!b; return dungLai; },
    tuaNhanh: function (giay) { tuaDen = performance.now() + giay * 1000; },
    chuot: function (x, y, vx, vy) { chuot.x = x; chuot.y = y; chuot.vx = vx; chuot.vy = vy; chuot.t = thoiGian; },
    roiChuot: function () { chuot.x = -999; },
    no: function (x, y) {
      var ds = dangChay(), kieu = 'sao';
      if (ds.indexOf('la') >= 0) kieu = 'la'; else if (ds.indexOf('canhhoa') >= 0) kieu = 'hoa'; else if (ds.indexOf('tuyet') >= 0) kieu = 'tuyet'; else if (ds.indexOf('tim') >= 0) kieu = 'tim';
      gonSong.push({ x: x, y: y, r: 2, a: 0.7 }); gonSong.push({ x: x, y: y, r: -25, a: 0.9 });
      for (var i = 0; i < 26; i++) {
        var g = R() * PI2, v = rnd(60, 240);
        hat.push({ tu: 1, kieu: kieu, x: x, y: y, vx: Math.cos(g) * v, vy: Math.sin(g) * v - 40, g: kieu === 'sao' ? 20 : 110, can: 1.6, age: 0, tg: rnd(1.2, 2.4), s: kieu === 'sao' ? rnd(3, 7) : rnd(5, 10), c: kieu === 'la' ? chon(MAU_LA) : kieu === 'hoa' ? chon(MAU_HOA) : chon(['#ff6b8b', '#ffb3c6', '#fff']), r: R() * PI2, vr: rnd(-4, 4), ph: R() * 9 });
      }
    },
    veSang: function (x, y, moi) { vetSang.push({ x: x, y: y, t: thoiGian, h: (thoiGian * 60) % 360, moi: moi }); if (vetSang.length > 400) vetSang.shift(); },
    chomSao: function (x, y) { chomSao.push({ x: x, y: y, t: thoiGian }); },
    namCham: function (x, y) { namCham = x == null ? null : { x: x, y: y, t: thoiGian }; },
    buong: function () { // thả nam châm: nổ tung
      if (!namCham) return; var c = namCham; namCham = null;
      hat.forEach(function (p) { if (p.tu) return; var dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy) + 1; if (d < 500) { p.dx = dx / d * 700 * (1 - d / 600); p.dy = dy / d * 700 * (1 - d / 600); } });
      gonSong.push({ x: c.x, y: c.y, r: 5, a: 0.9 });
    },
    lac: function () { hat.forEach(function (p) { if (!p.tu) { p.dx = rnd(-500, 500); p.dy = rnd(-700, 150); } }); },
    saoBang: function (x, y) { taoSaoBang(x, y); },
    phaoHoa: function (x) { banPhaoHoa(x); },
    danChim: taoDanChim,
    set: function () { chop = 1; }
  };
})();
