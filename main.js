'use strict';
/* ============================================================
   حرب الفلاحين — التشغيل والحفظ
   ============================================================ */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'harb_fallahin_v2';

  function defaults() {
    return {v:2, unlocked:1, stars:{}, ups:{}, best:0, sound:true, music:true, haptic:true};
  }
  function load() {
    var s = defaults();
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          s.unlocked = Math.min(50, Math.max(1, o.unlocked || 1));
          s.stars = o.stars || {};
          s.ups = o.ups || {};
          s.best = o.best || 0;
          s.sound = o.sound !== false;
          s.music = o.music !== false;
          s.haptic = o.haptic !== false;
        }
      }
    } catch (e) {}
    return s;
  }
  AZ.SAVE = load();
  AZ.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(AZ.SAVE)); } catch (e) {}
  };

  /* ---------- الصوت ---------- */
  function applySound() {
    SFX.setEnabled(AZ.SAVE.sound !== false);
    SFX.setMusic(AZ.SAVE.music !== false);
  }
  applySound();

  var unlocked = false;
  function unlockAudio() {
    if (unlocked) return;
    unlocked = true;
    SFX.unlock();
    applySound();
  }
  document.addEventListener('pointerdown', unlockAudio, {passive:true});
  document.addEventListener('keydown', unlockAudio, {passive:true});

  /* ---------- أزرار الشاشات ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act],[data-mact],[data-ctab],.lvl') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    var mact = el.getAttribute('data-mact');
    var ctab = el.getAttribute('data-ctab');
    SFX.click();
    if (ctab) { UI.codex(ctab); return; }
    if (el.classList.contains('lvl')) {
      var n = +el.getAttribute('data-n');
      if (n <= AZ.SAVE.unlocked) PLAY.start(n, 'campaign');
      return;
    }
    if (act === 'play') { PLAY.start(Math.min(50, AZ.SAVE.unlocked), 'campaign'); return; }
    if (act === 'levels') { UI.levels(); return; }
    if (act === 'endless') { PLAY.start(1, 'endless'); return; }
    if (act === 'codex') { UI.codex('towers'); return; }
    if (act === 'settings') { UI.settings(); return; }
    if (act === 'home') { UI.closeModals(); UI.home(); return; }
    if (mact === 'resume') { UI.modal('mdl-pause', false); PLAY.paused = false; PLAY.last = performance.now(); return; }
    if (mact === 'restart') { UI.closeModals(); PLAY.start(PLAY.levelN, PLAY.mode); return; }
    if (mact === 'quit') { PLAY.gotoHome(); return; }
    if (mact === 'next') { PLAY.gotoNext(); return; }
    if (mact === 'again') {
      UI.closeModals();
      if (PLAY.mode === 'endless') PLAY.start(1, 'endless');
      else PLAY.start(PLAY.levelN, PLAY.mode);
      return;
    }
    if (mact === 'closeset') { UI.modal('mdl-set', false); return; }
  });

  /* ---------- أزرار اللعب ---------- */
  $('btn-pause').onclick = function () {
    if (!PLAY.game || PLAY.ended) return;
    SFX.click();
    PLAY.paused = true;
    $('pause-note').textContent = 'المرحلة ' + AZ.ar(PLAY.levelN) + ' — ' + AZ.LEVELS[PLAY.levelN - 1].name;
    UI.modal('mdl-pause', true);
  };
  $('btn-speed').onclick = function () {
    SFX.click();
    PLAY.speed = PLAY.speed === 1 ? 2 : PLAY.speed === 2 ? 3 : 1;
    this.textContent = PLAY.speed === 1 ? '×١' : PLAY.speed === 2 ? '×٢' : '×٣';
  };
  $('btn-wave').onclick = function () {
    if (!PLAY.game || PLAY.game.phase !== 'prep') return;
    SFX.click();
    PLAY.game.startWave(true);
    PLAY.buildBar();
  };
  document.querySelectorAll('.tab').forEach(function (t) {
    t.onclick = function () {
      SFX.click();
      PLAY.tab = t.getAttribute('data-tab');
      document.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('on', x === t); });
      PLAY.pick = null;
      PLAY.view.buildMode = false; PLAY.view.trapMode = false;
      PLAY.buildBar();
    };
  });

  /* ---------- اللمس على الخريطة ---------- */
  var cv = $('cv');
  var downX = 0, downY = 0, downT = 0;
  cv.addEventListener('pointerdown', function (e) {
    downX = e.clientX; downY = e.clientY; downT = Date.now();
    e.preventDefault();
  }, {passive:false});
  cv.addEventListener('pointerup', function (e) {
    var dx = Math.abs(e.clientX - downX), dy = Math.abs(e.clientY - downY);
    if (dx > 12 || dy > 12) return;
    PLAY.tap(e.clientX, e.clientY);
    e.preventDefault();
  }, {passive:false});
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- الإعدادات ---------- */
  function toggle(key, btn) {
    AZ.SAVE[key] = !(AZ.SAVE[key] !== false);
    AZ.save();
    applySound();
    UI.settings();
  }
  $('set-sound').onclick = function () { SFX.click(); toggle('sound'); };
  $('set-music').onclick = function () { SFX.click(); toggle('music'); };
  $('set-haptic').onclick = function () { SFX.click(); toggle('haptic'); };
  $('set-reset').onclick = function () {
    if (this.getAttribute('data-arm') !== '1') {
      this.setAttribute('data-arm', '1');
      this.textContent = 'متأكد؟';
      $('set-note').textContent = 'دوس تاني عشان تمسح كل التقدم.';
      return;
    }
    AZ.SAVE = defaults();
    AZ.save();
    this.setAttribute('data-arm', '0');
    this.textContent = 'امسح';
    $('set-note').textContent = 'اتمسح.';
    UI.levels();
  };

  /* ---------- إعادة الحجم ---------- */
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { if (PLAY.view) PLAY.view.resize(); });
    ro.observe($('stage'));
  }
  var rz = null;
  function onResize() {
    clearTimeout(rz);
    rz = setTimeout(function () {
      if (PLAY.view) PLAY.view.resize();
    }, 120);
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);

  /* ---------- إخفاء التبويب = إيقاف ---------- */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && PLAY.game && !PLAY.ended) {
      PLAY.paused = true;
      $('pause-note').textContent = 'اللعبة وقفت لوحدها. كمّل من هنا.';
      UI.modal('mdl-pause', true);
    }
  });

  /* ---------- خدمة أوفلاين ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  /* ---------- ابدأ ---------- */
  UI.home();
  AZ.UI = UI; AZ.PLAY = PLAY;
  /* للمراجعة والاختبار */
  AZ.selfTest = function () { return {save:AZ.SAVE, towers:Object.keys(AZ.TOWERS), heroes:AZ.HERO_ORDER.length, levels:AZ.LEVELS.length}; };
})();
