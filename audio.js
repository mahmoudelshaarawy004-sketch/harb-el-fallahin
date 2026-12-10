'use strict';
/* ============================================================
   حرب الفلاحين — الصوت: كل الأصوات والمزيكا بتتولد بالكود
   ============================================================ */
var SFX = {};
(function () {
  var ctx = null, master = null, musicGain = null, sfxGain = null;
  var enabled = true, musicOn = true, started = false;
  var musicTimer = null, step = 0, nextTime = 0;

  function init() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.20; musicGain.connect(master);
    return ctx;
  }
  SFX.init = init;
  SFX.unlock = function () {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    started = true;
    if (musicOn) SFX.music(true);
  };
  SFX.setEnabled = function (v) { enabled = !!v; if (master) master.gain.value = v ? 0.9 : 0; };
  SFX.setMusic = function (v) { musicOn = !!v; if (v) SFX.music(true); else SFX.music(false); };

  /* نغمة بسيطة */
  function tone(freq, dur, type, vol, slideTo, when) {
    if (!enabled || !ctx) return;
    var t0 = when || ctx.currentTime;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.25, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, filterFreq, when) {
    if (!enabled || !ctx) return;
    var t0 = when || ctx.currentTime;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 1800;
    var g = ctx.createGain(); g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(sfxGain);
    src.start(t0);
  }

  /* ---------- المؤثرات ---------- */
  var S = SFX;
  S.click = function () { init(); tone(520, 0.05, 'square', 0.18); };
  S.place = function () { init(); tone(300, 0.06, 'square', 0.2, 460); tone(600, 0.07, 'triangle', 0.14, 700); };
  S.error = function () { init(); tone(180, 0.1, 'sawtooth', 0.16, 120); };
  S.upgrade = function () { init(); tone(440, 0.07, 'square', 0.2, 660); setTimeout(function () { tone(660, 0.09, 'square', 0.18, 880); }, 70); };
  S.sell = function () { init(); tone(500, 0.08, 'triangle', 0.16, 240); };
  S.arrow = function () { init(); tone(900, 0.045, 'square', 0.07, 1500); };
  S.bomb = function () { init(); noise(0.16, 0.22, 900); tone(120, 0.14, 'square', 0.12, 60); };
  S.magic = function () { init(); tone(700, 0.1, 'triangle', 0.12, 1200); };
  S.hit = function () { init(); noise(0.05, 0.09, 2400); };
  S.hurt = function () { init(); tone(220, 0.14, 'sawtooth', 0.2, 90); };
  S.coin = function () { init(); tone(1040, 0.05, 'square', 0.1); setTimeout(function () { tone(1560, 0.06, 'square', 0.09); }, 45); };
  S.wave = function () { init(); tone(300, 0.1, 'square', 0.18, 400); setTimeout(function () { tone(400, 0.14, 'square', 0.16, 520); }, 110); };
  S.boss = function () {
    init();
    tone(110, 0.4, 'sawtooth', 0.22, 80);
    setTimeout(function () { tone(146, 0.4, 'sawtooth', 0.2, 110); }, 180);
    noise(0.5, 0.16, 500);
  };
  S.bolt = function () { init(); noise(0.3, 0.26, 3200); tone(1400, 0.2, 'square', 0.14, 200); };
  S.freeze = function () { init(); tone(1200, 0.35, 'triangle', 0.16, 300); noise(0.2, 0.08, 5000); };
  S.falcon = function () { init(); tone(700, 0.2, 'triangle', 0.14, 1400); };
  S.win = function () {
    init();
    var notes = [523, 659, 784, 1047];
    notes.forEach(function (n, i) { setTimeout(function () { tone(n, 0.22, 'square', 0.2); }, i * 130); });
  };
  S.lose = function () {
    init();
    var notes = [392, 330, 262, 196];
    notes.forEach(function (n, i) { setTimeout(function () { tone(n, 0.3, 'triangle', 0.22); }, i * 170); });
  };

  /* ---------- المزيكا ---------- */
  var SCALE = [0, 3, 5, 7, 10];      /* سلّم خماسي صغير */
  var ROOT = 110;                    /* A2 */
  function noteFreq(base, semi) { return base * Math.pow(2, semi / 12); }

  function scheduleStep(t) {
    /* بيس */
    var bassPat = [0, 0, 7, 0, 5, 0, 3, 0];
    var b = bassPat[step % 8];
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = noteFreq(ROOT, b);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.26);

    /* لحن */
    if (step % 2 === 0 || (step % 8 === 5)) {
      var idx = (step * 3) % SCALE.length;
      var oct = (step % 16 < 8) ? 12 : 0;
      var o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o2.type = 'square';
      o2.frequency.value = noteFreq(ROOT, SCALE[idx] + 12 + oct);
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o2.connect(g2); g2.connect(musicGain); o2.start(t); o2.stop(t + 0.18);
    }
    /* كراش خفيف */
    if (step % 4 === 0) {
      var len = Math.floor(ctx.sampleRate * 0.05);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource(); src.buffer = buf;
      var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4000;
      var g3 = ctx.createGain(); g3.gain.value = 0.12;
      src.connect(f); f.connect(g3); g3.connect(musicGain); src.start(t);
    }
  }

  S.music = function (on) {
    if (!ctx) return;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (!on || !musicOn || !enabled) return;
    step = 0; nextTime = ctx.currentTime + 0.1;
    musicTimer = setInterval(function () {
      if (!ctx || ctx.state !== 'running') return;
      while (nextTime < ctx.currentTime + 0.35) {
        scheduleStep(nextTime);
        nextTime += 0.19;
        step++;
      }
    }, 90);
  };
})();
