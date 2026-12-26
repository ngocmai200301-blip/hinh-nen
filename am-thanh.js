/* Âm thanh nền tự tạo bằng trình duyệt (không cần file nhạc): gió, mưa, sóng, rừng, đêm, lửa, vũ trụ, thác. */
(function () {
  var ac = null, tong = null, dang = null, bang = [], hen = [], amLuong = 0.5;

  function nhieu(giay) {
    var n = ac.sampleRate * giay, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < n; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 * 0.6 + w * 0.4 * 0.25; }
    return b;
  }
  function nguonNhieu(loc, f, q, g) {
    var s = ac.createBufferSource(); s.buffer = nhieu(4); s.loop = true;
    var fl = ac.createBiquadFilter(); fl.type = loc; fl.frequency.value = f; fl.Q.value = q || 0.7;
    var ga = ac.createGain(); ga.gain.value = g;
    s.connect(fl); fl.connect(ga); ga.connect(tong); s.start(); bang.push(s, fl, ga);
    return { gain: ga, filter: fl };
  }
  function lfo(param, tan, sau, goc) {
    var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = tan; g.gain.value = sau;
    o.connect(g); g.connect(param); if (goc != null) param.value = goc; o.start(); bang.push(o, g);
  }
  function tieng(f1, f2, dai, to, kieu) {
    var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = kieu || 'sine'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dai);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(to, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dai);
    o.connect(g); g.connect(tong); o.start(t); o.stop(t + dai + 0.05);
  }
  function lap(fn, min, max) { var h = function () { fn(); hen.push(setTimeout(h, min + Math.random() * (max - min))); }; hen.push(setTimeout(h, min)); }

  var KIEU = {
    gio: function () { var n = nguonNhieu('bandpass', 400, 0.6, 0.5); lfo(n.filter.frequency, 0.08, 250, 450); lfo(n.gain.gain, 0.05, 0.25, 0.45); },
    mua: function () { nguonNhieu('highpass', 900, 0.5, 0.35); nguonNhieu('lowpass', 500, 0.5, 0.25); lap(function () { tieng(2400 + Math.random() * 2000, 900, 0.05, 0.03); }, 60, 260); },
    song: function () { var n = nguonNhieu('lowpass', 700, 0.5, 0.2); lfo(n.gain.gain, 0.09, 0.32, 0.38); lfo(n.filter.frequency, 0.09, 300, 650); },
    thac: function () { nguonNhieu('lowpass', 1400, 0.4, 0.55); nguonNhieu('bandpass', 300, 0.6, 0.3); },
    rung: function () { var n = nguonNhieu('bandpass', 500, 0.5, 0.12); lfo(n.gain.gain, 0.06, 0.06, 0.12);
      lap(function () { var f = 2500 + Math.random() * 2200, k = 2 + (Math.random() * 4 | 0); for (var i = 0; i < k; i++) (function (i) { setTimeout(function () { tieng(f, f * (0.75 + Math.random() * 0.5), 0.12, 0.05); }, i * 140); })(i); }, 2500, 7000); },
    dem: function () { nguonNhieu('lowpass', 300, 0.5, 0.08);
      lap(function () { for (var i = 0; i < 3; i++) (function (i) { setTimeout(function () { tieng(4300, 4200, 0.05, 0.035, 'triangle'); }, i * 70); })(i); }, 600, 1600);
      lap(function () { tieng(520, 420, 0.5, 0.025); }, 8000, 20000); },
    lua: function () { nguonNhieu('lowpass', 400, 0.5, 0.2); lap(function () { tieng(1800 + Math.random() * 3000, 300, 0.03, 0.08, 'square'); }, 80, 600); },
    'vu-tru': function () { [55, 82.5, 110, 164.8].forEach(function (f, i) { var o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = 0.05; o.connect(g); g.connect(tong); o.start(); bang.push(o, g); lfo(g.gain, 0.03 + i * 0.02, 0.04, 0.05); }); nguonNhieu('lowpass', 200, 0.5, 0.05); }
  };

  window.AmThanh = {
    bat: function (kieu) {
      try {
        if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); tong = ac.createGain(); tong.connect(ac.destination); }
        if (ac.state === 'suspended') ac.resume();
        this.tat(true); dang = KIEU[kieu] ? kieu : 'gio';
        tong.gain.setValueAtTime(0.0001, ac.currentTime); tong.gain.exponentialRampToValueAtTime(amLuong + 0.0001, ac.currentTime + 2.5);
        KIEU[dang](); return true;
      } catch (e) { return false; }
    },
    tat: function (nhanh) {
      hen.forEach(clearTimeout); hen = [];
      var cu = bang; bang = []; dang = null;
      if (!ac) return;
      if (!nhanh) { tong.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1); setTimeout(function () { cu.forEach(function (n) { try { n.stop && n.stop(); n.disconnect(); } catch (e) {} }); }, 1100); }
      else cu.forEach(function (n) { try { n.stop && n.stop(); n.disconnect(); } catch (e) {} });
    },
    dangPhat: function () { return dang; },
    amLuong: function (v) { amLuong = v; if (ac && dang) tong.gain.setTargetAtTime(v + 0.0001, ac.currentTime, 0.3); },
    chuong: function () { // tiếng chuông nhỏ khi tới giờ hoặc ngày quan trọng
      try { if (!ac) return; [880, 1318.5, 1760].forEach(function (f, i) { setTimeout(function () { tieng(f, f * 0.998, 1.6, 0.06); }, i * 180); }); } catch (e) {}
    }
  };
})();
