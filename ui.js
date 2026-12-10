'use strict';
/* حرب الفلاحين — الواجهة والتشغيل */
(function () {
  var AZ = window.AZ, A = AZ.Art;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* ================= الحفظ ================= */
  var KEY = 'harb_alfallahin_v1';
  var Store = {
    data: { unlocked: 1, stars: {}, skills: {}, best: 0, sound: true, shake: true },
    load: function () {
      try {
        var raw = localStorage.getItem(KEY);
        if (raw) {
          var d = JSON.parse(raw);
          for (var k in d) this.data[k] = d[k];
        }
      } catch (e) { /* أول مرة */ }
      return this.data;
    },
    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* مساحة */ }
    }
  };
  Store.load();

  /* ================= الصوت ================= */
  var Sound = {
    ctx: null,
    on: function () { return Store.data.sound; },
    init: function () {
      if (this.ctx || !this.on()) return;
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
    },
    blip: function (freq, dur, type, gain, slide) {
      if (!this.on()) return;
      this.init();
      var c = this.ctx;
      if (!c) return;
      if (c.state === 'suspended') c.resume();
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, c.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), c.currentTime + dur);
      g.gain.setValueAtTime(gain == null ? 0.06 : gain, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + dur);
    },
    noise: function (dur, gain, freq) {
      if (!this.on()) return;
      this.init();
      var c = this.ctx;
      if (!c) return;
      var n = Math.floor(c.sampleRate * dur);
      var buf = c.createBuffer(1, n, c.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = c.createBufferSource(); src.buffer = buf;
      var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900;
      var g = c.createGain(); g.gain.value = gain == null ? 0.15 : gain;
      src.connect(f); f.connect(g); g.connect(c.destination); src.start();
    },
    arrow: function () { this.blip(880, 0.06, 'triangle', 0.03, 500); },
    boom: function () { this.noise(0.3, 0.16, 700); this.blip(90, 0.22, 'sine', 0.08, 40); },
    coin: function () { this.blip(1180, 0.07, 'square', 0.035); },
    hit: function () { this.blip(320, 0.05, 'square', 0.025, 200); },
    ult: function () { this.blip(220, 0.35, 'sawtooth', 0.07, 660); },
    build: function () { this.blip(520, 0.1, 'triangle', 0.05, 700); },
    lose: function () { this.blip(300, 0.5, 'sine', 0.08, 90); },
    win: function () { var s = this; [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { s.blip(f, 0.22, 'triangle', 0.06); }, i * 110); }); }
  };
  AZ.Sound = Sound;
  AZ.Store = Store;

  /* ================= الشاشات ================= */
  var Screens = {
    show: function (id) {
      $$('.screen').forEach(function (s) { s.classList.remove('active'); });
      var el = document.getElementById(id);
      if (el) el.classList.add('active');
    }
  };
  AZ.Screens = Screens;

  function overlay(id, on) {
    var el = document.getElementById(id);
    if (!el) return;
    if (on) el.classList.remove('hidden'); else el.classList.add('hidden');
  }
  AZ.overlay = overlay;

  var toastTimer = null;
  function toast(msg, ms) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, ms || 1900);
  }
  AZ.toast = toast;

  /* ================= الرئيسية ================= */
  var homeCv = null, homeCtx = null, homeRaf = 0;
  function startHome() {
    homeCv = $('#home-bg');
    homeCtx = homeCv.getContext('2d');
    var t0 = performance.now();
    function frame(now) {
      var t = (now - t0) / 1000;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = homeCv.clientWidth, h = homeCv.clientHeight;
      if (homeCv.width !== Math.round(w * dpr) || homeCv.height !== Math.round(h * dpr)) {
        homeCv.width = Math.round(w * dpr); homeCv.height = Math.round(h * dpr);
      }
      homeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      A.poster(homeCtx, w, h, t);
      homeRaf = requestAnimationFrame(frame);
    }
    cancelAnimationFrame(homeRaf);
    homeRaf = requestAnimationFrame(frame);
    updateHomeFoot();
  }
  function stopHome() { cancelAnimationFrame(homeRaf); }

  function updateHomeFoot() {
    var d = Store.data;
    var stars = 0;
    for (var k in d.stars) stars += d.stars[k];
    $('#home-progress').textContent = (d.unlocked - 1) + ' / 50 مرحلة · ' + stars + ' نجمة';
  }
  AZ.updateHomeFoot = updateHomeFoot;

  /* ================= المراحل ================= */
  function buildLevels() {
    var grid = $('#levels-grid');
    grid.innerHTML = '';
    var d = Store.data, stars = 0;
    AZ.LEVELS.forEach(function (lv) {
      var b = document.createElement('button');
      b.className = 'lv' + (lv.n > d.unlocked ? ' locked' : '') + (lv.n % 10 === 0 ? ' boss' : '') + (lv.n === d.unlocked ? ' current' : '');
      var st = d.stars[lv.n] || 0;
      stars += st;
      b.innerHTML = '<span>' + lv.n + '</span><span class="lv-stars">' +
        (st ? '★★★'.slice(0, st) : (lv.n > d.unlocked ? '🔒' : '')) + '</span>' +
        (lv.n % 10 === 0 ? '<span class="lv-flag">👑</span>' : '');
      b.onclick = function () {
        if (lv.n > d.unlocked) { toast('اقفل المرحلة اللي قبلها الأول'); return; }
        startLevel(lv.n);
      };
      grid.appendChild(b);
    });
    $('#levels-stars').textContent = stars;
  }

  /* ================= الأبطال والأبراج ================= */
  function buildHeroCards() {
    var wrap = $('#heroes-list');
    wrap.innerHTML = '';
    AZ.HERO_ORDER.forEach(function (id) {
      var h = AZ.HEROES[id];
      var card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = '<div class="port"><canvas width="172" height="172"></canvas></div>' +
        '<div class="cbody"><h3>' + h.name + '</h3><div class="role">' + h.role + ' · ' + h.cost + ' ذهب</div>' +
        '<p>' + h.desc + '</p><div class="tags">' +
        h.tags.map(function (t) { return '<span class="tag">' + t + '</span>'; }).join('') +
        '<span class="tag">' + h.ult.name + '</span></div></div>';
      wrap.appendChild(card);
      var cv = card.querySelector('canvas');
      var ctx = cv.getContext('2d');
      A.portrait(ctx, id, 172, 0);
    });
  }

  function buildTowerCards() {
    var wrap = $('#towers-list');
    wrap.innerHTML = '';
    AZ.TOWER_ORDER.forEach(function (type) {
      var t = AZ.TOWERS[type];
      var card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = '<div class="port"><canvas width="172" height="172"></canvas></div>' +
        '<div class="cbody"><h3>' + t.name + '</h3><div class="role">' +
        t.stats[0].cost + ' ذهب · ترقيتين</div><p>' + t.desc + '</p>' +
        '<div class="tags"><span class="tag">' + t.stats[2].name + '</span></div></div>';
      wrap.appendChild(card);
      var cv = card.querySelector('canvas');
      A.towerIcon(cv.getContext('2d'), type, 2, 172);
    });
  }
  AZ.buildHeroCards = buildHeroCards;
  AZ.buildTowerCards = buildTowerCards;
  AZ.buildLevels = buildLevels;
  AZ.startHome = startHome;
  AZ.stopHome = stopHome;
})();

