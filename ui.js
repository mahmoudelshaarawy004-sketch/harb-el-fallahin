'use strict';
/* ============================================================
   حرب الفلاحين — الشاشات والقوائم
   ============================================================ */
var UI = {};
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var screens = ['scr-home', 'scr-levels', 'scr-codex', 'scr-game'];
  UI.current = 'scr-home';

  UI.show = function (id) {
    screens.forEach(function (s) { $(s).classList.toggle('on', s === id); });
    UI.current = id;
  };
  UI.modal = function (id, on) {
    var m = $(id);
    if (!m) return;
    m.classList.toggle('on', on !== false);
  };
  UI.closeModals = function () {
    ['mdl-pause', 'mdl-win', 'mdl-over', 'mdl-up', 'mdl-set'].forEach(function (m) { $(m).classList.remove('on'); });
  };

  /* ---------------- الرئيسية ---------------- */
  UI.home = function () {
    var S = AZ.SAVE;
    var next = Math.min(50, S.unlocked);
    var stars = 0;
    for (var k in S.stars) stars += S.stars[k];
    $('home-play').textContent = next > 1 ? 'كمّل — مرحلة ' + AZ.ar(next) : 'العب';
    $('home-progress').textContent = AZ.ar(Math.min(50, S.unlocked - 1 + (S.stars[50] ? 1 : 0))) + ' / ٥٠';
    $('home-stars').textContent = AZ.ar(stars) + ' ★';
    $('home-best').textContent = 'أفضل لا نهائي: ' + AZ.ar(S.best || 0);
    var cv = $('cv-home');
    var w = 126;
    var h = Math.round(w * window.innerHeight / Math.max(1, window.innerWidth));
    h = Math.max(150, Math.min(320, h));
    var art = AZ.ART.homeScene(w, h);
    cv.width = art.width; cv.height = art.height;
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(art, 0, 0);
    UI.show('scr-home');
    if (SFX.music) SFX.music(true);
  };

  /* ---------------- المراحل ---------------- */
  UI.levels = function () {
    var S = AZ.SAVE, grid = $('levels-grid');
    grid.innerHTML = '';
    var total = 0;
    for (var k in S.stars) total += S.stars[k];
    $('levels-stars').textContent = AZ.ar(total) + ' ★';
    for (var i = 1; i <= 50; i++) {
      var b = document.createElement('button');
      var locked = i > S.unlocked;
      var st = S.stars[i] || 0;
      b.className = 'lvl' + (locked ? ' locked' : '') + (i % 10 === 0 ? ' boss' : '') +
        (st ? ' done' : '') + (i === S.unlocked ? ' now' : '');
      b.innerHTML = '<span>' + AZ.ar(i) + '</span><span class="st">' +
        (st ? '★'.repeat(st) : (i % 10 === 0 ? 'زعيم' : '')) + '</span>';
      b.setAttribute('data-n', i);
      grid.appendChild(b);
    }
    UI.show('scr-levels');
  };

  /* ---------------- الشيفرة ---------------- */
  UI.codex = function (tab) {
    var body = $('codex-body');
    body.innerHTML = '';
    document.querySelectorAll('.ctab').forEach(function (t) {
      t.classList.toggle('on', t.getAttribute('data-ctab') === tab);
    });
    function card(iconKey, title, desc, keys) {
      var d = document.createElement('div');
      d.className = 'cx';
      var cv = document.createElement('canvas');
      cv.width = 40; cv.height = 40;
      var src = AZ.ART.icon(iconKey);
      cv.getContext('2d').drawImage(src, 0, 0);
      cv.style.width = '56px'; cv.style.height = '56px';
      var t = document.createElement('div');
      t.className = 't';
      t.innerHTML = '<h4>' + title + '</h4><p>' + desc + '</p>' +
        (keys ? '<div class="k">' + keys.map(function (k) { return '<span>' + k + '</span>'; }).join('') + '</div>' : '');
      d.appendChild(cv); d.appendChild(t);
      body.appendChild(d);
    }
    if (tab === 'towers') {
      AZ.TOWER_ORDER.forEach(function (k) {
        var t = AZ.TOWERS[k];
        card(k, t.name, t.desc, ['سعر: ' + AZ.ar(t.costs[0]), '٣ مستويات']);
      });
    } else if (tab === 'heroes') {
      AZ.HERO_ORDER.forEach(function (k) {
        var h = AZ.HEROES[k];
        card(k, h.name + ' — ' + h.role, h.desc, ['سعر: ' + AZ.ar(h.cost), 'قدرة: ' + h.ult.name]);
      });
    } else {
      AZ.ENEMY_ORDER.forEach(function (k) {
        var e = AZ.ENEMIES[k];
        card('enemy_' + k, e.name, 'صحة ' + AZ.ar(e.hp) + ' • سرعة ' + AZ.ar(e.speed) +
          (e.armor ? ' • درع ' + AZ.ar(e.armor) : '') + (e.flying ? ' • بيطير' : ''),
          [AZ.ar(e.gold) + ' ذهب']);
      });
      AZ.BOSS_ORDER.forEach(function (k) {
        var b = AZ.BOSSES[k];
        card('boss_' + k, b.name, b.pdesc, ['زعيم', AZ.ar(b.gold) + ' ذهب']);
      });
    }
    UI.show('scr-codex');
  };

  /* ---------------- الإعدادات ---------------- */
  UI.settings = function () {
    var S = AZ.SAVE;
    $('set-sound').classList.toggle('on', S.sound !== false);
    $('set-sound').textContent = S.sound !== false ? 'شغال' : 'مقفول';
    $('set-music').classList.toggle('on', S.music !== false);
    $('set-music').textContent = S.music !== false ? 'شغالة' : 'مقفولة';
    $('set-haptic').classList.toggle('on', S.haptic !== false);
    $('set-haptic').textContent = S.haptic !== false ? 'شغال' : 'مقفول';
    $('set-note').textContent = '';
    UI.modal('mdl-set', true);
  };

  /* ---------------- توست ---------------- */
  var toastT = null;
  UI.toast = function (msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove('on'); }, 1800);
  };
})();
