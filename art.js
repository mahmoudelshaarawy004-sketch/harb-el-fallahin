'use strict';
/* حرب الفلاحين — الرسم: كل الحاجات مرسومة بالكود، مفيش صور */
var AZ = window.AZ;
AZ.Art = (function () {
  var A = {};
  var TAU = Math.PI * 2;

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
  function shadow(ctx, x, y, rx, ry, a) {
    ctx.save(); ctx.globalAlpha = a == null ? 0.22 : a;
    ctx.fillStyle = '#1b1208'; ell(ctx, x, y, rx, ry); ctx.fill(); ctx.restore();
  }
  function line(ctx, x1, y1, x2, y2, w, color, cap) {
    ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = cap || 'round';
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  var THEME = {
    day:  { grass: '#6f9a44', grass2: '#628c3a', grass3: '#7ea84c', road: '#ddbc82', road2: '#c9a269', edge: '#a9834f', tint: 'rgba(255,220,150,0.05)', dark: 0 },
    dusk: { grass: '#5c8039', grass2: '#4f7132', grass3: '#6b9142', road: '#cf9f6a', road2: '#b58653', edge: '#8f6538', tint: 'rgba(255,120,50,0.12)', dark: 0.06 },
    night:{ grass: '#3d5730', grass2: '#334a28', grass3: '#476436', road: '#9c7f52', road2: '#856a42', edge: '#6b5433', tint: 'rgba(30,45,90,0.30)', dark: 0.18 }
  };
  A.theme = function (name) { return THEME[name] || THEME.day; };

  /* ================= الخلفية ================= */
  A.buildBackground = function (map) {
    var W = AZ.FIELD.w, H = AZ.FIELD.h;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var th = A.theme(map.theme);
    var rnd = AZ.rng(map.seed * 3 + 7);
    var i, x, y;

    ctx.fillStyle = th.grass; ctx.fillRect(0, 0, W, H);

    // بقع أرضية
    for (i = 0; i < 46; i++) {
      x = rnd() * W; y = rnd() * H;
      var rad = 40 + rnd() * 130;
      ctx.globalAlpha = 0.30 + rnd() * 0.3;
      ctx.fillStyle = i % 3 === 0 ? th.grass2 : th.grass3;
      ell(ctx, x, y, rad, rad * (0.5 + rnd() * 0.5)); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // خطوط حرث خفيفة
    ctx.globalAlpha = 0.10; ctx.strokeStyle = '#2f4a1f'; ctx.lineWidth = 3;
    for (i = 0; i < 24; i++) {
      var yy = (i * 74 + 30) % H;
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.bezierCurveTo(W * 0.3, yy + 20, W * 0.7, yy - 20, W, yy + 6); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // الطريق
    A.pathStroke(ctx, map, 92, th.edge, 0.9);
    A.pathStroke(ctx, map, 82, th.road, 1);
    A.pathStroke(ctx, map, 56, th.road2, 0.5);
    ctx.globalAlpha = 0.35; A.pathStroke(ctx, map, 30, th.road, 1); ctx.globalAlpha = 1;

    // حصى وحواف الطريق
    for (i = 0; i < 260; i++) {
      var t = rnd() * map.total;
      var p = AZ.pointAt(map.path, t);
      var off = (rnd() - 0.5) * 74;
      var nx = Math.cos(p.a + Math.PI / 2) * off, ny = Math.sin(p.a + Math.PI / 2) * off;
      ctx.globalAlpha = 0.10 + rnd() * 0.18;
      ctx.fillStyle = rnd() > 0.5 ? '#7a5a34' : '#fff2d0';
      ell(ctx, p.x + nx, p.y + ny, 2 + rnd() * 5, 1.6 + rnd() * 3.4); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // حواف grassy
    for (i = 0; i < 190; i++) {
      var t2 = rnd() * map.total;
      var p2 = AZ.pointAt(map.path, t2);
      var side = rnd() > 0.5 ? 1 : -1;
      var off2 = side * (44 + rnd() * 10);
      var gx = p2.x + Math.cos(p2.a + Math.PI / 2) * off2;
      var gy = p2.y + Math.sin(p2.a + Math.PI / 2) * off2;
      ctx.strokeStyle = th.grass3; ctx.lineWidth = 2.2; ctx.globalAlpha = 0.85;
      for (var k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.moveTo(gx + k * 3 - 3, gy);
        ctx.quadraticCurveTo(gx + k * 3 - 2, gy - 8, gx + k * 3 + 1, gy - 13); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // ديكور ثابت
    var anim = [];
    map.decor.forEach(function (d) {
      if (d.kind === 'palm') { anim.push(d); return; }
      A.decor(ctx, d, th, rnd, false);
    });

    // تظليل الجو
    if (th.dark > 0) { ctx.fillStyle = th.tint; ctx.fillRect(0, 0, W, H); }
    cv._animated = anim;
    return cv;
  };

  A.pathStroke = function (ctx, map, w, color, alpha) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color;
    ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(map.path[0].x, map.path[0].y);
    for (var i = 1; i < map.path.length; i += 2) ctx.lineTo(map.path[i].x, map.path[i].y);
    ctx.lineTo(map.path[map.path.length - 1].x, map.path[map.path.length - 1].y);
    ctx.stroke(); ctx.restore();
  };

  /* ================= الديكور ================= */
  A.decor = function (ctx, d, th, rnd, dynamic, time) {
    var s = d.s || 1;
    ctx.save();
    ctx.translate(d.x, d.y);
    if (d.kind === 'house') {
      shadow(ctx, 6, 4, 46 * s, 16 * s, 0.25);
      var w = 74 * s, h = 52 * s;
      ctx.fillStyle = '#c9a878'; rr(ctx, -w / 2, -h, w, h, 6); ctx.fill();
      ctx.fillStyle = '#b08e60'; rr(ctx, -w / 2, -h * 0.42, w, h * 0.42, 4); ctx.fill();
      ctx.fillStyle = '#a8814f'; rr(ctx, -w / 2, -h - 10 * s, w, 14 * s, 5); ctx.fill();
      // قبة
      ctx.fillStyle = '#d8c39a';
      ctx.beginPath(); ctx.ellipse(0, -h - 10 * s, w * 0.30, 26 * s, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#8d6a3e'; rr(ctx, -8 * s, -h - 6 * s, 16 * s, 20 * s, 3); ctx.fill();
      // شباك وضية
      ctx.fillStyle = th.dark > 0 ? '#ffcf72' : '#5a3a1e';
      rr(ctx, -w * 0.34, -h * 0.78, 15 * s, 15 * s, 3); ctx.fill();
      rr(ctx, w * 0.14, -h * 0.78, 15 * s, 15 * s, 3); ctx.fill();
      ctx.strokeStyle = '#7d5a34'; ctx.lineWidth = 2 * s;
      rr(ctx, -w / 2, -h, w, h, 6); ctx.stroke();
      // نخلة صغيرة جانب البيت
    } else if (d.kind === 'field') {
      var fw = 120 * s, fh = 76 * s;
      ctx.fillStyle = '#8a6b3c'; ctx.globalAlpha = 0.9; rr(ctx, -fw / 2, -fh / 2, fw, fh, 8); ctx.fill();
      ctx.globalAlpha = 1;
      for (var r = 0; r < 5; r++) {
        ctx.fillStyle = r % 2 ? '#5f8b39' : '#6f9c42';
        rr(ctx, -fw / 2 + 6, -fh / 2 + 8 + r * (fh - 14) / 5, fw - 12, (fh - 20) / 5 - 3, 3); ctx.fill();
      }
    } else if (d.kind === 'hay') {
      shadow(ctx, 3, 3, 22 * s, 8 * s, 0.22);
      ctx.fillStyle = '#d9b05c'; ell(ctx, 0, -12 * s, 22 * s, 16 * s); ctx.fill();
      ctx.fillStyle = '#c69a45'; ell(ctx, 0, -18 * s, 16 * s, 12 * s); ctx.fill();
      ctx.strokeStyle = '#a87f34'; ctx.lineWidth = 2;
      for (var q = -1; q <= 1; q++) { ctx.beginPath(); ctx.moveTo(q * 9 * s, -28 * s); ctx.lineTo(q * 9 * s, -2 * s); ctx.stroke(); }
    } else if (d.kind === 'tree') {
      shadow(ctx, 4, 4, 26 * s, 9 * s, 0.22);
      line(ctx, 0, 0, 0, -34 * s, 7 * s, '#6b4a2a');
      ctx.fillStyle = '#3f6b2b'; circle(ctx, 0, -44 * s, 24 * s); ctx.fill();
      ctx.fillStyle = '#4f8034'; circle(ctx, -8 * s, -52 * s, 16 * s); ctx.fill();
      ctx.fillStyle = '#5d9040'; circle(ctx, 9 * s, -48 * s, 13 * s); ctx.fill();
    } else if (d.kind === 'rock') {
      shadow(ctx, 2, 2, 16 * s, 6 * s, 0.2);
      ctx.fillStyle = '#9a9086'; ell(ctx, 0, -8 * s, 15 * s, 11 * s); ctx.fill();
      ctx.fillStyle = '#b3a89b'; ell(ctx, -3 * s, -11 * s, 9 * s, 6 * s); ctx.fill();
    } else if (d.kind === 'fence') {
      ctx.strokeStyle = '#8a6234'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
      for (var f = -2; f <= 2; f++) {
        ctx.beginPath(); ctx.moveTo(f * 14 * s, 0); ctx.lineTo(f * 14 * s, -26 * s); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-30 * s, -18 * s); ctx.lineTo(30 * s, -18 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-30 * s, -8 * s); ctx.lineTo(30 * s, -8 * s); ctx.stroke();
    } else if (d.kind === 'palm') {
      A.palm(ctx, d, time || 0, th);
    }
    ctx.restore();
  };

  A.palm = function (ctx, d, time, th) {
    var s = d.s || 1;
    var sway = Math.sin(time * 1.1 + d.seed) * 0.055;
    shadow(ctx, 8, 4, 24 * s, 8 * s, 0.25);
    ctx.save();
    ctx.rotate(d.r || 0);
    // الجذع
    ctx.strokeStyle = '#8a6234'; ctx.lineWidth = 11 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6 * s, -46 * s, 2 * s, -96 * s); ctx.stroke();
    ctx.strokeStyle = '#a37a45'; ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.moveTo(-2 * s, -6 * s); ctx.quadraticCurveTo(4 * s, -50 * s, 0, -92 * s); ctx.stroke();
    // السعف
    ctx.translate(2 * s, -96 * s);
    ctx.rotate(sway);
    for (var i = 0; i < 7; i++) {
      var ang = -Math.PI + i * (Math.PI / 6) + 0.12;
      ctx.save(); ctx.rotate(ang);
      ctx.fillStyle = i % 2 ? '#3f7a35' : '#4f8f3d';
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(26 * s, -10 * s, 52 * s, 6 * s);
      ctx.quadraticCurveTo(26 * s, 4 * s, 0, 5 * s);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#c98a2e';
    circle(ctx, 0, 0, 7 * s); ctx.fill();
    ctx.restore();
  };

  /* ================= بوابة العزبة والمدخل ================= */
  A.drawGate = function (ctx, map, time, themeName) {
    var g = map.gate;
    var a = Math.atan2(map.path[map.path.length - 1].y - map.path[map.path.length - 2].y,
                        map.path[map.path.length - 1].x - map.path[map.path.length - 2].x);
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(a + Math.PI / 2);
    // بيوت العزبة في الخلف
    ctx.save(); ctx.scale(0.9, 0.9);
    ctx.fillStyle = '#b8905f'; rr(ctx, -120, -34, 76, 62, 8); ctx.fill();
    ctx.fillStyle = '#a37d4d'; rr(ctx, 44, -34, 76, 62, 8); ctx.fill();
    ctx.fillStyle = '#d8c39a';
    ctx.beginPath(); ctx.ellipse(-82, -34, 24, 22, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(82, -34, 24, 22, 0, Math.PI, 0); ctx.fill();
    ctx.restore();
    // البوابة
    ctx.fillStyle = '#7a5230'; rr(ctx, -46, -96, 92, 96, 10); ctx.fill();
    ctx.fillStyle = '#5d3c20'; rr(ctx, -34, -78, 68, 78, 6); ctx.fill();
    ctx.strokeStyle = '#c99a4e'; ctx.lineWidth = 4;
    rr(ctx, -34, -78, 68, 78, 6); ctx.stroke();
    for (var i = -2; i <= 2; i++) line(ctx, i * 12, -76, i * 12, -2, 2.4, '#8a6134');
    // برجين
    [-58, 58].forEach(function (dx) {
      ctx.fillStyle = '#b98f5c'; rr(ctx, dx - 16, -112, 32, 112, 6); ctx.fill();
      ctx.fillStyle = '#d8c39a'; rr(ctx, dx - 20, -124, 40, 14, 5); ctx.fill();
      ctx.fillStyle = '#8a6234'; rr(ctx, dx - 4, -110, 8, 16, 3); ctx.fill();
    });
    // أعلام
    for (var f = 0; f < 2; f++) {
      var fx = f ? 58 : -58;
      var wav = Math.sin(time * 2 + f) * 5;
      ctx.fillStyle = f ? '#c9422c' : '#f5b93c';
      ctx.beginPath();
      ctx.moveTo(fx, -124); ctx.lineTo(fx + 26, -118 + wav); ctx.lineTo(fx, -106);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };

  A.drawEntry = function (ctx, map, time) {
    var e = map.entry;
    var a = Math.atan2(map.path[6].y - map.path[0].y, map.path[6].x - map.path[0].x);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a + Math.PI / 2);
    // علامة خشب
    ctx.fillStyle = '#8a6234'; rr(ctx, -34, -10, 8, 52, 3); ctx.fill();
    ctx.fillStyle = '#c9a066'; rr(ctx, -52, -46, 104, 40, 6); ctx.fill();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3; rr(ctx, -52, -46, 104, 40, 6); ctx.stroke();
    ctx.fillStyle = '#4a2f18';
    ctx.font = '900 22px Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('الطريق', 0, -25);
    ctx.restore();
  };

  return A;
})();

(function (A) {
  var AZ = window.AZ, TAU = Math.PI * 2;
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
  function line(ctx, x1, y1, x2, y2, w, c) { ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function shadow(ctx, x, y, rx, ry, a) { ctx.save(); ctx.globalAlpha = a == null ? 0.25 : a; ctx.fillStyle = '#20150a'; ell(ctx, x, y, rx, ry); ctx.fill(); ctx.restore(); }

  /* ================= مكان البرج ================= */
  A.spot = function (ctx, spot, time, state) {
    ctx.save(); ctx.translate(spot.x, spot.y);
    var busy = state === 'busy';
    ctx.globalAlpha = busy ? 0.55 : 1;
    // قاعدة حجرية
    ctx.fillStyle = '#8f7a5e'; ell(ctx, 0, 2, 34, 15); ctx.fill();
    ctx.fillStyle = '#a89173'; ell(ctx, 0, -1, 32, 14); ctx.fill();
    ctx.fillStyle = '#bfa887'; ell(ctx, 0, -4, 27, 11); ctx.fill();
    ctx.globalAlpha = 1;
    if (!busy) {
      var pulse = 0.5 + Math.sin(time * 3 + spot.id) * 0.5;
      ctx.strokeStyle = 'rgba(255,225,150,' + (0.35 + pulse * 0.4) + ')';
      ctx.lineWidth = 3; ctx.setLineDash([7, 7]);
      circle(ctx, 0, -4, 24 + pulse * 3); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,235,180,' + (0.5 + pulse * 0.4) + ')';
      ctx.font = '900 22px Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+', 0, -6);
    }
    ctx.restore();
  };

  /* ================= المصايد ================= */
  A.trap = function (ctx, tr, time, armed) {
    ctx.save(); ctx.translate(tr.x, tr.y);
    if (tr.kind === 'pit') {
      ctx.fillStyle = armed ? '#3a2614' : '#4b3a26';
      ell(ctx, 0, 0, 26, 15); ctx.fill();
      ctx.fillStyle = armed ? '#1d1108' : '#3a2c1c';
      ell(ctx, 0, -2, 21, 11); ctx.fill();
      ctx.strokeStyle = armed ? '#b9c6c9' : '#6a5a44'; ctx.lineWidth = 3;
      for (var i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * 10 - 4, 6); ctx.lineTo(i * 10, -9); ctx.lineTo(i * 10 + 4, 6); ctx.stroke();
      }
    } else {
      // برميل زيت
      ctx.fillStyle = armed ? '#4a3520' : '#3d3327';
      rr(ctx, -20, -22, 40, 26, 6); ctx.fill();
      ctx.fillStyle = armed ? '#6a4a24' : '#4d4234';
      ell(ctx, 0, -22, 20, 7); ctx.fill();
      ctx.fillStyle = armed ? '#f0a63c' : '#6b5b46';
      ell(ctx, 0, -23, 15, 5); ctx.fill();
      ctx.strokeStyle = '#2b1c0d'; ctx.lineWidth = 2.5; rr(ctx, -20, -22, 40, 26, 6); ctx.stroke();
      if (armed) {
        for (var s = 0; s < 3; s++) {
          var t = (time * 0.6 + s * 0.33) % 1;
          ctx.globalAlpha = (1 - t) * 0.5;
          ctx.fillStyle = '#cfd6d8'; circle(ctx, Math.sin(s * 2 + time) * 8, -26 - t * 26, 5 + t * 8); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  };

  /* ================= الأبراج ================= */
  A.tower = function (ctx, t, time) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(1.32, 1.32);
    var disabled = t.disabledUntil > (t._now || 0);
    ctx.globalAlpha = disabled ? 0.65 : 1;
    shadow(ctx, 4, 6, 34, 14, 0.28);
    if (t.type === 'archer') A.tArcher(ctx, t, time);
    else if (t.type === 'bomb') A.tBomb(ctx, t, time);
    else if (t.type === 'mage') A.tMage(ctx, t, time);
    else A.tBarracks(ctx, t, time);
    if (disabled) {
      ctx.globalAlpha = 0.8; ctx.strokeStyle = '#9fd4ff'; ctx.lineWidth = 2.5;
      circle(ctx, 0, -34, 30); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  A.tArcher = function (ctx, t, time) {
    var lv = t.level, h = 46 + lv * 14;
    // قواعد
    ctx.fillStyle = '#8a6234'; rr(ctx, -26, -8, 52, 12, 4); ctx.fill();
    ctx.fillStyle = '#a07a44';
    for (var i = -1; i <= 1; i += 2) line(ctx, i * 18, -6, i * 12, -h + 6, 6, '#8a6234');
    // منصة
    ctx.fillStyle = '#b98f5c'; rr(ctx, -30, -h - 6, 60, 14, 5); ctx.fill();
    ctx.fillStyle = '#c9a066'; rr(ctx, -30, -h - 6, 60, 6, 5); ctx.fill();
    // سور
    ctx.strokeStyle = '#8a6234'; ctx.lineWidth = 3;
    line(ctx, -28, -h - 16, 28, -h - 16, 3, '#8a6234');
    for (var b = -2; b <= 2; b++) line(ctx, b * 13, -h - 16, b * 13, -h - 6, 2.4, '#8a6234');
    // الرامي
    var ang = t.angle || 0;
    ctx.save(); ctx.translate(0, -h - 20);
    // جسم
    ctx.fillStyle = '#3d6b8c'; rr(ctx, -7, -14, 14, 18, 5); ctx.fill();
    ctx.fillStyle = '#e0b184'; circle(ctx, 0, -20, 7); ctx.fill();
    ctx.fillStyle = '#2f4a2a'; rr(ctx, -8, -26, 16, 7, 3); ctx.fill(); // طاقية
    // قوس
    ctx.save(); ctx.rotate(ang + Math.PI / 2);
    ctx.strokeStyle = '#7a4d22'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(0, 0, 14, -1.1, 1.1); ctx.stroke();
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(Math.cos(-1.1) * 14, Math.sin(-1.1) * 14);
    ctx.lineTo(Math.cos(1.1) * 14, Math.sin(1.1) * 14); ctx.stroke();
    ctx.restore();
    ctx.restore();
    if (lv >= 1) {
      // راية
      var wav = Math.sin(time * 3) * 3;
      line(ctx, 26, -h - 6, 26, -h - 56, 3, '#6b4a2a');
      ctx.fillStyle = '#c9422c';
      ctx.beginPath(); ctx.moveTo(26, -h - 56); ctx.lineTo(26 - 26, -h - 50 + wav); ctx.lineTo(26, -h - 38); ctx.closePath(); ctx.fill();
    }
    if (lv >= 2) {
      // برج حجر أعلى
      ctx.fillStyle = '#a89173'; rr(ctx, -18, -h - 34, 36, 16, 4); ctx.fill();
      ctx.fillStyle = '#c9b48c'; rr(ctx, -18, -h - 34, 36, 6, 4); ctx.fill();
      // شعلة
      var f = 0.6 + Math.sin(time * 9) * 0.2;
      ctx.fillStyle = 'rgba(255,170,60,' + f + ')'; circle(ctx, -30, -h - 20, 5); ctx.fill();
    }
  };

  A.tBomb = function (ctx, t, time) {
    var lv = t.level;
    var h = 34 + lv * 10;
    // جسم البرج
    ctx.fillStyle = '#9a8a72'; rr(ctx, -28, -h, 56, h + 6, 7); ctx.fill();
    ctx.fillStyle = '#b5a488'; rr(ctx, -28, -h, 56, h * 0.45, 7); ctx.fill();
    ctx.strokeStyle = '#6f5f48'; ctx.lineWidth = 2.5; rr(ctx, -28, -h, 56, h + 6, 7); ctx.stroke();
    // طوب
    ctx.globalAlpha = 0.25; ctx.strokeStyle = '#5b4c38'; ctx.lineWidth = 1.6;
    for (var y = -h + 12; y < 0; y += 12) line(ctx, -26, y, 26, y, 1.4, '#5b4c38');
    ctx.globalAlpha = 1;
    // المدفع
    ctx.save(); ctx.translate(0, -h - 4); ctx.rotate((t.angle || -Math.PI / 2) + Math.PI / 2);
    ctx.fillStyle = '#4b4b52'; rr(ctx, -8, -30, 16, 32, 6); ctx.fill();
    ctx.fillStyle = '#5f5f68'; rr(ctx, -8, -30, 16, 8, 4); ctx.fill();
    ctx.fillStyle = '#33333a'; circle(ctx, 0, -30, 7); ctx.fill();
    if (t.recoil > 0) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffd06a'; circle(ctx, 0, -34, 9 * t.recoil); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    // براميل بارود
    if (lv >= 1) {
      ctx.fillStyle = '#6b4a24'; rr(ctx, 22, -20, 14, 20, 4); ctx.fill();
      ctx.fillStyle = '#8a6234'; ell(ctx, 29, -20, 7, 3); ctx.fill();
    }
    if (lv >= 2) {
      ctx.fillStyle = '#c9422c'; rr(ctx, -40, -18, 14, 18, 4); ctx.fill();
      ctx.fillStyle = '#8a2a1a'; rr(ctx, -40, -12, 14, 4, 1); ctx.fill();
    }
  };

  A.tMage = function (ctx, t, time) {
    var lv = t.level;
    var h = 52 + lv * 16;
    // جسم مدور
    ctx.fillStyle = '#8d6f8f'; rr(ctx, -24, -h, 48, h + 4, 12); ctx.fill();
    ctx.fillStyle = '#a281a4'; rr(ctx, -24, -h, 48, h * 0.4, 12); ctx.fill();
    ctx.strokeStyle = '#5f4560'; ctx.lineWidth = 2.5; rr(ctx, -24, -h, 48, h + 4, 12); ctx.stroke();
    // قبة
    ctx.fillStyle = '#c9a3c9';
    ctx.beginPath(); ctx.ellipse(0, -h, 26, 22, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#8d6f8f';
    ctx.beginPath(); ctx.ellipse(0, -h, 26, 10, 0, Math.PI, 0); ctx.fill();
    // شبابيك مضيئة
    ctx.fillStyle = '#ffe08a';
    rr(ctx, -8, -h * 0.55, 16, 12, 4); ctx.fill();
    // كرة سحرية
    var glow = 0.6 + Math.sin(time * 3 + t.pulse) * 0.25;
    ctx.save();
    ctx.globalAlpha = glow * 0.5; ctx.fillStyle = '#8fd3ff'; circle(ctx, 0, -h - 22, 20); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#bfe9ff'; circle(ctx, 0, -h - 22, 9); ctx.fill();
    ctx.fillStyle = '#fff'; circle(ctx, -2, -h - 25, 3.5); ctx.fill();
    ctx.restore();
    // طلاسم بتلف
    for (var i = 0; i < 2 + lv; i++) {
      var a = time * 1.3 + i * (TAU / (2 + lv));
      var rx = 30, ry = 12;
      var px = Math.cos(a) * rx, py = -h - 22 + Math.sin(a) * ry;
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = i % 2 ? '#8fd3ff' : '#ffe08a';
      ctx.save(); ctx.translate(px, py); ctx.rotate(a);
      rr(ctx, -3, -3, 6, 6, 1); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (lv >= 2) {
      // قمة حجرية
      ctx.fillStyle = '#7d6280';
      ctx.beginPath(); ctx.moveTo(0, -h - 44); ctx.lineTo(12, -h - 26); ctx.lineTo(-12, -h - 26); ctx.closePath(); ctx.fill();
    }
  };

  A.tBarracks = function (ctx, t, time) {
    var lv = t.level;
    // عشة/ثكنة
    var w = 62, h = 40 + lv * 8;
    ctx.fillStyle = lv >= 2 ? '#a89173' : '#c9a066';
    rr(ctx, -w / 2, -h, w, h + 4, 6); ctx.fill();
    ctx.fillStyle = lv >= 2 ? '#c0aa88' : '#dbb47c';
    rr(ctx, -w / 2, -h, w, h * 0.35, 6); ctx.fill();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 2.5; rr(ctx, -w / 2, -h, w, h + 4, 6); ctx.stroke();
    // سقف
    ctx.fillStyle = '#8a5f30';
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 8, -h); ctx.lineTo(0, -h - 26); ctx.lineTo(w / 2 + 8, -h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a3733a';
    ctx.beginPath(); ctx.moveTo(-w / 2 - 8, -h); ctx.lineTo(0, -h - 26); ctx.lineTo(0, -h); ctx.closePath(); ctx.fill();
    // باب
    ctx.fillStyle = '#5d3c20'; rr(ctx, -10, -22, 20, 24, 4); ctx.fill();
    // علم
    var wav = Math.sin(time * 2.4) * 4;
    line(ctx, w / 2 - 4, -h - 20, w / 2 - 4, -h - 62, 3, '#6b4a2a');
    ctx.fillStyle = '#c9422c';
    ctx.beginPath(); ctx.moveTo(w / 2 - 4, -h - 62);
    ctx.lineTo(w / 2 - 30, -h - 56 + wav); ctx.lineTo(w / 2 - 4, -h - 46); ctx.closePath(); ctx.fill();
    if (lv >= 2) {
      // شرفات
      ctx.fillStyle = '#b5a488';
      for (var i = -2; i <= 2; i++) { rr(ctx, i * 12 - 5, -h - 34, 10, 10, 2); ctx.fill(); }
    }
    // رماح مسندة
    for (var s = 0; s < 3; s++) {
      line(ctx, -w / 2 + 6 + s * 5, 0, -w / 2 + 2 + s * 5, -26, 2.4, '#6b4a2a');
      ctx.fillStyle = '#b9c6c9'; circle(ctx, -w / 2 + 2 + s * 5, -27, 2.6); ctx.fill();
    }
  };
})(AZ.Art);

(function (A) {
  var TAU = Math.PI * 2;
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
  function line(ctx, x1, y1, x2, y2, w, c) { ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  function legs(ctx, phase, color, spread) {
    var sw = Math.sin(phase) * 4;
    line(ctx, -3, -10, -3 + sw, 0, 5, color);
    line(ctx, 3, -10, 3 - sw, 0, 5, color);
    void spread;
  }
  function bar(ctx, e) {
    if (e.hp >= e.maxHp) return;
    var w = 34, h = 5, y = -e.size * 2.5 - 10;
    ctx.fillStyle = 'rgba(20,12,6,.65)'; rr(ctx, -w / 2 - 1, y - 1, w + 2, h + 2, 3); ctx.fill();
    ctx.fillStyle = '#5a1d12'; rr(ctx, -w / 2, y, w, h, 2.5); ctx.fill();
    var p = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = p > 0.5 ? '#6fc44a' : p > 0.22 ? '#f5b93c' : '#e05a3a';
    rr(ctx, -w / 2, y, w * p, h, 2.5); ctx.fill();
  }

  A.enemy = function (ctx, e, time, now) {
    var s = (e.size || 16) / 16 * 1.12;
    ctx.save(); ctx.translate(e.x, e.y);
    if (e.flying) { ctx.globalAlpha = 0.22; ctx.fillStyle = '#1b1208'; ell(ctx, 4, 34, 12 * s, 5 * s); ctx.fill(); ctx.globalAlpha = 1; }
    else { ctx.globalAlpha = 0.25; ctx.fillStyle = '#1b1208'; ell(ctx, 3, 2, 12 * s, 5 * s); ctx.fill(); ctx.globalAlpha = 1; }
    var bob = e.flying ? Math.sin(time * 5 + e.phase) * 3 : Math.sin(time * 8 + e.phase) * 1.2;
    ctx.translate(0, bob);
    ctx.scale(s, s);
    if (e.flying) ctx.translate(0, -22);
    var hurt = e.hurtFlash > 0;
    var stunned = e.stunUntil > now;
    if (stunned) ctx.rotate(Math.sin(time * 18) * 0.08);
    var a = e.art;
    if (a === 'bandit') {
      legs(ctx, time * 9 + e.phase, '#3a3f55');
      ctx.fillStyle = hurt ? '#ffdcd0' : '#3a3f55'; rr(ctx, -8, -26, 16, 18, 5); ctx.fill();
      ctx.fillStyle = hurt ? '#ffdcd0' : '#4b5470'; rr(ctx, -8, -26, 16, 6, 4); ctx.fill();
      ctx.fillStyle = '#c99a6a'; circle(ctx, 0, -32, 7); ctx.fill();
      ctx.fillStyle = '#2b2f42'; rr(ctx, -8, -36, 16, 8, 4); ctx.fill(); // غطا راس
      ctx.fillStyle = '#e6e0cf'; rr(ctx, -6, -30, 12, 4, 2); ctx.fill();  // لثام
      ctx.strokeStyle = '#cfd6d8'; line(ctx, 8, -18, 16, -26, 2.4, '#cfd6d8'); // خنجر
    } else if (a === 'runner') {
      legs(ctx, time * 16 + e.phase, '#4a3a2a');
      ctx.fillStyle = hurt ? '#ffdcd0' : '#b8452e'; rr(ctx, -7, -24, 14, 16, 5); ctx.fill();
      ctx.fillStyle = '#e0b184'; circle(ctx, 0, -29, 6.5); ctx.fill();
      ctx.fillStyle = '#8a2a1a'; rr(ctx, -7, -33, 14, 6, 3); ctx.fill();
      ctx.strokeStyle = '#ffe0a0'; ctx.globalAlpha = 0.5;
      line(ctx, -14, -18, -6, -18, 1.6, '#ffe0a0'); line(ctx, -16, -12, -8, -12, 1.6, '#ffe0a0');
      ctx.globalAlpha = 1;
    } else if (a === 'armored') {
      legs(ctx, time * 7 + e.phase, '#4b4b52');
      ctx.fillStyle = hurt ? '#ffe4da' : '#6b6f78'; rr(ctx, -10, -28, 20, 20, 6); ctx.fill();
      ctx.fillStyle = '#8b909b'; rr(ctx, -10, -28, 20, 7, 5); ctx.fill();
      ctx.fillStyle = '#c9a06a'; circle(ctx, 0, -34, 7); ctx.fill();
      ctx.fillStyle = '#9aa1ab'; rr(ctx, -9, -40, 18, 8, 4); ctx.fill(); // خوذة
      ctx.fillStyle = '#7d838c'; ell(ctx, -12, -16, 6, 10); ctx.fill();   // درع
      ctx.strokeStyle = '#5c6169'; ctx.lineWidth = 2; ell(ctx, -12, -16, 6, 10); ctx.stroke();
    } else if (a === 'crow') {
      var flap = Math.sin(time * 16 + e.phase) * 0.7;
      ctx.fillStyle = '#22242c';
      ctx.save(); ctx.rotate(flap);
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(-20, -22, -26, -4); ctx.quadraticCurveTo(-14, -6, 0, 0); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.rotate(-flap);
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(20, -22, 26, -4); ctx.quadraticCurveTo(14, -6, 0, 0); ctx.fill();
      ctx.restore();
      ctx.fillStyle = hurt ? '#ffdcd0' : '#2c2f38'; ell(ctx, 0, -8, 10, 7); ctx.fill();
      ctx.fillStyle = '#2c2f38'; circle(ctx, 8, -14, 6); ctx.fill();
      ctx.fillStyle = '#f5b93c'; circle(ctx, 10, -15, 1.8); ctx.fill();
      ctx.fillStyle = '#e0a02a'; ctx.beginPath(); ctx.moveTo(13, -13); ctx.lineTo(19, -12); ctx.lineTo(13, -10); ctx.fill();
    } else if (a === 'thief') {
      legs(ctx, time * 10 + e.phase, '#2f3a2a');
      ctx.fillStyle = hurt ? '#ffdcd0' : '#e6dcc2'; rr(ctx, -7, -24, 14, 16, 5); ctx.fill();
      ctx.fillStyle = '#3a4a34'; rr(ctx, -7, -24, 14, 4, 2); ctx.fill();
      ctx.fillStyle = '#c99a6a'; circle(ctx, 0, -29, 6.5); ctx.fill();
      ctx.fillStyle = '#2b2f42'; rr(ctx, -7, -33, 14, 6, 3); ctx.fill();
      ctx.fillStyle = '#8a6a3a'; ell(ctx, -13, -18, 8, 9); ctx.fill(); // شوال
      ctx.strokeStyle = '#6b4a24'; ctx.lineWidth = 2; ell(ctx, -13, -18, 8, 9); ctx.stroke();
    } else if (a === 'healer') {
      legs(ctx, time * 7 + e.phase, '#2f4a34');
      ctx.fillStyle = hurt ? '#ffdcd0' : '#3f7a4a'; rr(ctx, -8, -26, 16, 18, 6); ctx.fill();
      ctx.fillStyle = '#2f5a38'; rr(ctx, -8, -26, 16, 6, 4); ctx.fill();
      ctx.fillStyle = '#c99a6a'; circle(ctx, 0, -32, 7); ctx.fill();
      ctx.fillStyle = '#e8f0d8'; rr(ctx, -7, -38, 14, 7, 3); ctx.fill();
      // فانوس
      ctx.globalAlpha = 0.45; ctx.fillStyle = '#ffe08a'; circle(ctx, 14, -18, 12); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffe08a'; rr(ctx, 10, -22, 8, 10, 2); ctx.fill();
      ctx.strokeStyle = '#6b4a24'; ctx.lineWidth = 2; line(ctx, 14, -22, 14, -28, 2, '#6b4a24');
    } else if (a === 'brute') {
      legs(ctx, time * 6 + e.phase, '#6b4a2a');
      ctx.fillStyle = hurt ? '#ffdcd0' : '#9a6a3c'; ell(ctx, 0, -22, 14, 15); ctx.fill();
      ctx.fillStyle = '#b57a45'; ell(ctx, 0, -28, 12, 10); ctx.fill();
      ctx.fillStyle = '#8a5a2f'; circle(ctx, 0, -34, 8); ctx.fill();
      ctx.fillStyle = '#3a2614'; rr(ctx, -8, -38, 16, 5, 2); ctx.fill();
      ctx.fillStyle = '#7a4a24'; circle(ctx, -16, -18, 6); ctx.fill(); circle(ctx, 16, -18, 6); ctx.fill();
      ctx.strokeStyle = '#ffe0a0'; ctx.globalAlpha = 0.4; line(ctx, -8, -34, -4, -34, 2, '#ffe0a0'); line(ctx, 4, -34, 8, -34, 2, '#ffe0a0'); ctx.globalAlpha = 1;
    } else if (a === 'warlock') {
      ctx.fillStyle = hurt ? '#ffdcd0' : '#5a3f7a';
      ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(11, 0); ctx.lineTo(-11, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6f4f92'; ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(0, 0); ctx.lineTo(-11, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1d1226'; circle(ctx, 0, -30, 7); ctx.fill();
      ctx.fillStyle = '#f5b93c'; circle(ctx, -2, -31, 1.8); ctx.fill(); circle(ctx, 3, -31, 1.8); ctx.fill();
      ctx.strokeStyle = '#6b4a24'; line(ctx, 12, 0, 12, -30, 2.6, '#6b4a24');
      ctx.globalAlpha = 0.5; ctx.fillStyle = '#c79bff'; circle(ctx, 12, -32, 9); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#e6ccff'; circle(ctx, 12, -32, 4.5); ctx.fill();
    } else if (a === 'bossChief') {
      legs(ctx, time * 5 + e.phase, '#2b2f42');
      ctx.fillStyle = hurt ? '#ffdcd0' : '#4b5470'; ell(ctx, 0, -26, 17, 20); ctx.fill();
      ctx.fillStyle = '#8a2a1a'; rr(ctx, -18, -26, 36, 8, 4); ctx.fill(); // حزام
      ctx.fillStyle = '#c99a6a'; circle(ctx, 0, -50, 10); ctx.fill();
      ctx.fillStyle = '#2b2f42'; rr(ctx, -11, -58, 22, 9, 4); ctx.fill();
      ctx.fillStyle = '#e6e0cf'; rr(ctx, -8, -46, 16, 5, 2); ctx.fill();
      // فأس
      line(ctx, 16, -46, 24, -8, 4, '#6b4a2a');
      ctx.fillStyle = '#b9c6c9'; ctx.beginPath(); ctx.moveTo(12, -50); ctx.lineTo(28, -44); ctx.lineTo(22, -32); ctx.lineTo(10, -38); ctx.fill();
      // عباية
      ctx.fillStyle = 'rgba(138,42,26,.55)';
      ctx.beginPath(); ctx.moveTo(-14, -40); ctx.lineTo(-26, -6); ctx.lineTo(-6, -6); ctx.closePath(); ctx.fill();
    } else if (a === 'bossCroc') {
      ctx.fillStyle = hurt ? '#ffdcd0' : '#4f7a3a';
      ell(ctx, 0, -22, 24, 20); ctx.fill();
      ctx.fillStyle = '#6b9a4a'; ell(ctx, 0, -30, 20, 12); ctx.fill();
      ctx.fillStyle = '#3f6530'; ell(ctx, 18, -30, 12, 8); ctx.fill(); // راس
      ctx.fillStyle = '#e8f0d8';
      for (var i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(10 + i * 4, -34); ctx.lineTo(12 + i * 4, -29); ctx.lineTo(14 + i * 4, -34); ctx.fill(); }
      ctx.fillStyle = '#f5b93c'; circle(ctx, 20, -34, 2); ctx.fill();
      ctx.fillStyle = '#3f6530';
      ctx.beginPath(); ctx.moveTo(-22, -20); ctx.lineTo(-40, -6); ctx.lineTo(-26, -4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8ab558';
      for (var k = 0; k < 4; k++) { circle(ctx, -8 + k * 7, -36, 3); ctx.fill(); }
    } else if (a === 'bossGhoul') {
      legs(ctx, time * 4 + e.phase, '#5a5f5a');
      ctx.fillStyle = hurt ? '#ffdcd0' : '#7d857d'; ell(ctx, 0, -30, 22, 24); ctx.fill();
      ctx.fillStyle = '#939c93'; ell(ctx, 0, -38, 18, 14); ctx.fill();
      ctx.fillStyle = '#6b726b'; circle(ctx, 0, -50, 12); ctx.fill();
      ctx.fillStyle = '#3a3f3a';
      ctx.beginPath(); ctx.moveTo(-10, -58); ctx.lineTo(-16, -70); ctx.lineTo(-4, -60); ctx.fill();
      ctx.beginPath(); ctx.moveTo(10, -58); ctx.lineTo(16, -70); ctx.lineTo(4, -60); ctx.fill();
      ctx.fillStyle = '#ff6a4a'; circle(ctx, -4, -52, 2.4); ctx.fill(); circle(ctx, 4, -52, 2.4); ctx.fill();
      ctx.fillStyle = '#e8f0d8';
      for (var g = 0; g < 4; g++) { ctx.beginPath(); ctx.moveTo(-6 + g * 4, -45); ctx.lineTo(-4 + g * 4, -40); ctx.lineTo(-2 + g * 4, -45); ctx.fill(); }
    } else if (a === 'bossHawk') {
      var flap2 = Math.sin(time * 13 + e.phase) * 0.85;
      ctx.fillStyle = '#1c1f26';
      ctx.save(); ctx.rotate(flap2);
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(-30, -34, -42, -6); ctx.quadraticCurveTo(-22, -10, 0, 0); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.rotate(-flap2);
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(30, -34, 42, -6); ctx.quadraticCurveTo(22, -10, 0, 0); ctx.fill();
      ctx.restore();
      ctx.fillStyle = hurt ? '#ffdcd0' : '#2c2f38'; ell(ctx, 0, -10, 14, 10); ctx.fill();
      ctx.fillStyle = '#2c2f38'; circle(ctx, 12, -18, 8); ctx.fill();
      ctx.fillStyle = '#ff5a3a'; circle(ctx, 15, -19, 2.4); ctx.fill();
      ctx.fillStyle = '#f5b93c'; ctx.beginPath(); ctx.moveTo(19, -17); ctx.lineTo(28, -15); ctx.lineTo(19, -12); ctx.fill();
    } else if (a === 'bossDrummer') {
      legs(ctx, time * 6 + e.phase, '#5a3f2a');
      ctx.fillStyle = hurt ? '#ffdcd0' : '#b8863f'; ell(ctx, 0, -26, 20, 20); ctx.fill();
      ctx.fillStyle = '#8a5a2a'; ell(ctx, 0, -24, 16, 16); ctx.fill();
      ctx.fillStyle = '#e8dcc0'; ell(ctx, 0, -24, 13, 13); ctx.fill();
      ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 2.4; ell(ctx, 0, -24, 13, 13); ctx.stroke();
      ctx.fillStyle = '#c99a6a'; circle(ctx, 0, -50, 9); ctx.fill();
      ctx.fillStyle = '#f5b93c'; rr(ctx, -10, -58, 20, 7, 3); ctx.fill();
      line(ctx, -14, -40, -24, -52, 3, '#8a6234');
      line(ctx, 14, -40, 24, -52, 3, '#8a6234');
    } else if (a === 'bossHawai') {
      ctx.fillStyle = hurt ? '#ffdcd0' : '#2f6b5a';
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(14, 0); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3f8a72'; ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, 0); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c99a6a'; circle(ctx, 0, -46, 9); ctx.fill();
      ctx.fillStyle = '#e8dcc0'; rr(ctx, -11, -56, 22, 9, 4); ctx.fill();
      ctx.fillStyle = '#8a2a1a'; rr(ctx, -11, -50, 22, 3, 1.5); ctx.fill();
      // تعبان على العصاية
      ctx.strokeStyle = '#8a6234'; line(ctx, 16, 0, 16, -40, 3, '#8a6234');
      ctx.strokeStyle = '#c9a02a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(16, -40); ctx.bezierCurveTo(26, -52, 8, -58, 16, -66); ctx.stroke();
      ctx.fillStyle = '#c9a02a'; circle(ctx, 16, -68, 5); ctx.fill();
      ctx.fillStyle = '#3a2614'; circle(ctx, 14, -69, 1.4); ctx.fill(); circle(ctx, 18, -69, 1.4); ctx.fill();
    }
    // وميض الضرب
    if (hurt) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.25; ctx.fillStyle = '#ff8a6a'; circle(ctx, 0, -20, 20); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    // تجميد
    if (e.slowUntil > now) {
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#9fd4ff';
      ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(16, -20); ctx.lineTo(0, 0); ctx.lineTo(-16, -20); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // نجوم الصدمة
    if (e.stunUntil > now) {
      ctx.save(); ctx.translate(e.x, e.y - e.size * 2.6 - 4);
      for (var st = 0; st < 3; st++) {
        var ang = time * 6 + st * 2.1;
        ctx.fillStyle = '#ffe08a';
        ctx.save(); ctx.translate(Math.cos(ang) * 12, Math.sin(ang) * 4); ctx.rotate(ang);
        ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(1.4, -1.4); ctx.lineTo(4, 0); ctx.lineTo(1.4, 1.4);
        ctx.lineTo(0, 4); ctx.lineTo(-1.4, 1.4); ctx.lineTo(-4, 0); ctx.lineTo(-1.4, -1.4); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.save(); ctx.translate(e.x, e.y); bar(ctx, e); ctx.restore();
  };

  /* ================= الجنود ================= */
  A.soldier = function (ctx, s, time, now) {
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.globalAlpha = 0.22; ctx.fillStyle = '#1b1208'; ell(ctx, 2, 2, 10, 4); ctx.fill(); ctx.globalAlpha = 1;
    if (!s.alive) {
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#c9b48c'; circle(ctx, 0, -6, 8); ctx.fill(); ctx.globalAlpha = 1;
      ctx.restore(); return;
    }
    var bob = Math.sin(time * 9 + s.phase) * 0.9;
    ctx.translate(0, bob);
    legs(ctx, time * 8 + s.phase, '#3f4a5a');
    ctx.fillStyle = s.hurtFlash > 0 ? '#ffdcd0' : '#4a6b8c'; rr(ctx, -7, -24, 14, 16, 5); ctx.fill();
    ctx.fillStyle = '#6b8cae'; rr(ctx, -7, -24, 14, 5, 3); ctx.fill();
    ctx.fillStyle = '#c99a6a'; circle(ctx, 0, -29, 6.4); ctx.fill();
    ctx.fillStyle = '#8b909b'; rr(ctx, -7, -35, 14, 7, 3); ctx.fill();
    line(ctx, 8, -20, 15, -30, 3, '#6b4a2a');
    ctx.fillStyle = '#b9c6c9'; circle(ctx, 15, -31, 3); ctx.fill();
    if (s.hp < s.maxHp) {
      ctx.fillStyle = 'rgba(20,12,6,.6)'; rr(ctx, -11, -44, 22, 4, 2); ctx.fill();
      ctx.fillStyle = '#6fc44a'; rr(ctx, -11, -44, 22 * (s.hp / s.maxHp), 4, 2); ctx.fill();
    }
    ctx.restore();
  };
})(AZ.Art);

(function (A) {
  var TAU = Math.PI * 2;
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
  function line(ctx, x1, y1, x2, y2, w, c) { ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  A.hero = function (ctx, h, time) {
    var id = h.id, def = h.def;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.scale(1.12, 1.12);
    ctx.globalAlpha = 0.26; ctx.fillStyle = '#1b1208'; ell(ctx, 3, 3, 18, 7); ctx.fill(); ctx.globalAlpha = 1;
    if (h.dead) {
      ctx.globalAlpha = 0.4; ctx.fillStyle = '#c9b48c'; circle(ctx, 0, -6, 10); ctx.fill(); ctx.globalAlpha = 1;
      ctx.restore(); return;
    }
    var bob = Math.sin(time * 3 + h.phase) * 1.6;
    ctx.translate(0, bob);
    if (h.dir < 0) ctx.scale(-1, 1);
    var atk = h.attackAnim || 0;
    var hurt = h.hurtFlash > 0;
    var skin = '#c98f5f';
    if (id === 'sha3rawy') {
      // رجلين
      line(ctx, -8, -16, -9, 0, 9, '#3a3f55');
      line(ctx, 8, -16, 9, 0, 9, '#3a3f55');
      ctx.fillStyle = '#2b2f42'; rr(ctx, -13, -4, 11, 6, 3); ctx.fill(); rr(ctx, 3, -4, 11, 6, 3); ctx.fill();
      // جسم عريض
      ctx.fillStyle = hurt ? '#ffd6c4' : skin;
      ctx.beginPath(); ctx.moveTo(-19, -44); ctx.lineTo(19, -44); ctx.lineTo(15, -14); ctx.lineTo(-15, -14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b57a4a';
      ctx.beginPath(); ctx.moveTo(-19, -44); ctx.lineTo(-6, -44); ctx.lineTo(-8, -14); ctx.lineTo(-15, -14); ctx.closePath(); ctx.fill();
      // صدر
      ctx.fillStyle = '#d9a06a'; ell(ctx, -7, -34, 7, 5); ctx.fill(); ell(ctx, 7, -34, 7, 5); ctx.fill();
      // ذراعين
      var punch = atk > 0 ? Math.sin(atk * Math.PI) : 0;
      line(ctx, -18, -40, -26 - punch * 4, -22, 9, hurt ? '#ffd6c4' : skin);
      line(ctx, 18, -40, 26 + punch * 16, -26 + punch * 6, 9, hurt ? '#ffd6c4' : skin);
      ctx.fillStyle = skin; circle(ctx, 26 + punch * 16, -26 + punch * 6, 6.5); ctx.fill();
      circle(ctx, -26 - punch * 4, -22, 6.5); ctx.fill();
      // راس أصلع + دقن
      ctx.fillStyle = skin; circle(ctx, 0, -54, 11); ctx.fill();
      ctx.fillStyle = '#e0b184'; ell(ctx, -4, -58, 5, 3.4); ctx.fill();
      ctx.fillStyle = '#3a2a1e';
      ctx.beginPath(); ctx.ellipse(0, -48, 10, 8, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#2b1f16'; rr(ctx, -8, -50, 16, 4, 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-5, -56, 3.5, 3); ctx.fillRect(2, -56, 3.5, 3);
      // وش ضربة
      if (punch > 0.4) {
        ctx.globalAlpha = 0.6; ctx.strokeStyle = '#ffe6a8'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(30, -26, 10 + punch * 8, -1.2, 1.2); ctx.stroke(); ctx.globalAlpha = 1;
      }
    } else if (id === 'mohamed') {
      line(ctx, -6, -16, -7, 0, 7, '#2f3a4a');
      line(ctx, 6, -16, 7, 0, 7, '#2f3a4a');
      ctx.fillStyle = '#2b2f42'; rr(ctx, -10, -4, 9, 5, 2); ctx.fill(); rr(ctx, 2, -4, 9, 5, 2); ctx.fill();
      // بالطو أبيض
      ctx.fillStyle = hurt ? '#fff' : '#eef2ee';
      ctx.beginPath(); ctx.moveTo(-12, -42); ctx.lineTo(12, -42); ctx.lineTo(15, -12); ctx.lineTo(-15, -12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2b3a4a';
      ctx.beginPath(); ctx.moveTo(-6, -42); ctx.lineTo(6, -42); ctx.lineTo(0, -26); ctx.closePath(); ctx.fill();
      // وش
      ctx.fillStyle = skin; circle(ctx, 0, -50, 9); ctx.fill();
      // شعر سبايكي
      ctx.fillStyle = '#1d1a1a';
      for (var sp = -3; sp <= 3; sp++) {
        ctx.beginPath(); ctx.moveTo(sp * 3 - 2, -57); ctx.lineTo(sp * 3, -66 - Math.abs(sp) * 1.5); ctx.lineTo(sp * 3 + 3, -56); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#1d1a1a'; ctx.fillRect(-5, -53, 3, 2.6); ctx.fillRect(2, -53, 3, 2.6);
      // سيجارة ودخان
      ctx.fillStyle = '#f5f0e0'; rr(ctx, 4, -46, 9, 2.6, 1); ctx.fill();
      ctx.fillStyle = '#ff7a3a'; circle(ctx, 13, -45, 1.6); ctx.fill();
      ctx.globalAlpha = 0.28; ctx.strokeStyle = '#dfe8e0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(14, -48);
      ctx.bezierCurveTo(20, -56, 10, -62, 16, -72); ctx.stroke(); ctx.globalAlpha = 1;
      // سيف
      var sl = atk > 0 ? Math.sin(atk * Math.PI) : 0;
      ctx.save(); ctx.translate(12, -30); ctx.rotate(-0.6 + sl * 2.2);
      ctx.fillStyle = '#d7e3e8'; rr(ctx, 0, -2, 42, 4, 2); ctx.fill();
      ctx.fillStyle = '#fff'; rr(ctx, 4, -1, 36, 1.6, 1); ctx.fill();
      ctx.fillStyle = '#8a6234'; rr(ctx, -8, -3, 10, 6, 2); ctx.fill();
      ctx.restore();
      if (sl > 0.3) {
        ctx.globalAlpha = 0.55; ctx.strokeStyle = '#b8ff9b'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(14, -30, 40, -1.4 + sl, 0.4 + sl); ctx.stroke(); ctx.globalAlpha = 1;
      }
    } else if (id === 'mazen') {
      line(ctx, -6, -14, -7, 0, 7, '#3f4a6a');
      line(ctx, 6, -14, 7, 0, 7, '#3f4a6a');
      ctx.fillStyle = '#2b2f42'; rr(ctx, -10, -4, 9, 5, 2); ctx.fill(); rr(ctx, 2, -4, 9, 5, 2); ctx.fill();
      // هودي
      ctx.fillStyle = hurt ? '#ffd6c4' : '#4a6bae';
      ctx.beginPath(); ctx.moveTo(-12, -40); ctx.lineTo(12, -40); ctx.lineTo(14, -10); ctx.lineTo(-14, -10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5f83c9'; rr(ctx, -12, -40, 24, 10, 5); ctx.fill();
      ctx.fillStyle = skin; circle(ctx, 0, -49, 9); ctx.fill();
      ctx.fillStyle = '#1d1a1a'; ctx.beginPath(); ctx.ellipse(0, -54, 10, 7, 0, Math.PI, 0); ctx.fill();
      // ابتسامة وعين
      ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, -47, 4, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = '#1d1a1a'; circle(ctx, -3.5, -51, 1.5); ctx.fill(); circle(ctx, 3.5, -51, 1.5); ctx.fill();
      // موبايل مضيء
      var glow = 0.55 + Math.sin(time * 4) * 0.25;
      ctx.globalAlpha = glow * 0.55; ctx.fillStyle = '#8fd3ff'; circle(ctx, 15, -28, 14); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#1d2630'; rr(ctx, 11, -34, 9, 15, 2); ctx.fill();
      ctx.fillStyle = '#bfe9ff'; rr(ctx, 12.5, -32, 6, 10, 1); ctx.fill();
      // شنطة بأنتينا
      ctx.fillStyle = '#8a6234'; rr(ctx, -22, -34, 10, 16, 3); ctx.fill();
      line(ctx, -18, -34, -18, -46, 2, '#8a6234');
      ctx.fillStyle = '#c9422c'; circle(ctx, -18, -47, 2.4); ctx.fill();
    } else if (id === 'khaled') {
      var run = Math.sin(time * 12 + h.phase) * 2;
      line(ctx, -6, -14, -7 + run, 0, 7, '#2f3a4a');
      line(ctx, 6, -14, 7 - run, 0, 7, '#2f3a4a');
      ctx.fillStyle = '#2b2f42'; rr(ctx, -10, -4, 9, 5, 2); ctx.fill(); rr(ctx, 2, -4, 9, 5, 2); ctx.fill();
      ctx.fillStyle = hurt ? '#a87050' : '#7a4f34';
      ctx.beginPath(); ctx.moveTo(-12, -40); ctx.lineTo(12, -40); ctx.lineTo(13, -12); ctx.lineTo(-13, -12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a5a3a'; rr(ctx, -12, -40, 24, 8, 4); ctx.fill();
      // حمالة قنابل
      ctx.fillStyle = '#4a3520';
      ctx.save(); ctx.rotate(0.5); rr(ctx, -16, -34, 32, 6, 3); ctx.fill(); ctx.restore();
      for (var gq = 0; gq < 3; gq++) { ctx.fillStyle = '#4b6b3a'; circle(ctx, -8 + gq * 8, -26 + gq * 3, 3.4); ctx.fill(); }
      ctx.fillStyle = hurt ? '#a87050' : '#7a4f34'; circle(ctx, 0, -49, 9); ctx.fill();
      ctx.fillStyle = '#1d1a1a'; ctx.beginPath(); ctx.ellipse(0, -55, 10, 6, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#c9422c'; rr(ctx, -10, -55, 20, 3.4, 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(-4.5, -51, 3, 2.6); ctx.fillRect(2, -51, 3, 2.6);
      // قنبلة في الإيد
      var thr = atk > 0 ? Math.sin(atk * Math.PI) : 0;
      ctx.fillStyle = '#4b6b3a'; circle(ctx, 16 + thr * 6, -30 - thr * 8, 5); ctx.fill();
      ctx.fillStyle = '#8a6234'; rr(ctx, 15 + thr * 6, -36 - thr * 8, 3, 3, 1); ctx.fill();
    } else if (id === 'mahrous') {
      line(ctx, -7, -14, -8, 0, 8, '#6b5a44');
      line(ctx, 7, -14, 8, 0, 8, '#6b5a44');
      ctx.fillStyle = '#4a3520'; rr(ctx, -11, -4, 10, 5, 2); ctx.fill(); rr(ctx, 1, -4, 10, 5, 2); ctx.fill();
      // جلابية
      ctx.fillStyle = hurt ? '#fff' : '#e8e2cf';
      ctx.beginPath(); ctx.moveTo(-13, -40); ctx.lineTo(13, -40); ctx.lineTo(17, -8); ctx.lineTo(-17, -8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d6cdb4'; rr(ctx, -13, -40, 26, 6, 3); ctx.fill();
      // وش + عمامة + دقن
      ctx.fillStyle = skin; circle(ctx, 0, -49, 9); ctx.fill();
      ctx.fillStyle = '#f0e8d8'; rr(ctx, -11, -58, 22, 8, 4); ctx.fill();
      ctx.fillStyle = '#e0d8c8'; rr(ctx, -11, -54, 22, 4, 2); ctx.fill();
      ctx.fillStyle = '#e8e8e8';
      ctx.beginPath(); ctx.ellipse(0, -44, 8, 6, 0, 0, Math.PI); ctx.fill();
      // فأس
      var ax = atk > 0 ? Math.sin(atk * Math.PI) : 0;
      ctx.save(); ctx.translate(14, -26); ctx.rotate(-0.3 + ax * 1.6);
      line(ctx, 0, 0, 0, -30, 4, '#8a6234');
      ctx.fillStyle = '#b9c6c9';
      ctx.beginPath(); ctx.moveTo(-2, -30); ctx.lineTo(14, -34); ctx.lineTo(14, -22); ctx.lineTo(-2, -24); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (id === 'nour') {
      line(ctx, -5, -14, -6, 0, 6, '#5a6b7a');
      line(ctx, 5, -14, 6, 0, 6, '#5a6b7a');
      ctx.fillStyle = '#3f4a5a'; rr(ctx, -9, -4, 8, 5, 2); ctx.fill(); rr(ctx, 1, -4, 8, 5, 2); ctx.fill();
      ctx.fillStyle = hurt ? '#fff' : '#f2f6f2';
      ctx.beginPath(); ctx.moveTo(-11, -40); ctx.lineTo(11, -40); ctx.lineTo(13, -10); ctx.lineTo(-13, -10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dfe8e0'; ctx.beginPath(); ctx.moveTo(-4, -40); ctx.lineTo(4, -40); ctx.lineTo(0, -28); ctx.closePath(); ctx.fill();
      // صليب أخضر
      ctx.fillStyle = '#4a9a5a'; rr(ctx, 8, -34, 3.4, 10, 1); ctx.fill(); rr(ctx, 5, -31, 10, 3.4, 1); ctx.fill();
      ctx.fillStyle = skin; circle(ctx, 0, -49, 9); ctx.fill();
      ctx.fillStyle = '#3a2a1e'; circle(ctx, 0, -60, 5); ctx.fill(); // كعكة شعر
      ctx.fillStyle = '#1d1a1a'; ctx.beginPath(); ctx.ellipse(0, -54, 10, 6, 0, Math.PI, 0); ctx.fill();
      // سماعة طبية
      ctx.strokeStyle = '#3a4a5a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -40, 7, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = '#8b909b'; circle(ctx, 6, -38, 2.4); ctx.fill();
      if (Math.sin(time * 2) > 0.6) {
        ctx.globalAlpha = 0.3; ctx.strokeStyle = '#8be08b'; ctx.lineWidth = 2.4;
        circle(ctx, 0, -30, 26 + Math.sin(time * 2) * 4); ctx.stroke(); ctx.globalAlpha = 1;
      }
    } else if (id === 'abbas') {
      line(ctx, -6, -14, -7, 0, 7, '#3a3f55');
      line(ctx, 6, -14, 7, 0, 7, '#3a3f55');
      ctx.fillStyle = '#2b1f16'; rr(ctx, -10, -4, 9, 5, 2); ctx.fill(); rr(ctx, 2, -4, 9, 5, 2); ctx.fill();
      ctx.fillStyle = hurt ? '#ffd6c4' : '#9aa8b8';
      ctx.beginPath(); ctx.moveTo(-11, -40); ctx.lineTo(11, -40); ctx.lineTo(12, -12); ctx.lineTo(-12, -12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c9422c'; line(ctx, 0, -40, 0, -26, 4, '#c9422c');
      ctx.fillStyle = skin; circle(ctx, 0, -49, 9); ctx.fill();
      ctx.fillStyle = '#2b1f16'; ctx.beginPath(); ctx.ellipse(0, -55, 10, 5, 0, Math.PI, 0); ctx.fill();
      // نضارة
      ctx.strokeStyle = '#2b1f16'; ctx.lineWidth = 1.8;
      circle(ctx, -3.6, -50, 3.4); ctx.stroke(); circle(ctx, 3.6, -50, 3.4); ctx.stroke();
      line(ctx, -0.2, -50, 0.2, -50, 1.6, '#2b1f16');
      // شنطة كتب
      ctx.fillStyle = '#8a6234'; rr(ctx, -22, -30, 11, 14, 3); ctx.fill();
      ctx.fillStyle = '#c9422c'; rr(ctx, -22, -30, 11, 4, 2); ctx.fill();
      var th2 = atk > 0 ? Math.sin(atk * Math.PI) : 0;
      ctx.fillStyle = '#fff8e6'; rr(ctx, 14 + th2 * 6, -34 - th2 * 6, 12, 9, 2); ctx.fill();
      ctx.strokeStyle = '#c9b48c'; ctx.lineWidth = 1.4; line(ctx, 20 + th2 * 6, -34 - th2 * 6, 20 + th2 * 6, -25 - th2 * 6, 1.4, '#c9b48c');
    }
    // هالة الشحنة
    if (h.charge >= 1) {
      ctx.globalAlpha = 0.35 + Math.sin(time * 6) * 0.2;
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3;
      circle(ctx, 0, -28, 40); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // شريط الصحة
    if (h.hp < h.maxHp) {
      ctx.save(); ctx.translate(h.x, h.y - 78);
      ctx.fillStyle = 'rgba(20,12,6,.6)'; rr(ctx, -22, -1, 44, 6, 3); ctx.fill();
      var p = h.hp / h.maxHp;
      ctx.fillStyle = p > 0.5 ? '#6fc44a' : p > 0.25 ? '#f5b93c' : '#e05a3a';
      rr(ctx, -22, 0, 44 * p, 5, 2.5); ctx.fill();
      ctx.restore();
    }
    void def;
  };

  /* ================= الحلفاء ================= */
  A.ally = function (ctx, a, time) {
    ctx.save(); ctx.translate(a.x, a.y);
    if (a.kind === 'falcon') {
      var flap = Math.sin(time * 14) * 0.7;
      ctx.globalAlpha = 0.18; ctx.fillStyle = '#1b1208'; ell(ctx, 2, 26, 10, 4); ctx.fill(); ctx.globalAlpha = 1;
      ctx.translate(0, Math.sin(time * 4) * 4);
      ctx.fillStyle = '#c9a066';
      ctx.save(); ctx.rotate(flap);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-18, -16, -26, 2); ctx.quadraticCurveTo(-12, -2, 0, 4); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.rotate(-flap);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(18, -16, 26, 2); ctx.quadraticCurveTo(12, -2, 0, 4); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#e0c08a'; ell(ctx, 0, 0, 9, 7); ctx.fill();
      ctx.fillStyle = '#e0c08a'; circle(ctx, 7, -6, 5); ctx.fill();
      ctx.fillStyle = '#2b1f16'; circle(ctx, 9, -7, 1.4); ctx.fill();
      ctx.fillStyle = '#f5b93c'; ctx.beginPath(); ctx.moveTo(11, -5); ctx.lineTo(16, -4); ctx.lineTo(11, -2); ctx.fill();
    } else if (a.kind === 'bigmonster') {
      ctx.globalAlpha = 0.24; ctx.fillStyle = '#1b1208'; ell(ctx, 3, 4, 22, 9); ctx.fill(); ctx.globalAlpha = 1;
      ctx.translate(0, Math.sin(time * 5) * 2);
      ctx.fillStyle = '#6b4a8a'; ell(ctx, 0, -20, 22, 22); ctx.fill();
      ctx.fillStyle = '#8a63ad'; ell(ctx, 0, -26, 18, 14); ctx.fill();
      ctx.fillStyle = '#4a3060';
      for (var i = -2; i <= 2; i++) { circle(ctx, i * 7, -34, 4); ctx.fill(); }
      ctx.fillStyle = '#fff'; circle(ctx, -6, -24, 4); ctx.fill(); circle(ctx, 6, -24, 4); ctx.fill();
      ctx.fillStyle = '#1d1226'; circle(ctx, -5, -24, 2); ctx.fill(); circle(ctx, 7, -24, 2); ctx.fill();
      ctx.fillStyle = '#2b1f16'; ctx.beginPath(); ctx.ellipse(0, -16, 7, 4, 0, 0, Math.PI); ctx.fill();
    } else {
      // وحش صغير
      ctx.globalAlpha = 0.2; ctx.fillStyle = '#1b1208'; ell(ctx, 2, 2, 9, 4); ctx.fill(); ctx.globalAlpha = 1;
      ctx.translate(0, Math.sin(time * 8 + a.phase) * 1.4);
      ctx.fillStyle = '#6b8a4a'; ell(ctx, 0, -10, 11, 10); ctx.fill();
      ctx.fillStyle = '#8aa85f'; ell(ctx, 0, -14, 8, 6); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, -3.5, -13, 2.6); ctx.fill(); circle(ctx, 3.5, -13, 2.6); ctx.fill();
      ctx.fillStyle = '#1d1226'; circle(ctx, -3.5, -13, 1.3); ctx.fill(); circle(ctx, 3.5, -13, 1.3); ctx.fill();
      ctx.fillStyle = '#2b1f16'; rr(ctx, -3, -8, 6, 2, 1); ctx.fill();
    }
    ctx.restore();
  };
})(AZ.Art);

(function (A) {
  var TAU = Math.PI * 2;
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  A.projectile = function (ctx, p, time) {
    ctx.save();
    if (p.kind === 'arrow') {
      var a = p.a || 0;
      ctx.translate(p.x, p.y); ctx.rotate(a);
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(6, 0); ctx.stroke();
      ctx.fillStyle = '#cfd6d8';
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(3, -3); ctx.lineTo(3, 3); ctx.fill();
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-16, -3); ctx.moveTo(-12, 0); ctx.lineTo(-16, 3); ctx.stroke();
    } else if (p.kind === 'bomb' || p.kind === 'grenade') {
      var h = p.h || 0;
      ctx.globalAlpha = 0.22; ctx.fillStyle = '#1b1208';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 6, 3, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      var y = p.y - h;
      ctx.fillStyle = p.kind === 'grenade' ? '#4b6b3a' : '#3a3a42';
      circle(ctx, p.x, y, p.kind === 'grenade' ? 5 : 6.5); ctx.fill();
      ctx.fillStyle = '#5f5f68'; circle(ctx, p.x - 1.5, y - 2, 2); ctx.fill();
      ctx.strokeStyle = '#8a6234'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p.x + 3, y - 4); ctx.lineTo(p.x + 6, y - 8); ctx.stroke();
      ctx.fillStyle = '#ffd06a'; circle(ctx, p.x + 6, y - 9, 1.8); ctx.fill();
    } else if (p.kind === 'book') {
      ctx.translate(p.x, p.y); ctx.rotate(time * 12);
      ctx.fillStyle = '#fff8e6'; rr(ctx, -6, -5, 12, 10, 2); ctx.fill();
      ctx.strokeStyle = '#c9b48c'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(0, 5); ctx.stroke();
    } else if (p.kind === 'dark') {
      ctx.globalAlpha = 0.4; ctx.fillStyle = '#8a4aff'; circle(ctx, p.x, p.y, 9); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#c79bff'; circle(ctx, p.x, p.y, 4.5); ctx.fill();
    } else {
      // كرة سحرية
      ctx.globalAlpha = 0.45; ctx.fillStyle = p.magic ? '#8fd3ff' : '#ffd06a';
      circle(ctx, p.x, p.y, 11); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = p.magic ? '#d8f2ff' : '#fff3c4'; circle(ctx, p.x, p.y, 5); ctx.fill();
    }
    ctx.restore();
  };

  A.text = function (ctx, t) {
    var k = 1 - t.t / t.life;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.6);
    ctx.font = '900 17px Cairo, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,12,6,.65)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  };

  A.effect = function (ctx, fx, time) {
    var p = fx.t / fx.life;
    var k = Math.max(0, 1 - p);
    ctx.save();
    if (fx.kind === 'boom') {
      ctx.globalAlpha = k * 0.75; ctx.fillStyle = fx.color;
      circle(ctx, fx.x, fx.y, fx.r * (0.35 + p * 0.9)); ctx.fill();
      ctx.globalAlpha = k * 0.55; ctx.fillStyle = '#fff3c4';
      circle(ctx, fx.x, fx.y, fx.r * (0.2 + p * 0.5)); ctx.fill();
      for (var i = 0; i < 5; i++) {
        var ang = i * 1.25 + fx.seed;
        ctx.globalAlpha = k * 0.5; ctx.fillStyle = '#8a7a66';
        circle(ctx, fx.x + Math.cos(ang) * fx.r * p, fx.y + Math.sin(ang) * fx.r * p - p * 20, 7 * (1 - p) + 2); ctx.fill();
      }
    } else if (fx.kind === 'ring') {
      ctx.globalAlpha = k * 0.8; ctx.strokeStyle = fx.color; ctx.lineWidth = 4 * k + 1;
      circle(ctx, fx.x, fx.y, fx.r * (0.3 + p * 1.1)); ctx.stroke();
    } else if (fx.kind === 'spark') {
      ctx.globalAlpha = k; ctx.fillStyle = fx.color;
      for (var s = 0; s < fx.n; s++) {
        var a2 = fx.seed + s * (TAU / fx.n);
        circle(ctx, fx.x + Math.cos(a2) * 16 * p, fx.y + Math.sin(a2) * 16 * p, 2.6 * k); ctx.fill();
      }
    } else if (fx.kind === 'dust' || fx.kind === 'death') {
      ctx.globalAlpha = k * 0.6; ctx.fillStyle = fx.kind === 'death' ? '#c9b48c' : '#a89070';
      for (var d = 0; d < fx.n; d++) {
        var ad = fx.seed + d * (TAU / fx.n);
        circle(ctx, fx.x + Math.cos(ad) * fx.r * p, fx.y + Math.sin(ad) * fx.r * p * 0.6 - p * 8, 6 * k + 1.5); ctx.fill();
      }
    } else if (fx.kind === 'slash') {
      ctx.globalAlpha = k * 0.9; ctx.strokeStyle = fx.color; ctx.lineWidth = 5 * k + 1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(fx.x, fx.y, 26, fx.a - 0.9, fx.a + 0.9); ctx.stroke();
    } else if (fx.kind === 'heal') {
      ctx.globalAlpha = k * 0.7; ctx.strokeStyle = '#8be08b'; ctx.lineWidth = 3;
      circle(ctx, fx.x, fx.y, fx.r * (0.2 + p)); ctx.stroke();
      ctx.fillStyle = '#b8ff9b';
      for (var hh = 0; hh < 3; hh++) {
        var hy = fx.y - p * 40 - hh * 12;
        ctx.globalAlpha = k * 0.8;
        ctx.fillRect(fx.x - 2 + hh * 8, hy, 4, 12); ctx.fillRect(fx.x - 6 + hh * 8, hy + 4, 12, 4);
      }
    } else if (fx.kind === 'muzzle') {
      ctx.globalAlpha = k; ctx.fillStyle = fx.color;
      ctx.translate(fx.x, fx.y); ctx.rotate(fx.a);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -5); ctx.lineTo(20, 0); ctx.lineTo(16, 5); ctx.closePath(); ctx.fill();
    } else if (fx.kind === 'bolt') {
      ctx.globalAlpha = k; ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 6 * k + 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(fx.x + 12, fx.y - 340);
      var yy = fx.y - 340;
      while (yy < fx.y) {
        yy += 40;
        ctx.lineTo(fx.x + (Math.random() - 0.5) * 46, yy);
      }
      ctx.stroke();
      ctx.globalAlpha = k * 0.5; ctx.fillStyle = '#8fd3ff';
      circle(ctx, fx.x, fx.y, fx.r * (0.3 + p)); ctx.fill();
    } else if (fx.kind === 'frost') {
      ctx.globalAlpha = k * 0.35; ctx.fillStyle = '#bfe9ff'; ctx.fillRect(0, 0, 1000, 1600);
      ctx.globalAlpha = k * 0.5; ctx.strokeStyle = '#e8f8ff'; ctx.lineWidth = 3;
      for (var fr = 0; fr < 14; fr++) {
        var fxp = (fr * 137 + fx.seed * 60) % 1000, fyp = (fr * 233) % 1600;
        circle(ctx, fxp, fyp, 20 * (1 - p) + 6); ctx.stroke();
      }
    } else if (fx.kind === 'quake') {
      ctx.globalAlpha = k * 0.8; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 6 * k;
      circle(ctx, fx.x, fx.y, fx.r * p); ctx.stroke();
      ctx.strokeStyle = 'rgba(90,60,30,.55)'; ctx.lineWidth = 3 * k;
      for (var cr = 0; cr < 6; cr++) {
        var ca = cr * 1.05 + fx.seed;
        ctx.beginPath(); ctx.moveTo(fx.x, fx.y);
        ctx.lineTo(fx.x + Math.cos(ca) * fx.r * p * 0.9, fx.y + Math.sin(ca) * fx.r * p * 0.9); ctx.stroke();
      }
    } else if (fx.kind === 'cloud') {
      ctx.globalAlpha = 0.22 * (0.4 + Math.sin(time * 2 + fx.seed) * 0.2 + 0.4);
      ctx.fillStyle = fx.color;
      for (var c2 = 0; c2 < 7; c2++) {
        var ca2 = c2 * 0.9 + fx.seed;
        circle(ctx, fx.x + Math.cos(ca2) * fx.r * 0.55, fx.y + Math.sin(ca2) * fx.r * 0.4, fx.r * 0.45); ctx.fill();
      }
    } else if (fx.kind === 'pit') {
      ctx.globalAlpha = 0.55; ctx.fillStyle = '#2b1a0c';
      ctx.beginPath(); ctx.ellipse(fx.x, fx.y, fx.r * 0.75, fx.r * 0.4, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.8; ctx.strokeStyle = '#8a6234'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(fx.x, fx.y, fx.r * 0.75, fx.r * 0.4, 0, 0, TAU); ctx.stroke();
    } else if (fx.kind === 'books') {
      ctx.globalAlpha = k;
      for (var b = 0; b < 9; b++) {
        var ba = b * 0.7 + fx.seed;
        ctx.save();
        ctx.translate(fx.x + Math.cos(ba) * fx.r * p, fx.y + Math.sin(ba) * fx.r * 0.7 * p);
        ctx.rotate(ba + p * 6);
        ctx.fillStyle = b % 2 ? '#fff8e6' : '#c9422c';
        rr(ctx, -5, -4, 10, 8, 1.5); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  };
})(AZ.Art);

(function (A) {
  var TAU = Math.PI * 2;
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }

  /* لوحة الغلاف: الأربعة أبطال قدام العزبة وقت الغروب */
  A.poster = function (ctx, w, h, time, opts) {
    opts = opts || {};
    var S = Math.max(w / 1000, h / 1600);
    ctx.save();
    ctx.translate((w - 1000 * S) / 2, (h - 1600 * S) / 2);
    ctx.scale(S, S);

    // سما
    var sky = ctx.createLinearGradient(0, 0, 0, 1000);
    sky.addColorStop(0, '#2a1a3a');
    sky.addColorStop(0.35, '#7a3a3a');
    sky.addColorStop(0.62, '#d4703a');
    sky.addColorStop(0.82, '#f2a83f');
    sky.addColorStop(1, '#f7c96a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 1600);

    // شمس
    var sunX = 520, sunY = 720, sunR = 250;
    var glow = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, sunR * 2.1);
    glow.addColorStop(0, 'rgba(255,220,140,.85)');
    glow.addColorStop(0.4, 'rgba(255,170,70,.30)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow; circle(ctx, sunX, sunY, sunR * 2.1); ctx.fill();
    ctx.fillStyle = '#ffd98a'; circle(ctx, sunX, sunY, sunR); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,190,.55)'; circle(ctx, sunX, sunY, sunR * 0.72); ctx.fill();

    // سحاب طويل
    ctx.globalAlpha = 0.20; ctx.fillStyle = '#3a2030';
    for (var c = 0; c < 5; c++) {
      var cy = 180 + c * 120, cw = 520 + c * 90;
      ell(ctx, 500 + Math.sin(c * 2) * 120, cy, cw, 22 + c * 6); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // قرية في الخلف
    ctx.fillStyle = '#5a2f22';
    ctx.fillRect(0, 900, 1000, 90);
    var houses = [[90, 150, 78], [250, 120, 60], [420, 170, 88], [610, 130, 64], [780, 160, 80], [900, 110, 56]];
    houses.forEach(function (hs) {
      var hx = hs[0], hw = hs[1], hh = hs[2];
      ctx.fillStyle = '#5a2f22';
      rr(ctx, hx, 900 - hh, hw, hh, 6); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hx + hw / 2, 900 - hh, hw * 0.34, hh * 0.42, 0, Math.PI, 0); ctx.fill();
    });
    // مأذنة
    ctx.fillStyle = '#4a2519';
    rr(ctx, 690, 700, 34, 200, 6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(690, 700); ctx.lineTo(707, 655); ctx.lineTo(724, 700); ctx.fill();
    ctx.fillStyle = '#ffcf72'; rr(ctx, 698, 760, 16, 22, 4); ctx.fill();
    // نخيل بعيد
    for (var p = 0; p < 9; p++) {
      var px = 40 + p * 118, ph = 120 + (p % 3) * 40;
      ctx.strokeStyle = '#4a2519'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, 900); ctx.quadraticCurveTo(px + 8, 900 - ph * 0.6, px + 2, 900 - ph); ctx.stroke();
      ctx.fillStyle = '#4a2519';
      for (var f = 0; f < 6; f++) {
        var fa = -Math.PI + f * 0.52;
        ctx.beginPath(); ctx.moveTo(px + 2, 900 - ph);
        ctx.quadraticCurveTo(px + 2 + Math.cos(fa) * 30, 900 - ph + Math.sin(fa) * 26,
                             px + 2 + Math.cos(fa) * 56, 900 - ph + Math.sin(fa) * 40 + 8);
        ctx.quadraticCurveTo(px + 2 + Math.cos(fa) * 26, 900 - ph + Math.sin(fa) * 14, px + 2, 900 - ph);
        ctx.fill();
      }
    }

    // أرض
    var ground = ctx.createLinearGradient(0, 940, 0, 1600);
    ground.addColorStop(0, '#8a5a2f');
    ground.addColorStop(0.45, '#5e3a1e');
    ground.addColorStop(1, '#241408');
    ctx.fillStyle = ground; ctx.fillRect(0, 940, 1000, 660);

    // طريق ترابي للعين
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#a06a38';
    ctx.beginPath(); ctx.moveTo(440, 940); ctx.lineTo(560, 940); ctx.lineTo(880, 1600); ctx.lineTo(120, 1600); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#c98a4a';
    ctx.beginPath(); ctx.moveTo(470, 940); ctx.lineTo(530, 940); ctx.lineTo(700, 1600); ctx.lineTo(300, 1600); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;

    // نخيل قدام على الجناب
    A.coverPalm(ctx, 90, 1250, 1.7, time, '#2b160d');
    A.coverPalm(ctx, 915, 1320, 1.9, time, '#2b160d');

    // غبار وشرار
    ctx.globalAlpha = 0.55;
    for (var e = 0; e < 34; e++) {
      var ex = (e * 137 + 40) % 1000;
      var ey = 600 + ((e * 219) % 800) - (time * 12 + e * 7) % 120;
      ctx.fillStyle = e % 3 ? '#ffcf72' : '#ff9a5a';
      circle(ctx, ex, ey, 1.6 + (e % 4) * 0.9); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // الأبطال: مازن ورا، محمد، خالد، والشعراوي قدام
    A.bustMazen(ctx, 545, 1010, 1.05, time);
    A.bustMohamed(ctx, 400, 1035, 1.18, time);
    A.bustKhaled(ctx, 690, 1040, 1.12, time);
    A.bustSha3rawy(ctx, 300, 1085, 1.42, time);

    // تعتيم تحت
    var vig = ctx.createLinearGradient(0, 1080, 0, 1600);
    vig.addColorStop(0, 'rgba(18,10,5,0)');
    vig.addColorStop(0.45, 'rgba(18,10,5,.75)');
    vig.addColorStop(1, 'rgba(14,8,4,.97)');
    ctx.fillStyle = vig; ctx.fillRect(0, 1080, 1000, 520);

    // إطار خفيف
    ctx.globalAlpha = 0.5; ctx.strokeStyle = 'rgba(245,185,60,.25)'; ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, 972, 1572);
    ctx.globalAlpha = 1;
    ctx.restore();
    void opts;
  };

  A.coverPalm = function (ctx, x, y, s, time, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    var sway = Math.sin(time * 0.9 + x) * 0.05;
    ctx.strokeStyle = color; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -80, 0, -170); ctx.stroke();
    ctx.translate(0, -170); ctx.rotate(sway);
    for (var i = 0; i < 8; i++) {
      var a = -Math.PI + i * (Math.PI / 7) + 0.08;
      ctx.save(); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(40, -18, 86, 10);
      ctx.quadraticCurveTo(42, 6, 0, 10);
      ctx.closePath(); ctx.fillStyle = color; ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };
})(AZ.Art);

(function (A) {
  var TAU = Math.PI * 2;
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
  function line(ctx, x1, y1, x2, y2, w, c) { ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  A.bustSha3rawy = function (ctx, x, y, s, time) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    var skin = '#b9764a', skin2 = '#cf8b58', dark = '#7d4a2c';
    var br = 1 + Math.sin(time * 1.6) * 0.012;
    ctx.scale(1, br);
    // ظهر عريض
    ctx.fillStyle = '#3a2416';
    ctx.beginPath();
    ctx.moveTo(-74, 0); ctx.lineTo(-96, -120); ctx.quadraticCurveTo(-70, -160, 0, -166);
    ctx.quadraticCurveTo(70, -160, 96, -120); ctx.lineTo(74, 0); ctx.closePath(); ctx.fill();
    // جسم
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-60, 0); ctx.lineTo(-76, -118); ctx.quadraticCurveTo(-58, -152, 0, -156);
    ctx.quadraticCurveTo(58, -152, 76, -118); ctx.lineTo(60, 0); ctx.closePath(); ctx.fill();
    // صدر
    ctx.fillStyle = skin2;
    ell(ctx, -30, -112, 26, 18); ctx.fill(); ell(ctx, 30, -112, 26, 18); ctx.fill();
    // عضلات بطن
    ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.globalAlpha = 0.5;
    line(ctx, -26, -84, 26, -84, 3, dark); line(ctx, -22, -60, 22, -60, 3, dark); line(ctx, 0, -96, 0, -52, 3, dark);
    ctx.globalAlpha = 1;
    // صديري مقطّع
    ctx.fillStyle = '#4a3220';
    ctx.beginPath(); ctx.moveTo(-64, -4); ctx.lineTo(-72, -96); ctx.lineTo(-42, -100); ctx.lineTo(-30, -20); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(64, -4); ctx.lineTo(72, -96); ctx.lineTo(42, -100); ctx.lineTo(30, -20); ctx.closePath(); ctx.fill();
    // ذراعين
    ctx.fillStyle = skin;
    // يمين (مرفوعة)
    ctx.save(); ctx.translate(-70, -120); ctx.rotate(-0.5 + Math.sin(time * 1.4) * 0.03);
    rr(ctx, -20, -10, 40, 96, 22); ctx.fill();
    ctx.fillStyle = skin2; circle(ctx, 0, 92, 30); ctx.fill();
    ctx.fillStyle = dark; ctx.globalAlpha = 0.35; circle(ctx, -8, 96, 18); ctx.fill(); ctx.globalAlpha = 1;
    ctx.restore();
    // شمال (قبضة قدام)
    ctx.save(); ctx.translate(66, -110); ctx.rotate(0.35);
    rr(ctx, -18, -8, 38, 88, 20); ctx.fill();
    ctx.fillStyle = skin2; circle(ctx, 2, 86, 28); ctx.fill();
    ctx.restore();
    // رقبة
    ctx.fillStyle = dark; rr(ctx, -18, -178, 36, 26, 10); ctx.fill();
    // راس أصلع
    ctx.fillStyle = skin; circle(ctx, 0, -206, 40); ctx.fill();
    ctx.fillStyle = skin2; ell(ctx, -10, -222, 22, 14); ctx.fill();
    // دقن
    ctx.fillStyle = '#241812';
    ctx.beginPath(); ctx.ellipse(0, -190, 34, 34, 0, 0.05, Math.PI - 0.05); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -196, 30, 18, 0, 0.15, Math.PI - 0.15); ctx.fill();
    // حواجب وعيون
    ctx.fillStyle = '#241812'; rr(ctx, -26, -222, 20, 5, 2); ctx.fill(); rr(ctx, 6, -222, 20, 5, 2); ctx.fill();
    ctx.fillStyle = '#fff8e6'; ell(ctx, -14, -211, 6, 4.4); ctx.fill(); ell(ctx, 15, -211, 6, 4.4); ctx.fill();
    ctx.fillStyle = '#2a190f'; circle(ctx, -13, -211, 2.6); ctx.fill(); circle(ctx, 16, -211, 2.6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)'; circle(ctx, -14.5, -212.5, 1); ctx.fill(); circle(ctx, 14.5, -212.5, 1); ctx.fill();
    ctx.fillStyle = 'rgba(120,70,40,.45)'; ell(ctx, 1, -200, 6, 4); ctx.fill();
    // ضوء حافة
    ctx.globalAlpha = 0.75; ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -206, 40, -1.5, -0.2); ctx.stroke();
    line(ctx, 76, -118, 60, -10, 4, 'rgba(255,217,138,.55)');
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  A.bustMohamed = function (ctx, x, y, s, time) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    var skin = '#d9a877';
    // بالطو أبيض
    ctx.fillStyle = '#e8eee9';
    ctx.beginPath();
    ctx.moveTo(-52, 0); ctx.lineTo(-58, -104); ctx.quadraticCurveTo(-40, -138, 0, -142);
    ctx.quadraticCurveTo(40, -138, 58, -104); ctx.lineTo(52, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#cfd9d3';
    ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(-58, -104); ctx.lineTo(-30, -108); ctx.lineTo(-26, 0); ctx.closePath(); ctx.fill();
    // قميص تحته
    ctx.fillStyle = '#2b3a4a';
    ctx.beginPath(); ctx.moveTo(-16, -140); ctx.lineTo(16, -140); ctx.lineTo(8, -70); ctx.lineTo(-8, -70); ctx.closePath(); ctx.fill();
    // ياقة
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-18, -140); ctx.lineTo(-4, -112); ctx.lineTo(-24, -120); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(18, -140); ctx.lineTo(4, -112); ctx.lineTo(24, -120); ctx.closePath(); ctx.fill();
    // سيف على الكتف
    ctx.save(); ctx.translate(18, -108); ctx.rotate(-0.72);
    ctx.fillStyle = '#cfdde3'; rr(ctx, 0, -3, 130, 6, 3); ctx.fill();
    ctx.fillStyle = '#fff'; rr(ctx, 8, -1.6, 112, 2.2, 1); ctx.fill();
    ctx.fillStyle = '#8a6234'; rr(ctx, -16, -6, 18, 12, 3); ctx.fill();
    ctx.fillStyle = '#f5b93c'; rr(ctx, 2, -10, 6, 20, 2); ctx.fill();
    ctx.restore();
    // رقبة ووش
    ctx.fillStyle = skin; rr(ctx, -14, -158, 28, 22, 8); ctx.fill();
    ctx.fillStyle = skin; circle(ctx, 0, -184, 34); ctx.fill();
    // شعر سبايكي
    ctx.fillStyle = '#1d1a1a';
    for (var i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 7 - 5, -204);
      ctx.lineTo(i * 7 + 2, -240 - Math.abs(i) * 5);
      ctx.lineTo(i * 7 + 7, -202);
      ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(0, -206, 34, 20, 0, Math.PI, 0); ctx.fill();
    // عيون أنمي
    ctx.fillStyle = '#fff'; ell(ctx, -13, -186, 6.6, 5.2); ctx.fill(); ell(ctx, 13, -186, 6.6, 5.2); ctx.fill();
    ctx.fillStyle = '#2a4a3a'; circle(ctx, -12, -186, 3.2); ctx.fill(); circle(ctx, 14, -186, 3.2); ctx.fill();
    ctx.fillStyle = '#fff'; circle(ctx, -13.5, -187.5, 1.2); ctx.fill(); circle(ctx, 12.5, -187.5, 1.2); ctx.fill();
    ctx.fillStyle = 'rgba(120,70,40,.4)'; ell(ctx, 1, -175, 4.4, 3); ctx.fill();
    ctx.fillStyle = '#1d1a1a'; rr(ctx, -22, -198, 16, 4, 2); ctx.fill(); rr(ctx, 6, -198, 16, 4, 2); ctx.fill();
    // سيجارة ودخان
    ctx.fillStyle = '#f7f2e4'; rr(ctx, 8, -172, 30, 6, 3); ctx.fill();
    ctx.fillStyle = '#ff7a3a'; circle(ctx, 38, -169, 4); ctx.fill();
    ctx.globalAlpha = 0.35; ctx.strokeStyle = '#f0e8dc'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(40, -176);
    ctx.bezierCurveTo(60, -210, 20, -230, 50, -268); ctx.stroke();
    ctx.globalAlpha = 1;
    // ضوء حافة
    ctx.globalAlpha = 0.6; ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, -184, 34, -1.4, 0.2); ctx.stroke();
    line(ctx, 58, -104, 52, -6, 3.5, 'rgba(255,217,138,.4)');
    ctx.globalAlpha = 1;
    ctx.restore();
  };
})(AZ.Art);

(function (A) {
  var TAU = Math.PI * 2;
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
  function line(ctx, x1, y1, x2, y2, w, c) { ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  A.bustKhaled = function (ctx, x, y, s, time) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    var skin = '#6b4530', skin2 = '#82543a', dark = '#4a2d1e';
    // كتفين
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-54, 0); ctx.lineTo(-62, -108); ctx.quadraticCurveTo(-44, -142, 0, -146);
    ctx.quadraticCurveTo(44, -142, 62, -108); ctx.lineTo(54, 0); ctx.closePath(); ctx.fill();
    // بلوزة مقطعة
    ctx.fillStyle = '#2f4a5a';
    ctx.beginPath(); ctx.moveTo(-54, 0); ctx.lineTo(-62, -108); ctx.lineTo(-38, -112); ctx.lineTo(-30, -6); ctx.closePath(); ctx.fill();
    // صدر
    ctx.fillStyle = skin2; ell(ctx, -22, -104, 22, 15); ctx.fill(); ell(ctx, 22, -104, 22, 15); ctx.fill();
    // حمالة قنابل
    ctx.save(); ctx.rotate(0.42);
    ctx.fillStyle = '#4a3520'; rr(ctx, -70, -92, 140, 14, 6); ctx.fill();
    ctx.restore();
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = '#4b6b3a';
      circle(ctx, -34 + i * 20, -74 + i * 12, 8); ctx.fill();
      ctx.fillStyle = '#8a6234'; rr(ctx, -36 + i * 20, -86 + i * 12, 5, 6, 2); ctx.fill();
    }
    // ذراع مرفوعة بالقنبلة
    ctx.save(); ctx.translate(56, -116); ctx.rotate(-0.6 + Math.sin(time * 2) * 0.05);
    rr(ctx, -16, -6, 34, 86, 18); ctx.fillStyle = skin; ctx.fill();
    ctx.fillStyle = skin2; circle(ctx, 2, 84, 24); ctx.fill();
    ctx.fillStyle = '#4b6b3a'; circle(ctx, 4, 108, 20); ctx.fill();
    ctx.fillStyle = '#5f7f48'; ell(ctx, 0, 102, 8, 6); ctx.fill();
    ctx.fillStyle = '#8a6234'; rr(ctx, 2, 84, 8, 12, 3); ctx.fill();
    ctx.fillStyle = '#ffd06a'; circle(ctx, 7, 82, 3); ctx.fill();
    ctx.restore();
    // رقبة ووش
    ctx.fillStyle = dark; rr(ctx, -14, -158, 28, 22, 8); ctx.fill();
    ctx.fillStyle = skin; circle(ctx, 0, -186, 34); ctx.fill();
    // شعر قصير
    ctx.fillStyle = '#1d1512'; ctx.beginPath(); ctx.ellipse(0, -208, 34, 18, 0, Math.PI, 0); ctx.fill();
    // عصابة راس
    ctx.fillStyle = '#c9422c'; rr(ctx, -35, -206, 70, 12, 5); ctx.fill();
    ctx.fillStyle = '#a02a1a'; rr(ctx, -35, -200, 70, 6, 3); ctx.fill();
    // وش
    ctx.fillStyle = '#fff8e6'; ell(ctx, -13, -186, 6.4, 4.6); ctx.fill(); ell(ctx, 14, -186, 6.4, 4.6); ctx.fill();
    ctx.fillStyle = '#2a190f'; circle(ctx, -12, -186, 2.6); ctx.fill(); circle(ctx, 15, -186, 2.6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; circle(ctx, -13.5, -187.5, 1); ctx.fill(); circle(ctx, 13.5, -187.5, 1); ctx.fill();
    ctx.fillStyle = 'rgba(40,20,10,.45)'; ell(ctx, 1, -176, 5, 3.4); ctx.fill();
    ctx.fillStyle = '#1d1512'; rr(ctx, -22, -196, 18, 4, 2); ctx.fill(); rr(ctx, 6, -196, 18, 4, 2); ctx.fill();
    // خط سرعة
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 4;
    line(ctx, -80, -60, -50, -60, 4, 'rgba(255,217,138,.5)');
    line(ctx, -86, -30, -46, -30, 4, 'rgba(255,217,138,.35)');
    ctx.globalAlpha = 0.65; ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, -186, 34, -1.3, 0.3); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  A.bustMazen = function (ctx, x, y, s, time) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    var skin = '#d9a877';
    // هودي
    ctx.fillStyle = '#3f5f9a';
    ctx.beginPath();
    ctx.moveTo(-46, 0); ctx.lineTo(-54, -100); ctx.quadraticCurveTo(-38, -134, 0, -138);
    ctx.quadraticCurveTo(38, -134, 54, -100); ctx.lineTo(46, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4f74b5'; ctx.beginPath(); ctx.ellipse(0, -136, 42, 20, 0, Math.PI, 0); ctx.fill();
    // كابيشة
    ctx.strokeStyle = '#dfe8f2'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    line(ctx, -12, -120, -10, -86, 4, '#dfe8f2'); line(ctx, 12, -120, 10, -86, 4, '#dfe8f2');
    // رقبة ووش
    ctx.fillStyle = skin; rr(ctx, -12, -152, 24, 20, 7); ctx.fill();
    ctx.fillStyle = skin; circle(ctx, 0, -178, 32); ctx.fill();
    // شعر
    ctx.fillStyle = '#241a14'; ctx.beginPath(); ctx.ellipse(0, -200, 33, 20, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-32, -196); ctx.quadraticCurveTo(-36, -166, -26, -160); ctx.lineTo(-20, -190); ctx.fill();
    ctx.beginPath(); ctx.moveTo(32, -196); ctx.quadraticCurveTo(36, -166, 26, -160); ctx.lineTo(20, -190); ctx.fill();
    // عيون مبتسمة
    ctx.strokeStyle = '#241a14'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-12, -182, 7, Math.PI + 0.3, -0.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(12, -182, 7, Math.PI + 0.3, -0.3); ctx.stroke();
    // ابتسامة
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -168, 12, 0.25, Math.PI - 0.25); ctx.stroke();
    // موبايل مضيء
    var gl = 0.6 + Math.sin(time * 3) * 0.25;
    var g2 = ctx.createRadialGradient(0, -110, 6, 0, -110, 96);
    g2.addColorStop(0, 'rgba(150,220,255,' + (0.55 * gl) + ')');
    g2.addColorStop(1, 'rgba(150,220,255,0)');
    ctx.fillStyle = g2; circle(ctx, 0, -110, 96); ctx.fill();
    ctx.fillStyle = '#1d2630'; rr(ctx, -16, -132, 32, 52, 6); ctx.fill();
    ctx.fillStyle = '#bfe9ff'; rr(ctx, -12, -126, 24, 40, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; rr(ctx, -10, -122, 20, 8, 3); ctx.fill();
    // وحوش صغيرة حواليه
    for (var i = 0; i < 3; i++) {
      var mx = -58 + i * 58, my = 4 - (i % 2) * 10;
      ctx.fillStyle = '#6b8a4a'; ell(ctx, mx, my, 16, 14); ctx.fill();
      ctx.fillStyle = '#8aa85f'; ell(ctx, mx, my - 5, 11, 8); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, mx - 4, my - 6, 3.4); ctx.fill(); circle(ctx, mx + 4, my - 6, 3.4); ctx.fill();
      ctx.fillStyle = '#1d1226'; circle(ctx, mx - 4, my - 6, 1.7); ctx.fill(); circle(ctx, mx + 4, my - 6, 1.7); ctx.fill();
    }
    ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -178, 32, -1.2, 0.3); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  };
})(AZ.Art);

(function (A) {
  var TAU = Math.PI * 2;
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }

  /* صورة البطل في الكارت */
  A.portrait = function (ctx, id, size, time) {
    var h = AZ.HEROES[id];
    ctx.save();
    var g = ctx.createRadialGradient(size * 0.5, size * 0.32, size * 0.05, size * 0.5, size * 0.6, size * 0.72);
    g.addColorStop(0, '#5a3f26'); g.addColorStop(1, '#1d1208');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    // هالة
    ctx.globalAlpha = 0.28;
    var col = { sha3rawy: '#ff9a5a', mohamed: '#9bff8a', mazen: '#8fd3ff', khaled: '#ffb055', mahrous: '#ffd97a', nour: '#8be08b', abbas: '#cfd6d8' }[id];
    ctx.fillStyle = col; circle(ctx, size * 0.5, size * 0.38, size * 0.34); ctx.fill();
    ctx.globalAlpha = 1;
    // الجسم المبسط
    var s = size / 100;
    ctx.translate(size * 0.5, size * 1.02);
    ctx.scale(s, s);
    var skin = id === 'khaled' ? '#6b4530' : (id === 'sha3rawy' ? '#b9764a' : '#d9a877');
    var cloth = { sha3rawy: '#4a3220', mohamed: '#e8eee9', mazen: '#3f5f9a', khaled: '#2f4a5a', mahrous: '#e8e2cf', nour: '#f2f6f2', abbas: '#9aa8b8' }[id];
    ctx.fillStyle = cloth;
    ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-44, -46); ctx.quadraticCurveTo(-30, -62, 0, -64);
    ctx.quadraticCurveTo(30, -62, 44, -46); ctx.lineTo(40, 0); ctx.closePath(); ctx.fill();
    if (id === 'sha3rawy') { ctx.fillStyle = skin; ell(ctx, -18, -46, 15, 11); ctx.fill(); ell(ctx, 18, -46, 15, 11); ctx.fill(); }
    if (id === 'mohamed') { ctx.fillStyle = '#2b3a4a'; ctx.beginPath(); ctx.moveTo(-10, -64); ctx.lineTo(10, -64); ctx.lineTo(0, -30); ctx.closePath(); ctx.fill(); }
    // رقبة ووش
    ctx.fillStyle = skin; rr(ctx, -9, -74, 18, 14, 6); ctx.fill();
    ctx.fillStyle = skin; circle(ctx, 0, -90, 22); ctx.fill();
    if (id === 'sha3rawy') {
      ctx.fillStyle = '#241812'; ctx.beginPath(); ctx.ellipse(0, -80, 21, 20, 0, 0.05, Math.PI - 0.05); ctx.fill();
      ctx.fillStyle = '#241812'; rr(ctx, -16, -98, 13, 4, 2); ctx.fill(); rr(ctx, 3, -98, 13, 4, 2); ctx.fill();
      ctx.fillStyle = '#fff'; ell(ctx, -8, -91, 5, 4); ctx.fill(); ell(ctx, 8, -91, 5, 4); ctx.fill();
      ctx.fillStyle = '#2a190f'; circle(ctx, -7, -91, 2.2); ctx.fill(); circle(ctx, 9, -91, 2.2); ctx.fill();
    } else if (id === 'mohamed') {
      ctx.fillStyle = '#1d1a1a';
      for (var i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(i * 6 - 4, -102); ctx.lineTo(i * 6 + 1, -124 - Math.abs(i) * 3); ctx.lineTo(i * 6 + 6, -100); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#fff'; ell(ctx, -8, -90, 6, 4.6); ctx.fill(); ell(ctx, 8, -90, 6, 4.6); ctx.fill();
      ctx.fillStyle = '#2a4a3a'; circle(ctx, -7, -90, 2.6); ctx.fill(); circle(ctx, 9, -90, 2.6); ctx.fill();
      ctx.fillStyle = '#f7f2e4'; rr(ctx, 6, -78, 18, 4, 2); ctx.fill();
      ctx.fillStyle = '#ff7a3a'; circle(ctx, 24, -76, 2.6); ctx.fill();
    } else if (id === 'mazen') {
      ctx.fillStyle = '#241a14'; ctx.beginPath(); ctx.ellipse(0, -104, 22, 12, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#241a14'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(-7, -90, 5, Math.PI + 0.3, -0.3); ctx.stroke();
      ctx.beginPath(); ctx.arc(7, -90, 5, Math.PI + 0.3, -0.3); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -82, 8, 0.3, Math.PI - 0.3); ctx.stroke();
      ctx.fillStyle = '#1d2630'; rr(ctx, -10, -66, 20, 30, 4); ctx.fill();
      ctx.fillStyle = '#bfe9ff'; rr(ctx, -7, -63, 14, 24, 3); ctx.fill();
    } else if (id === 'khaled') {
      ctx.fillStyle = '#1d1512'; ctx.beginPath(); ctx.ellipse(0, -104, 22, 11, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#c9422c'; rr(ctx, -23, -104, 46, 8, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ell(ctx, -8, -90, 5.6, 4.2); ctx.fill(); ell(ctx, 8, -90, 5.6, 4.2); ctx.fill();
      ctx.fillStyle = '#2a190f'; circle(ctx, -7, -90, 2.2); ctx.fill(); circle(ctx, 9, -90, 2.2); ctx.fill();
    } else if (id === 'mahrous') {
      ctx.fillStyle = '#f0e8d8'; rr(ctx, -22, -110, 44, 14, 6); ctx.fill();
      ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.ellipse(0, -80, 16, 12, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#2a190f'; circle(ctx, -7, -92, 2); ctx.fill(); circle(ctx, 8, -92, 2); ctx.fill();
    } else if (id === 'nour') {
      ctx.fillStyle = '#1d1a1a'; ctx.beginPath(); ctx.ellipse(0, -102, 22, 12, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#3a2a1e'; circle(ctx, 0, -112, 9); ctx.fill();
      ctx.fillStyle = '#2a190f'; circle(ctx, -7, -90, 2.2); ctx.fill(); circle(ctx, 8, -90, 2.2); ctx.fill();
      ctx.fillStyle = '#4a9a5a'; rr(ctx, 16, -60, 5, 14, 1); ctx.fill(); rr(ctx, 11, -55, 15, 5, 1); ctx.fill();
    } else if (id === 'abbas') {
      ctx.fillStyle = '#2b1f16'; ctx.beginPath(); ctx.ellipse(0, -104, 22, 10, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#2b1f16'; ctx.lineWidth = 2.2;
      circle(ctx, -8, -90, 6); ctx.stroke(); circle(ctx, 8, -90, 6); ctx.stroke();
      ctx.fillStyle = '#2b1f16'; rr(ctx, -6, -84, 12, 4, 2); ctx.fill();
    }
    ctx.restore();
    void h; void time;
  };

  /* أيقونة البرج */
  A.towerIcon = function (ctx, type, level, size) {
    ctx.save();
    var g = ctx.createRadialGradient(size * 0.5, size * 0.35, 2, size * 0.5, size * 0.7, size * 0.8);
    g.addColorStop(0, '#4b3320'); g.addColorStop(1, '#1d1208');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    var s = size / 110;
    ctx.translate(size * 0.5, size * 0.92);
    ctx.scale(s, s);
    A.tower(ctx, { type: type, level: level || 0, angle: -Math.PI / 2, x: 0, y: 0, pulse: 0, recoil: 0, disabledUntil: 0, _now: 0 }, 0);
    ctx.restore();
  };

  /* أيقونة التطبيق: الأربعة أبطال في مربع */
  A.iconCanvas = function (size) {
    var cv = document.createElement('canvas');
    cv.width = size; cv.height = size;
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#3a1f38'); g.addColorStop(0.45, '#a8422e'); g.addColorStop(0.75, '#e8893a'); g.addColorStop(1, '#f7c96a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    var sunX = size * 0.52, sunY = size * 0.46, sunR = size * 0.28;
    var glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, sunR * 2.2);
    glow.addColorStop(0, 'rgba(255,225,150,.9)'); glow.addColorStop(0.5, 'rgba(255,170,70,.28)'); glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow; circle(ctx, sunX, sunY, sunR * 2.2); ctx.fill();
    ctx.fillStyle = '#ffd98a'; circle(ctx, sunX, sunY, sunR); ctx.fill();
    // قرية
    ctx.fillStyle = '#4a2519';
    ctx.fillRect(0, size * 0.72, size, size * 0.06);
    for (var i = 0; i < 4; i++) {
      var hw = size * (0.16 + (i % 2) * 0.05), hh = size * (0.09 + (i % 3) * 0.03);
      var hx = size * (0.02 + i * 0.26);
      rr(ctx, hx, size * 0.72 - hh, hw, hh, 6); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hx + hw / 2, size * 0.72 - hh, hw * 0.32, hh * 0.5, 0, Math.PI, 0); ctx.fill();
    }
    // أرض
    var g2 = ctx.createLinearGradient(0, size * 0.72, 0, size);
    g2.addColorStop(0, '#8a5a2f'); g2.addColorStop(1, '#2a1608');
    ctx.fillStyle = g2; ctx.fillRect(0, size * 0.76, size, size * 0.24);
    // نخيل
    A.coverPalm(ctx, size * 0.08, size * 1.02, size / 560, 0, '#2b160d');
    A.coverPalm(ctx, size * 0.94, size * 1.06, size / 560, 0, '#2b160d');
    // الأبطال
    ctx.save();
    var bs = size / 1000;
    ctx.translate(0, size * 0.06);
    ctx.scale(bs * 1.55, bs * 1.55);
    A.bustMazen(ctx, 520, 610, 0.62, 0);
    A.bustMohamed(ctx, 350, 630, 0.72, 0);
    A.bustKhaled(ctx, 690, 632, 0.70, 0);
    A.bustSha3rawy(ctx, 260, 660, 0.92, 0);
    ctx.restore();
    // تعتيم خفيف تحت
    var vg = ctx.createLinearGradient(0, size * 0.78, 0, size);
    vg.addColorStop(0, 'rgba(20,10,5,0)'); vg.addColorStop(1, 'rgba(20,10,5,.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, size * 0.78, size, size * 0.22);
    return cv;
  };
})(AZ.Art);

/* ================= نسخة الرسم النهائية ================= */
(function (A) {
  var AZ = window.AZ, TAU = Math.PI * 2;
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
  function line(ctx, x1, y1, x2, y2, w, c) { ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  A.buildBackground = function (map) {
    var W = AZ.FIELD.w, H = AZ.FIELD.h;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var th = A.theme(map.theme);
    var rnd = AZ.rng(map.seed * 3 + 7);
    var i, x, y;

    ctx.fillStyle = th.grass; ctx.fillRect(0, 0, W, H);

    // بقع ناعمة
    for (i = 0; i < 70; i++) {
      x = rnd() * W; y = rnd() * H;
      var rad = 30 + rnd() * 90;
      ctx.globalAlpha = 0.10 + rnd() * 0.10;
      ctx.fillStyle = i % 3 === 0 ? th.grass2 : th.grass3;
      ell(ctx, x, y, rad, rad * (0.5 + rnd() * 0.5)); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // خطوط حرث خفيفة
    ctx.globalAlpha = 0.07; ctx.strokeStyle = '#2f4a1f'; ctx.lineWidth = 2.4;
    for (i = 0; i < 30; i++) {
      var yy = (i * 58 + 24) % H;
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.bezierCurveTo(W * 0.3, yy + 16, W * 0.7, yy - 16, W, yy + 4); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // نُقَط عشب
    for (i = 0; i < 900; i++) {
      x = rnd() * W; y = rnd() * H;
      ctx.globalAlpha = 0.12 + rnd() * 0.18;
      ctx.fillStyle = rnd() > 0.5 ? th.grass3 : th.grass2;
      ctx.fillRect(x, y, 2 + rnd() * 3, 2 + rnd() * 2);
    }
    ctx.globalAlpha = 1;

    // أحواض زرع كبيرة
    var plots = [[150, 320], [700, 520], [420, 1080], [780, 1320]];
    plots.forEach(function (pp, idx) {
      var px = pp[0], py = pp[1];
      if (AZ.distToPath(map.path, px, py) < 130) return;
      ctx.save(); ctx.translate(px, py); ctx.rotate((idx % 2 ? 1 : -1) * 0.08);
      ctx.fillStyle = '#8a6a3c'; rr(ctx, -110, -70, 220, 140, 10); ctx.fill();
      ctx.fillStyle = '#9c7a46'; rr(ctx, -106, -66, 212, 132, 8); ctx.fill();
      for (var r = 0; r < 6; r++) {
        ctx.fillStyle = r % 2 ? '#5f8b39' : '#6f9c42';
        rr(ctx, -100, -60 + r * 21, 200, 15, 4); ctx.fill();
        ctx.globalAlpha = 0.35; ctx.fillStyle = '#3f6b2b';
        for (var q = 0; q < 9; q++) { circle(ctx, -92 + q * 23, -52 + r * 21, 3.4); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    });

    // الطريق
    A.pathStroke(ctx, map, 96, th.edge, 0.85);
    A.pathStroke(ctx, map, 84, th.road, 1);
    ctx.globalAlpha = 0.28; A.pathStroke(ctx, map, 60, th.road2, 1); ctx.globalAlpha = 1;

    // حصى وحواف
    for (i = 0; i < 300; i++) {
      var t = rnd() * map.total;
      var p = AZ.pointAt(map.path, t);
      var off = (rnd() - 0.5) * 76;
      var nx = Math.cos(p.a + Math.PI / 2) * off, ny = Math.sin(p.a + Math.PI / 2) * off;
      ctx.globalAlpha = 0.08 + rnd() * 0.14;
      ctx.fillStyle = rnd() > 0.5 ? '#7a5a34' : '#fff2d0';
      ell(ctx, p.x + nx, p.y + ny, 2 + rnd() * 5, 1.6 + rnd() * 3.2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // عشب على الحواف
    for (i = 0; i < 240; i++) {
      var t2 = rnd() * map.total;
      var p2 = AZ.pointAt(map.path, t2);
      var side = rnd() > 0.5 ? 1 : -1;
      var off2 = side * (46 + rnd() * 12);
      var gx = p2.x + Math.cos(p2.a + Math.PI / 2) * off2;
      var gy = p2.y + Math.sin(p2.a + Math.PI / 2) * off2;
      ctx.strokeStyle = th.grass3; ctx.lineWidth = 2.2; ctx.globalAlpha = 0.8;
      for (var k = 0; k < 3; k++) {
        ctx.beginPath(); ctx.moveTo(gx + k * 3 - 3, gy);
        ctx.quadraticCurveTo(gx + k * 3 - 2, gy - 9, gx + k * 3 + 1, gy - 15); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    var anim = [];
    map.decor.forEach(function (d) {
      if (d.kind === 'palm') { anim.push(d); return; }
      A.decor(ctx, d, th, rnd, false);
    });

    if (th.dark > 0) { ctx.fillStyle = th.tint; ctx.fillRect(0, 0, W, H); }
    cv._animated = anim;
    return cv;
  };

  A.palm = function (ctx, d, time, th) {
    var s = d.s || 1;
    var sway = Math.sin(time * 1.05 + d.seed) * 0.05;
    ctx.save();
    ctx.globalAlpha = 0.26; ctx.fillStyle = '#20150a'; ell(ctx, 10 * s, 3, 26 * s, 8 * s); ctx.fill(); ctx.globalAlpha = 1;
    ctx.rotate(d.r || 0);
    // جذع
    ctx.strokeStyle = '#8a6234'; ctx.lineWidth = 13 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8 * s, -50 * s, 2 * s, -104 * s); ctx.stroke();
    ctx.strokeStyle = '#a37a45'; ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.moveTo(-2 * s, -4 * s); ctx.quadraticCurveTo(5 * s, -52 * s, 0, -100 * s); ctx.stroke();
    ctx.globalAlpha = 0.35; ctx.strokeStyle = '#5d3f22'; ctx.lineWidth = 2;
    for (var sg = 1; sg < 6; sg++) {
      var sy = -sg * 16 * s;
      line(ctx, -7 * s, sy, 7 * s, sy - 3 * s, 2, '#5d3f22');
    }
    ctx.globalAlpha = 1;
    ctx.translate(2 * s, -104 * s);
    ctx.rotate(sway);
    // سعف
    for (var i = 0; i < 9; i++) {
      var ang = -Math.PI + i * (Math.PI / 8) + 0.06;
      ctx.save(); ctx.rotate(ang);
      ctx.fillStyle = i % 2 ? '#3f7a35' : '#4f8f3d';
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(30 * s, -16 * s, 62 * s, 2 * s);
      ctx.quadraticCurveTo(34 * s, 4 * s, 0, 7 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2f5a28'; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.moveTo(2 * s, 2 * s); ctx.quadraticCurveTo(30 * s, -8 * s, 58 * s, 2 * s); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    // تمر
    ctx.fillStyle = '#c98a2e';
    for (var k2 = 0; k2 < 4; k2++) { circle(ctx, Math.cos(k2 * 1.6) * 8 * s, Math.sin(k2 * 1.6) * 5 * s + 6 * s, 3.4 * s); ctx.fill(); }
    ctx.restore();
  };

  A.decor = function (ctx, d, th, rnd, dynamic, time) {
    var s = d.s || 1;
    ctx.save();
    ctx.translate(d.x, d.y);
    if (d.kind === 'house') {
      ctx.globalAlpha = 0.24; ctx.fillStyle = '#20150a'; ell(ctx, 8, 6, 52 * s, 16 * s); ctx.fill(); ctx.globalAlpha = 1;
      var w = 86 * s, h = 58 * s;
      ctx.fillStyle = '#c9a878'; rr(ctx, -w / 2, -h, w, h, 5); ctx.fill();
      ctx.fillStyle = '#b08e60'; rr(ctx, -w / 2, -h * 0.45, w, h * 0.45, 4); ctx.fill();
      ctx.globalAlpha = 0.18; ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 1.6;
      for (var ly = -h + 12 * s; ly < 0; ly += 13 * s) line(ctx, -w / 2 + 4, ly, w / 2 - 4, ly, 1.6, '#7a5a34');
      ctx.globalAlpha = 1;
      // سقف وقبة
      ctx.fillStyle = '#a8814f'; rr(ctx, -w / 2 - 3, -h - 11 * s, w + 6, 14 * s, 4); ctx.fill();
      ctx.fillStyle = '#dcc79c';
      ctx.beginPath(); ctx.ellipse(0, -h - 11 * s, w * 0.28, 26 * s, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#c2ac82';
      ctx.beginPath(); ctx.ellipse(0, -h - 11 * s, w * 0.28, 26 * s, 0, Math.PI, Math.PI * 0.5); ctx.fill();
      // باب وشبابيك
      ctx.fillStyle = '#3f6b8c'; rr(ctx, -11 * s, -30 * s, 22 * s, 30 * s, 4); ctx.fill();
      ctx.fillStyle = '#2f5570'; rr(ctx, -11 * s, -30 * s, 22 * s, 5 * s, 3); ctx.fill();
      ctx.fillStyle = th.dark > 0 ? '#ffcf72' : '#5a3a1e';
      rr(ctx, -w * 0.34, -h * 0.74, 14 * s, 14 * s, 3); ctx.fill();
      rr(ctx, w * 0.18, -h * 0.74, 14 * s, 14 * s, 3); ctx.fill();
      if (th.dark > 0) { ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffcf72'; circle(ctx, 0, -h - 6, 26 * s); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.strokeStyle = '#8a6234'; ctx.lineWidth = 2 * s;
      rr(ctx, -w / 2, -h, w, h, 5); ctx.stroke();
    } else if (d.kind === 'field') {
      var fw = 150 * s, fh = 92 * s;
      ctx.globalAlpha = 0.9; ctx.fillStyle = '#8a6a3c'; rr(ctx, -fw / 2, -fh / 2, fw, fh, 8); ctx.fill();
      ctx.globalAlpha = 1;
      for (var r = 0; r < 6; r++) {
        ctx.fillStyle = r % 2 ? '#5f8b39' : '#6f9c42';
        rr(ctx, -fw / 2 + 7, -fh / 2 + 8 + r * (fh - 16) / 6, fw - 14, (fh - 18) / 6 - 2, 3); ctx.fill();
        ctx.globalAlpha = 0.3; ctx.fillStyle = '#3f6b2b';
        for (var q = 0; q < 6; q++) { circle(ctx, -fw / 2 + 20 + q * (fw - 40) / 5, -fh / 2 + 12 + r * (fh - 16) / 6, 3); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
    } else if (d.kind === 'hay') {
      ctx.globalAlpha = 0.22; ctx.fillStyle = '#20150a'; ell(ctx, 4, 4, 24 * s, 9 * s); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#d9b05c'; ell(ctx, 0, -14 * s, 24 * s, 17 * s); ctx.fill();
      ctx.fillStyle = '#c69a45'; ell(ctx, 0, -22 * s, 17 * s, 13 * s); ctx.fill();
      ctx.fillStyle = '#e8c477'; ell(ctx, -6 * s, -26 * s, 9 * s, 6 * s); ctx.fill();
      ctx.strokeStyle = '#a87f34'; ctx.lineWidth = 2;
      for (var q2 = -1; q2 <= 1; q2++) { ctx.beginPath(); ctx.moveTo(q2 * 10 * s, -32 * s); ctx.lineTo(q2 * 10 * s, -2 * s); ctx.stroke(); }
    } else if (d.kind === 'tree') {
      ctx.globalAlpha = 0.22; ctx.fillStyle = '#20150a'; ell(ctx, 5, 4, 26 * s, 9 * s); ctx.fill(); ctx.globalAlpha = 1;
      line(ctx, 0, 0, 0, -38 * s, 8 * s, '#6b4a2a');
      ctx.fillStyle = '#3f6b2b'; circle(ctx, 0, -50 * s, 26 * s); ctx.fill();
      ctx.fillStyle = '#4f8034'; circle(ctx, -12 * s, -60 * s, 17 * s); ctx.fill();
      ctx.fillStyle = '#5d9040'; circle(ctx, 13 * s, -56 * s, 15 * s); ctx.fill();
      ctx.fillStyle = '#6fa04c'; circle(ctx, 2 * s, -66 * s, 11 * s); ctx.fill();
    } else if (d.kind === 'rock') {
      ctx.globalAlpha = 0.2; ctx.fillStyle = '#20150a'; ell(ctx, 2, 3, 16 * s, 6 * s); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#9a9086'; ell(ctx, 0, -8 * s, 15 * s, 11 * s); ctx.fill();
      ctx.fillStyle = '#b3a89b'; ell(ctx, -4 * s, -11 * s, 9 * s, 6 * s); ctx.fill();
      ctx.fillStyle = '#7d746b'; ell(ctx, 6 * s, -5 * s, 6 * s, 4 * s); ctx.fill();
    } else if (d.kind === 'fence') {
      ctx.strokeStyle = '#8a6234'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
      for (var f = -2; f <= 2; f++) line(ctx, f * 14 * s, 0, f * 14 * s, -28 * s, 4 * s, '#8a6234');
      line(ctx, -30 * s, -20 * s, 30 * s, -20 * s, 3.4 * s, '#a07340');
      line(ctx, -30 * s, -9 * s, 30 * s, -9 * s, 3.4 * s, '#a07340');
    } else if (d.kind === 'palm') {
      A.palm(ctx, d, time || 0, th);
    }
    ctx.restore();
    void dynamic;
  };
})(AZ.Art);

(function (A) {
  var TAU = Math.PI * 2;
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
  function line(ctx, x1, y1, x2, y2, w, c) { ctx.beginPath(); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

  A.spot = function (ctx, spot, time, state) {
    ctx.save(); ctx.translate(spot.x, spot.y);
    var busy = state === 'busy';
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#20150a'; ell(ctx, 3, 4, 36, 14); ctx.fill(); ctx.globalAlpha = 1;
    // قاعدة ترابية
    ctx.fillStyle = '#9a7a4e'; ell(ctx, 0, 2, 34, 15); ctx.fill();
    ctx.fillStyle = '#b08a58'; ell(ctx, 0, -2, 31, 13); ctx.fill();
    ctx.fillStyle = '#c9a066'; ell(ctx, 0, -5, 26, 10); ctx.fill();
    if (!busy) {
      var pulse = 0.5 + Math.sin(time * 2.6 + spot.id) * 0.5;
      ctx.globalAlpha = 0.30 + pulse * 0.25; ctx.fillStyle = '#ffe6a8';
      ell(ctx, 0, -6, 30 + pulse * 4, 12 + pulse * 2); ctx.fill();
      ctx.globalAlpha = 1;
      // لوحة خشب صغيرة
      ctx.save(); ctx.translate(0, -8);
      ctx.strokeStyle = '#8a6234'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.stroke();
      ctx.fillStyle = '#d9b07a'; rr(ctx, -13, -44, 26, 20, 4); ctx.fill();
      ctx.strokeStyle = '#8a6234'; ctx.lineWidth = 2; rr(ctx, -13, -44, 26, 20, 4); ctx.stroke();
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(-8, -38, 16, 3); ctx.fillRect(-3, -40, 6, 12);
      ctx.restore();
    }
    ctx.restore();
  };

  A.trap = function (ctx, tr, time, armed) {
    ctx.save(); ctx.translate(tr.x, tr.y);
    if (tr.a != null) ctx.rotate(tr.a);
    if (tr.kind === 'pit') {
      // حلقة أكياس رمل
      ctx.fillStyle = '#b09068';
      for (var i = 0; i < 8; i++) {
        var a = i * (TAU / 8);
        ctx.save(); ctx.translate(Math.cos(a) * 30, Math.sin(a) * 14); ctx.rotate(a);
        rr(ctx, -9, -6, 18, 12, 5); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = armed ? '#241608' : '#5a4a34';
      ell(ctx, 0, 0, 23, 11); ctx.fill();
      ctx.fillStyle = armed ? '#120a04' : '#4a3c2a';
      ell(ctx, 0, -1, 17, 7.5); ctx.fill();
      ctx.strokeStyle = armed ? '#cfd6d8' : '#7d6a52'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      for (var s = -1; s <= 1; s++) {
        ctx.beginPath(); ctx.moveTo(s * 9 - 4, 6); ctx.lineTo(s * 9, -8); ctx.lineTo(s * 9 + 4, 6); ctx.stroke();
      }
    } else {
      // حجر + قدر زيت
      ctx.fillStyle = '#8a7a66'; ell(ctx, 0, 6, 26, 11); ctx.fill();
      ctx.fillStyle = '#a8967e'; ell(ctx, 0, 3, 22, 9); ctx.fill();
      ctx.fillStyle = armed ? '#3a2614' : '#4a3f30'; rr(ctx, -18, -24, 36, 26, 9); ctx.fill();
      ctx.fillStyle = armed ? '#8a5a1c' : '#5f5442'; ell(ctx, 0, -24, 18, 7); ctx.fill();
      if (armed) {
        ctx.globalAlpha = 0.55; ctx.fillStyle = '#ffb055'; ell(ctx, 0, -25, 13, 5); ctx.fill(); ctx.globalAlpha = 1;
        for (var p2 = 0; p2 < 4; p2++) {
          var tt = (time * 0.7 + p2 * 0.25) % 1;
          ctx.globalAlpha = (1 - tt) * 0.45;
          ctx.fillStyle = p2 % 2 ? '#ffe08a' : '#ff9a4a';
          circle(ctx, Math.sin(p2 * 2 + time * 1.4) * 9, -30 - tt * 30, 5 + tt * 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.strokeStyle = 'rgba(255,230,168,.5)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
        ell(ctx, 0, -10, 26, 22); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    ctx.restore();
  };
})(AZ.Art);

(function (A) {
  var TAU = Math.PI * 2;
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }

  A.portrait = function (ctx, id, size, time) {
    var s = size / 172;
    ctx.save();
    ctx.scale(s, s);
    var bg = ctx.createRadialGradient(86, 58, 6, 86, 104, 118);
    bg.addColorStop(0, '#6b4a2c'); bg.addColorStop(1, '#1b1108');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 172, 172);
    var halo = { sha3rawy: '#ff8a4a', mohamed: '#8bff7a', mazen: '#7fd0ff', khaled: '#ffa84a', mahrous: '#ffd97a', nour: '#7fdc8a', abbas: '#cfd6d8' }[id];
    ctx.globalAlpha = 0.22; ctx.fillStyle = halo; circle(ctx, 86, 74, 60); ctx.fill(); ctx.globalAlpha = 1;

    var skin = id === 'khaled' ? '#7a4f34' : id === 'sha3rawy' ? '#b9764a' : '#d9a877';
    var skin2 = id === 'khaled' ? '#8f6040' : id === 'sha3rawy' ? '#cf8b58' : '#e8bd92';
    var cloth = { sha3rawy: '#4a3220', mohamed: '#eef2ee', mazen: '#3f5f9a', khaled: '#2f4a5a', mahrous: '#e8e2cf', nour: '#f2f6f2', abbas: '#9aa8b8' }[id];

    // كتفين
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(28, 172); ctx.lineTo(32, 132); ctx.quadraticCurveTo(52, 112, 86, 112);
    ctx.quadraticCurveTo(120, 112, 140, 132); ctx.lineTo(144, 172); ctx.closePath(); ctx.fill();
    if (id === 'mohamed' || id === 'nour') {
      ctx.fillStyle = '#dfe8e0';
      ctx.beginPath(); ctx.moveTo(70, 112); ctx.lineTo(86, 150); ctx.lineTo(102, 112); ctx.closePath(); ctx.fill();
    }
    if (id === 'khaled') {
      ctx.fillStyle = '#4a3520'; ctx.save(); ctx.rotate(-0.35); rr(ctx, 26, 132, 120, 12, 6); ctx.fill(); ctx.restore();
      for (var gq = 0; gq < 3; gq++) { ctx.fillStyle = '#4b6b3a'; circle(ctx, 50 + gq * 26, 140 + gq * 6, 7); ctx.fill(); }
    }
    if (id === 'abbas') { ctx.fillStyle = '#c9422c'; ctx.fillRect(82, 112, 8, 34); }
    // رقبة
    ctx.fillStyle = skin; rr(ctx, 74, 96, 24, 24, 9); ctx.fill();
    // وش
    ctx.fillStyle = skin; circle(ctx, 86, 76, 34); ctx.fill();
    ctx.fillStyle = skin2; ell(ctx, 78, 62, 14, 9); ctx.fill();
    // عيون
    ctx.fillStyle = '#fff8e6'; ell(ctx, 72, 76, 7.5, 6); ctx.fill(); ell(ctx, 100, 76, 7.5, 6); ctx.fill();
    ctx.fillStyle = '#2a190f'; circle(ctx, 73, 77, 3.2); ctx.fill(); circle(ctx, 101, 77, 3.2); ctx.fill();

    if (id === 'sha3rawy') {
      ctx.fillStyle = '#241812';
      ctx.beginPath(); ctx.ellipse(86, 88, 30, 26, 0, 0.05, Math.PI - 0.05); ctx.fill();
      ctx.beginPath(); ctx.ellipse(86, 84, 24, 14, 0, 0.1, Math.PI - 0.1); ctx.fill();
      ctx.fillStyle = '#241812'; rr(ctx, 60, 64, 20, 5, 2); ctx.fill(); rr(ctx, 92, 64, 20, 5, 2); ctx.fill();
      ctx.fillStyle = '#2a190f'; circle(ctx, 73, 77, 3.2); ctx.fill(); circle(ctx, 101, 77, 3.2); ctx.fill();
    } else if (id === 'mohamed') {
      ctx.fillStyle = '#1d1a1a';
      for (var i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(86 + i * 9 - 6, 48); ctx.lineTo(86 + i * 9, 22 - Math.abs(i) * 4);
        ctx.lineTo(86 + i * 9 + 7, 50); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#1d1a1a'; rr(ctx, 60, 66, 18, 4, 2); ctx.fill(); rr(ctx, 94, 66, 18, 4, 2); ctx.fill();
      ctx.fillStyle = '#2a4a3a'; circle(ctx, 73, 77, 4.2); ctx.fill(); circle(ctx, 101, 77, 4.2); ctx.fill();
      ctx.fillStyle = '#fff'; circle(ctx, 71.5, 75, 1.6); ctx.fill(); circle(ctx, 99.5, 75, 1.6); ctx.fill();
      ctx.fillStyle = '#f7f2e4'; rr(ctx, 96, 90, 22, 5, 2.5); ctx.fill();
      ctx.fillStyle = '#ff7a3a'; circle(ctx, 118, 92, 3); ctx.fill();
      ctx.globalAlpha = 0.4; ctx.strokeStyle = '#f0e8dc'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(120, 86); ctx.bezierCurveTo(134, 64, 112, 54, 128, 34); ctx.stroke(); ctx.globalAlpha = 1;
    } else if (id === 'mazen') {
      ctx.fillStyle = '#241a14'; ctx.beginPath(); ctx.ellipse(86, 50, 34, 20, 0, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(52, 54); ctx.quadraticCurveTo(48, 82, 58, 88); ctx.lineTo(64, 56); ctx.fill();
      ctx.beginPath(); ctx.moveTo(120, 54); ctx.quadraticCurveTo(124, 82, 114, 88); ctx.lineTo(108, 56); ctx.fill();
      ctx.strokeStyle = '#241a14'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(72, 74, 6, Math.PI + 0.35, -0.35); ctx.stroke();
      ctx.beginPath(); ctx.arc(100, 74, 6, Math.PI + 0.35, -0.35); ctx.stroke();
      ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(86, 88, 11, 0.3, Math.PI - 0.3); ctx.stroke();
      var gl = 0.5 + Math.sin(time * 3) * 0.25;
      ctx.globalAlpha = gl * 0.5; ctx.fillStyle = '#8fd3ff'; circle(ctx, 86, 146, 34); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#1d2630'; rr(ctx, 72, 128, 28, 40, 5); ctx.fill();
      ctx.fillStyle = '#bfe9ff'; rr(ctx, 76, 133, 20, 30, 3); ctx.fill();
    } else if (id === 'khaled') {
      ctx.fillStyle = '#1d1512'; ctx.beginPath(); ctx.ellipse(86, 52, 34, 16, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#c9422c'; rr(ctx, 52, 52, 68, 11, 5); ctx.fill();
      ctx.fillStyle = '#a02a1a'; rr(ctx, 52, 58, 68, 5, 2.5); ctx.fill();
      ctx.fillStyle = '#1d1512'; rr(ctx, 60, 66, 18, 4, 2); ctx.fill(); rr(ctx, 94, 66, 18, 4, 2); ctx.fill();
      ctx.fillStyle = '#4b6b3a'; circle(ctx, 128, 112, 11); ctx.fill();
      ctx.fillStyle = '#8a6234'; rr(ctx, 124, 96, 8, 10, 3); ctx.fill();
    } else if (id === 'mahrous') {
      ctx.fillStyle = '#f0e8d8'; rr(ctx, 54, 44, 64, 16, 7); ctx.fill();
      ctx.fillStyle = '#e0d8c8'; rr(ctx, 54, 54, 64, 7, 3); ctx.fill();
      ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.ellipse(86, 94, 24, 18, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#2a190f'; circle(ctx, 73, 76, 2.6); ctx.fill(); circle(ctx, 101, 76, 2.6); ctx.fill();
      ctx.fillStyle = '#8a6234'; ctx.save(); ctx.translate(132, 118); ctx.rotate(-0.5);
      rr(ctx, -4, -40, 8, 44, 3); ctx.fill();
      ctx.fillStyle = '#b9c6c9'; ctx.beginPath(); ctx.moveTo(-12, -42); ctx.lineTo(14, -46); ctx.lineTo(14, -28); ctx.lineTo(-12, -32); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (id === 'nour') {
      ctx.fillStyle = '#1d1a1a'; ctx.beginPath(); ctx.ellipse(86, 50, 34, 18, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#3a2a1e'; circle(ctx, 86, 36, 12); ctx.fill();
      ctx.fillStyle = '#1d1a1a'; rr(ctx, 60, 66, 18, 3.6, 2); ctx.fill(); rr(ctx, 94, 66, 18, 3.6, 2); ctx.fill();
      ctx.strokeStyle = '#3a4a5a'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(86, 104, 16, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = '#8b909b'; circle(ctx, 100, 106, 4); ctx.fill();
      ctx.fillStyle = '#4a9a5a'; rr(ctx, 128, 116, 7, 20, 2); ctx.fill(); rr(ctx, 121, 123, 21, 7, 2); ctx.fill();
    } else if (id === 'abbas') {
      ctx.fillStyle = '#2b1f16'; ctx.beginPath(); ctx.ellipse(86, 50, 34, 16, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#2b1f16'; ctx.lineWidth = 2.6;
      circle(ctx, 73, 76, 8); ctx.stroke(); circle(ctx, 101, 76, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(81, 76); ctx.lineTo(93, 76); ctx.stroke();
      ctx.fillStyle = '#2b1f16'; rr(ctx, 78, 88, 18, 4.4, 2); ctx.fill();
      ctx.fillStyle = '#fff8e6'; ctx.save(); ctx.translate(132, 130); ctx.rotate(-0.3);
      rr(ctx, -14, -10, 28, 20, 3); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#c9422c'; rr(ctx, 124, 116, 10, 5, 2); ctx.fill();
    }
    // ضوء حافة
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(86, 76, 34, -1.3, 0.3); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  };
})(AZ.Art);

(function (A) {
  var TAU = Math.PI * 2;
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }

  A.poster = function (ctx, w, h, time) {
    var S = Math.max(w / 1000, h / 1600);
    ctx.save();
    ctx.translate((w - 1000 * S) / 2, (h - 1600 * S) / 2);
    ctx.scale(S, S);

    var sky = ctx.createLinearGradient(0, 0, 0, 800);
    sky.addColorStop(0, '#241533');
    sky.addColorStop(0.30, '#5e2c3c');
    sky.addColorStop(0.55, '#a8492f');
    sky.addColorStop(0.78, '#e07a35');
    sky.addColorStop(1, '#f6b95c');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 1600);

    // نجوم خفيفة
    for (var st = 0; st < 26; st++) {
      ctx.globalAlpha = 0.25 + Math.sin(time * 1.5 + st) * 0.15;
      ctx.fillStyle = '#ffe9c0';
      circle(ctx, (st * 157) % 1000, (st * 97) % 380, 1.4 + (st % 3) * 0.7); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // شمس
    var sunX = 500, sunY = 470, sunR = 192;
    var glow = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, sunR * 2.4);
    glow.addColorStop(0, 'rgba(255,226,150,.9)');
    glow.addColorStop(0.38, 'rgba(255,168,70,.32)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow; circle(ctx, sunX, sunY, sunR * 2.4); ctx.fill();
    ctx.fillStyle = '#ffd98a'; circle(ctx, sunX, sunY, sunR); ctx.fill();
    ctx.fillStyle = 'rgba(255,244,200,.5)'; circle(ctx, sunX, sunY, sunR * 0.7); ctx.fill();

    // سحاب
    ctx.globalAlpha = 0.16; ctx.fillStyle = '#3a2030';
    for (var c = 0; c < 4; c++) {
      ell(ctx, 480 + Math.sin(c * 2.1) * 140, 150 + c * 95, 470 + c * 80, 20 + c * 5); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // قرية
    ctx.fillStyle = '#4e2a1e';
    ctx.fillRect(0, 640, 1000, 70);
    var houses = [[60, 150, 74], [215, 118, 58], [380, 168, 86], [585, 126, 62], [745, 158, 78], [880, 108, 54]];
    houses.forEach(function (hs) {
      var hx = hs[0], hw = hs[1], hh = hs[2];
      ctx.fillStyle = '#4e2a1e';
      rr(ctx, hx, 640 - hh, hw, hh, 6); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hx + hw / 2, 640 - hh, hw * 0.33, hh * 0.44, 0, Math.PI, 0); ctx.fill();
    });
    ctx.fillStyle = '#43231a';
    rr(ctx, 668, 452, 32, 190, 6); ctx.fill();
    ctx.beginPath(); ctx.moveTo(668, 452); ctx.lineTo(684, 408); ctx.lineTo(700, 452); ctx.fill();
    ctx.fillStyle = '#ffcf72'; rr(ctx, 675, 510, 16, 22, 4); ctx.fill();
    for (var p = 0; p < 8; p++) {
      var px = 30 + p * 136, ph = 110 + (p % 3) * 34;
      ctx.strokeStyle = '#43231a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, 640); ctx.quadraticCurveTo(px + 7, 640 - ph * 0.6, px + 2, 640 - ph); ctx.stroke();
      ctx.fillStyle = '#43231a';
      for (var f = 0; f < 6; f++) {
        var fa = -Math.PI + f * 0.52;
        ctx.beginPath(); ctx.moveTo(px + 2, 640 - ph);
        ctx.quadraticCurveTo(px + 2 + Math.cos(fa) * 28, 640 - ph + Math.sin(fa) * 24,
                             px + 2 + Math.cos(fa) * 52, 640 - ph + Math.sin(fa) * 38 + 7);
        ctx.quadraticCurveTo(px + 2 + Math.cos(fa) * 24, 640 - ph + Math.sin(fa) * 13, px + 2, 640 - ph);
        ctx.fill();
      }
    }

    // أرض
    var ground = ctx.createLinearGradient(0, 680, 0, 1600);
    ground.addColorStop(0, '#7d5228');
    ground.addColorStop(0.35, '#56341a');
    ground.addColorStop(1, '#1e1108');
    ctx.fillStyle = ground; ctx.fillRect(0, 680, 1000, 920);

    // طريق
    ctx.globalAlpha = 0.45; ctx.fillStyle = '#9a6634';
    ctx.beginPath(); ctx.moveTo(452, 680); ctx.lineTo(548, 680); ctx.lineTo(860, 1600); ctx.lineTo(140, 1600); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.3; ctx.fillStyle = '#c98a4a';
    ctx.beginPath(); ctx.moveTo(476, 680); ctx.lineTo(524, 680); ctx.lineTo(700, 1600); ctx.lineTo(300, 1600); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;

    A.coverPalm(ctx, 52, 1000, 1.5, time, '#241309');
    A.coverPalm(ctx, 948, 1040, 1.6, time, '#241309');

    // غبار وشرار
    for (var e = 0; e < 40; e++) {
      var ex = (e * 137 + 40) % 1000;
      var ey = 520 + ((e * 219) % 700) - (time * 14 + e * 7) % 130;
      ctx.globalAlpha = 0.35 + (e % 4) * 0.1;
      ctx.fillStyle = e % 3 ? '#ffcf72' : '#ff9a5a';
      circle(ctx, ex, ey, 1.4 + (e % 4) * 0.8); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // الأبطال
    A.bustMazen(ctx, 604, 892, 0.76, time);
    A.bustMohamed(ctx, 420, 905, 0.86, time);
    A.bustKhaled(ctx, 742, 910, 0.87, time);
    A.bustSha3rawy(ctx, 252, 928, 1.06, time);

    // تعتيم فوق وتحت
    var top = ctx.createLinearGradient(0, 0, 0, 420);
    top.addColorStop(0, 'rgba(12,7,14,.82)'); top.addColorStop(1, 'rgba(12,7,14,0)');
    ctx.fillStyle = top; ctx.fillRect(0, 0, 1000, 420);
    var vig = ctx.createLinearGradient(0, 940, 0, 1600);
    vig.addColorStop(0, 'rgba(16,9,5,0)');
    vig.addColorStop(0.35, 'rgba(16,9,5,.8)');
    vig.addColorStop(1, 'rgba(12,7,4,.98)');
    ctx.fillStyle = vig; ctx.fillRect(0, 940, 1000, 660);

    ctx.globalAlpha = 0.4; ctx.strokeStyle = 'rgba(245,185,60,.22)'; ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, 972, 1572);
    ctx.globalAlpha = 1;
    ctx.restore();
  };
})(AZ.Art);