(function () {
  var AZ = window.AZ, A = AZ.Art;
  var $ = function (s) { return document.querySelector(s); };
  var Store = AZ.Store, Sound = AZ.Sound;

  var G = {
    game: null, cv: null, ctx: null, raf: 0, last: 0, time: 0,
    scale: 1, ox: 0, oy: 0, dpr: 1,
    bg: null, bgLevel: 0, mode: null, selSpot: null, selTrap: null,
    powerKey: null, heroId: null, endless: false, paused: false, over: false,
    lastHud: ''
  };
  window.__AZ_GAME = G;

  function now() { return performance.now(); }

  /* ================= بدء مرحلة ================= */
  function startLevel(n, endless) {
    AZ.stopHome();
    var level = AZ.LEVELS[n - 1];
    G.endless = !!endless;
    if (endless) {
      level = {
        n: 1, name: 'موجات لا نهائية', mapIdx: Math.floor(Math.random() * AZ.MAPS.length),
        gold: 320, lives: 20, waves: [], desc: 'اقاوم قد ما تقدر. كل موجة أقوى من اللي قبلها.',
        hpMul: 1, goldMul: 1, speedMul: 1
      };
      level.waves = AZ.genWaves(12);
      level.waves.forEach(function (w) { w.boss = null; });
    }
    G.game = new AZGame({ level: level, skills: Store.data.skills, onEvent: function (t, d) { AZ.onEvent(t, d); } });
    G.bg = null; G.bgLevel = -1;
    G.mode = null; G.selSpot = null; G.selTrap = null; G.powerKey = null; G.heroId = null;
    G.over = false; G.paused = false; G.time = 0;
    AZ.buildHeroBar();
    AZ.buildPowerBar();
    $('#hud-lives').textContent = G.game.lives;
    $('#hud-gold').textContent = G.game.gold;
    $('#hud-wave').textContent = '0 من ' + level.waves.length;
    AZ.overlay('ov-pause', false);
    AZ.overlay('ov-result', false);
    AZ.Screens.show('scr-game');
    initCanvas();
    showIntro(level, endless);
  }

  function showIntro(level, endless) {
    $('#intro-num').textContent = endless ? '∞' : level.n;
    $('#intro-name').textContent = level.name;
    $('#intro-desc').textContent = level.desc || '';
    $('#intro-gold').textContent = level.gold;
    $('#intro-lives').textContent = level.lives;
    $('#intro-waves').textContent = endless ? '∞' : level.waves.length;
    AZ.overlay('ov-intro', true);
    G.paused = true;
  }

  /* ================= الكانفس ================= */
  function initCanvas() {
    G.cv = $('#cv');
    G.ctx = G.cv.getContext('2d');
    resizeCanvas();
    window.removeEventListener('resize', resizeCanvas);
    window.addEventListener('resize', resizeCanvas);
    if (!G._onPointer) G._onPointer = function (e) { AZ.onPointer(e); };
    G.cv.removeEventListener('pointerdown', G._onPointer);
    G.cv.addEventListener('pointerdown', G._onPointer);
    cancelAnimationFrame(G.raf);
    G.last = now();
    G.raf = requestAnimationFrame(loop);
  }

  function resizeCanvas() {
    var wrap = $('#canvas-wrap');
    if (!wrap || !G.cv) return;
    var w = wrap.clientWidth, h = wrap.clientHeight;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    G.vw = w; G.vh = h; G.dpr = dpr;
    G.cv.width = Math.max(1, Math.round(w * dpr));
    G.cv.height = Math.max(1, Math.round(h * dpr));
    G.scale = Math.min(w / AZ.FIELD.w, h / AZ.FIELD.h);
    G.ox = (w - AZ.FIELD.w * G.scale) / 2;
    G.oy = (h - AZ.FIELD.h * G.scale) / 2;
  }

  function loop() {
    G.raf = requestAnimationFrame(loop);
    var t = now();
    var dt = Math.min(0.05, (t - G.last) / 1000);
    G.last = t;
    if (!G.game) return;
    if (!G.paused && !G.over) {
      G.time += dt;
      G.game.tick(dt);
    }
    draw();
    if (AZ.updateHud) AZ.updateHud();
  }

  function draw() {
    var ctx = G.ctx, g = G.game;
    if (!ctx || !g) return;
    var s = G.scale * G.dpr;
    var shakeX = 0, shakeY = 0;
    if (Store.data.shake && g.shake > 0) {
      shakeX = (Math.random() - 0.5) * 10 * g.shake;
      shakeY = (Math.random() - 0.5) * 10 * g.shake;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1a2413';
    ctx.fillRect(0, 0, G.cv.width, G.cv.height);
    ctx.setTransform(s, 0, 0, s, G.ox * G.dpr + shakeX, G.oy * G.dpr + shakeY);

    if (!G.bg || G.bgLevel !== g.level.mapIdx || G.bgTheme !== g.map.theme) {
      G.bg = A.buildBackground(g.map);
      G.bgLevel = g.level.mapIdx; G.bgTheme = g.map.theme;
    }
    ctx.drawImage(G.bg, 0, 0, AZ.FIELD.w, AZ.FIELD.h);

    // نخيل متحرك
    (G.bg._animated || []).forEach(function (d) { A.decor(ctx, d, A.theme(g.map.theme), null, true, G.time); });

    A.drawGate(ctx, g.map, G.time, g.map.theme);
    A.drawEntry(ctx, g.map, G.time);

    var i;
    // مصايد
    for (i = 0; i < g.map.traps.length; i++) A.trap(ctx, g.map.traps[i], G.time, g.trapState[i].armed);
    // أماكن الأبراج
    for (i = 0; i < g.map.spots.length; i++) {
      var sp = g.map.spots[i];
      var occupied = !!g.towerAt(sp.id);
      A.spot(ctx, sp, G.time, occupied ? 'busy' : 'free');
    }
    // مدى البرج المختار
    if (G.selSpot) {
      var tw = g.towerAt(G.selSpot.id);
      if (tw) {
        var rng = (tw.type === 'barracks' ? tw.stats.range : tw.stats.range * g.rangeMul());
        ctx.save();
        ctx.globalAlpha = 0.22; ctx.fillStyle = '#ffe08a';
        ctx.beginPath(); ctx.arc(tw.x, tw.y, rng, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(tw.x, tw.y, rng, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
    // الأبراج
    for (i = 0; i < g.towers.length; i++) {
      g.towers[i]._now = g.time;
      A.tower(ctx, g.towers[i], G.time);
    }
    // الجنود
    for (i = 0; i < g.soldiers.length; i++) A.soldier(ctx, g.soldiers[i], G.time, g.time);
    // الحلفاء
    for (i = 0; i < g.allies.length; i++) A.ally(ctx, g.allies[i], G.time);
    // الأعداء (مرتبين بالعمق)
    var list = g.enemies.slice().sort(function (a, b) { return a.y - b.y; });
    for (i = 0; i < list.length; i++) A.enemy(ctx, list[i], G.time, g.time);
    // الأبطال
    for (i = 0; i < g.heroes.length; i++) A.hero(ctx, g.heroes[i], G.time);
    // المقذوفات
    for (i = 0; i < g.projectiles.length; i++) {
      if (g.projectiles[i].p != null && g.projectiles[i].p < 0) continue;
      A.projectile(ctx, g.projectiles[i], G.time);
    }
    // مؤثرات
    for (i = 0; i < g.effects.length; i++) A.effect(ctx, g.effects[i], G.time);
    // أرقام
    for (i = 0; i < g.texts.length; i++) A.text(ctx, g.texts[i]);

    // تلميح وضع الاختيار
    if (G.mode === 'heroPlace' || G.mode === 'heroMove') {
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(G.time * 5) * 0.2;
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4;
      ctx.setLineDash([12, 10]);
      ctx.strokeRect(6, 6, AZ.FIELD.w - 12, AZ.FIELD.h - 12);
      ctx.restore();
    }
    if (G.mode === 'power') {
      ctx.save();
      ctx.globalAlpha = 0.18; ctx.fillStyle = '#bfe9ff';
      ctx.beginPath(); ctx.arc(AZ.FIELD.w / 2, AZ.FIELD.h / 2, 260, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  AZ.startLevel = startLevel;
  AZ.gameState = G;
})();

(function () {
  var AZ = window.AZ, A = AZ.Art;
  var $ = function (s) { return document.querySelector(s); };
  var Store = AZ.Store, Sound = AZ.Sound;
  var G = window.__AZ_GAME;

  var ICONS = {
    bolt: '<svg viewBox="0 0 24 24" fill="none"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="#bfe9ff" stroke="#6bb6e0" stroke-width="1.2"/></svg>',
    freeze: '<svg viewBox="0 0 24 24" fill="none"><g stroke="#bfe9ff" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10"/><path d="M12 5.5 9.6 3.6M12 5.5l2.4-1.9M12 18.5l-2.4 1.9M12 18.5l2.4 1.9"/></g></svg>',
    falcon: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 9c4-3 7-3 9 0 2-3 5-3 9 0-3 1-5 2-6 4-1 3-4 5-7 5 2-2 2-4 1-6-2 1-4 1-6-3Z" fill="#e0c08a" stroke="#a8794a" stroke-width="1"/></svg>',
    sword: '<svg viewBox="0 0 24 24"><path d="M4 20l7-7M14 3l7 7-9 9-4-4 6-12Z" fill="#cfdde3" stroke="#8a9aa3" stroke-width="1"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z" fill="#bfe9ff" stroke="#6bb6e0"/><circle cx="12" cy="12" r="3" fill="#2a190f"/></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#f5b93c" stroke="#a86c10" stroke-width="2"/><path d="M12 7v10M9 9h6M9 15h6" stroke="#8a5a10" stroke-width="1.6"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11Z" fill="#e05a3a" stroke="#9d2c1c" stroke-width="1.4"/></svg>',
    tag: '<svg viewBox="0 0 24 24"><path d="M3 12 12 3h8v8l-9 9-8-8Z" fill="#ffd97a" stroke="#a86c10" stroke-width="1.4"/><circle cx="16" cy="8" r="1.8" fill="#8a5a10"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5l8-3Z" fill="#9fb8c9" stroke="#5d7480" stroke-width="1.4"/></svg>',
    helm: '<svg viewBox="0 0 24 24"><path d="M4 14a8 8 0 0 1 16 0v5H4v-5Z" fill="#8b909b" stroke="#5c6169" stroke-width="1.4"/><path d="M12 6v13" stroke="#5c6169" stroke-width="1.4"/></svg>'
  };
  AZ.ICONS = ICONS;

  function buildHeroBar() {
    var bar = $('#hero-bar');
    bar.innerHTML = '';
    AZ.HERO_ORDER.forEach(function (id) {
      var h = AZ.HEROES[id];
      var b = document.createElement('button');
      b.className = 'hbtn';
      b.dataset.hero = id;
      b.innerHTML = '<canvas width="104" height="104"></canvas><div class="ult"></div><span class="hcost">' + h.cost + '</span>';
      bar.appendChild(b);
      A.portrait(b.querySelector('canvas').getContext('2d'), id, 104, 0);
      b.addEventListener('click', function () { onHeroTap(id); });
    });
  }

  function buildPowerBar() {
    var bar = $('#power-bar');
    bar.innerHTML = '';
    AZ.POWER_ORDER.forEach(function (key) {
      var p = AZ.POWERS[key];
      var b = document.createElement('button');
      b.className = 'pbtn';
      b.dataset.power = key;
      b.title = p.name;
      b.innerHTML = ICONS[key] + '<span class="cdnum"></span>';
      bar.appendChild(b);
      b.addEventListener('click', function () { onPowerTap(key); });
    });
  }

  function updateHud() {
    var g = G.game;
    if (!g) return;
    $('#hud-lives').textContent = g.lives;
    $('#hud-gold').textContent = Math.floor(g.gold);
    $('#hud-wave').textContent = g.waveIndex + ' من ' + (G.endless ? '∞' : g.level.waves.length);

    var nextBtn = $('#btn-next-wave');
    if (g.phase === 'wave') {
      nextBtn.classList.remove('pulse');
      nextBtn.innerHTML = 'الموجة شغالة…';
      nextBtn.disabled = true;
    } else if (g.waveIndex >= g.level.waves.length && !G.endless) {
      nextBtn.innerHTML = 'آخر موجة';
      nextBtn.disabled = true;
    } else {
      nextBtn.disabled = false;
      nextBtn.classList.add('pulse');
      var bonus = g.waveIndex > 0 ? (14 + g.waveIndex * 4) : 0;
      nextBtn.innerHTML = 'الموجة الجاية' + (bonus ? ' <b>+' + bonus + '</b>' : '') +
        (g.phase === 'idle' && g.waveTimer > 0 ? ' <b>' + Math.ceil(g.waveTimer) + '</b>' : '');
    }

    AZ.HERO_ORDER.forEach(function (id) {
      var b = document.querySelector('.hbtn[data-hero="' + id + '"]');
      if (!b) return;
      var st = g.heroState[id];
      var hero = g.heroes.filter(function (h) { return h.id === id; })[0];
      var cost = b.querySelector('.hcost');
      var ult = b.querySelector('.ult');
      b.classList.toggle('dead', !!(hero && hero.dead));
      if (st.deployed) {
        cost.textContent = hero && hero.dead ? '⏳' : (hero && hero.charge >= 1 ? '★' : '↺');
        b.classList.toggle('on', !!(hero && hero.charge >= 1));
        ult.style.setProperty('--p', ((hero ? hero.charge : 0) * 100) + '%');
      } else {
        cost.textContent = st.cost;
        b.classList.toggle('on', G.mode === 'heroPlace' && G.heroId === id);
        ult.style.setProperty('--p', '0%');
      }
    });

    AZ.POWER_ORDER.forEach(function (key) {
      var b = document.querySelector('.pbtn[data-power="' + key + '"]');
      if (!b) return;
      var cd = g.powerCd[key] || 0;
      b.classList.toggle('cool', cd > 0);
      b.classList.toggle('on', G.mode === 'power' && G.powerKey === key);
      b.querySelector('.cdnum').textContent = cd > 0 ? Math.ceil(cd) : '';
    });
  }

  /* ================= لوحة البناء ================= */
  function openBuild(spot) {
    var g = G.game;
    G.selSpot = spot;
    G.selTrap = null;
    var tower = g.towerAt(spot.id);
    var panel = $('#build-panel');
    var list = $('#bp-list');
    $('#bp-title').textContent = tower ? (AZ.TOWERS[tower.type].name + ' · مستوى ' + (tower.level + 1)) : 'ابني إيه؟';
    list.innerHTML = '';
    if (!tower) {
      AZ.TOWER_ORDER.forEach(function (type) {
        var t = AZ.TOWERS[type], st = t.stats[0];
        var cost = g.buildCost(type, 0);
        var item = document.createElement('button');
        item.className = 'bp-item' + (g.gold < cost ? ' poor' : '');
        item.innerHTML = '<div class="bico"><canvas width="80" height="80"></canvas></div>' +
          '<div><div class="bname">' + t.short + '</div><div class="bdesc">' + st.dmg + ' ضرر · مدى ' + st.range + '</div></div>' +
          '<span class="bcost">' + cost + '</span>';
        list.appendChild(item);
        A.towerIcon(item.querySelector('canvas').getContext('2d'), type, 0, 80);
        item.addEventListener('click', function () {
          var built = g.buildTower(spot.id, type);
          if (built) { Sound.build(); AZ.overlay('build-panel', false); panel.classList.add('hidden'); G.selSpot = null; }
          else AZ.toast('الذهب مش كفاية');
        });
      });
    } else {
      if (tower.level < 2) {
        var cost = g.buildCost(tower.type, tower.level + 1);
        var nx = AZ.TOWERS[tower.type].stats[tower.level + 1];
        var up = document.createElement('button');
        up.className = 'bp-item wide' + (g.gold < cost ? ' poor' : '');
        up.innerHTML = '<div class="bico"><canvas width="80" height="80"></canvas></div>' +
          '<div><div class="bname">ترقية لـ ' + nx.name + '</div>' +
          '<div class="bdesc">' + (nx.dmg ? (nx.dmg + ' ضرر') : (nx.shp + ' صحة جندي')) + ' · مدى ' + nx.range + '</div></div>' +
          '<span class="bcost">' + cost + '</span>';
        list.appendChild(up);
        A.towerIcon(up.querySelector('canvas').getContext('2d'), tower.type, tower.level + 1, 80);
        up.addEventListener('click', function () {
          if (g.upgradeTower(tower)) { Sound.build(); openBuild(spot); }
          else AZ.toast('الذهب مش كفاية');
        });
      } else {
        var max = document.createElement('div');
        max.className = 'bp-item wide';
        max.innerHTML = '<div class="bname">وصل لأعلى مستوى</div>';
        list.appendChild(max);
      }
      var sell = document.createElement('button');
      sell.className = 'bp-item wide';
      var back = Math.round(tower.invested * 0.65);
      sell.innerHTML = '<div class="bname">بيع البرج</div><span class="bcost">+' + back + '</span>';
      sell.addEventListener('click', function () {
        g.sellTower(tower); Sound.coin(); panel.classList.add('hidden'); G.selSpot = null;
      });
      list.appendChild(sell);
    }
    panel.classList.remove('hidden');
  }

  function closePanels() {
    $('#build-panel').classList.add('hidden');
    $('#hero-panel').classList.add('hidden');
    G.selSpot = null; G.selTrap = null;
  }
  AZ.closePanels = closePanels;
  AZ.openBuild = openBuild;
  AZ.buildHeroBar = buildHeroBar;
  AZ.buildPowerBar = buildPowerBar;
  AZ.updateHud = updateHud;
})();

(function () {
  var AZ = window.AZ, A = AZ.Art;
  var $ = function (s) { return document.querySelector(s); };
  var Store = AZ.Store, Sound = AZ.Sound;
  var G = window.__AZ_GAME;

  function worldFromEvent(ev) {
    var rect = G.cv.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left - G.ox) / G.scale,
      y: (ev.clientY - rect.top - G.oy) / G.scale
    };
  }

  function nearestSpot(x, y) {
    var best = null, bd = 62;
    G.game.map.spots.forEach(function (s) {
      var d = Math.hypot(s.x - x, s.y - y);
      if (d < bd) { bd = d; best = s; }
    });
    return best;
  }
  function nearestTrap(x, y) {
    var best = null, bd = 50;
    G.game.map.traps.forEach(function (t) {
      var d = Math.hypot(t.x - x, t.y - y);
      if (d < bd) { bd = d; best = t; }
    });
    return best;
  }

  function onPointer(ev) {
    ev.preventDefault();
    var g = G.game;
    if (!g || G.over) return;
    var p = worldFromEvent(ev);
    if (p.x < 0 || p.y < 0 || p.x > AZ.FIELD.w || p.y > AZ.FIELD.h) return;

    if (G.mode === 'power') {
      var ok = g.usePower(G.powerKey, p.x, p.y);
      if (ok) { Sound.ult(); AZ.toast(AZ.POWERS[G.powerKey].name + '!'); }
      else AZ.toast('القدرة لسه بتستعد');
      G.mode = null; G.powerKey = null;
      return;
    }
    if (G.mode === 'heroPlace' || G.mode === 'heroMove') {
      var placed = g.placeHero(G.heroId, Math.max(40, Math.min(AZ.FIELD.w - 40, p.x)), Math.max(60, Math.min(AZ.FIELD.h - 30, p.y)));
      if (placed) { Sound.build(); AZ.toast(G.mode === 'heroPlace' ? 'البطل نزل' : 'البطل اتحرك'); }
      else AZ.toast('الذهب مش كفاية');
      G.mode = null; G.heroId = null;
      return;
    }

    var spot = nearestSpot(p.x, p.y);
    if (spot) { AZ.openBuild(spot); return; }
    var trap = nearestTrap(p.x, p.y);
    if (trap) {
      var st = g.trapState[trap.id];
      if (!st.armed) {
        if (g.buyTrap(trap.id)) { Sound.coin(); AZ.toast('الفخ اتجهز'); }
        else AZ.toast('محتاج ' + g.trapCost + ' ذهب');
      } else {
        AZ.toast(trap.kind === 'pit' ? 'حفرة: بتوقف الأعداء' : 'زيت مغلي: بيحرق اللي حواليه');
      }
      return;
    }
    AZ.closePanels();
  }

  function openHeroPanel(id) {
    var g = G.game;
    var h = g.heroes.filter(function (x) { return x.id === id; })[0];
    var def = AZ.HEROES[id];
    var panel = $('#hero-panel');
    $('#hp-title').textContent = def.name + ' · ' + def.role;
    var body = $('#hp-body');
    body.innerHTML = '';
    if (!h) { panel.classList.add('hidden'); return; }
    var info = document.createElement('div');
    info.innerHTML = '<b>صحة:</b> ' + Math.round(h.hp) + ' / ' + Math.round(h.maxHp) +
      '<br><b>ضرر:</b> ' + def.dmg + ' · <b>مدى:</b> ' + def.range +
      '<br><b>قدرته:</b> ' + def.ult.name + ' — ' + def.ult.desc +
      '<br><b>الشحنة:</b> ' + Math.round(h.charge * 100) + '%';
    body.appendChild(info);
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;margin-top:10px;';
    var b1 = document.createElement('button');
    b1.className = 'btn btn-soft';
    b1.style.flex = '1';
    b1.textContent = 'حرّكه';
    b1.onclick = function () {
      G.mode = 'heroMove'; G.heroId = id;
      panel.classList.add('hidden');
      AZ.toast('دوس على المكان الجديد');
    };
    var b2 = document.createElement('button');
    b2.className = 'btn btn-main';
    b2.style.flex = '1';
    b2.textContent = h.charge >= 1 ? 'استخدم ' + def.ult.name : 'الشحنة ' + Math.round(h.charge * 100) + '%';
    b2.disabled = h.charge < 1 || h.dead;
    b2.onclick = function () {
      if (g.activateUlt(id)) { Sound.ult(); AZ.toast(def.ult.name + '!'); panel.classList.add('hidden'); }
    };
    row.appendChild(b1); row.appendChild(b2);
    body.appendChild(row);
    panel.classList.remove('hidden');
  }

  function onHeroTap(id) {
    var g = G.game;
    if (!g) return;
    var st = g.heroState[id];
    if (!st.deployed) {
      if (g.gold < st.cost) { AZ.toast('محتاج ' + st.cost + ' ذهب'); return; }
      G.mode = 'heroPlace'; G.heroId = id; G.powerKey = null;
      AZ.toast('دوس على الأرض عشان تنزّل ' + AZ.HEROES[id].name);
      return;
    }
    openHeroPanel(id);
  }

  function onPowerTap(key) {
    var g = G.game;
    if (!g) return;
    if (!g.powerReady(key)) { AZ.toast('باقي ' + Math.ceil(g.powerCd[key]) + ' ثانية'); return; }
    if (key === 'bolt') {
      G.mode = 'power'; G.powerKey = key; G.heroId = null;
      AZ.toast('دوس على مكان الصاعقة');
      return;
    }
    if (g.usePower(key, AZ.FIELD.w / 2, AZ.FIELD.h / 2)) {
      Sound.ult();
      AZ.toast(AZ.POWERS[key].name + '!');
    }
  }
  AZ.onHeroTap = onHeroTap;
  AZ.onPowerTap = onPowerTap;
  AZ.onPointer = onPointer;

  /* ================= الأحداث ================= */
  function onEvent(type, data) {
    var g = G.game;
    if (!g) return;
    if (type === 'leak') { Sound.blip(180, 0.3, 'sawtooth', 0.07, 70); }
    else if (type === 'bossdead') { Sound.coin(); AZ.toast('الزعيم وقع!'); }
    else if (type === 'steal') { AZ.toast('الحرامي خد ' + data.amount + ' ذهب'); }
    else if (type === 'wave') {
      if (data.boss) AZ.toast('موجة ' + data.index + ' — زعيم جاي!', 2200);
    } else if (type === 'waveclear') {
      if (G.endless) {
        // مد الموجات في الوضع اللا نهائي
        var n = g.level.waves.length + 1;
        var extra = AZ.genWaves(12 + n);
        extra.forEach(function (w) { w.boss = n % 4 === 0 ? AZ.BOSS_ORDER[(n / 4) % AZ.BOSS_ORDER.length | 0] : null; });
        g.level.hpMul *= 1.045;
        g.level.waves = g.level.waves.concat(extra);
      }
    } else if (type === 'win') {
      Sound.win();
      saveWin(data);
      setTimeout(function () { showResult(true, data); }, 500);
    } else if (type === 'lose') {
      Sound.blip(300, 0.6, 'sine', 0.08, 90);
      setTimeout(function () { showResult(false, data); }, 400);
    }
  }
  AZ.onEvent = onEvent;

  function saveWin(data) {
    var d = Store.data;
    var n = G.game.level.n;
    if (!G.endless) {
      d.stars[n] = Math.max(d.stars[n] || 0, data.stars);
      d.unlocked = Math.max(d.unlocked, Math.min(50, n + 1));
    }
    Store.save();
    AZ.updateHomeFoot();
    AZ.buildLevels();
  }

  function showResult(win, data) {
    G.over = true;
    G.paused = true;
    var g = G.game;
    var card = $('#ov-result');
    AZ.overlay('ov-result', true);
    $('#res-title').textContent = win ? (G.endless ? 'قاومت لحد هنا' : 'المرحلة خلصت') : 'العزبة وقعت';
    var stars = win ? data.stars : 0;
    $('#res-stars').innerHTML = '<i class="' + (stars > 0 ? 'on' : '') + '">★</i><i class="' + (stars > 1 ? 'on' : '') + '">★</i><i class="' + (stars > 2 ? 'on' : '') + '">★</i>';
    if (G.endless) {
      var score = g.waveIndex * 100 + g.kills * 5;
      var best = Math.max(Store.data.best || 0, score);
      Store.data.best = best; Store.save();
      $('#res-line').textContent = 'نتيجتك: ' + score + ' · أعلى نتيجة: ' + best;
    } else {
      $('#res-line').textContent = win ? 'أرواح باقية: ' + g.lives + ' من ' + g.startLives : 'جرب توزّع الأبراج تاني.';
    }
    $('#res-stats').innerHTML =
      '<div><b>' + g.kills + '</b><span>عدو</span></div>' +
      '<div><b>' + g.waveIndex + '</b><span>موجة</span></div>' +
      '<div><b>' + Math.round(g.gold) + '</b><span>ذهب باقي</span></div>';

    // ترقية دائمة
    var upWrap = $('#res-upgrades');
    upWrap.innerHTML = '';
    if (win && !G.endless) {
      var picks = AZ.UPGRADES.filter(function (u) { return (Store.data.skills[u.key] || 0) < u.max; });
      picks.sort(function () { return Math.random() - 0.5; });
      picks = picks.slice(0, 3);
      if (picks.length) {
        var head = document.createElement('div');
        head.style.cssText = 'font-size:12px;color:#b99a6c;font-weight:900;margin-top:4px;';
        head.textContent = 'اختار ترقية دائمة';
        upWrap.appendChild(head);
      }
      picks.forEach(function (u) {
        var b = document.createElement('button');
        b.className = 'upg';
        b.innerHTML = '<span class="ui">' + (AZ.ICONS[u.icon] || '★') + '</span>' +
          '<span><b>' + u.name + '</b><small>' + u.desc + '</small></span>';
        b.onclick = function () {
          Store.data.skills[u.key] = (Store.data.skills[u.key] || 0) + 1;
          Store.save();
          Array.prototype.forEach.call(upWrap.querySelectorAll('.upg'), function (x) { x.classList.remove('picked'); });
          b.classList.add('picked');
          Sound.coin();
        };
        upWrap.appendChild(b);
      });
    }
    $('#btn-res-next').style.display = (win && !G.endless && g.level.n < 50) ? '' : 'none';
    $('#btn-res-again').textContent = G.endless ? 'العب تاني' : 'من الأول';
  }

  /* ================= الأزرار ================= */
  function wire() {
    document.body.addEventListener('click', function (ev) {
      var el = ev.target.closest('[data-act]');
      if (!el) return;
      var act = el.dataset.act;
      Sound.init();
      if (act === 'play') { AZ.startLevel(Math.min(50, Store.data.unlocked || 1)); }
      else if (act === 'levels') { AZ.buildLevels(); AZ.Screens.show('scr-levels'); }
      else if (act === 'heroes') { AZ.buildHeroCards(); AZ.Screens.show('scr-heroes'); }
      else if (act === 'towers') { AZ.buildTowerCards(); AZ.Screens.show('scr-towers'); }
      else if (act === 'endless') { AZ.startLevel(1, true); }
      else if (act === 'settings') { AZ.overlay('ov-settings', true); }
      else if (act === 'back') { AZ.Screens.show('scr-home'); AZ.startHome(); }
    });

    $('#btn-start-level').onclick = function () {
      AZ.overlay('ov-intro', false);
      G.paused = false;
      G.last = performance.now();
    };
    $('#bp-close').onclick = function () { $('#build-panel').classList.add('hidden'); G.selSpot = null; };
    $('#hp-close').onclick = function () { $('#hero-panel').classList.add('hidden'); };
    $('#btn-pause').onclick = function () { G.paused = true; AZ.overlay('ov-pause', true); };
    $('#btn-resume').onclick = function () { G.paused = false; AZ.overlay('ov-pause', false); G.last = performance.now(); };
    $('#btn-restart').onclick = function () { AZ.overlay('ov-pause', false); AZ.startLevel(G.game.level.n, G.endless); };
    $('#btn-quit').onclick = function () { AZ.overlay('ov-pause', false); AZ.closePanels(); AZ.Screens.show('scr-levels'); AZ.buildLevels(); AZ.stopHome(); };
    $('#btn-speed').onclick = function () {
      if (!G.game) return;
      G.game.speed = G.game.speed === 1 ? 2 : 1;
      this.textContent = '×' + G.game.speed;
    };
    $('#btn-next-wave').onclick = function () {
      if (!G.game) return;
      if (G.game.phase === 'idle') { G.game.startNextWave(); Sound.blip(660, 0.1, 'triangle', 0.05, 880); }
    };
    $('#btn-res-next').onclick = function () {
      AZ.overlay('ov-result', false);
      AZ.startLevel(Math.min(50, G.game.level.n + 1));
    };
    $('#btn-res-again').onclick = function () {
      AZ.overlay('ov-result', false);
      AZ.startLevel(G.game.level.n, G.endless);
    };
    $('#btn-res-map').onclick = function () {
      AZ.overlay('ov-result', false);
      AZ.Screens.show('scr-levels'); AZ.buildLevels(); AZ.stopHome();
    };
    $('#btn-set-close').onclick = function () { AZ.overlay('ov-settings', false); };
    $('#set-sound').checked = Store.data.sound !== false;
    $('#set-sound').onchange = function () { Store.data.sound = this.checked; Store.save(); };
    $('#set-shake').checked = Store.data.shake !== false;
    $('#set-shake').onchange = function () { Store.data.shake = this.checked; Store.save(); };
    $('#btn-reset-save').onclick = function () {
      if (!confirm('هتمسح كل التقدم. متأكد؟')) return;
      Store.data = { unlocked: 1, stars: {}, skills: {}, best: 0, sound: true, shake: true };
      Store.save(); AZ.updateHomeFoot(); AZ.buildLevels(); AZ.overlay('ov-settings', false);
      AZ.toast('التقدم اتمسح');
    };
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && G.game && !G.over) { G.paused = true; AZ.overlay('ov-pause', true); }
    });
  }
  AZ.wireUI = wire;
})();

(function () {
  var AZ = window.AZ;
  function boot() {
    AZ.wireUI();
    AZ.startHome();
    AZ.buildLevels();
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* أوفلاين مش متاح */ });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
