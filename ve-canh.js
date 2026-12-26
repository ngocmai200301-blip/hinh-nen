/* Cảnh vẽ dự phòng: dùng khi chưa tải được ảnh thật (mất mạng, hoặc trang xem thử). */
(function () {
  function ngauNhien(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function songNui(r) { var k = []; for (var i = 0; i < 5; i++) k.push([r() * 6, 0.002 + r() * 0.01 * (i + 1), 1 / (i + 1.3)]); return function (x) { var y = 0; k.forEach(function (c) { y += Math.sin(x * c[1] + c[0]) * c[2]; }); return y; }; }
  function tron(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  function rgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }

  var TROI = { // [trên, giữa, chân trời]
    sang: [[120, 150, 220], [250, 180, 170], [255, 215, 160]],
    ngay: [[60, 130, 215], [120, 180, 235], [200, 225, 245]],
    chieu: [[60, 60, 130], [230, 110, 90], [255, 190, 110]],
    dem: [[6, 10, 30], [18, 28, 70], [40, 50, 100]]
  };
  var NUI = { xuan: [[90, 140, 110], [235, 170, 190]], ha: [[40, 110, 90], [70, 140, 120]], thu: [[150, 80, 40], [210, 140, 60]], dong: [[120, 140, 175], [210, 225, 240]] };

  window.VeCanh = function (w, h, seed, gio, mua, goi) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'), r = ngauNhien(seed);
    var buoi = gio < 5 || gio >= 19 ? 'dem' : gio < 8 ? 'sang' : gio < 16 ? 'ngay' : 'chieu';
    if (goi === 'vu-tru' || goi === 'dem-sao') buoi = 'dem';
    var T = TROI[buoi], gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, rgb(T[0])); gr.addColorStop(0.55, rgb(T[1])); gr.addColorStop(1, rgb(T[2])); g.fillStyle = gr; g.fillRect(0, 0, w, h);

    if (goi === 'vu-tru') {
      g.fillStyle = '#03040b'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 9; i++) { var x = r() * w, y = r() * h, rr = (0.2 + r() * 0.5) * w, col = [[120, 60, 200], [40, 120, 220], [220, 80, 140], [255, 150, 60]][i % 4];
        var ng = g.createRadialGradient(x, y, 0, x, y, rr); ng.addColorStop(0, rgb(col, 0.35)); ng.addColorStop(1, rgb(col, 0)); g.fillStyle = ng; g.fillRect(0, 0, w, h); }
      for (i = 0; i < 1400; i++) { g.fillStyle = 'rgba(255,255,255,' + r() + ')'; var s = r() < 0.03 ? 2 : 1; g.fillRect(r() * w, r() * h, s, s); }
      var px = w * (0.62 + r() * 0.2), py = h * (0.35 + r() * 0.3), pr = h * (0.12 + r() * 0.12), pg = g.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr);
      pg.addColorStop(0, '#f2d4a8'); pg.addColorStop(0.7, '#b57a4a'); pg.addColorStop(1, '#3a2316'); g.fillStyle = pg; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
      g.strokeStyle = 'rgba(240,220,190,.55)'; g.lineWidth = pr * 0.06; g.beginPath(); g.ellipse(px, py, pr * 1.9, pr * 0.45, -0.3, 0, 7); g.stroke();
      return c;
    }
    if (buoi === 'dem') { for (var j = 0; j < 700; j++) { g.fillStyle = 'rgba(255,255,255,' + r() * 0.9 + ')'; g.fillRect(r() * w, r() * h * 0.7, r() < 0.04 ? 2 : 1, r() < 0.04 ? 2 : 1); }
      var mg = g.createRadialGradient(w * 0.75, h * 0.2, 0, w * 0.75, h * 0.2, h * 0.12); mg.addColorStop(0, 'rgba(255,250,230,1)'); mg.addColorStop(0.35, 'rgba(255,250,230,.9)'); mg.addColorStop(0.4, 'rgba(200,210,255,.25)'); mg.addColorStop(1, 'rgba(200,210,255,0)');
      g.fillStyle = mg; g.fillRect(0, 0, w, h);
    } else {
      var sx = w * (buoi === 'sang' ? 0.25 : buoi === 'chieu' ? 0.7 : 0.6), sy = h * (buoi === 'ngay' ? 0.18 : 0.42), sg = g.createRadialGradient(sx, sy, 0, sx, sy, h * 0.5);
      sg.addColorStop(0, 'rgba(255,250,225,1)'); sg.addColorStop(0.06, 'rgba(255,240,200,.9)'); sg.addColorStop(0.3, 'rgba(255,220,160,.25)'); sg.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, h);
    }
    var N = NUI[mua] || NUI.ha, xa = T[2], soLop = 5, mat = h * (0.72 + r() * 0.08), coHo = r() < 0.6;
    for (var l = 0; l < soLop; l++) {
      var t = l / (soLop - 1), mauNui = tron(tron(N[1], xa, 0.75 - t * 0.6), N[0], t * 0.85);
      if (buoi === 'dem') mauNui = tron(mauNui, [10, 14, 30], 0.75); if (buoi === 'chieu') mauNui = tron(mauNui, [70, 40, 60], 0.3 * t);
      var f = songNui(r), goc = h * (0.38 + t * 0.32), bien = h * (0.16 - t * 0.06);
      g.fillStyle = rgb(mauNui); g.beginPath(); g.moveTo(0, h);
      for (var x2 = 0; x2 <= w; x2 += 6) g.lineTo(x2, goc - Math.abs(f(x2)) * bien - f(x2 * 2.3) * bien * 0.15);
      g.lineTo(w, h); g.fill();
      if (mua === 'dong' && l < 3) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); for (x2 = 0; x2 <= w; x2 += 6) { var yy = goc - Math.abs(f(x2)) * bien - f(x2 * 2.3) * bien * 0.15; if (x2 === 0) g.moveTo(x2, yy); else g.lineTo(x2, yy); } for (x2 = w; x2 >= 0; x2 -= 6) { var y3 = goc - Math.abs(f(x2)) * bien * 0.82 - f(x2 * 2.3) * bien * 0.12; g.lineTo(x2, y3 + 6); } g.fill(); }
      var sm = g.createLinearGradient(0, goc - bien, 0, goc + h * 0.1); sm.addColorStop(0, rgb(xa, 0)); sm.addColorStop(1, rgb(xa, 0.35 * (1 - t))); g.fillStyle = sm; g.fillRect(0, goc - bien, w, h * 0.25);
    }
    if (coHo) { // mặt hồ phản chiếu
      var anh = g.getImageData(0, mat - (h - mat), w, h - mat);
      var tam = document.createElement('canvas'); tam.width = w; tam.height = h - mat; tam.getContext('2d').putImageData(anh, 0, 0);
      g.save(); g.translate(0, h); g.scale(1, -1); g.globalAlpha = 0.55; g.drawImage(tam, 0, 0, w, h - mat, 0, 0, w, h - mat); g.restore();
      var hg = g.createLinearGradient(0, mat, 0, h); hg.addColorStop(0, rgb(tron(T[2], [30, 60, 90], 0.4), 0.45)); hg.addColorStop(1, rgb(tron(T[0], [5, 10, 25], 0.6), 0.8)); g.fillStyle = hg; g.fillRect(0, mat, w, h - mat);
      g.strokeStyle = 'rgba(255,255,255,.12)'; for (var k = 0; k < 60; k++) { var ly = mat + r() * (h - mat), lx = r() * w; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 20 + r() * 80, ly); g.stroke(); }
    }
    var thong = buoi === 'dem' ? [5, 8, 15] : tron(N[0], [10, 20, 15], 0.7); g.fillStyle = rgb(thong);
    for (var p = 0; p < 26; p++) { var tx = r() * w, th = h * (0.08 + r() * 0.16), tb = coHo ? mat + 4 : h, tw = th * 0.32;
      if (coHo && r() < 0.5) continue;
      g.beginPath(); g.moveTo(tx, tb - th); for (var q = 0; q < 6; q++) { var yq = tb - th + th * (q + 1) / 6; g.lineTo(tx + tw * (q + 1) / 6, yq); g.lineTo(tx + tw * (q + 0.5) / 12, yq - th * 0.06); } g.lineTo(tx, tb);
      for (q = 5; q >= 0; q--) { var yr = tb - th + th * (q + 1) / 6; g.lineTo(tx - tw * (q + 0.5) / 12, yr - th * 0.06); g.lineTo(tx - tw * (q + 1) / 6, yr); } g.fill(); }
    return c;
  };
})();
