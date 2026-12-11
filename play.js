'use strict';
/* ============================================================
   حرب الفلاحين — شاشة اللعب
   ============================================================ */
var PLAY = {};
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var P = AZ.PAL;

  PLAY.game = null; PLAY.view = null; PLAY.levelN = 1; PLAY.mode = 'campaign';
  PLAY.tab = 'towers'; PLAY.pick = null; PLAY.speed = 1; PLAY.paused = false;
  PLAY.running = false; PLAY.last = 0; PLAY.sel = null; PLAY.ended = false;

  PLAY.start = function (n, mode) {
    PLAY.levelN = n; PLAY.mode = mode || 'campaign';
    var lvl = AZ.LEVELS[n - 1];
    PLAY.game = new Game({level: lvl, mode: PLAY.mode});
    PLAY.game.onToast = UI.toast;
    PLAY.view = new AZ.View($('cv'), PLAY.game);
    PLAY.pick = null; PLAY.sel = null; PLAY.paused = false; PLAY.speed = 1; PLAY.ended = false;
    PLAY.tab = 'towers';
    UI.show('scr-game');
    UI.closeModals();
    $('btn-speed').textContent = '×١';
    $('tower-panel').classList.add('hidden');
    PLAY.buildBar();
    PLAY.hud();
    requestAnimationFrame(function () { if (PLAY.view) PLAY.view.resize(); });
    UI.toast(PLAY.mode === 'endless' ? 'لا نهائي — اقاوم قد ما تقدر' : lvl.name + (lvl.tip ? ' — ' + lvl.tip : ''));
    if (!PLAY.running) { PLAY.running = true; PLAY.last = performance.now(); requestAnimationFrame(PLAY.frame); }
  };

  /* ---------------- الشريط السفلي ---------------- */
  PLAY.buildBar = function () {
    var items = $('bar-items');
    items.innerHTML = '';
    var g = PLAY.game;
    function mk(iconKey, name, cost, badge, onPick, disabled, cd) {
      var d = document.createElement('div');
      d.className = 'item' + (disabled ? ' poor' : '');
      var cv = document.createElement('canvas');
      cv.width = 40; cv.height = 40;
      cv.getContext('2d').drawImage(AZ.ART.icon(iconKey), 0, 0);
      cv.style.width = '40px'; cv.style.height = '40px';
      d.appendChild(cv);
      var nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = name; d.appendChild(nm);
      var cs = document.createElement('div'); cs.className = 'cst'; cs.textContent = cost; d.appendChild(cs);
      if (badge) { var b = document.createElement('div'); b.className = 'badge'; b.textContent = badge; d.appendChild(b); }
      if (cd && cd > 0) {
        var c = document.createElement('div'); c.className = 'cd'; c.textContent = Math.ceil(cd); d.appendChild(c);
      }
      d.onclick = onPick;
      items.appendChild(d);
      return d;
    }
    if (PLAY.tab === 'towers') {
      AZ.TOWER_ORDER.forEach(function (k) {
        var t = AZ.TOWERS[k];
        var el = mk(k, t.short, AZ.ar(t.costs[0]), '', function () { pickTower(k); }, g.gold < t.costs[0]);
        if (PLAY.pick && PLAY.pick.kind === 'tower' && PLAY.pick.id === k) el.classList.add('sel');
      });
    } else if (PLAY.tab === 'heroes') {
      AZ.HERO_ORDER.forEach(function (k) {
        var h = AZ.HEROES[k];
        var placed = !!g.heroById(k);
        var el = mk(k, h.name, placed ? '—' : AZ.ar(h.cost), placed ? '✓' : '',
          function () { pickHero(k); }, placed || g.gold < h.cost);
        if (PLAY.pick && PLAY.pick.kind === 'hero' && PLAY.pick.id === k) el.classList.add('sel');
      });
    } else if (PLAY.tab === 'powers') {
      AZ.POWER_ORDER.forEach(function (k) {
        var p = AZ.POWERS[k];
        var cd = g.power[k] || 0;
        var el = mk(k, p.name, 'مجانًا', '', function () { pickPower(k); }, cd > 0, cd);
        if (PLAY.pick && PLAY.pick.kind === 'power' && PLAY.pick.id === k) el.classList.add('sel');
      });
    } else {
      AZ.TRAP_ORDER.forEach(function (k) {
        var t = AZ.TRAPS[k];
        var left = g.trapLeft[k];
        var el = mk(k, t.name, AZ.ar(t.cost), '×' + AZ.ar(left), function () { pickTrap(k); },
          left <= 0 || g.gold < t.cost);
        if (PLAY.pick && PLAY.pick.kind === 'trap' && PLAY.pick.id === k) el.classList.add('sel');
      });
    }
  };

  function clearPick() { PLAY.pick = null; PLAY.view.buildMode = false; PLAY.view.trapMode = false; PLAY.view.ghost = null; PLAY.buildBar(); }

  function pickTower(k) {
    SFX.click();
    if (PLAY.pick && PLAY.pick.kind === 'tower' && PLAY.pick.id === k) { clearPick(); return; }
    PLAY.pick = {kind:'tower', id:k};
    PLAY.view.buildMode = true; PLAY.view.trapMode = false;
    PLAY.buildBar();
    UI.toast('دوس على مكان فاضي تبني فيه');
  }
  function pickHero(k) {
    SFX.click();
    if (PLAY.pick && PLAY.pick.kind === 'hero' && PLAY.pick.id === k) { clearPick(); return; }
    PLAY.pick = {kind:'hero', id:k};
    PLAY.view.buildMode = false; PLAY.view.trapMode = false;
    PLAY.buildBar();
    UI.toast('دوس على الأرض عشان تنزّل ' + AZ.HEROES[k].name);
  }
  function pickPower(k) {
    var g = PLAY.game;
    if (g.power[k] > 0) { SFX.error(); return; }
    SFX.click();
    if (k === 'freeze') { g.usePower('freeze'); PLAY.buildBar(); return; }
    PLAY.pick = {kind:'power', id:k};
    PLAY.view.buildMode = false; PLAY.view.trapMode = false;
    PLAY.buildBar();
    UI.toast(k === 'bolt' ? 'دوس على مكان الصاعقة' : 'الصقر بينزل لوحده — دوس على أي حتة');
  }
  function pickTrap(k) {
    SFX.click();
    if (PLAY.pick && PLAY.pick.kind === 'trap' && PLAY.pick.id === k) { clearPick(); return; }
    PLAY.pick = {kind:'trap', id:k};
    PLAY.view.trapMode = true; PLAY.view.buildMode = false;
    PLAY.buildBar();
    UI.toast('دوس على الطريق عشان تحط ' + AZ.TRAPS[k].name);
  }

  /* ---------------- اللمس ---------------- */
  PLAY.tap = function (clientX, clientY) {
    var g = PLAY.game, v = PLAY.view;
    if (!g || PLAY.paused || PLAY.ended) return;
    var p = v.toGame(clientX, clientY);
    var c = Math.floor(p.x / AZ.TILE), r = Math.floor(p.y / AZ.TILE);
    if (PLAY.pick) {
      if (PLAY.pick.kind === 'tower') {
        var pv = g.pathVer;
        var tw = g.build(PLAY.pick.id, c, r);
        if (tw) {
          clearPick(); PLAY.hud();
          if (g.pathVer !== pv) UI.toast('الطريق اتلفّ حوالين البرج');
          return;
        }
        SFX.error(); UI.toast(g.gold < g.towerCost(PLAY.pick.id) ? 'الذهب مش كفاية' : (g.buildMsg || 'المكان ده مش فاضي'));
        return;
      }
      if (PLAY.pick.kind === 'hero') {
        var h = g.placeHero(PLAY.pick.id, c * AZ.TILE + AZ.TILE / 2, r * AZ.TILE + AZ.TILE / 2);
        if (h) { clearPick(); PLAY.hud(); return; }
        SFX.error(); UI.toast(g.gold < AZ.HEROES[PLAY.pick.id].cost ? 'الذهب مش كفاية' : 'المكان ده مش مناسب');
        return;
      }
      if (PLAY.pick.kind === 'trap') {
        var tr = g.placeTrap(PLAY.pick.id, c, r);
        if (tr) { PLAY.buildBar(); PLAY.hud(); if (g.trapLeft[PLAY.pick.id] <= 0) clearPick(); return; }
        SFX.error(); UI.toast('حطها على الطريق');
        return;
      }
      if (PLAY.pick.kind === 'power') {
        g.usePower(PLAY.pick.id, p.x, p.y);
        clearPick(); PLAY.buildBar();
        return;
      }
    }
    /* اختيار برج */
    var t = g.towerAt(c, r);
    if (t) { PLAY.sel = t; PLAY.view.sel = t; PLAY.panel(t); return; }
    PLAY.sel = null; PLAY.view.sel = null; $('tower-panel').classList.add('hidden');
  };

  /* ---------------- لوحة البرج ---------------- */
  PLAY.panel = function (tw) {
    var g = PLAY.game, lv = tw.def.lv[tw.lvl];
    $('tp-name').textContent = tw.def.name;
    $('tp-lvl').textContent = 'مستوى ' + AZ.ar(tw.lvl + 1) + ' / ٣';
    var stats = [];
    if (tw.type === 'barracks') {
      stats.push('جنود <i>' + AZ.ar(lv.count) + '</i>');
      stats.push('صحة الجندي <i>' + AZ.ar(Math.round(lv.shp * g.U.soldier)) + '</i>');
      stats.push('ضرر <i>' + AZ.ar(Math.round(lv.sdmg * g.U.soldier)) + '</i>');
    } else {
      stats.push('ضرر <i>' + AZ.ar(Math.round(lv.dmg * g.U.dmg)) + '</i>');
      stats.push('سرعة <i>' + AZ.ar(lv.rate.toFixed(1)) + '/ث</i>');
      stats.push('مدى <i>' + AZ.ar(Math.round(lv.range * g.U.range)) + '</i>');
      if (lv.splash) stats.push('دايرة <i>' + AZ.ar(Math.round(lv.splash * g.U.range)) + '</i>');
    }
    $('tp-stats').innerHTML = stats.map(function (s) { return '<span>' + s + '</span>'; }).join('');
    var up = $('tp-up'), cost = g.upCost(tw);
    if (cost) {
      up.textContent = 'ترقية ' + AZ.ar(cost);
      up.disabled = g.gold < cost;
      up.style.display = '';
    } else {
      up.textContent = 'أقصى مستوى';
      up.disabled = true;
    }
    $('tp-sell').textContent = 'بيع ' + AZ.ar(Math.floor(tw.spent * 0.6));
    $('tower-panel').classList.remove('hidden');
  };

  $('tp-up').onclick = function () {
    var g = PLAY.game;
    if (!PLAY.sel) return;
    if (g.upgrade(PLAY.sel)) { PLAY.panel(PLAY.sel); PLAY.hud(); }
    else SFX.error();
  };
  $('tp-sell').onclick = function () {
    if (!PLAY.sel) return;
    var pv = PLAY.game.pathVer;
    PLAY.game.sell(PLAY.sel);
    PLAY.sel = null; PLAY.view.sel = null;
    $('tower-panel').classList.add('hidden');
    PLAY.hud();
    if (PLAY.game.pathVer !== pv) UI.toast('الطريق رجع زي الأول');
  };
  $('tp-close').onclick = function () {
    PLAY.sel = null; PLAY.view.sel = null;
    $('tower-panel').classList.add('hidden');
    SFX.click();
  };

  /* ---------------- HUD ---------------- */
  PLAY.hud = function () {
    var g = PLAY.game;
    if (!g) return;
    $('hud-gold').textContent = AZ.ar(g.gold);
    $('hud-lives').textContent = AZ.ar(g.lives);
    $('hud-wave').textContent = AZ.ar(Math.min(g.waveIdx + 1, g.waves.length || 99)) + '/' + AZ.ar(g.waves.length || 99);
    var bw = $('btn-wave');
    if (g.phase === 'prep') {
      bw.classList.remove('hidden');
      bw.textContent = 'الموجة ' + AZ.ar(g.waveIdx + 1) + ' — ' + AZ.ar(Math.ceil(g.waveTimer)) + 'ث';
    } else if (g.phase === 'run') {
      bw.classList.add('hidden');
    } else {
      bw.classList.add('hidden');
    }
  };

  /* ---------------- الحلقة ---------------- */
  PLAY.frame = function (ts) {
    if (!PLAY.running) return;
    var dt = (ts - PLAY.last) / 1000;
    PLAY.last = ts;
    if (dt > 0.2) dt = 0.2;
    var g = PLAY.game;
    if (g && !PLAY.paused && !PLAY.ended) {
      var steps = PLAY.speed;
      for (var i = 0; i < steps; i++) g.update(dt);
      if (g.phase === 'won') PLAY.onWin();
      else if (g.phase === 'lost') PLAY.onLose();
    }
    if (g) {
      PLAY.view.draw(dt);
      PLAY.hud();
      if (g.phase === 'prep' || (PLAY.sel && PLAY.game.gold !== PLAY._lastGold)) PLAY.buildBar();
      PLAY._lastGold = g.gold;
    }
    requestAnimationFrame(PLAY.frame);
  };

  /* ---------------- نهاية المرحلة ---------------- */
  PLAY.onWin = function () {
    if (PLAY.ended) return;
    PLAY.ended = true;
    var g = PLAY.game;
    var stars = g.stars();
    var S = AZ.SAVE;
    if (PLAY.mode === 'campaign') {
      S.stars[PLAY.levelN] = Math.max(S.stars[PLAY.levelN] || 0, stars);
      if (PLAY.levelN >= S.unlocked) S.unlocked = Math.min(50, PLAY.levelN + 1);
    } else {
      S.best = Math.max(S.best || 0, g.score);
    }
    AZ.save();
    var st = $('win-stars').children;
    for (var i = 0; i < 3; i++) st[i].classList.toggle('on', i < stars);
    $('win-note').textContent = PLAY.mode === 'endless'
      ? 'نتيجتك: ' + AZ.ar(g.score) + ' • أحسن نتيجة: ' + AZ.ar(S.best)
      : 'خلصت ' + AZ.ar(g.kills) + ' عدو وربحت ' + AZ.ar(g.earned) + ' ذهب. أرواح باقية: ' + AZ.ar(g.lives);
    $('mdl-win').querySelector('h3').textContent = PLAY.mode === 'endless' ? 'قاومت لحد هنا' : 'المرحلة خلصت';
    var nb = $('mdl-win').querySelector('[data-mact="next"]');
    nb.style.display = PLAY.mode === 'endless' ? 'none' : '';
    UI.modal('mdl-win', true);
    PLAY.paused = true;
  };

  PLAY.onLose = function () {
    if (PLAY.ended) return;
    PLAY.ended = true;
    var g = PLAY.game;
    $('over-note').textContent = 'وصلت للموجة ' + AZ.ar(Math.min(g.waveIdx + 1, g.waves.length)) +
      ' وقتلت ' + AZ.ar(g.kills) + ' عدو.';
    UI.modal('mdl-over', true);
    PLAY.paused = true;
  };

  /* ---------------- الترقية الدائمة ---------------- */
  PLAY.showUpgrades = function (cb) {
    var S = AZ.SAVE, avail = [];
    AZ.UPGRADES.forEach(function (u) {
      if ((S.ups[u.key] || 0) < u.max) avail.push(u);
    });
    if (!avail.length) { cb(); return; }
    /* ٣ اختيارات عشوائية */
    avail.sort(function () { return Math.random() - 0.5; });
    var picks = avail.slice(0, Math.min(3, avail.length));
    var box = $('up-choices');
    box.innerHTML = '';
    picks.forEach(function (u) {
      var b = document.createElement('button');
      b.className = 'upc';
      var cv = document.createElement('canvas');
      cv.width = 40; cv.height = 40;
      cv.getContext('2d').drawImage(AZ.ART.icon(u.key), 0, 0);
      cv.style.width = '38px'; cv.style.height = '38px';
      var t = document.createElement('div');
      t.innerHTML = '<div class="u1">' + u.name + '</div><div class="u2">' + u.desc + '</div>';
      var lv = document.createElement('div');
      lv.className = 'ul';
      lv.textContent = AZ.ar(AZ.SAVE.ups[u.key] || 0) + ' من ' + AZ.ar(u.max);
      b.appendChild(cv); b.appendChild(t); b.appendChild(lv);
      b.onclick = function () {
        AZ.SAVE.ups[u.key] = (AZ.SAVE.ups[u.key] || 0) + 1;
        AZ.save();
        SFX.upgrade();
        UI.modal('mdl-up', false);
        cb();
      };
      box.appendChild(b);
    });
    UI.modal('mdl-up', true);
  };

  PLAY.gotoNext = function () {
    UI.closeModals();
    var next = Math.min(50, PLAY.levelN + 1);
    if (PLAY.levelN >= 50) { UI.home(); return; }
    PLAY.showUpgrades(function () { PLAY.start(next, 'campaign'); });
  };
  PLAY.gotoHome = function () { UI.closeModals(); PLAY.ended = true; PLAY.paused = true; UI.home(); };
})();
