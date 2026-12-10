'use strict';
/* ============================================================
   حرب الفلاحين — الرسم: الأرضية والأبراج والمصايد والضربات
   كل الرسم بالكود، بيكسل مربّع، بدون أي صور خارجية.
   ============================================================ */
var ART = {};
AZ.ART = ART;
(function () {
  var P = AZ.PAL, T = AZ.TILE, W = AZ.W, H = AZ.H;
  ART._c = {};

  function C(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function R(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function cache(k, fn) { if (!ART._c[k]) ART._c[k] = fn(); return ART._c[k]; }
  ART.cache = cache;
  ART.C = C; ART.R = R;

  /* ================= الثيمات ================= */
  var THEMES = {
    day:  {gnd:P.sand2, g2:P.sand1, g3:P.sand3, path:P.sand4, path2:P.sand5, edge:P.sand6,
           grass:P.gr2, grass2:P.gr3, shade:'rgba(70,35,45,.16)', tint:null, glow:0},
    dusk: {gnd:P.sand2, g2:P.sand1, g3:P.sand3, path:P.sand4, path2:P.sand5, edge:P.sand6,
           grass:P.gr2, grass2:P.gr3, shade:'rgba(70,25,40,.22)', tint:'rgba(214,96,44,.20)', glow:0},
    night:{gnd:P.sand2, g2:P.sand1, g3:P.sand3, path:P.sand4, path2:P.sand5, edge:P.sand6,
           grass:P.gr2, grass2:P.gr3, shade:'rgba(20,10,40,.30)', tint:'rgba(44,36,96,.52)', glow:1}
  };
  ART.THEMES = THEMES;

  /* ================= أرضية المرحلة ================= */
  ART.terrain = function (map, path, ver) {
    var P0 = path || map.path, v = ver || 0;
    if (map._ter && map._terV === v && map._terP === P0) return map._ter;
    var out = (function () {
      var th = THEMES[map.theme] || THEMES.day;
      var cv = C(W, H), g = cv.getContext('2d');
      var rnd = AZ.rng(map.seed * 31 + 7), i, x, y;
      var n = P0.nodes;

      /* ---------- أرضية ---------- */
      R(g, 0, 0, W, H, th.gnd);
      /* كثبان عريضة */
      for (i = 0; i < 7; i++) {
        var dx0 = rnd() * W, dy0 = rnd() * H, dw = 40 + rnd() * 80, dh = 14 + rnd() * 26;
        g.globalAlpha = 0.16;
        g.fillStyle = i % 2 ? th.g2 : th.g3;
        g.beginPath(); g.ellipse(dx0, dy0, dw, dh, 0, 0, 7); g.fill();
        g.globalAlpha = 1;
      }
      /* نويز */
      for (i = 0; i < 2600; i++) {
        x = (rnd() * W) | 0; y = (rnd() * H) | 0;
        R(g, x, y, 1, 1, rnd() < 0.55 ? th.g2 : th.g3);
      }

      /* ---------- بقع عشب ---------- */
      for (i = 0; i < 14; i++) {
        var cx = rnd() * W, cy = rnd() * H, rad = 9 + rnd() * 15;
        var pts = [], a;
        for (a = 0; a < 12; a++) {
          var ang = a / 12 * Math.PI * 2, rr = rad * (0.62 + rnd() * 0.55);
          pts.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.68]);
        }
        g.fillStyle = th.grass2;
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
        for (a = 1; a < pts.length; a++) g.lineTo(pts[a][0], pts[a][1]);
        g.closePath(); g.fill();
        g.fillStyle = th.grass;
        g.beginPath();
        for (a = 0; a < pts.length; a++) {
          var px2 = cx + (pts[a][0] - cx) * 0.8, py2 = cy + (pts[a][1] - cy) * 0.8 - 1;
          a ? g.lineTo(px2, py2) : g.moveTo(px2, py2);
        }
        g.closePath(); g.fill();
        /* حواف متناثرة */
        for (a = 0; a < 26; a++) {
          var aa = rnd() * Math.PI * 2, rr2 = rad * (0.85 + rnd() * 0.35);
          R(g, cx + Math.cos(aa) * rr2, cy + Math.sin(aa) * rr2 * 0.68, 1, 1, rnd() < 0.5 ? th.grass : th.grass2);
        }
        /* نجيلة */
        for (a = 0; a < 9; a++) {
          var gx = cx + (rnd() - 0.5) * rad * 1.2, gy = cy + (rnd() - 0.5) * rad * 0.8;
          R(g, gx, gy, 1, 2, P.gr4);
          R(g, gx, gy - 1, 1, 1, P.gr1);
        }
      }

      /* ---------- الطريق ---------- */
      function tracePath() {
        g.beginPath();
        g.moveTo(n[0].x, n[0].y);
        for (var k = 1; k < n.length; k++) g.lineTo(n[k].x, n[k].y);
      }
      g.lineJoin = 'round';
      g.lineCap = 'round';
      tracePath(); g.strokeStyle = th.edge; g.lineWidth = 17; g.stroke();
      tracePath(); g.strokeStyle = th.path2; g.lineWidth = 15; g.stroke();
      tracePath(); g.strokeStyle = th.path; g.lineWidth = 13; g.stroke();
      /* مسارين عجل */
      g.globalAlpha = 0.35;
      tracePath(); g.strokeStyle = th.path2; g.lineWidth = 9; g.stroke();
      g.globalAlpha = 1;
      tracePath(); g.strokeStyle = P.sand4; g.lineWidth = 7; g.stroke();
      g.globalAlpha = 0.5;
      tracePath(); g.strokeStyle = P.sand5; g.lineWidth = 1; g.stroke();
      g.globalAlpha = 1;

      /* حصى وحفر على الطريق */
      for (i = 0; i < 300; i++) {
        var node = n[(rnd() * n.length) | 0];
        var ox = (rnd() - 0.5) * 11, oy = (rnd() - 0.5) * 11;
        R(g, node.x + ox, node.y + oy, 1, 1, rnd() < 0.55 ? P.sand5 : P.sand3);
      }
      for (i = 0; i < 40; i++) {
        var node2 = n[(rnd() * n.length) | 0];
        var ox2 = (rnd() - 0.5) * 8, oy2 = (rnd() - 0.5) * 8;
        g.globalAlpha = 0.25;
        R(g, node2.x + ox2, node2.y + oy2, 2, 1, P.sand6);
        g.globalAlpha = 1;
      }

      /* ---------- ظلال الديكور ---------- */
      for (i = 0; i < map.props.length; i++) {
        var pr = map.props[i];
        if (pr.kind === 'field') continue;
        var sw = pr.kind === 'house' ? 17 : pr.kind === 'palm' ? 11 : 8;
        g.globalAlpha = 0.20;
        g.fillStyle = '#3a1f2a';
        g.beginPath(); g.ellipse(pr.x + 1, pr.y + 4, sw / 2, 2.6, 0, 0, 7); g.fill();
        g.globalAlpha = 1;
      }

      /* ---------- الديكور ---------- */
      for (i = 0; i < map.props.length; i++) {
        var d = map.props[i];
        var spr = ART.prop(d.kind, d.seed, map.theme);
        g.drawImage(spr, Math.round(d.x - spr.width / 2), Math.round(d.y + T / 2 - spr.height));
      }

      /* ---------- البوابة ---------- */
      var e = map.exit, spr2 = gate();
      g.drawImage(spr2, Math.round(e.x - spr2.width / 2), Math.round(e.y - spr2.height + 6));

      /* ---------- الجو ---------- */
      if (th.tint) { g.globalCompositeOperation = 'source-atop'; R(g, 0, 0, W, H, th.tint); g.globalCompositeOperation = 'source-over'; }
      if (map.theme === 'night') {
        for (i = 0; i < 40; i++) R(g, (rnd() * W) | 0, (rnd() * H) | 0, 1, 1, rnd() < 0.4 ? P.ember : '#c9d8ff');
      }
      /* إطار داكن */
      g.globalCompositeOperation = 'source-atop';
      var grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, 'rgba(15,8,22,.30)'); grd.addColorStop(0.10, 'rgba(15,8,22,0)');
      grd.addColorStop(0.90, 'rgba(15,8,22,0)'); grd.addColorStop(1, 'rgba(15,8,22,.30)');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      return cv;
    })();
    map._ter = out; map._terV = v; map._terP = P0;
    return out;
  };

  /* ================= الديكور ================= */
  ART.prop = function (kind, seed, theme) {
    return cache('prop:' + kind + ':' + (seed % 5) + ':' + theme, function () {
      var rnd = AZ.rng(seed + 3);
      if (kind === 'palm') return palm(rnd);
      if (kind === 'house') return house(rnd, theme);
      if (kind === 'field') return field(rnd);
      if (kind === 'hay') return hay();
      if (kind === 'rock') return rock(rnd);
      return bush(rnd);
    });
  };

  function palm(rnd) {
    var cv = C(24, 34), g = cv.getContext('2d');
    var bx = 12, by = 33;
    /* جذع */
    for (var i = 0; i < 18; i++) {
      var lean = Math.round(i * 0.10);
      R(g, bx - 1 + lean, by - i, 2, 1, i % 4 === 0 ? P.wood2 : P.wood);
      R(g, bx + 1 + lean, by - i, 1, 1, P.wood3);
    }
    var cx = bx + 2, cy = by - 18;
    /* سعف */
    var arms = [[-10, -2], [-8, -6], [-4, -9], [1, -9], [6, -7], [9, -3], [9, 1], [-9, 2], [-5, 3], [5, 3]];
    for (i = 0; i < arms.length; i++) {
      var ax = arms[i][0], ay = arms[i][1];
      for (var s2 = 0; s2 < 8; s2++) {
        var t = s2 / 7;
        var px2 = cx + ax * t, py2 = cy + ay * t + t * t * 4;
        R(g, px2, py2, 1, 1, s2 < 4 ? P.gr2 : P.gr3);
        if (s2 > 1) R(g, px2, py2 + 1, 1, 1, P.gr4);
      }
    }
    /* قلب النخلة */
    R(g, cx - 1, cy - 1, 3, 3, P.gr4);
    R(g, cx, cy - 2, 1, 1, P.gr1);
    /* بلح */
    R(g, cx - 2, cy + 3, 1, 2, P.org2); R(g, cx + 2, cy + 3, 1, 2, P.org);
    R(g, cx, cy + 4, 1, 2, P.org2);
    return cv;
  }

  function house(rnd, theme) {
    var cv = C(30, 26), g = cv.getContext('2d');
    var w = 22 + ((rnd() * 5) | 0), h = 13, x0 = 15 - w / 2, y0 = 25 - h;
    /* جدران طين */
    R(g, x0, y0, w, h, P.sand3);
    R(g, x0, y0, w, 1, P.sand2);
    R(g, x0, y0 + h - 2, w, 2, P.sand4);
    for (var i = 0; i < 8; i++) R(g, x0 + rnd() * w, y0 + 2 + rnd() * (h - 5), 2, 1, P.sand4);
    /* سقف */
    R(g, x0 - 1, y0 - 3, w + 2, 4, P.wood2);
    R(g, x0 - 1, y0 - 3, w + 2, 1, P.wood);
    R(g, x0 - 1, y0 + 1, w + 2, 1, P.sand5);
    /* باب */
    R(g, x0 + w / 2 - 2, y0 + h - 7, 4, 7, P.wood3);
    R(g, x0 + w / 2 - 2, y0 + h - 7, 4, 1, P.wood2);
    /* شباك */
    var lit = theme === 'night' || theme === 'dusk';
    R(g, x0 + 2, y0 + 4, 3, 3, lit ? P.gold : P.wood3);
    R(g, x0 + w - 5, y0 + 4, 3, 3, lit ? P.gold : P.wood3);
    if (lit) { R(g, x0 + 2, y0 + 4, 3, 1, P.fire); R(g, x0 + w - 5, y0 + 4, 3, 1, P.fire); }
    /* تفاصيل */
    if (rnd() < 0.5) { R(g, x0 + w - 7, y0 - 6, 3, 4, P.sand3); R(g, x0 + w - 7, y0 - 6, 3, 1, P.sand2); }
    return cv;
  }

  function field(rnd) {
    var cv = C(20, 16), g = cv.getContext('2d');
    R(g, 1, 2, 18, 13, P.sand5);
    R(g, 2, 3, 16, 11, P.gr3);
    for (var r = 0; r < 5; r++) {
      for (var c = 0; c < 8; c++) {
        var on = ((r + c) % 2 === 0);
        R(g, 3 + c * 2, 4 + r * 2, 1, 1, on ? P.gr2 : P.gr4);
        if (rnd() < 0.35) R(g, 3 + c * 2, 3 + r * 2, 1, 1, P.gr1);
      }
    }
    return cv;
  }

  function hay() {
    var cv = C(14, 12), g = cv.getContext('2d');
    R(g, 2, 6, 10, 5, P.gold2); R(g, 2, 6, 10, 1, P.gold);
    R(g, 3, 3, 8, 4, P.gold2); R(g, 3, 3, 8, 1, P.gold);
    R(g, 5, 1, 4, 3, P.gold2); R(g, 5, 1, 4, 1, P.gold);
    for (var i = 0; i < 5; i++) R(g, 3 + i * 2, 7, 1, 3, P.gold3);
    return cv;
  }

  function rock(rnd) {
    var cv = C(14, 10), g = cv.getContext('2d');
    R(g, 2, 5, 10, 4, P.sand4); R(g, 3, 3, 8, 3, P.sand3); R(g, 4, 2, 5, 2, P.sand2);
    R(g, 2, 8, 10, 1, P.sand5);
    for (var i = 0; i < 4; i++) R(g, 3 + rnd() * 8, 4 + rnd() * 3, 1, 1, P.sand5);
    return cv;
  }

  function bush(rnd) {
    var cv = C(14, 10), g = cv.getContext('2d');
    R(g, 3, 5, 9, 4, P.gr4); R(g, 4, 3, 7, 3, P.gr3); R(g, 5, 2, 5, 2, P.gr2);
    R(g, 6, 1, 3, 1, P.gr1);
    for (var i = 0; i < 3; i++) R(g, 4 + rnd() * 7, 3 + rnd() * 4, 1, 1, P.gr1);
    return cv;
  }

  function gate() {
    return cache('gate', function () {
      var cv = C(30, 24), g = cv.getContext('2d');
      R(g, 1, 6, 4, 18, P.wood2); R(g, 1, 6, 1, 18, P.wood);
      R(g, 25, 6, 4, 18, P.wood2); R(g, 25, 6, 1, 18, P.wood);
      R(g, 0, 4, 30, 3, P.wood3); R(g, 0, 4, 30, 1, P.wood);
      R(g, 5, 9, 20, 2, P.wood3);
      /* علم */
      R(g, 27, 0, 1, 6, P.wood3);
      R(g, 21, 1, 6, 4, P.red); R(g, 21, 1, 6, 1, P.red2);
      return cv;
    });
  }

  /* ================= الأبراج ================= */
  /* sprite 26x40، القاعدة في الأسفل */
  ART.tower = function (type, lvl, frame) {
    return cache('tw:' + type + ':' + lvl + ':' + (frame || 0), function () {
      var cv = C(26, 42), g = cv.getContext('2d');
      if (type === 'archer') twArcher(g, lvl, frame || 0);
      else if (type === 'bomb') twBomb(g, lvl, frame || 0);
      else if (type === 'mage') twMage(g, lvl, frame || 0);
      else twBarracks(g, lvl, frame || 0);
      return cv;
    });
  };

  function baseStone(g, w, h, y, col) {
    var x = 13 - w / 2;
    R(g, x, y, w, h, col || P.sand3);
    R(g, x, y, w, 1, P.sand2);
    R(g, x, y + h - 1, w, 1, P.sand5);
    /* مداميك */
    for (var row = 0; row < Math.max(1, Math.floor(h / 3)); row++) {
      var yy = y + 2 + row * 3;
      if (yy > y + h - 2) break;
      R(g, x + 1, yy, w - 2, 1, P.sand4);
      var off = row % 2 ? 2 : 4;
      for (var bx = x + off; bx < x + w - 2; bx += 5) R(g, bx, yy - 2, 1, 2, P.sand4);
    }
  }
  function shadowBase(g, w, y) {
    g.globalAlpha = 0.22;
    g.fillStyle = '#3a1f2a';
    g.beginPath(); g.ellipse(13, y, w / 2, 2.6, 0, 0, 7); g.fill();
    g.globalAlpha = 1;
  }

  /* ---------- برج السهام ---------- */
  function twArcher(g, lvl, f) {
    var B = 40;
    var bodyH = 8 + lvl * 3;             /* ارتفاع الجزء الخشبي */
    shadowBase(g, 20, B);
    baseStone(g, 18, 6, B - 6);
    /* جسم خشبي */
    var wy = B - 6 - bodyH;
    R(g, 6, wy, 14, bodyH, P.wood);
    R(g, 6, wy, 14, 1, P.wood2);
    R(g, 18, wy, 2, bodyH, P.wood2);
    for (var i = 0; i < 4; i++) R(g, 7 + i * 3, wy + 1, 1, bodyH - 2, P.wood2);
    if (lvl >= 2) { R(g, 6, wy + bodyH - 3, 14, 1, P.sand4); }
    /* منصة */
    var py = wy;
    R(g, 3, py - 3, 20, 3, P.wood2);
    R(g, 3, py - 3, 20, 1, P.wood);
    R(g, 3, py, 20, 1, P.wood3);
    /* درابزين */
    R(g, 3, py - 7, 2, 4, P.wood2);
    R(g, 21, py - 7, 2, 4, P.wood2);
    R(g, 4, py - 7, 18, 1, P.wood2);
    R(g, 4, py - 5, 18, 1, P.wood3);
    /* الرامي */
    var ax = 11, ay = py - 7;
    R(g, ax, ay - 5, 5, 5, P.cream);        /* جسم */
    R(g, ax, ay - 5, 5, 1, P.cream2);
    R(g, ax + 3, ay - 5, 2, 5, P.cream3);
    R(g, ax + 1, ay - 9, 3, 4, P.sk2);      /* راس */
    R(g, ax + 1, ay - 10, 4, 2, P.gold2);   /* قبعة */
    R(g, ax + 1, ay - 10, 4, 1, P.gold);
    R(g, ax + 4, ay - 6, 1, 2, P.sk2);
    /* قوس */
    R(g, ax + 6, ay - 8, 1, 6, P.wood3);
    R(g, ax + 5, ay - 8, 1, 1, P.wood3);
    R(g, ax + 5, ay - 3, 1, 1, P.wood3);
    if (lvl >= 3) { R(g, ax - 2, ay - 6, 1, 4, P.steel2); }
    /* علم */
    var wav = [0, 1, 0, -1][f & 3];
    R(g, 22, py - 16, 1, 10, P.wood3);
    R(g, 15, py - 16 + wav, 7, 4, P.red);
    R(g, 15, py - 16 + wav, 7, 1, P.red2);
    R(g, 15, py - 14 + wav, 4, 1, P.red3);
    if (lvl >= 2) { R(g, 3, py - 15, 1, 8, P.wood3); R(g, 4, py - 15, 5, 3, P.tel2); }
  }

  /* ---------- برج القنابل ---------- */
  function twBomb(g, lvl, f) {
    var B = 40;
    shadowBase(g, 22, B);
    baseStone(g, lvl === 1 ? 18 : 22, 7, B - 7);
    /* براميل بارود */
    R(g, 2, B - 13, 5, 6, P.wood); R(g, 2, B - 13, 5, 1, P.wood2);
    R(g, 3, B - 11, 3, 1, P.wood3); R(g, 3, B - 9, 3, 1, P.wood3);
    R(g, 19, B - 12, 5, 5, P.wood); R(g, 19, B - 12, 5, 1, P.wood2);
    R(g, 20, B - 10, 3, 1, P.wood3);
    /* جسم حجري */
    var by = B - 7 - (lvl === 1 ? 8 : 10);
    R(g, 6, by, 14, B - 7 - by, P.sand3);
    R(g, 6, by, 14, 1, P.sand2);
    R(g, 18, by, 2, B - 7 - by, P.sand4);
    R(g, 6, by + 2, 14, 1, P.sand4);
    /* مدفع */
    var cy2 = by - 5;
    R(g, 5, cy2, 15, 5, P.steel3);
    R(g, 5, cy2, 15, 1, P.steel2);
    R(g, 5, cy2 + 4, 15, 1, P.steel2);
    R(g, 18, cy2 - 1, 4, 7, P.steel2);
    R(g, 18, cy2 - 1, 4, 1, P.steel);
    R(g, 21, cy2 + 1, 1, 3, P.ink);
    R(g, 6, cy2 + 1, 2, 3, P.steel);
    /* عجلة */
    g.fillStyle = P.wood3; g.beginPath(); g.arc(11, B - 7, 4, 0, 7); g.fill();
    g.fillStyle = P.wood; g.beginPath(); g.arc(11, B - 7, 2.2, 0, 7); g.fill();
    g.fillStyle = P.wood3; g.beginPath(); g.arc(11, B - 7, 1, 0, 7); g.fill();
    if (lvl >= 2) { R(g, 3, by - 3, 4, 3, P.steel2); R(g, 3, by - 3, 4, 1, P.steel); }
    if (lvl === 3) {
      R(g, 2, B - 20, 4, 4, P.steel2); R(g, 2, B - 20, 4, 1, P.steel);
      R(g, 20, by - 4, 5, 3, P.wood2); R(g, 20, by - 4, 5, 1, P.wood);
    }
    if (f === 1) { R(g, 22, cy2 - 3, 2, 2, P.fire); R(g, 24, cy2 - 4, 1, 1, P.ember); }
  }

  /* ---------- برج الساحر ---------- */
  function twMage(g, lvl, f) {
    var B = 40;
    var hgt = 16 + lvl * 4;
    shadowBase(g, 18, B);
    baseStone(g, 14, 5, B - 5);
    var ty = B - 5 - hgt;
    /* جسم البرج */
    R(g, 7, ty, 12, hgt, P.sand3);
    R(g, 7, ty, 2, hgt, P.sand2);
    R(g, 17, ty, 2, hgt, P.sand4);
    for (var i = 0; i < 5; i++) R(g, 9 + (i % 2) * 4, ty + 3 + i * 3, 3, 1, P.sand4);
    /* باب */
    R(g, 11, B - 9, 4, 4, P.pur3);
    R(g, 11, B - 9, 4, 1, P.pur2);
    /* شباك */
    R(g, 10, ty + 4, 2, 2, P.pur2); R(g, 15, ty + 9, 2, 2, P.pur2);
    /* شرفة */
    R(g, 5, ty - 3, 16, 3, P.pur2);
    R(g, 5, ty - 3, 16, 1, P.pur);
    R(g, 5, ty, 16, 1, P.pur3);
    for (var k = 0; k < 4; k++) R(g, 6 + k * 4, ty - 5, 2, 2, P.pur2);
    /* كرة سحرية */
    var oy = ty - 10, pulse = [0, 1, 0, -1][f & 3];
    R(g, 11, oy + pulse, 4, 4, P.pur);
    R(g, 12, oy + 1 + pulse, 2, 2, '#e9c8ff');
    g.globalAlpha = 0.25; g.fillStyle = '#c8a0e0';
    g.beginPath(); g.arc(13, oy + 2 + pulse, 6, 0, 7); g.fill();
    g.globalAlpha = 1;
    if (lvl >= 2) { R(g, 5, ty + 2, 2, 8, P.pur2); R(g, 19, ty + 2, 2, 8, P.pur2); }
    if (lvl === 3) {
      R(g, 8, ty - 6, 10, 2, P.pur3);
      R(g, 10, ty - 8, 6, 2, P.pur2);
      R(g, 11, ty - 11, 4, 3, P.pur);
      R(g, 12, ty - 10, 2, 1, '#f0d8ff');
    }
  }

  /* ---------- الثكنة ---------- */
  function twBarracks(g, lvl, f) {
    var B = 40;
    shadowBase(g, 22, B);
    if (lvl === 1) {
      /* خيمة */
      for (var i = 0; i < 9; i++) {
        var w = 20 - i * 2;
        R(g, 13 - w / 2, B - 2 - i * 1.7, w, 2, i % 2 ? P.cream2 : P.cream);
      }
      /* خطوط قماش حمرا */
      R(g, 8, B - 15, 1, 6, P.red3); R(g, 17, B - 15, 1, 6, P.red3);
      R(g, 10, B - 21, 1, 4, P.red3); R(g, 15, B - 21, 1, 4, P.red3);
      R(g, 12, B - 24, 2, 1, P.red3);
      R(g, 12, B - 20, 2, 4, P.wood3);
      R(g, 13, B - 24, 7, 4, P.red);
      R(g, 13, B - 24, 7, 1, P.red2);
      R(g, 11, B - 7, 5, 7, P.ink2);
      R(g, 12, B - 6, 3, 6, P.ink3);
      /* درع */
      R(g, 19, B - 8, 4, 5, P.wood2); R(g, 20, B - 7, 2, 3, P.steel2);
    } else if (lvl === 2) {
      /* عشة */
      R(g, 3, B - 14, 20, 12, P.sand3);
      R(g, 3, B - 14, 20, 1, P.sand2);
      R(g, 21, B - 14, 2, 12, P.sand4);
      R(g, 1, B - 19, 24, 5, P.wood2);
      R(g, 1, B - 19, 24, 1, P.wood);
      for (var j = 0; j < 6; j++) R(g, 2 + j * 4, B - 18, 2, 3, P.wood3);
      R(g, 9, B - 11, 8, 9, P.wood3);
      R(g, 10, B - 10, 6, 8, P.wood2);
      R(g, 20, B - 25, 1, 6, P.wood3);
      R(g, 14, B - 25, 6, 3, P.red);
      R(g, 4, B - 10, 3, 3, P.gold2); R(g, 17, B - 10, 3, 3, P.gold2);
    } else {
      /* حصن */
      R(g, 1, B - 17, 24, 15, P.sand3);
      R(g, 1, B - 17, 24, 1, P.sand2);
      R(g, 23, B - 17, 2, 15, P.sand4);
      R(g, 1, B - 20, 24, 4, P.sand4);
      for (var k2 = 0; k2 < 6; k2++) R(g, 1 + k2 * 4, B - 23, 3, 3, P.sand3);
      R(g, 8, B - 11, 10, 9, P.wood3);
      R(g, 9, B - 10, 8, 8, P.wood2);
      R(g, 1, B - 14, 3, 3, P.ink2); R(g, 22, B - 14, 3, 3, P.ink2);
      R(g, 21, B - 29, 1, 7, P.wood3);
      R(g, 14, B - 29, 7, 4, P.red);
      R(g, 14, B - 29, 7, 1, P.red2);
      R(g, 4, B - 9, 3, 4, P.steel2);
    }
  }

  /* ================= المصايد ================= */
  ART.trap = function (kind, state) {
    return cache('trap:' + kind + ':' + (state || 0), function () {
      var cv = C(16, 16), g = cv.getContext('2d');
      if (kind === 'spikes') {
        if (state === 2) { /* مستهلك */
          R(g, 2, 9, 12, 4, P.sand5); R(g, 3, 10, 10, 2, P.ink2);
          R(g, 5, 8, 1, 3, P.steel3); R(g, 10, 8, 1, 3, P.steel3);
        } else {
          R(g, 1, 9, 14, 4, P.wood3);
          for (var i = 0; i < 5; i++) {
            R(g, 2 + i * 3, 4, 1, 6, P.steel2);
            R(g, 2 + i * 3, 3, 1, 1, P.steel);
            R(g, 3 + i * 3, 5, 1, 5, P.steel3);
          }
        }
      } else {
        R(g, 1, 6, 14, 8, '#2b2230');
        R(g, 2, 7, 12, 5, '#3d3145');
        R(g, 4, 8, 5, 2, '#54445c');
        R(g, 9, 10, 4, 1, '#1d1722');
        if (state === 2) { R(g, 1, 6, 14, 8, 'rgba(60,50,40,.5)'); }
      }
      return cv;
    });
  };

  /* ================= الضربات والانفجارات ================= */
  ART.arrow = function () {
    return cache('arrow', function () {
      var cv = C(9, 3), g = cv.getContext('2d');
      R(g, 0, 1, 6, 1, P.wood3); R(g, 6, 0, 2, 3, P.steel); R(g, 1, 0, 2, 1, P.cream3); R(g, 1, 2, 2, 1, P.cream3);
      return cv;
    });
  };
  ART.bombShot = function () {
    return cache('bombShot', function () {
      var cv = C(7, 7), g = cv.getContext('2d');
      R(g, 1, 1, 5, 5, '#2b2b33'); R(g, 2, 1, 3, 1, '#4a4a55'); R(g, 2, 2, 2, 2, '#5b5b68');
      R(g, 4, 0, 1, 1, P.gold2);
      return cv;
    });
  };
  ART.magicShot = function (c) {
    return cache('magicShot:' + c, function () {
      var cv = C(7, 7), g = cv.getContext('2d');
      R(g, 2, 1, 3, 5, P.pur); R(g, 1, 2, 5, 3, P.pur);
      R(g, 2, 2, 3, 3, '#e9c8ff'); R(g, 3, 3, 1, 1, '#ffffff');
      return cv;
    });
  };
  ART.explosion = function (f) {
    return cache('expl:' + f, function () {
      var cv = C(26, 26), g = cv.getContext('2d');
      var r = [3, 7, 11, 13][f] || 3;
      g.globalAlpha = f === 3 ? 0.5 : 1;
      g.fillStyle = P.fire2;
      g.beginPath(); g.arc(13, 13, r, 0, 7); g.fill();
      g.fillStyle = P.fire;
      g.beginPath(); g.arc(13, 13, r * 0.68, 0, 7); g.fill();
      if (f < 3) { g.fillStyle = P.ember; g.beginPath(); g.arc(13, 13, r * 0.34, 0, 7); g.fill(); }
      return cv;
    });
  };
  ART.spark = function (col) {
    return cache('spark:' + col, function () {
      var cv = C(5, 5), g = cv.getContext('2d');
      R(g, 2, 0, 1, 5, col); R(g, 0, 2, 5, 1, col);
      R(g, 2, 2, 1, 1, '#ffffff');
      return cv;
    });
  };
  ART.shadow = function (w) {
    return cache('shadow:' + w, function () {
      var cv = C(w, 4), g = cv.getContext('2d');
      g.fillStyle = 'rgba(20,10,26,.28)';
      g.beginPath(); g.ellipse(w / 2, 2, w / 2 - 0.5, 1.8, 0, 0, 7); g.fill();
      return cv;
    });
  };

  /* ================= أيقونات ================= */
  ART.icon = function (key) {
    return cache('icon:' + key, function () {
      var cv = C(40, 40), g = cv.getContext('2d');
      if (AZ.TOWERS[key]) {
        var s = ART.tower(key, 1, 0);
        g.drawImage(s, 7, 0, 26, 40);
      } else if (key === 'bolt' || key === 'freeze' || key === 'falcon') {
        if (key === 'bolt') {
          R(g, 20, 4, 8, 14, P.gold); R(g, 16, 14, 8, 6, P.gold);
          R(g, 12, 18, 8, 6, P.gold); R(g, 8, 24, 10, 6, P.gold);
          R(g, 20, 4, 3, 14, P.ember); R(g, 12, 18, 3, 6, P.ember);
          R(g, 18, 12, 4, 8, P.gold2);
        } else if (key === 'freeze') {
          for (var i = 0; i < 3; i++) {
            R(g, 19, 6 + i * 10, 2, 28 - i * 4, '#bfe8ff');
            R(g, 8 + i * 4, 10 + i * 8, 24 - i * 4, 2, '#8fd0f0');
          }
          R(g, 17, 14, 6, 12, '#dff4ff'); R(g, 19, 18, 2, 4, '#ffffff');
        } else {
          R(g, 14, 10, 12, 14, P.wood2);  /* جسم الصقر */
          R(g, 16, 8, 8, 6, P.wood);
          R(g, 26, 6, 6, 5, P.gold2);
          R(g, 30, 8, 3, 2, P.gold);
          R(g, 12, 14, 4, 8, P.wood);
          R(g, 24, 14, 6, 4, P.wood2);
          R(g, 8, 20, 6, 3, P.wood3);
          R(g, 16, 12, 3, 3, P.white); R(g, 18, 13, 1, 1, P.ink);
        }
      } else if (AZ.TRAPS[key]) {
        var t = ART.trap(key, 1);
        g.drawImage(t, 4, 4, 32, 32);
      } else if (key === 'sha3rawy' || key === 'mohamed' || key === 'mazen' || key === 'khaled' ||
                 key === 'mahrous' || key === 'nour' || key === 'abbas') {
        var hs = ART.hero(key, 0);
        g.drawImage(hs, 40 / 2 - hs.width / 2, 40 - hs.height + 2);
      } else if (key.indexOf('enemy_') === 0) {
        var es = ART.enemy(key.slice(6), 0);
        var sc = Math.min(34 / es.width, 36 / es.height);
        var ew = es.width * sc, eh = es.height * sc;
        g.drawImage(es, Math.round((40 - ew) / 2), Math.round(38 - eh), Math.round(ew), Math.round(eh));
      } else if (key.indexOf('boss_') === 0) {
        var bs = ART.boss(key.slice(5), 0);
        var bsc = Math.min(36 / bs.width, 36 / bs.height);
        var bw = bs.width * bsc, bh = bs.height * bsc;
        g.drawImage(bs, Math.round((40 - bw) / 2), Math.round(38 - bh), Math.round(bw), Math.round(bh));
      } else if (AZ.UPGRADES.some(function (u) { return u.key === key; })) {
        upIcon(g, key);
      }
      return cv;
    });
  };

  function upIcon(g, key) {
    if (key === 'dmg') { R(g, 8, 26, 24, 4, P.steel2); R(g, 18, 6, 4, 20, P.steel); R(g, 16, 8, 8, 3, P.steel); R(g, 18, 6, 2, 20, P.white); }
    else if (key === 'range') {
      R(g, 6, 14, 28, 12, P.cream); R(g, 18, 14, 4, 12, P.ink2);
      R(g, 18, 18, 4, 4, P.red2); R(g, 8, 16, 2, 2, P.blu);
    }
    else if (key === 'gold') { R(g, 10, 10, 20, 20, P.gold2); R(g, 12, 12, 16, 16, P.gold); R(g, 16, 16, 8, 8, P.gold2); R(g, 18, 18, 4, 4, P.ember); }
    else if (key === 'lives') { R(g, 10, 8, 8, 8, P.red); R(g, 22, 8, 8, 8, P.red); R(g, 8, 14, 24, 8, P.red); R(g, 12, 22, 16, 4, P.red2); R(g, 16, 26, 8, 4, P.red2); R(g, 12, 10, 4, 3, P.white); }
    else if (key === 'cheap') { R(g, 8, 12, 24, 16, P.cream2); R(g, 10, 14, 20, 12, P.cream); R(g, 14, 18, 4, 4, P.ink2); R(g, 22, 18, 4, 4, P.ink2); R(g, 12, 8, 4, 4, P.wood3); }
    else if (key === 'cool') { R(g, 20, 6, 8, 12, P.gold); R(g, 14, 16, 8, 6, P.gold); R(g, 10, 22, 8, 6, P.gold); R(g, 6, 26, 8, 4, P.gold2); R(g, 20, 6, 3, 12, P.ember); }
    else if (key === 'herohp') { R(g, 8, 10, 24, 4, P.steel); R(g, 12, 14, 16, 4, P.steel2); R(g, 16, 18, 8, 14, P.steel3); R(g, 8, 10, 24, 2, P.white); }
    else { R(g, 10, 12, 20, 20, P.tel2); R(g, 12, 14, 16, 16, P.tel); R(g, 16, 18, 8, 8, P.tel3); R(g, 12, 6, 16, 6, P.tel2); R(g, 14, 8, 12, 2, P.tel); }
  }

  /* ================= خلفية الرئيسية ================= */
  /* ================= شاشة الغلاف: الأربعة أبطال ================= */
  ART.homeScene = function (w, h) {
    return cache('home2:' + w + 'x' + h, function () {
      var cv = C(w, h), g = cv.getContext('2d');
      var hor = Math.round(h * 0.34);
      var sky = ['#241533', '#33203f', '#472a4c', '#63354f', '#8a4055', '#b25056', '#d0695a', '#e8855c', '#f2a45f', '#f7c47a'];
      var bh = hor / sky.length;
      for (var i = 0; i < sky.length; i++) {
        R(g, 0, Math.floor(i * bh), w, Math.ceil(bh) + 1, sky[i]);
        if (i < sky.length - 1) {
          for (var x = (i % 2); x < w; x += 2) R(g, x, Math.floor((i + 1) * bh) - 1, 1, 1, sky[i + 1]);
        }
      }
      /* نجوم خفيفة */
      var stars = [[0.08, 0.06], [0.2, 0.11], [0.33, 0.04], [0.47, 0.09], [0.58, 0.03], [0.71, 0.08], [0.86, 0.05], [0.94, 0.12], [0.4, 0.16], [0.64, 0.14]];
      for (var si = 0; si < stars.length; si++) {
        R(g, Math.round(stars[si][0] * w), Math.round(stars[si][1] * h), 1, 1, 'rgba(255,240,210,.5)');
      }
      /* شمس */
      var sx = Math.round(w * 0.70), sy = Math.round(hor - h * 0.13), sr = Math.max(4, Math.round(w * 0.10));
      g.fillStyle = '#f9d9a0'; g.beginPath(); g.arc(sx, sy, sr + 3, 0, 7); g.fill();
      g.fillStyle = '#fff0c8'; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
      for (var a = 0; a < 16; a++) {
        var ang = a / 16 * Math.PI * 2;
        R(g, Math.round(sx + Math.cos(ang) * (sr + 5)), Math.round(sy + Math.sin(ang) * (sr + 5)), 1, 1, 'rgba(255,240,200,.5)');
      }
      /* أهرامات */
      for (var p2 = 0; p2 < 2; p2++) {
        var pw = Math.round(w * (0.26 - p2 * 0.08)), ph = Math.round(h * (0.10 - p2 * 0.02));
        var px = Math.round(w * (0.02 + p2 * 0.62));
        g.fillStyle = p2 === 0 ? '#c98a5e' : '#b87a52';
        g.beginPath(); g.moveTo(px, hor - ph); g.lineTo(px + pw, hor); g.lineTo(px, hor); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,220,180,.16)';
        g.beginPath(); g.moveTo(px, hor - ph); g.lineTo(px + pw * 0.5, hor); g.lineTo(px, hor); g.closePath(); g.fill();
      }
      /* بيوت القرية على الأفق */
      var houses = [[0.01, 0.17, 0.075], [0.19, 0.13, 0.06], [0.33, 0.10, 0.05], [0.50, 0.14, 0.07], [0.66, 0.09, 0.05], [0.80, 0.15, 0.08]];
      for (var hi = 0; hi < houses.length; hi++) {
        var hx = Math.round(houses[hi][0] * w), hw = Math.round(houses[hi][1] * w);
        var hh = Math.round(houses[hi][2] * h);
        var hy = hor - hh;
        R(g, hx, hy, hw, hh, hi % 2 ? '#b98a56' : '#c69a63');
        R(g, hx, hy, hw, 1, '#dcb684');
        R(g, hx + hw - 1, hy, 1, hh, '#9c7042');
        R(g, hx - 1, hy - 2, hw + 2, 2, '#6a4224');
        R(g, hx - 1, hy - 2, hw + 2, 1, '#8a5a34');
        R(g, hx + Math.round(hw * 0.22), hy + Math.round(hh * 0.34), Math.max(2, Math.round(hw * 0.15)), Math.max(2, Math.round(hh * 0.15)), '#f2bd45');
        R(g, hx + Math.round(hw * 0.6), hy + Math.round(hh * 0.56), Math.max(2, Math.round(hw * 0.13)), Math.max(2, Math.round(hh * 0.13)), '#e0872b');
        R(g, hx + Math.round(hw * 0.44), hor - Math.round(hh * 0.36), Math.max(2, Math.round(hw * 0.13)), Math.round(hh * 0.36), '#472b17');
      }
      /* نخيل على الجانبين */
      function palm(px2, ph2) {
        for (var t2 = 0; t2 < ph2; t2++) R(g, px2 + Math.round(t2 * 0.06), hor + 2 - t2, 1, 1, '#5a3a20');
        var tx = px2 + Math.round(ph2 * 0.06), ty = hor + 2 - ph2;
        var arms = [[-7, -1], [-6, -4], [-3, -6], [1, -6], [5, -4], [7, -1], [-5, 2], [5, 2]];
        for (var ai = 0; ai < arms.length; ai++) {
          for (var s2 = 0; s2 < 6; s2++) {
            var tt = s2 / 5;
            R(g, Math.round(tx + arms[ai][0] * tt), Math.round(ty + arms[ai][1] * tt + tt * tt * 2), 1, 1, s2 < 3 ? '#4e7f3a' : '#3d6b31');
          }
        }
        R(g, tx - 1, ty, 2, 1, '#5f9a3e');
      }
      palm(Math.round(w * 0.05), Math.round(h * 0.11));
      palm(Math.round(w * 0.90), Math.round(h * 0.12));
      /* رمل وأرض */
      R(g, 0, hor, w, h - hor, '#d9a05c');
      R(g, 0, hor, w, 2, '#efc287');
      R(g, 0, hor + Math.round((h - hor) * 0.18), w, 1, 'rgba(168,110,64,.28)');
      R(g, 0, hor + Math.round((h - hor) * 0.44), w, 1, 'rgba(168,110,64,.20)');
      /* حشيش وحصى على الأرض */
      for (var gi = 0; gi < 26; gi++) {
        var gx = Math.round((gi * 37 % 100) / 100 * w), gy = hor + 3 + Math.round((gi * 53 % 100) / 100 * (h - hor) * 0.30);
        R(g, gx, gy, 1, 1, gi % 3 ? '#8a6a3a' : '#a5804a');
      }

      /* ---------- الأبطال الأربعة ---------- */
      var ids = ['khaled', 'mazen', 'mohamed', 'sha3rawy'];   /* من الشمال لليمين */
      var sp = ART.heroPortrait('sha3rawy');
      var hw = sp.width, hh2 = sp.height;
      var step = Math.max(9, hw - 4);            /* تراكب بسيط: كتف ورا كتف */
      var total = hw + (ids.length - 1) * step;
      var x0 = Math.round((w - total) / 2);
      var feet = hor + Math.round((h - hor) * 0.22);
      /* هالة دافية ورا الأبطال */
      var grd = g.createRadialGradient(w / 2, feet - hh2 * 0.4, 2, w / 2, feet - hh2 * 0.4, Math.max(w * 0.5, hh2));
      grd.addColorStop(0, 'rgba(255,214,140,.14)');
      grd.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = grd;
      g.fillRect(0, Math.max(0, feet - hh2 * 1.6), w, hh2 * 2.2);
      for (var hi2 = 0; hi2 < ids.length; hi2++) {
        var xh = x0 + hi2 * step;
        var yh = feet - hh2 + ((hi2 === 0 || hi2 === 3) ? 1 : 0);
        /* ظل */
        g.globalAlpha = 0.26; g.fillStyle = '#3a1f2a';
        g.beginPath(); g.ellipse(xh + hw / 2, yh + hh2 + 1, hw * 0.52, 2.4, 0, 0, 7); g.fill();
        g.globalAlpha = 1;
        g.drawImage(ART.heroPortrait(ids[hi2]), xh, yh);
      }
      /* مقدمة داكنة متدرجة (بدون خط حاد) */
      var fg = g.createLinearGradient(0, feet - h * 0.04, 0, feet + (h - feet) * 0.55);
      fg.addColorStop(0, 'rgba(40,22,40,0)');
      fg.addColorStop(1, 'rgba(40,22,40,.30)');
      g.fillStyle = fg;
      g.fillRect(0, feet - h * 0.04, w, h - feet + h * 0.04);
      return cv;
    });
  };
})();
