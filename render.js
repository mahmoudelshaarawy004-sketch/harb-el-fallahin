'use strict';
/* ============================================================
   حرب الفلاحين — الرسم على الشاشة
   ============================================================ */
(function () {
  var P = AZ.PAL, T = AZ.TILE, W = AZ.W, H = AZ.H, ART = AZ.ART;

  /* ---------- خط بيكسل ٣×٥ ---------- */
  var GLY = {
    '0':['111','101','101','101','111'], '1':['010','110','010','010','111'],
    '2':['111','001','111','100','111'], '3':['111','001','111','001','111'],
    '4':['101','101','111','001','001'], '5':['111','100','111','001','111'],
    '6':['111','100','111','101','111'], '7':['111','001','010','010','010'],
    '8':['111','101','111','101','111'], '9':['111','101','111','001','111'],
    '٠':['111','101','101','101','111'], '١':['010','110','010','010','111'],
    '٢':['111','001','111','100','111'], '٣':['111','001','111','001','111'],
    '٤':['101','101','111','001','001'], '٥':['111','100','111','001','111'],
    '٦':['111','100','111','101','111'], '٧':['111','001','010','010','010'],
    '٨':['111','101','111','101','111'], '٩':['111','101','111','001','111'],
    '+':['000','010','111','010','000'], '-':['000','000','111','000','000'],
    '!':['010','010','010','000','010'], 'x':['000','101','010','101','000'],
    '/':['001','001','010','100','100']
  };
  function textW(s) { return s.length * 4 - 1; }
  function drawText(g, s, x, y, col) {
    var cx = x - textW(s) / 2;
    for (var i = 0; i < s.length; i++) {
      var gl = GLY[s[i]];
      if (!gl) { cx += 4; continue; }
      for (var r = 0; r < 5; r++) {
        for (var c = 0; c < 3; c++) {
          if (gl[r][c] === '1') { g.fillStyle = col; g.fillRect(Math.round(cx + c), Math.round(y + r), 1, 1); }
        }
      }
      cx += 4;
    }
  }
  AZ.drawText = drawText;

  /* ---------- حدود سودا حوالين الشخصيات ---------- */
  var outCache = {};
  function outlined(src, col) {
    if (!src.__id) src.__id = Math.random();
    var k = 'o' + src.__id;
    if (outCache[k]) return outCache[k];
    var c = ART.C(src.width + 2, src.height + 2), g = c.getContext('2d');
    var sil = tinted(src, col || '#1b1220');
    g.drawImage(sil, 0, 1); g.drawImage(sil, 2, 1);
    g.drawImage(sil, 1, 0); g.drawImage(sil, 1, 2);
    g.drawImage(src, 1, 1);
    outCache[k] = c;
    return c;
  }

  /* ---------- نسخة بيضا للفلاش ---------- */
  var tintCache = {};
  function tinted(src, col) {
    var k = col + ':' + src.width + 'x' + src.height + ':' + (src.__id || (src.__id = Math.random()));
    if (tintCache[k]) return tintCache[k];
    var c = ART.C(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = col; g.fillRect(0, 0, src.width, src.height);
    tintCache[k] = c;
    return c;
  }

  /* ---------- جندي ---------- */
  function soldierSprite(f) {
    return ART.cache('sol:' + f, function () {
      var cv = ART.C(12, 18), g = cv.getContext('2d');
      var step = [0, 1, 0, -1][f & 3];
      R(g, 3 + (step > 0 ? 1 : 0), 11, 2, 6, P.blu2);
      R(g, 6 + (step < 0 ? -1 : 0), 11, 2, 6, P.blu2);
      R(g, 3, 17, 2, 1, P.ink2); R(g, 6, 17, 2, 1, P.ink2);
      R(g, 2, 5, 8, 7, P.blu);       /* جسم */
      R(g, 2, 5, 8, 1, P.blu2);
      R(g, 7, 6, 3, 6, P.blu3);
      R(g, 3, 8, 6, 1, P.cream2);    /* حزام */
      R(g, 3, 1, 6, 5, P.sk2);       /* راس */
      R(g, 3, 1, 6, 1, P.sk3);
      R(g, 3, 0, 6, 2, P.steel2);    /* خوذة */
      R(g, 4, 3, 1, 1, P.ink); R(g, 7, 3, 1, 1, P.ink);
      R(g, 9, 6, 1, 5, P.wood3);     /* رمح */
      R(g, 9, 4, 1, 2, P.steel);
      return cv;
    });
  }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }

  /* ---------- الكاينة ---------- */
  function View(canvas, game) {
    this.cv = canvas;
    this.g = canvas.getContext('2d');
    this.buf = ART.C(W, H);
    this.bg = this.buf.getContext('2d');
    this.game = game;
    this.terrain = ART.terrain(game.map, game.path, game.pathVer);
    this._tv = game.pathVer;
    this.K = 1;
    this.sel = null;
    this.ghost = null;
    this.resize();
  }
  AZ.View = View;

  View.prototype.resize = function () {
    var stage = this.cv.parentElement;
    var rw = stage.clientWidth, rh = stage.clientHeight;
    if (rw < 40 || rh < 40) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var s = Math.min(rw / W, rh / H);
    var K = Math.max(1, Math.floor(s * dpr));
    this.K = K;
    this.cv.width = W * K;
    this.cv.height = H * K;
    this.cv.style.width = (W * s) + 'px';
    this.cv.style.height = (H * s) + 'px';
    this.g.imageSmoothingEnabled = false;
  };

  /* من إحداثيات اللمس لإحداثيات اللعبة */
  View.prototype.toGame = function (clientX, clientY) {
    var r = this.cv.getBoundingClientRect();
    return {
      x: (clientX - r.left) / r.width * W,
      y: (clientY - r.top) / r.height * H
    };
  };

  View.prototype.draw = function (dt) {
    var g = this.bg, game = this.game;
    g.imageSmoothingEnabled = false;
    /* لو الطريق اتغيّر (برج اتحط على الطريق أو برج اتباع) نعيد رسم الأرض بالمسار الجديد */
    if (game.pathVer !== this._tv) {
      this.terrain = ART.terrain(game.map, game.path, game.pathVer);
      this._tv = game.pathVer;
    }
    g.drawImage(this.terrain, 0, 0);

    /* المصايد */
    for (var i = 0; i < game.traps.length; i++) {
      var tr = game.traps[i];
      var st = tr.kind === 'spikes' ? (tr.hits <= 2 ? 2 : 1) : (tr.life < 5 ? 2 : 1);
      g.drawImage(ART.trap(tr.kind, st), Math.round(tr.x - 8), Math.round(tr.y - 8));
    }

    /* أماكن البناء */
    if (this.buildMode) {
      g.globalAlpha = 0.30;
      for (var c = 0; c < AZ.COLS; c++) {
        for (var r = 0; r < AZ.ROWS; r++) {
          if (game.canBuild(c, r)) {
            g.fillStyle = '#8fe08a';
            g.fillRect(c * T + 3, r * T + 3, T - 6, T - 6);
          }
        }
      }
      g.globalAlpha = 1;
    }
    if (this.trapMode) {
      g.globalAlpha = 0.55;
      g.strokeStyle = '#ffcf5e';
      for (var c2 = 0; c2 < AZ.COLS; c2++) {
        for (var r2 = 0; r2 < AZ.ROWS; r2++) {
          if (game.canTrap(c2, r2)) {
            g.fillStyle = '#ffcf5e';
            g.fillRect(c2 * T + 8, r2 * T + 8, 2, 2);
          }
        }
      }
      g.globalAlpha = 1;
    }

    /* ترتيب الرسم بالعمق */
    var items = [];
    var j;
    for (j = 0; j < game.towers.length; j++) {
      var tw = game.towers[j];
      items.push({y:tw.y + 8, kind:'tower', o:tw});
    }
    for (j = 0; j < game.heroes.length; j++) {
      var h = game.heroes[j];
      if (!h.dead) items.push({y:h.y + 6, kind:'hero', o:h});
    }
    for (j = 0; j < game.soldiers.length; j++) {
      var s = game.soldiers[j];
      if (s.alive) items.push({y:s.y + 6, kind:'soldier', o:s});
    }
    for (j = 0; j < game.enemies.length; j++) {
      var e = game.enemies[j];
      items.push({y:e.y + 6, kind:'enemy', o:e});
    }
    if (game.falcon) items.push({y:game.falcon.y, kind:'falcon', o:game.falcon});
    items.sort(function (a, b) { return a.y - b.y; });

    for (j = 0; j < items.length; j++) this.drawItem(g, items[j], dt);

    /* الضربات */
    for (j = 0; j < game.projs.length; j++) this.drawProj(g, game.projs[j]);

    /* المؤثرات */
    for (j = 0; j < game.fx.length; j++) this.drawFx(g, game.fx[j]);

    /* الجزيئات */
    for (j = 0; j < game.parts.length; j++) {
      var pt = game.parts[j];
      g.globalAlpha = Math.max(0, Math.min(1, pt.life / 0.3));
      g.fillStyle = pt.col;
      g.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    g.globalAlpha = 1;

    /* الأرقام الطايرة */
    for (j = 0; j < game.texts.length; j++) {
      var t = game.texts[j];
      g.globalAlpha = Math.min(1, t.life / 0.3);
      drawText(g, t.txt, t.x, t.y, t.col);
    }
    g.globalAlpha = 1;

    /* دايرة المدى للبرج المختار */
    if (this.sel && this.sel.def) {
      var lv = this.sel.def.lv[this.sel.lvl];
      var rr = (lv.range || 40) * game.U.range;
      g.strokeStyle = 'rgba(255,225,163,.55)';
      g.lineWidth = 1;
      g.beginPath(); g.arc(this.sel.x, this.sel.y, rr, 0, 7); g.stroke();
    }
    /* شبح البناء */
    if (this.ghost) {
      var gx = this.ghost.x, gy = this.ghost.y;
      g.globalAlpha = 0.75;
      if (this.ghost.type === 'hero') {
        var hs = ART.hero(this.ghost.id, 0);
        g.drawImage(hs, Math.round(gx - hs.width / 2), Math.round(gy - hs.height + 8));
        var hr = AZ.HEROES[this.ghost.id].range * game.U.range;
        g.globalAlpha = 0.4;
        g.strokeStyle = '#ffe1a3'; g.beginPath(); g.arc(gx, gy, hr, 0, 7); g.stroke();
      } else if (this.ghost.type === 'tower') {
        var ts = ART.tower(this.ghost.id, 0, 0);
        g.drawImage(ts, Math.round(gx - ts.width / 2), Math.round(gy - ts.height + 8));
        var tr2 = AZ.TOWERS[this.ghost.id].lv[0].range * game.U.range;
        g.globalAlpha = 0.4;
        g.strokeStyle = '#ffe1a3'; g.beginPath(); g.arc(gx, gy, tr2, 0, 7); g.stroke();
      } else {
        g.drawImage(ART.trap(this.ghost.id, 1), Math.round(gx - 8), Math.round(gy - 8));
      }
      g.globalAlpha = 1;
    }

    /* لون الليل */
    if (game.map.theme === 'night') {
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = 'rgba(196,186,220,.72)';
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
    }

    /* رسم مكبّر */
    var g2 = this.g;
    g2.imageSmoothingEnabled = false;
    g2.drawImage(this.buf, 0, 0, W * this.K, H * this.K);
  };

  View.prototype.drawItem = function (g, it, dt) {
    var o = it.o, sp, f;
    if (it.kind === 'enemy' && !o.dead) {
      g.globalAlpha = 0.20; g.fillStyle = '#3a1f2a';
      g.beginPath(); g.ellipse(o.x, o.y + 2, o.boss ? 9 : 5, 2, 0, 0, 7); g.fill();
      g.globalAlpha = 1;
    } else if (it.kind === 'hero' || it.kind === 'soldier') {
      g.globalAlpha = 0.20; g.fillStyle = '#3a1f2a';
      g.beginPath(); g.ellipse(o.x, o.y + 3, 6, 2, 0, 0, 7); g.fill();
      g.globalAlpha = 1;
    }
    if (it.kind === 'tower') {
      var tw = o;
      var frame = tw.type === 'archer' || tw.type === 'mage' ? (Math.floor(tw.anim * 2) % 4) : (tw.hitT > 0 ? 1 : 0);
      sp = outlined(ART.tower(tw.type, tw.lvl, frame));
      g.drawImage(sp, Math.round(tw.x - sp.width / 2), Math.round(tw.y + 9 - sp.height));
      if (tw.stun > 0) {
        g.globalAlpha = 0.4;
        g.fillStyle = '#7a4a8c';
        g.fillRect(tw.x - 9, tw.y - 22, 18, 26);
        g.globalAlpha = 1;
      }
    } else if (it.kind === 'hero') {
      f = o.attackT > 0 ? 2 : (Math.floor(o.anim * 2) % 2);
      sp = ART.hero(o.id, f);
      this.drawSprite(g, sp, o.x, o.y + 8, o.face, o.hitT > 0);
      /* وحوش مازن */
      for (var i = 0; i < (o.minions || []).length; i++) {
        var mn = o.minions[i];
        var ms = ART.minion('a', Math.floor(o.anim * 3) % 2);
        g.drawImage(ms, Math.round(mn.x - 7), Math.round(mn.y - 8));
      }
      if (o.big) {
        var bs = ART.enemy('brute', Math.floor(o.anim * 3) % 4);
        g.drawImage(bs, Math.round(o.big.x - bs.width / 2), Math.round(o.big.y - bs.height + 6));
      }
      if (o.ultCd > 0 && o.ultCd < 1.2) {
        g.globalAlpha = 0.5; g.fillStyle = '#ffe1a3';
        g.fillRect(o.x - 8, o.y - 26, 16, 2); g.globalAlpha = 1;
      }
    } else if (it.kind === 'soldier') {
      sp = soldierSprite(Math.floor(o.anim * 3) % 4);
      this.drawSprite(g, sp, o.x, o.y + 6, o.face, o.hitT > 0);
    } else if (it.kind === 'enemy') {
      var e = o;
      if (e.dead) {
        var t = Math.min(1, e.died / 0.5);
        g.globalAlpha = 1 - t;
        sp = e.boss ? ART.boss(e.type, 0) : ART.enemy(e.type, 0);
        g.drawImage(sp, Math.round(e.x - sp.width / 2), Math.round(e.y - sp.height + 6 + t * 4));
        g.globalAlpha = 1;
        return;
      }
      var fr = Math.floor(e.anim) % 4;
      g.globalAlpha = 0.9;
      sp = e.boss ? ART.boss(e.type, fr) : ART.enemy(e.type, fr);
      var bounce = e.flying ? Math.sin(e.anim * 3) * 2 : 0;
      this.drawSprite(g, sp, e.x, e.y + 6 + bounce, e.face, e.flash > 0);
      g.globalAlpha = 1;
      /* شريط صحة */
      if (e.hp < e.maxHp) {
        var bw = e.boss ? 26 : 12, bh = e.boss ? 3 : 2;
        var bx = Math.round(e.x - bw / 2), by = Math.round(e.y - sp.height + (e.boss ? 2 : 4));
        g.fillStyle = '#1b1220'; g.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        g.fillStyle = e.boss ? '#c8392b' : '#7fb04a';
        g.fillRect(bx, by, Math.round(bw * Math.max(0, e.hp / e.maxHp)), bh);
      }
      if (e.slow > 0) {
        g.globalAlpha = 0.35; g.fillStyle = '#8fd0f0';
        g.fillRect(Math.round(e.x - 5), Math.round(e.y - sp.height + 4), 10, sp.height - 6);
        g.globalAlpha = 1;
      }
      if (e.poison > 0) {
        g.globalAlpha = 0.4; g.fillStyle = '#9ad08a';
        g.fillRect(Math.round(e.x - 4), Math.round(e.y - sp.height + 6), 8, 4);
        g.globalAlpha = 1;
      }
    } else if (it.kind === 'falcon') {
      var fs = ART.icon('falcon');
      g.drawImage(fs, 8, 8, 24, 24, Math.round(o.x - 7), Math.round(o.y - 7), 14, 14);
    }
  };

  View.prototype.drawSprite = function (g, sp, x, y, face, flash) {
    var img = outlined(flash ? tinted(sp, '#ffffff') : sp);
    var dy = Math.round(y - img.height + 2);
    if (face < 0) {
      g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1);
      g.drawImage(img, -Math.round(img.width / 2), dy);
      g.restore();
    } else {
      g.drawImage(img, Math.round(x - img.width / 2), dy);
    }
  };

  View.prototype.drawProj = function (g, p) {
    if (p.kind === 'arrow') {
      g.save();
      g.translate(Math.round(p.x), Math.round(p.y));
      g.rotate(p.ang || 0);
      g.drawImage(ART.arrow(), -4, -1);
      g.restore();
    } else if (p.kind === 'bomb' || p.kind === 'grenade') {
      var s = ART.bombShot();
      g.drawImage(s, Math.round(p.x - 3), Math.round(p.y - 3));
      g.globalAlpha = 0.3; g.fillStyle = '#000';
      g.fillRect(Math.round(p.x - 2), Math.round(p.y + 4), 4, 1); g.globalAlpha = 1;
    } else if (p.kind === 'magic' || p.kind === 'book' || p.kind === 'dark') {
      var m = ART.magicShot(p.kind === 'dark' ? '#2a1a3a' : '#7a4a8c');
      g.drawImage(m, Math.round(p.x - 3), Math.round(p.y - 3));
    }
  };

  View.prototype.drawFx = function (g, f) {
    var t = f.t / f.dur;
    if (f.type === 'boom') {
      var fr = Math.min(3, Math.floor(t * 4));
      var ex = ART.explosion(fr);
      var sc = (f.r || 26) / 13;
      g.drawImage(ex, Math.round(f.x - ex.width / 2), Math.round(f.y - ex.height / 2));
    } else if (f.type === 'bolt') {
      g.globalAlpha = 1 - t;
      g.fillStyle = '#ffe28a';
      var w = 2;
      for (var y = 0; y < f.y; y += 3) {
        var jx = Math.sin(y * 0.7 + f.t * 30) * 3;
        g.fillRect(Math.round(f.x + jx), y, w, 3);
      }
      g.fillStyle = '#ffffff';
      g.fillRect(Math.round(f.x + Math.sin(f.t * 30) * 3), f.y - 30, 1, 30);
      g.beginPath(); g.arc(f.x, f.y, 18 * t + 6, 0, 7);
      g.fillStyle = 'rgba(255,226,138,.45)'; g.fill();
      g.globalAlpha = 1;
    } else if (f.type === 'freeze') {
      g.globalAlpha = (1 - t) * 0.5;
      g.fillStyle = '#bfe8ff'; g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    } else if (f.type === 'ring') {
      g.globalAlpha = 1 - t;
      g.strokeStyle = '#ffe1a3'; g.lineWidth = 2;
      g.beginPath(); g.arc(f.x, f.y, f.r * t, 0, 7); g.stroke();
      g.globalAlpha = 1;
    } else if (f.type === 'cloud') {
      g.globalAlpha = 0.35 * (1 - t * 0.4);
      g.fillStyle = '#7fb04a';
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * Math.PI * 2 + f.t;
        g.beginPath();
        g.arc(f.x + Math.cos(a) * f.r * 0.5, f.y + Math.sin(a) * f.r * 0.4, f.r * 0.45, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    } else if (f.type === 'leak') {
      g.globalAlpha = 1 - t;
      g.fillStyle = '#c8392b';
      g.fillRect(f.x - 2, f.y - 4, 4, 4);
      g.globalAlpha = 1;
    } else if (f.type === 'curse') {
      g.globalAlpha = 0.5 * (1 - t);
      g.fillStyle = '#7a4a8c';
      g.fillRect(f.x - 10, f.y - 24, 20, 30);
      g.globalAlpha = 1;
    }
  };
})();
