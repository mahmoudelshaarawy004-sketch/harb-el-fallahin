'use strict';
/* ============================================================
   حرب الفلاحين — رسم الشخصيات: أعداء، زعماء، أبطال
   ============================================================ */
(function () {
  var P = AZ.PAL, ART = AZ.ART;
  var C = ART.C, R = ART.R, cache = ART.cache;

  /* جسم إنسان بسيط: أرجل + جسم + راس */
  function body(g, o, f, B) {
    var cx = o.cx, cw = o.cw || 7, lh = o.lh || 5;
    var half = Math.floor(cw / 2);
    var step = [0, 1, 0, -1][(f || 0) & 3];
    var lx1 = cx - half + 1, lx2 = cx + half - 2;
    var pants = o.pants || o.cloth2, boot = o.boot || P.ink2;

    /* رجلين */
    R(g, lx1 + (step > 0 ? 1 : 0), B - lh, 2, lh, pants);
    R(g, lx2 + (step < 0 ? -1 : 0), B - lh, 2, lh, pants);
    R(g, lx1 + (step > 0 ? 1 : 0), B - 1, 2, 1, boot);
    R(g, lx2 + (step < 0 ? -1 : 0), B - 1, 2, 1, boot);
    /* جسم */
    var ty = B - lh - 6;
    R(g, cx - half, ty, cw, 6, o.cloth);
    R(g, cx - half, ty, cw, 1, o.cloth2);
    R(g, cx + half - 2, ty + 1, 2, 5, o.cloth3 || o.cloth2);
    if (o.sash) { R(g, cx - half, ty + 3, cw, 1, o.sash); }
    /* دراعين */
    R(g, cx - half - 1, ty + 1, 1, 4, o.skin2);
    R(g, cx + half, ty + 1, 1, 4, o.skin2);
    /* راس */
    var hy = ty - 6;
    R(g, cx - 2, hy, 5, 6, o.skin);
    R(g, cx - 2, hy, 5, 1, o.skin2);
    R(g, cx + 1, hy + 1, 2, 5, o.skin2);
    /* عين */
    if (o.hood || o.faceDark) {
      R(g, cx - 2, hy + 1, 5, 4, o.faceDark || P.ink2);
      R(g, cx - 1, hy + 2, 1, 1, P.gold);
      R(g, cx + 1, hy + 2, 1, 1, P.gold);
    } else {
      R(g, cx - 1, hy + 2, 1, 1, P.ink);
      R(g, cx + 1, hy + 2, 1, 1, P.ink);
      if (o.beard) {
        R(g, cx - 2, hy + 4, 5, 2, o.beard);
        R(g, cx - 1, hy + 6, 3, 1, o.beard);
      }
    }
    return {ty: ty, hy: hy};
  }

  /* ================= الأعداء ================= */
  ART.enemy = function (type, frame) {
    return cache('en:' + type + ':' + (frame || 0), function () {
      var cv = C(16, 24), g = cv.getContext('2d');
      var f = frame || 0, B = 22, cx = 8;
      if (type === 'crow') return crowSprite(g, cv, f);
      if (type === 'brute') return bruteSprite(g, cv, f);
      if (type === 'bandit') {
        var b = body(g, {cx:cx, cw:7, cloth:P.wood2, cloth2:P.wood, cloth3:P.wood3, skin:P.sk3, skin2:P.sk4, pants:P.wood3, hood:1, faceDark:P.ink2}, f, B);
        /* غطا راس */
        R(g, cx - 3, b.hy - 1, 7, 3, P.wood3); R(g, cx - 3, b.hy - 1, 7, 1, P.wood2);
        R(g, cx - 3, b.hy + 1, 1, 4, P.wood3);
        /* سكينة */
        R(g, cx + 4, b.ty + 1, 1, 4, P.steel3);
        R(g, cx + 4, b.ty + 1, 1, 1, P.steel);
        R(g, cx + 4, b.ty + 5, 2, 1, P.wood3);
      } else if (type === 'runner') {
        var b2 = body(g, {cx:cx, cw:6, cloth:P.sk3, cloth2:P.sk2, cloth3:P.sk4, skin:P.sk2, skin2:P.sk3, pants:P.blu2, boot:P.ink2}, f, B);
        R(g, cx - 3, b2.hy - 1, 7, 2, P.red2);
        R(g, cx + 3, b2.hy, 3, 1, P.red);
        R(g, cx - 2, b2.ty + 2, 5, 1, P.red2);
      } else if (type === 'armored') {
        var b3 = body(g, {cx:cx, cw:8, cloth:P.steel2, cloth2:P.steel, cloth3:P.steel3, skin:P.sk2, skin2:P.sk3, pants:P.steel3, boot:P.ink2}, f, B);
        R(g, cx - 4, b3.hy - 1, 9, 4, P.steel); R(g, cx - 4, b3.hy - 1, 9, 1, P.steel2);
        R(g, cx - 3, b3.hy + 1, 7, 2, P.ink2);
        R(g, cx - 1, b3.hy + 1, 1, 1, P.red); R(g, cx + 1, b3.hy + 1, 1, 1, P.red);
        R(g, cx - 4, b3.ty + 1, 8, 2, P.steel3);
        /* درع */
        R(g, cx - 6, b3.ty + 1, 3, 5, P.wood2); R(g, cx - 6, b3.ty + 1, 3, 1, P.steel2);
        R(g, cx - 5, b3.ty + 2, 1, 3, P.steel);
      } else if (type === 'thief') {
        var b4 = body(g, {cx:cx, cw:7, cloth:P.ink2, cloth2:P.ink3, cloth3:P.ink, skin:P.sk2, skin2:P.sk3, pants:P.ink, hood:1, faceDark:P.ink}, f, B);
        R(g, cx - 3, b4.hy - 1, 7, 2, P.ink3);
        R(g, cx - 2, b4.hy + 3, 5, 1, P.grey2);
        /* شنطة */
        R(g, cx + 4, b4.ty + 1, 3, 4, P.cream2); R(g, cx + 4, b4.ty + 1, 3, 1, P.cream3);
      } else if (type === 'healer') {
        var b5 = body(g, {cx:cx, cw:7, cloth:P.cream, cloth2:P.white, cloth3:P.cream2, skin:P.sk2, skin2:P.sk3, pants:P.cream2, sash:P.gr2}, f, B);
        R(g, cx - 3, b5.hy - 2, 7, 3, P.cream2);
        R(g, cx - 1, b5.hy - 3, 3, 2, P.white);
        /* عصاية */
        R(g, cx + 5, b5.hy - 1, 1, 12, P.wood3);
        R(g, cx + 4, b5.hy - 3, 3, 3, P.gr1);
        R(g, cx + 5, b5.hy - 2, 1, 1, P.white);
      } else if (type === 'warlock') {
        var b6 = body(g, {cx:cx, cw:7, cloth:P.pur2, cloth2:P.pur, cloth3:P.pur3, skin:P.pur3, skin2:P.pur2, pants:P.pur3, hood:1, faceDark:P.pur3}, f, B);
        R(g, cx - 4, b6.hy - 2, 9, 4, P.pur2);
        R(g, cx - 4, b6.hy - 2, 9, 1, P.pur);
        R(g, cx - 1, b6.hy + 1, 1, 1, '#e9c8ff'); R(g, cx + 1, b6.hy + 1, 1, 1, '#e9c8ff');
        R(g, cx + 5, b6.hy - 2, 1, 13, P.ink3);
        R(g, cx + 4, b6.hy - 4, 3, 3, P.pur);
        R(g, cx + 5, b6.hy - 3, 1, 1, '#f0d8ff');
        R(g, cx - 4, b6.ty + 1, 1, 5, P.pur3);
      }
      return cv;
    });
  };

  function crowSprite(g, cv, f) {
    var flap = [0, 1, 2, 1][f & 3];
    var cx = 8, cy = 12;
    /* جسم */
    R(g, cx - 3, cy - 2, 7, 5, P.ink2);
    R(g, cx - 3, cy - 2, 7, 1, P.ink3);
    /* راس */
    R(g, cx + 3, cy - 4, 4, 4, P.ink2);
    R(g, cx + 6, cy - 3, 2, 1, P.gold2);
    R(g, cx + 4, cy - 3, 1, 1, P.red);
    /* جناحين */
    R(g, cx - 7, cy - 1 - flap, 5, 2 + flap, P.ink3);
    R(g, cx - 6, cy - 2 - flap, 3, 2, P.ink2);
    R(g, cx + 1, cy - 1 - flap, 4, 2 + flap, P.ink3);
    /* ديل */
    R(g, cx - 5, cy + 2, 3, 2, P.ink3);
    /* رجلين */
    R(g, cx - 1, cy + 3, 1, 2, P.gold2); R(g, cx + 2, cy + 3, 1, 2, P.gold2);
    return cv;
  }

  function bruteSprite(g, cv, f) {
    var cx = 8, B = 23, lh = 5;
    var step = [0, 1, 0, -1][f & 3];
    R(g, cx - 4 + (step > 0 ? 1 : 0), B - lh, 3, lh, P.wood3);
    R(g, cx + 2 + (step < 0 ? -1 : 0), B - lh, 3, lh, P.wood3);
    R(g, cx - 4, B - 1, 3, 1, P.ink2); R(g, cx + 2, B - 1, 3, 1, P.ink2);
    /* جسم ضخم */
    R(g, cx - 5, B - lh - 8, 11, 8, P.wood2);
    R(g, cx - 5, B - lh - 8, 11, 1, P.wood);
    R(g, cx + 2, B - lh - 7, 4, 7, P.wood3);
    R(g, cx - 5, B - lh - 5, 11, 2, P.sk3);
    /* دراعين */
    R(g, cx - 7, B - lh - 7, 2, 6, P.sk3); R(g, cx + 6, B - lh - 7, 2, 6, P.sk3);
    /* راس */
    R(g, cx - 3, B - lh - 14, 7, 6, P.sk3);
    R(g, cx - 3, B - lh - 14, 7, 1, P.sk2);
    R(g, cx - 2, B - lh - 12, 1, 1, P.ink); R(g, cx + 2, B - lh - 12, 1, 1, P.ink);
    R(g, cx - 3, B - lh - 9, 7, 2, P.ink2);
    R(g, cx - 3, B - lh - 15, 7, 1, P.wood3);
    /* دبوس */
    R(g, cx + 7, B - lh - 10, 2, 8, P.wood3);
    R(g, cx + 6, B - lh - 12, 4, 4, P.grey2);
    return cv;
  }

  /* ================= الزعماء ================= */
  ART.boss = function (type, frame) {
    return cache('bo:' + type + ':' + (frame || 0), function () {
      var cv = C(26, 34), g = cv.getContext('2d'), f = frame || 0;
      var cx = 13, B = 32;
      if (type === 'chief') {
        var b = body(g, {cx:cx, cw:11, lh:7, cloth:P.red2, cloth2:P.red, cloth3:P.red3, skin:P.sk3, skin2:P.sk4, pants:P.wood3}, f, B);
        R(g, cx - 6, b.hy - 2, 13, 4, P.cream2);   /* عمامة */
        R(g, cx - 6, b.hy - 2, 13, 1, P.cream);
        R(g, cx - 4, b.hy + 2, 9, 2, P.ink2);      /* دقن */
        R(g, cx - 1, b.hy + 2, 1, 1, P.red); R(g, cx + 2, b.hy + 2, 1, 1, P.red);
        R(g, cx - 8, b.ty, 2, 6, P.steel2); R(g, cx - 8, b.ty, 2, 1, P.steel);
        R(g, cx + 7, b.ty, 2, 6, P.steel2);
        R(g, cx - 4, b.ty + 3, 9, 1, P.gold2);
      } else if (type === 'croc') {
        R(g, cx - 7, B - 8, 4, 8, P.gr4); R(g, cx + 4, B - 8, 4, 8, P.gr4);
        R(g, cx - 7, B - 1, 4, 1, P.ink2); R(g, cx + 4, B - 1, 4, 1, P.ink2);
        R(g, cx - 8, B - 18, 17, 11, P.gr3);       /* جسم */
        R(g, cx - 8, B - 18, 17, 1, P.gr2);
        R(g, cx - 8, B - 12, 17, 2, P.gr2);
        R(g, cx + 4, B - 17, 5, 10, P.gr4);
        /* راس تمساح */
        R(g, cx - 4, B - 26, 11, 8, P.gr3);
        R(g, cx - 4, B - 26, 11, 1, P.gr2);
        R(g, cx + 3, B - 24, 9, 5, P.gr2);         /* خطم */
        R(g, cx + 10, B - 23, 2, 3, P.gr3);
        for (var i = 0; i < 4; i++) R(g, cx + 4 + i * 2, B - 20, 1, 2, P.white);
        R(g, cx - 2, B - 24, 2, 2, P.gold);
        R(g, cx - 1, B - 23, 1, 1, P.ink);
        for (i = 0; i < 4; i++) R(g, cx - 6 + i * 3, B - 28 + (i % 2), 2, 2, P.gr4);
        R(g, cx + 9, B - 14, 3, 6, P.gr4);
      } else if (type === 'ghoul') {
        R(g, cx - 6, B - 7, 4, 7, P.sk4); R(g, cx + 2, B - 7, 4, 7, P.sk4);
        R(g, cx - 8, B - 20, 16, 13, P.sk3);       /* جسم محدب */
        R(g, cx - 8, B - 20, 16, 1, P.sk2);
        R(g, cx + 4, B - 19, 4, 12, P.sk4);
        R(g, cx - 12, B - 18, 4, 9, P.sk3);        /* دراعات طويلة */
        R(g, cx + 8, B - 18, 4, 9, P.sk3);
        R(g, cx - 12, B - 10, 4, 3, P.sk4); R(g, cx + 8, B - 10, 4, 3, P.sk4);
        R(g, cx - 5, B - 28, 10, 8, P.sk3);        /* راس */
        R(g, cx - 5, B - 28, 10, 1, P.sk2);
        R(g, cx - 4, B - 25, 2, 2, P.red); R(g, cx + 2, B - 25, 2, 2, P.red);
        R(g, cx - 4, B - 22, 8, 2, P.ink2);
        R(g, cx - 4, B - 21, 1, 2, P.white); R(g, cx + 2, B - 21, 1, 2, P.white);
      } else if (type === 'hawk') {
        var flap = [0, 1, 2, 1][f & 3];
        R(g, cx - 5, B - 16, 11, 12, P.pur3);      /* جسم */
        R(g, cx - 5, B - 16, 11, 1, P.pur2);
        R(g, cx - 9, B - 15 - flap, 4, 6 + flap, P.ink3);  /* جناح */
        R(g, cx + 6, B - 15 - flap, 4, 6 + flap, P.ink3);
        R(g, cx - 10, B - 14 - flap, 2, 3, P.pur2);
        R(g, cx + 9, B - 14 - flap, 2, 3, P.pur2);
        R(g, cx - 4, B - 22, 8, 7, P.pur2);        /* راس */
        R(g, cx - 4, B - 22, 8, 1, P.pur);
        R(g, cx + 3, B - 20, 3, 2, P.gold2);       /* منقار */
        R(g, cx - 2, B - 20, 2, 2, P.red);
        R(g, cx - 6, B - 24, 3, 3, P.pur3); R(g, cx + 3, B - 24, 3, 3, P.pur3);
        R(g, cx - 2, B - 4, 1, 4, P.gold2); R(g, cx + 2, B - 4, 1, 4, P.gold2);
      } else if (type === 'drummer') {
        R(g, cx - 7, B - 6, 5, 6, P.cream2); R(g, cx + 3, B - 6, 5, 6, P.cream2);
        R(g, cx - 7, B - 1, 5, 1, P.wood3); R(g, cx + 3, B - 1, 5, 1, P.wood3);
        R(g, cx - 8, B - 19, 17, 13, P.org2);      /* جسم كبير */
        R(g, cx - 8, B - 19, 17, 1, P.org);
        R(g, cx + 5, B - 18, 4, 12, P.org3);
        R(g, cx - 3, B - 16, 7, 9, P.gold2);       /* طبلة */
        R(g, cx - 2, B - 15, 5, 7, P.cream);
        R(g, cx - 9, B - 17, 3, 7, P.sk3); R(g, cx + 7, B - 17, 3, 7, P.sk3);
        R(g, cx - 12, B - 16, 1, 7, P.wood3); R(g, cx + 12, B - 16, 1, 7, P.wood3); /* عصايتين */
        R(g, cx - 5, B - 27, 10, 8, P.sk2);
        R(g, cx - 5, B - 27, 10, 1, P.sk1);
        R(g, cx - 5, B - 29, 11, 3, P.red2);
        R(g, cx - 3, B - 24, 2, 2, P.ink); R(g, cx + 2, B - 24, 2, 2, P.ink);
        R(g, cx - 4, B - 21, 9, 2, P.ink2);
      } else {
        /* الحاوي */
        var b2 = body(g, {cx:cx, cw:10, lh:7, cloth:P.tel2, cloth2:P.tel, cloth3:P.tel3, skin:P.sk3, skin2:P.sk4, pants:P.cream2}, f, B);
        R(g, cx - 5, b2.hy - 2, 11, 4, P.gold2);   /* عمامة */
        R(g, cx - 5, b2.hy - 2, 11, 1, P.gold);
        R(g, cx - 2, b2.hy + 4, 5, 2, P.ink2);
        R(g, cx - 4, b2.ty + 2, 9, 1, P.gold2);
        /* تعبان */
        R(g, cx + 7, b2.ty + 3, 5, 2, P.gr3);
        R(g, cx + 11, b2.ty - 1, 2, 4, P.gr3);
        R(g, cx + 11, b2.ty - 1, 2, 1, P.gr2);
        R(g, cx + 12, b2.ty, 1, 1, P.red);
        R(g, cx + 6, b2.ty + 6, 1, 9, P.wood3);
      }
      return cv;
    });
  };

  /* ================= الأبطال ================= */
  /* frame: 0,1 وقفة — 2,3 ضرب */
  ART.hero = function (id, frame) {
    return cache('hr:' + id + ':' + (frame || 0), function () {
      var cv = C(20, 28), g = cv.getContext('2d');
      var f = frame || 0, cx = 10, B = 26;
      var walk = (f === 2 || f === 3) ? 0 : f;
      if (id === 'sha3rawy') {
        var walk2 = (f === 2 || f === 3) ? 0 : f;
        var b = body(g, {cx:cx, cw:11, lh:5, cloth:P.tel2, cloth2:P.tel3, cloth3:P.tel, skin:P.sk3, skin2:P.sk4, pants:P.cream2}, walk2, B);
        /* سديري غامق فوق الجلابية */
        R(g, cx - 5, b.ty, 4, 6, P.cream); R(g, cx + 1, b.ty, 4, 6, P.cream);
        R(g, cx - 5, b.ty, 4, 1, P.white); R(g, cx + 1, b.ty, 4, 1, P.white);
        R(g, cx - 1, b.ty, 2, 6, P.tel3);
        R(g, cx - 5, b.ty + 4, 4, 1, P.cream2); R(g, cx + 1, b.ty + 4, 4, 1, P.cream2);
        /* دراعين */
        R(g, cx - 7, b.ty, 2, 5, P.tel2); R(g, cx + 5, b.ty, 2, 5, P.tel2);
        R(g, cx - 7, b.ty, 2, 1, P.tel3); R(g, cx + 5, b.ty, 2, 1, P.tel3);
        R(g, cx - 7, b.ty + 4, 2, 3, P.sk3); R(g, cx + 5, b.ty + 4, 2, 3, P.sk3);
        /* عصاية */
        var st = (f >= 2) ? 3 : 0;
        R(g, cx + 8, b.ty - 8 + st, 1, 16, P.wood3);
        R(g, cx + 8, b.ty - 9 + st, 1, 1, P.gold2);
        /* راس */
        R(g, cx - 2, b.hy, 5, 6, P.sk3);
        R(g, cx - 2, b.hy, 5, 1, P.sk2);
        R(g, cx + 1, b.hy + 1, 2, 5, P.sk4);
        /* عمامة بيضا */
        R(g, cx - 4, b.hy - 4, 9, 4, P.white);
        R(g, cx - 4, b.hy - 4, 9, 1, P.cream2);
        R(g, cx - 5, b.hy - 2, 11, 2, P.white);
        R(g, cx - 5, b.hy - 1, 11, 1, P.cream);
        R(g, cx - 3, b.hy - 3, 4, 1, P.cream);
        /* عين وحواجب */
        R(g, cx - 1, b.hy + 1, 1, 1, P.ink3); R(g, cx + 1, b.hy + 1, 1, 1, P.ink3);
        R(g, cx - 1, b.hy + 2, 1, 1, P.ink); R(g, cx + 1, b.hy + 2, 1, 1, P.ink);
        /* دقن */
        R(g, cx - 2, b.hy + 4, 5, 2, P.ink3);
        R(g, cx - 2, b.hy + 4, 5, 1, P.ink2);
        R(g, cx - 1, b.hy + 6, 3, 1, P.ink3);
      } else if (id === 'mohamed') {
        var b2 = body(g, {cx:cx, cw:8, lh:6, cloth:P.blu2, cloth2:P.blu, cloth3:P.blu3, skin:P.sk1, skin2:P.sk2, pants:P.ink2, boot:P.ink}, walk, B);
        /* عمامة خضرا بشريط دهبي */
        R(g, cx - 4, b2.hy - 3, 9, 3, P.tel3);
        R(g, cx - 4, b2.hy - 3, 9, 1, P.tel2);
        R(g, cx - 5, b2.hy - 1, 11, 2, P.tel3);
        R(g, cx - 5, b2.hy - 1, 11, 1, P.tel);
        R(g, cx - 4, b2.hy - 2, 9, 1, P.gold2);
        R(g, cx - 4, b2.hy, 9, 1, P.ink3);
        R(g, cx - 1, b2.hy + 2, 1, 1, P.ink); R(g, cx + 2, b2.hy + 2, 1, 1, P.ink);
        R(g, cx - 2, b2.hy + 3, 5, 1, P.sk2);
        R(g, cx - 2, b2.hy + 4, 5, 1, P.cream2);     /* سيجارة */
        R(g, cx + 3, b2.hy + 4, 2, 1, P.cream);
        R(g, cx + 5, b2.hy + 4, 1, 1, P.fire);
        R(g, cx - 4, b2.ty + 1, 9, 2, P.red2);       /* كوفية */
        R(g, cx - 5, b2.ty + 2, 2, 4, P.red2);
        /* سيف */
        var sw = (f >= 2) ? -3 : 0;
        R(g, cx + 7, b2.ty + 1 + sw, 1, 9, P.steel);
        R(g, cx + 7, b2.ty + 1 + sw, 1, 2, P.white);
        R(g, cx + 6, b2.ty + 8 + sw, 3, 1, P.gold2);
      } else if (id === 'mazen') {
        var b3 = body(g, {cx:cx, cw:9, lh:6, cloth:P.org, cloth2:P.org2, cloth3:P.org3, skin:P.sk2, skin2:P.sk3, pants:P.blu, boot:P.ink2}, walk, B);
        /* كاب أزرق */
        R(g, cx - 3, b3.hy - 3, 7, 3, P.blu2);
        R(g, cx - 3, b3.hy - 3, 7, 1, P.blu);
        R(g, cx + 3, b3.hy - 1, 3, 1, P.blu3);
        R(g, cx - 2, b3.hy, 5, 1, P.ink3);
        R(g, cx - 1, b3.hy + 2, 1, 1, P.ink); R(g, cx + 2, b3.hy + 2, 1, 1, P.ink);
        R(g, cx - 1, b3.hy + 4, 4, 1, P.cream2);     /* ضحكة */
        R(g, cx - 5, b3.ty + 1, 1, 5, P.sk2);        /* دراع الموبايل */
        R(g, cx + 5, b3.ty - 1, 3, 5, P.ink2);       /* موبايل */
        R(g, cx + 6, b3.ty, 1, 3, '#7fe3ff');
        R(g, cx + 5, b3.ty - 1, 3, 1, P.grey2);
        R(g, cx - 3, b3.ty + 4, 6, 1, P.org2);
      } else if (id === 'khaled') {
        var b4 = body(g, {cx:cx, cw:9, lh:6, cloth:P.tel3, cloth2:P.tel2, cloth3:P.ink2, skin:P.sk4, skin2:P.sk5, pants:P.ink2, boot:P.ink}, walk, B);
        R(g, cx - 3, b4.hy - 2, 7, 3, P.ink3);       /* شعر */
        R(g, cx - 4, b4.hy, 9, 2, P.red2);           /* بندانة */
        R(g, cx + 4, b4.hy + 1, 2, 3, P.red2);
        R(g, cx - 1, b4.hy + 2, 1, 1, P.ink); R(g, cx + 2, b4.hy + 2, 1, 1, P.ink);
        R(g, cx - 3, b4.ty + 1, 7, 4, P.org2);       /* سترة */
        R(g, cx - 3, b4.ty + 4, 7, 1, P.org3);
        R(g, cx - 4, b4.ty + 2, 1, 3, P.gold2); R(g, cx + 4, b4.ty + 2, 1, 3, P.gold2);
        R(g, cx - 2, b4.ty + 5, 1, 1, P.steel2); R(g, cx + 2, b4.ty + 5, 1, 1, P.steel2); /* قنابل */
        if (f >= 2) { R(g, cx + 6, b4.ty - 1, 3, 3, P.ink3); R(g, cx + 7, b4.ty, 1, 1, P.gold2); }
      } else if (id === 'mahrous') {
        var b5 = body(g, {cx:cx, cw:11, lh:6, cloth:P.cream, cloth2:P.white, cloth3:P.cream2, skin:P.sk3, skin2:P.sk4, pants:P.cream2}, walk, B);
        /* طاقية قش */
        R(g, cx - 3, b5.hy - 3, 7, 3, P.gold2);
        R(g, cx - 3, b5.hy - 3, 7, 1, P.gold);
        R(g, cx - 2, b5.hy - 4, 5, 1, P.gold2);
        R(g, cx - 3, b5.hy - 1, 7, 1, P.gold);
        R(g, cx + 3, b5.hy - 1, 4, 1, P.gold2);
        R(g, cx - 4, b5.hy - 1, 1, 1, P.gold2);
        R(g, cx - 2, b5.hy + 4, 5, 2, P.ink3);
        R(g, cx - 1, b5.hy + 2, 1, 1, P.ink); R(g, cx + 2, b5.hy + 2, 1, 1, P.ink);
        R(g, cx - 5, b5.ty + 3, 11, 1, P.blu2);
        /* فاس */
        var ax = (f >= 2) ? 2 : 0;
        R(g, cx + 7 + ax, b5.ty - 3, 1, 10, P.wood3);
        R(g, cx + 5 + ax, b5.ty - 4, 5, 3, P.steel2);
        R(g, cx + 5 + ax, b5.ty - 4, 5, 1, P.steel);
      } else if (id === 'nour') {
        var b6 = body(g, {cx:cx, cw:8, lh:6, cloth:P.white, cloth2:P.cream, cloth3:P.cream2, skin:P.sk1, skin2:P.sk2, pants:P.tel2, sash:P.tel}, walk, B);
        R(g, cx - 3, b6.hy - 2, 7, 4, P.ink3);       /* شعر */
        R(g, cx - 3, b6.hy - 2, 7, 1, P.ink2);
        R(g, cx + 3, b6.hy, 2, 5, P.ink3);
        R(g, cx - 1, b6.hy + 2, 1, 1, P.ink); R(g, cx + 2, b6.hy + 2, 1, 1, P.ink);
        R(g, cx - 4, b6.ty + 1, 1, 4, P.white);      /* معطف */
        R(g, cx + 3, b6.ty + 1, 1, 4, P.white);
        R(g, cx - 4, b6.ty + 4, 8, 1, P.tel2);
        R(g, cx + 5, b6.ty + 2, 3, 4, P.cream2);     /* شنطة */
        R(g, cx + 6, b6.ty + 3, 1, 1, P.red);
      } else {
        var b7 = body(g, {cx:cx, cw:9, lh:6, cloth:P.grey2, cloth2:P.grey, cloth3:P.ink2, skin:P.sk2, skin2:P.sk3, pants:P.ink2}, walk, B);
        R(g, cx - 3, b7.hy - 2, 7, 2, P.grey);       /* شعر */
        R(g, cx - 1, b7.hy + 2, 1, 1, P.ink); R(g, cx + 2, b7.hy + 2, 1, 1, P.ink);
        R(g, cx - 3, b7.hy + 2, 2, 1, P.steel); R(g, cx + 1, b7.hy + 2, 1, 1, P.steel); /* نضارة */
        R(g, cx - 3, b7.ty + 1, 7, 1, P.cream3);     /* كرافتة */
        R(g, cx - 1, b7.ty + 2, 3, 3, P.blu2);
        R(g, cx + 6, b7.ty + 1, 3, 4, P.red2);       /* كتاب */
        R(g, cx + 6, b7.ty + 1, 3, 1, P.cream);
        R(g, cx - 5, b7.ty + 1, 1, 4, P.sk2);
      }
      return cv;
    });
  };


  /* ============================================================
     بورتريهات الأبطال (للغلاف والأيقونة) — تفاصيل كاملة:
     خط تحديد ١ بكسل، ظل ونور لكل خامة، وشوش وملامح وأدوات
     ============================================================ */
  ART.heroPortrait = function (id) {
    return cache('hp:' + id, function () {
      var W2 = 34, H2 = 56;
      var cv = C(W2, H2), g = cv.getContext('2d');
      var cx = 17, B = 53;
      var OUT = '#1a161e';

      function SH(x, y, w, h, base, light, dark) {
        R(g, x, y, w, h, base);
        if (light) R(g, x, y, w, 1, light);
        if (dark) { R(g, x + w - 2, y + 1, 2, h - 1, dark); R(g, x, y + h - 1, w, 1, dark); }
      }
      function leg(lx, ly, w, h, cloth, dark, boot, bootL) {
        SH(lx, ly, w, h, cloth, null, dark);
        R(g, lx - 1, ly + h - 1, w + 3, 3, boot);
        R(g, lx - 1, ly + h - 1, w + 3, 1, bootL);
      }
      function headFace(hy, skin, skinL, skinD, o) {
        o = o || {};
        R(g, cx - 6, hy, 12, 15, skin);
        R(g, cx - 6, hy, 12, 1, skinL);
        R(g, cx + 4, hy + 1, 2, 14, skinD);
        R(g, cx - 6, hy + 1, 1, 13, skinL);
        /* حواجب */
        R(g, cx - 5, hy + 4, 4, 1, skinD); R(g, cx + 1, hy + 4, 4, 1, skinD);
        /* عينين */
        R(g, cx - 5, hy + 5, 3, 3, '#f6f4ec');
        R(g, cx + 2, hy + 5, 3, 3, '#f6f4ec');
        R(g, cx - 4, hy + 6, 2, 2, OUT);
        R(g, cx + 2, hy + 6, 2, 2, OUT);
        R(g, cx - 4, hy + 6, 1, 1, '#ffffff');
        R(g, cx + 2, hy + 6, 1, 1, '#ffffff');
        /* مناخير */
        R(g, cx - 1, hy + 8, 2, 3, skinD);
        R(g, cx - 2, hy + 10, 4, 1, skinD);
        if (!o.noMouth) {
          R(g, cx - 2, hy + 12, 5, 1, o.mouth || '#7a3a30');
        }
      }
      function smoke(x, y) {
        R(g, x, y, 2, 1, 'rgba(220,220,225,.75)');
        R(g, x + 1, y - 2, 2, 1, 'rgba(220,220,225,.6)');
        R(g, x + 3, y - 4, 2, 1, 'rgba(220,220,225,.45)');
        R(g, x + 2, y - 6, 2, 1, 'rgba(220,220,225,.3)');
      }

      if (id === 'sha3rawy') {
        /* جلابية كريمي طويلة + سديري أخضر + حزام أحمر + عصاية + لحية كبيرة + صلع */
        leg(cx - 6, 40, 6, 11, '#e9dfc8', '#b9a884', '#3e3642', '#57505e');
        leg(cx + 1, 40, 6, 11, '#e9dfc8', '#b9a884', '#3e3642', '#57505e');
        /* جسم */
        SH(cx - 7, 24, 14, 17, '#eee2c8', '#f6f4ec', '#c8b898');
        /* سديري أخضر مفتوح */
        R(g, cx - 8, 24, 4, 14, '#2e5c5c'); R(g, cx - 8, 24, 4, 1, '#3d7373'); R(g, cx - 6, 25, 2, 13, '#204042');
        R(g, cx + 4, 24, 4, 14, '#2e5c5c'); R(g, cx + 4, 24, 4, 1, '#3d7373'); R(g, cx + 7, 25, 1, 13, '#204042');
        /* حزام أحمر */
        R(g, cx - 7, 34, 14, 3, '#b43e30'); R(g, cx - 7, 34, 14, 1, '#d4553f'); R(g, cx - 7, 36, 14, 1, '#822a22');
        R(g, cx - 2, 34, 4, 3, '#822a22');
        /* دراعات (أكمام) */
        R(g, cx - 10, 25, 3, 12, '#eee2c8'); R(g, cx - 10, 25, 3, 1, '#f6f4ec'); R(g, cx - 8, 26, 1, 11, '#c8b898');
        R(g, cx + 7, 25, 3, 12, '#eee2c8'); R(g, cx + 7, 25, 3, 1, '#f6f4ec'); R(g, cx + 9, 26, 1, 11, '#c8b898');
        /* إيدين */
        R(g, cx - 10, 36, 3, 1, '#b9a884');
        R(g, cx + 7, 36, 3, 1, '#b9a884');
        R(g, cx - 10, 37, 3, 4, '#e0a876'); R(g, cx - 10, 37, 3, 1, '#f3c89e');
        R(g, cx + 7, 37, 3, 4, '#e0a876'); R(g, cx + 7, 37, 3, 1, '#f3c89e');
        /* عصاية */
        R(g, cx + 11, 22, 2, 27, '#583624'); R(g, cx + 11, 22, 1, 27, '#7a4e34');
        R(g, cx + 10, 20, 4, 3, '#e0ac4a'); R(g, cx + 10, 20, 4, 1, '#f0cd7a');
        /* راس */
        headFace(8, '#e0a876', '#f3c89e', '#b07a50', { noMouth: 1 });
        /* شعر أبيض على الجناب */
        R(g, cx - 8, 9, 3, 6, '#e9dfc8'); R(g, cx - 8, 9, 3, 1, '#ffffff'); R(g, cx - 6, 10, 1, 5, '#c8b898');
        R(g, cx + 6, 9, 3, 6, '#e9dfc8'); R(g, cx + 6, 9, 3, 1, '#ffffff'); R(g, cx + 8, 10, 1, 5, '#c8b898');
        /* شنب */
        R(g, cx - 4, 19, 9, 2, '#2c282e');
        R(g, cx - 4, 19, 9, 1, '#3e3642');
        /* فم باين تحت الشنب */
        R(g, cx - 2, 21, 5, 2, '#7a3a30');
        /* لحية كبيرة من الدقن، مدببة لتحت */
        R(g, cx - 6, 23, 12, 4, '#2c282e');
        R(g, cx - 6, 23, 12, 1, '#3e3642');
        R(g, cx - 5, 27, 10, 4, '#2c282e');
        R(g, cx - 3, 31, 6, 2, '#2c282e');
        R(g, cx - 6, 24, 1, 6, '#3e3642');
        R(g, cx + 5, 24, 1, 6, '#3e3642');
      } else if (id === 'mohamed') {
        /* بدلة زرقا + كوفية حمرا + طربوش أسود + سيجارة + سيف */
        leg(cx - 6, 40, 6, 11, '#26212c', '#3e3642', '#463424', '#7a4e34');
        leg(cx + 1, 40, 6, 11, '#26212c', '#3e3642', '#463424', '#7a4e34');
        /* جاكيت */
        SH(cx - 7, 24, 14, 17, '#3e5878', '#4a6a8e', '#2a3c54');
        /* قميص فاتح في النص */
        R(g, cx - 2, 24, 5, 12, '#7d94ad'); R(g, cx - 2, 24, 5, 1, '#a9bccf');
        R(g, cx - 2, 30, 5, 1, '#2a3c54'); R(g, cx - 2, 35, 5, 1, '#2a3c54');
        /* ياقة + كوفية */
        R(g, cx - 7, 23, 14, 3, '#b43e30'); R(g, cx - 7, 23, 14, 1, '#d4553f');
        R(g, cx - 8, 25, 3, 5, '#b43e30'); R(g, cx + 6, 25, 3, 5, '#b43e30');
        R(g, cx - 1, 25, 3, 3, '#822a22');
        /* دراعات */
        R(g, cx - 10, 25, 3, 12, '#3e5878'); R(g, cx - 10, 25, 3, 1, '#4a6a8e'); R(g, cx - 8, 26, 1, 11, '#2a3c54');
        R(g, cx + 7, 25, 3, 12, '#3e5878'); R(g, cx + 7, 25, 3, 1, '#4a6a8e'); R(g, cx + 9, 26, 1, 11, '#2a3c54');
        /* إيدين */
        R(g, cx - 10, 37, 3, 4, '#e0a876'); R(g, cx - 10, 37, 3, 1, '#f3c89e');
        R(g, cx + 7, 37, 3, 4, '#e0a876'); R(g, cx + 7, 37, 3, 1, '#f3c89e');
        /* راس */
        headFace(9, '#e0a876', '#f3c89e', '#b07a50', { noMouth: 1 });
        /* طربوش */
        R(g, cx - 6, 3, 12, 7, '#26212c'); R(g, cx - 6, 3, 12, 1, '#3e3642');
        R(g, cx - 7, 9, 14, 2, '#1e1f27'); R(g, cx - 7, 9, 14, 1, '#3e3642');
        R(g, cx - 1, 2, 2, 1, '#3e3642');
        /* شنب + سيجارة */
        R(g, cx - 3, 21, 7, 2, '#2c282e');
        R(g, cx + 4, 21, 6, 1, '#f6f4ec');
        R(g, cx + 10, 21, 2, 1, '#e0ac4a');
        R(g, cx + 11, 20, 1, 1, '#ff7a3a');
        smoke(cx + 12, 18);
        /* سيف */
        R(g, cx + 11, 30, 2, 18, '#78828e'); R(g, cx + 11, 30, 1, 18, '#bac4ce');
        R(g, cx + 11, 46, 2, 2, '#78828e');
        R(g, cx + 9, 28, 6, 2, '#e0ac4a'); R(g, cx + 9, 28, 6, 1, '#f0cd7a');
        R(g, cx + 11, 24, 2, 4, '#583624');
      } else if (id === 'mazen') {
        /* هودي برتقالي + جينز + سنيكرز + موبايل منوّر + ضحكة */
        leg(cx - 6, 40, 6, 11, '#3e5878', '#4a6a8e', '#f6f4ec', '#ffffff');
        leg(cx + 1, 40, 6, 11, '#3e5878', '#4a6a8e', '#f6f4ec', '#ffffff');
        /* هودي */
        SH(cx - 8, 24, 16, 17, '#d87a3a', '#e89a5a', '#a25426');
        /* جيب */
        R(g, cx - 5, 32, 10, 6, '#c86a2e'); R(g, cx - 5, 32, 10, 1, '#a25426');
        /* كابوشون */
        R(g, cx - 5, 22, 10, 3, '#a25426'); R(g, cx - 5, 22, 10, 1, '#c86a2e');
        /* خيوط */
        R(g, cx - 3, 25, 1, 4, '#f6f4ec'); R(g, cx + 2, 25, 1, 4, '#f6f4ec');
        /* دراعات */
        R(g, cx - 11, 25, 4, 12, '#d87a3a'); R(g, cx - 11, 25, 4, 1, '#e89a5a'); R(g, cx - 8, 26, 1, 11, '#a25426');
        R(g, cx + 7, 25, 4, 11, '#d87a3a'); R(g, cx + 7, 25, 4, 1, '#e89a5a'); R(g, cx + 10, 26, 1, 10, '#a25426');
        /* إيد شمال */
        R(g, cx - 11, 37, 3, 4, '#e0a876'); R(g, cx - 11, 37, 3, 1, '#f3c89e');
        /* راس */
        headFace(8, '#e0a876', '#f3c89e', '#b07a50', { mouth: '#7a3a30' });
        /* شعر أسود */
        R(g, cx - 7, 4, 14, 5, '#2c282e'); R(g, cx - 7, 4, 14, 1, '#3e3642');
        R(g, cx - 7, 8, 2, 4, '#2c282e'); R(g, cx + 5, 8, 2, 4, '#2c282e');
        R(g, cx - 3, 3, 4, 1, '#2c282e'); R(g, cx + 2, 2, 3, 2, '#2c282e');
        /* ضحكة (سنان) */
        R(g, cx - 2, 20, 5, 1, '#7a3a30');
        R(g, cx - 1, 21, 3, 1, '#f6f4ec');
        /* موبايل منوّر في إيده (مرفوع لقصاده) */
        g.globalAlpha = 0.20; g.fillStyle = '#68e0ec';
        g.fillRect(cx + 5, 26, 11, 13); g.globalAlpha = 1;
        R(g, cx + 7, 27, 7, 11, '#26212c'); R(g, cx + 7, 27, 7, 1, '#3e3642');
        R(g, cx + 8, 29, 5, 7, '#68e0ec');
        R(g, cx + 9, 30, 3, 5, '#a8f4fa');
        R(g, cx + 8, 29, 5, 1, '#ffffff');
        /* إيد ماسكة الموبايل */
        R(g, cx + 7, 36, 7, 4, '#e0a876'); R(g, cx + 7, 36, 7, 1, '#f3c89e');
        R(g, cx + 9, 34, 2, 3, '#e0a876');
      } else if (id === 'khaled') {
        /* بندانة حمرا + سديري زيتي بجيوب دهبي + بنطلون غامق */
        leg(cx - 6, 40, 6, 11, '#26212c', '#3e3642', '#463424', '#7a4e34');
        leg(cx + 1, 40, 6, 11, '#26212c', '#3e3642', '#463424', '#7a4e34');
        /* قميص زيتي */
        SH(cx - 7, 24, 14, 17, '#58643a', '#78844e', '#3c4628');
        /* سديري بني */
        R(g, cx - 8, 24, 5, 15, '#583624'); R(g, cx - 8, 24, 5, 1, '#7a4e34'); R(g, cx - 5, 25, 2, 14, '#463424');
        R(g, cx + 3, 24, 5, 15, '#583624'); R(g, cx + 3, 24, 5, 1, '#7a4e34'); R(g, cx + 7, 25, 1, 14, '#463424');
        /* جيوب دهبي */
        R(g, cx - 7, 29, 3, 3, '#e0ac4a'); R(g, cx - 7, 29, 3, 1, '#f0cd7a');
        R(g, cx - 7, 34, 3, 3, '#e0ac4a'); R(g, cx - 7, 34, 3, 1, '#f0cd7a');
        R(g, cx + 5, 29, 3, 3, '#e0ac4a'); R(g, cx + 5, 29, 3, 1, '#f0cd7a');
        /* حزام */
        R(g, cx - 7, 36, 14, 2, '#463424'); R(g, cx - 1, 36, 3, 2, '#e0ac4a');
        /* دراعات */
        R(g, cx - 10, 25, 3, 12, '#58643a'); R(g, cx - 10, 25, 3, 1, '#78844e'); R(g, cx - 8, 26, 1, 11, '#3c4628');
        R(g, cx + 7, 25, 3, 12, '#58643a'); R(g, cx + 7, 25, 3, 1, '#78844e'); R(g, cx + 9, 26, 1, 11, '#3c4628');
        R(g, cx - 10, 37, 3, 4, '#e0a876'); R(g, cx - 10, 37, 3, 1, '#f3c89e');
        R(g, cx + 7, 37, 3, 4, '#e0a876'); R(g, cx + 7, 37, 3, 1, '#f3c89e');
        /* راس */
        headFace(9, '#e0a876', '#f3c89e', '#b07a50', { noMouth: 1 });
        /* شنب + لحية خفيفة */
        R(g, cx - 4, 20, 9, 2, '#2c282e');
        R(g, cx - 2, 22, 5, 1, '#7a3a30');
        R(g, cx - 6, 23, 12, 2, '#3e3642');
        R(g, cx - 4, 25, 8, 1, '#3e3642');
        /* بندانة */
        R(g, cx - 7, 6, 14, 4, '#b43e30'); R(g, cx - 7, 6, 14, 1, '#d4553f');
        R(g, cx - 7, 9, 14, 1, '#822a22');
        R(g, cx + 5, 10, 3, 6, '#b43e30'); R(g, cx + 7, 10, 1, 6, '#822a22');
      } else {
        /* أي بطل تاني: رسم بسيط بنفس الخط */
        leg(cx - 6, 40, 6, 11, '#3e3642', '#57505e', '#26212c', '#3e3642');
        leg(cx + 1, 40, 6, 11, '#3e3642', '#57505e', '#26212c', '#3e3642');
        SH(cx - 7, 24, 14, 17, '#8a8578', '#a5a094', '#5f5b52');
        R(g, cx - 10, 25, 3, 12, '#8a8578'); R(g, cx + 7, 25, 3, 12, '#8a8578');
        R(g, cx - 10, 37, 3, 4, '#e0a876'); R(g, cx + 7, 37, 3, 4, '#e0a876');
        headFace(9, '#e0a876', '#f3c89e', '#b07a50', {});
        R(g, cx - 6, 5, 12, 5, '#3e3642');
      }

      /* خط تحديد ١ بكسل حوالين الرسمة كلها */
      var img = g.getImageData(0, 0, W2, H2), d = img.data;
      var src = new Uint8Array(W2 * H2);
      for (var i = 0; i < W2 * H2; i++) src[i] = d[i * 4 + 3] > 8 ? 1 : 0;
      for (var y = 0; y < H2; y++) {
        for (var x = 0; x < W2; x++) {
          var k = y * W2 + x;
          if (src[k]) continue;
          var near = (x > 0 && src[k - 1]) || (x < W2 - 1 && src[k + 1]) ||
                     (y > 0 && src[k - W2]) || (y < H2 - 1 && src[k + W2]);
          if (near) { d[k * 4] = 0x1a; d[k * 4 + 1] = 0x16; d[k * 4 + 2] = 0x1e; d[k * 4 + 3] = 255; }
        }
      }
      g.putImageData(img, 0, 0);
      return cv;
    });
  };

  /* الوحوش الصغيرة (مازن) */
  ART.minion = function (kind, frame) {
    return cache('mn:' + kind + ':' + (frame || 0), function () {
      var cv = C(14, 14), g = cv.getContext('2d'), f = frame || 0;
      var bob = (f % 2) ? 0 : 1;
      R(g, 3, 8 + bob, 8, 5, P.pur2);
      R(g, 3, 8 + bob, 8, 1, P.pur);
      R(g, 4, 6 + bob, 6, 3, P.pur2);
      R(g, 5, 7 + bob, 1, 1, P.red); R(g, 8, 7 + bob, 1, 1, P.red);
      R(g, 2, 9 + bob, 1, 3, P.pur3); R(g, 11, 9 + bob, 1, 3, P.pur3);
      R(g, 4, 13, 2, 1, P.ink2); R(g, 8, 13, 2, 1, P.ink2);
      return cv;
    });
  };
})();
