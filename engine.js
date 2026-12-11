'use strict';
/* ============================================================
   حرب الفلاحين — محرّك اللعب
   ============================================================ */
AZ.SAVE = AZ.SAVE || {ups:{}, sound:true, music:true, haptic:true, stars:{}, unlocked:1, best:0};

function Game(opts) {
  opts = opts || {};
  this.mode = opts.mode || 'campaign';
  this.level = opts.level || AZ.LEVELS[0];
  this.map = AZ.getMap(this.level.mapIdx);
  this.headless = !!opts.headless;
  this.U = this.mods();

  this.gold = this.level.gold + this.U.gold;
  this.lives = this.level.lives + this.U.lives;
  this.maxLives = this.lives;
  this.enemies = [];
  this.towers = [];
  this.soldiers = [];
  this.heroes = [];
  this.projs = [];
  this.parts = [];
  this.texts = [];
  this.fx = [];
  this.traps = [];
  this.waves = this.mode === 'endless' ? [] : this.level.waves;
  this.waveIdx = 0;
  this.waveTimer = 14;         /* وقت التحضير قبل الموجة الأولى */
  this.spawnQueue = [];
  this.phase = 'prep';         /* prep | run | won | lost */
  this.time = 0;
  this.kills = 0;
  this.earned = 0;
  this.score = 0;
  this.trapLeft = {};
  AZ.TRAP_ORDER.forEach(function (k) { this.trapLeft[k] = AZ.TRAPS[k].max; }, this);
  this.power = {bolt:0, freeze:0, falcon:0};
  this.falcon = null;
  this.endlessMul = 1;
  this.path = AZ.pathFromCells(this.map.path.cells);
  this.pathVer = 0;
  this.buildMsg = '';
  this.flags = {boss:false};
}

Game.prototype.mods = function () {
  var u = AZ.SAVE.ups || {};
  return {
    dmg: 1 + 0.12 * (u.dmg || 0),
    range: 1 + 0.08 * (u.range || 0),
    gold: 40 * (u.gold || 0),
    lives: 2 * (u.lives || 0),
    cheap: 1 - 0.10 * (u.cheap || 0),
    cool: 1 - 0.12 * (u.cool || 0),
    herohp: 1 + 0.20 * (u.herohp || 0),
    soldier: 1 + 0.18 * (u.soldier || 0)
  };
};

/* ---------------- مساعدات ---------------- */
Game.prototype.pos = function (t) { return AZ.pointAt(this.path, t); };

Game.prototype.addText = function (x, y, txt, col) {
  if (this.headless) return;
  this.texts.push({x:x, y:y, txt:txt, col:col || '#ffe1a3', life:0.8, max:0.8});
};
Game.prototype.burst = function (x, y, col, n, spd) {
  if (this.headless) return;
  n = n || 5;
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2, s = (spd || 40) * (0.4 + Math.random());
    this.parts.push({x:x, y:y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - 20, life:0.35 + Math.random() * 0.3,
      max:0.6, col:col, size:Math.random() < 0.4 ? 2 : 1});
  }
};

/* ---------------- بناء الأبراج ---------------- */
Game.prototype.towerAt = function (c, r) {
  for (var i = 0; i < this.towers.length; i++) {
    if (this.towers[i].c === c && this.towers[i].r === r) return this.towers[i];
  }
  return null;
};
Game.prototype.onRoad = function (c, r) {
  var k = c + ',' + r;
  return !!(this.path.cellSet[k] || this.map.path.cellSet[k]);
};
Game.prototype.canBuild = function (c, r) {
  if (c < 1 || c > AZ.COLS - 2 || r < 1 || r > AZ.ROWS - 2) return false;   /* مش على الحرف */
  if (c < 0 || c >= AZ.COLS || r < 0 || r >= AZ.ROWS) return false;
  if (this.onRoad(c, r)) return false;          /* الأبراج على الأرض جنب الطريق بس */
  if (this.towerAt(c, r)) return false;
  for (var i = 0; i < this.map.props.length; i++) {
    if (this.map.props[i].c === c && this.map.props[i].r === r) return false;
  }
  return true;
};
Game.prototype.towerCost = function (type) { return AZ.TOWERS[type].costs[0]; };
Game.prototype.build = function (type, c, r) {
  this.buildMsg = '';
  if (this.onRoad(c, r)) {
    this.buildMsg = 'مش ينفع تبني على الطريق — ابنِ جنب الطريق';
    return null;
  }
  if (!this.canBuild(c, r)) return null;
  var cost = this.towerCost(type);
  if (this.gold < cost) return null;
  this.gold -= cost;
  var def = AZ.TOWERS[type];
  var tw = {
    type:type, def:def, c:c, r:r, lvl:0, cd:0, angle:-Math.PI / 2,
    x:c * AZ.TILE + AZ.TILE / 2, y:r * AZ.TILE + AZ.TILE / 2,
    spent:cost, anim:0, hitT:0, soldiers:[], respawn:0
  };
  this.towers.push(tw);
  if (!this.repath()) {
    this.towers.splice(this.towers.indexOf(tw), 1);
    this.gold += cost;
    this.buildMsg = 'كده الطريق هيتقفل — سيب ممر للأعداء';
    return null;
  }
  this.buildMsg = '';
  if (type === 'barracks') this.fillBarracks(tw);
  SFX.place();
  return tw;
};

/* إعادة حساب المسار بعد أي بناء أو بيع */
Game.prototype.repath = function (restore) {
  var blocked = {}, i, onCur = false, onDesigned = false;
  for (i = 0; i < this.towers.length; i++) {
    var k = this.towers[i].c + ',' + this.towers[i].r;
    blocked[k] = 1;
    if (this.path.cellSet[k]) onCur = true;
    if (this.map.path.cellSet[k]) onDesigned = true;
  }
  /* المسار الحالي سليم: مانلمسش حاجة (والبيع بيرجّع الطريق الأصلي لو فاضي) */
  if (!onCur) {
    if (restore && !onDesigned && this.path !== this.map.path) {
      this.path = this.map.path;
      this.pathVer++;
      this._reproject();
    }
    return true;
  }
  var cells = AZ.astarCells(this.map, blocked);
  if (!cells) return false;
  if (!AZ.noPockets(this.map, blocked)) return false;
  var np = AZ.pathFromCells(cells);
  if (np.cells.length === this.path.cells.length && Math.abs(np.total - this.path.total) < 0.5) return true;
  this.path = np;
  this.pathVer++;
  this._reproject();
  return true;
};

/* كل عدو ماشي يلاقي مكانه على المسار الجديد */
Game.prototype._reproject = function () {
  for (var i = 0; i < this.enemies.length; i++) {
    var e = this.enemies[i];
    if (e.dead) continue;
    e.t = Math.max(0, Math.min(this.path.total - 1, AZ.projectOnPath(this.path, e.x, e.y)));
  }
};

Game.prototype.upCost = function (tw) {
  if (tw.lvl >= 2) return 0;
  return Math.round(tw.def.costs[tw.lvl + 1] * this.U.cheap);
};
Game.prototype.upgrade = function (tw) {
  var c = this.upCost(tw);
  if (!c || this.gold < c) return false;
  this.gold -= c; tw.spent += c; tw.lvl++;
  if (tw.type === 'barracks') this.fillBarracks(tw);
  SFX.upgrade();
  this.burst(tw.x, tw.y - 10, '#9ad08a', 8, 40);
  return true;
};
Game.prototype.sell = function (tw) {
  var back = Math.floor(tw.spent * 0.6);
  this.gold += back;
  this.addText(tw.x, tw.y - 20, '+' + AZ.ar(back), '#ffcf5e');
  var i = this.towers.indexOf(tw);
  if (i >= 0) this.towers.splice(i, 1);
  this.soldiers = this.soldiers.filter(function (s) { return s.tower !== tw; });
  this.repath(true);      /* مكان فاضي تاني: الطريق بيرجع زي ما كان */
  SFX.sell();
};

/* ---------------- الثكنة ---------------- */
Game.prototype.rallyPoint = function (tw) {
  var best = null, bd = 1e9;
  for (var i = 0; i < this.path.nodes.length; i++) {
    var n = this.path.nodes[i];
    var d = Math.abs(n.x - tw.x) + Math.abs(n.y - tw.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best || {x:tw.x, y:tw.y};
};
Game.prototype.fillBarracks = function (tw) {
  var lv = tw.def.lv[tw.lvl], rp = this.rallyPoint(tw);
  tw.soldiers = [];
  for (var i = 0; i < lv.count; i++) {
    var s = {
      tower:tw, maxHp:Math.round(lv.shp * this.U.soldier), hp:0, alive:false,
      x:rp.x, y:rp.y, homeX:rp.x + (i - 1) * 6, homeY:rp.y, cd:0, anim:0, face:1,
      dmg:lv.sdmg * this.U.soldier, rate:lv.srate, range:lv.srange, respawn:0
    };
    s.hp = s.maxHp;
    s.alive = true;
    s.x = s.homeX;
    tw.soldiers.push(s);
    this.soldiers.push(s);
  }
};

/* ---------------- الأبطال ---------------- */
Game.prototype.heroCost = function (id) { return AZ.HEROES[id].cost; };
Game.prototype.placeHero = function (id, x, y) {
  var def = AZ.HEROES[id];
  if (this.heroById(id)) return null;
  if (this.gold < def.cost) return null;
  if (!this.freeSpot(x, y)) return null;
  this.gold -= def.cost;
  var h = {
    id:id, def:def, x:x, y:y, maxHp:Math.round(def.hp * this.U.herohp), hp:0,
    cd:0, ultCd:0, anim:0, face:1, target:null, dead:false, revive:0,
    minions:[], big:null, bigT:0
  };
  h.hp = h.maxHp;
  this.heroes.push(h);
  SFX.place();
  return h;
};
Game.prototype.heroById = function (id) {
  for (var i = 0; i < this.heroes.length; i++) if (this.heroes[i].id === id) return this.heroes[i];
  return null;
};
Game.prototype.freeSpot = function (x, y) {
  var c = Math.floor(x / AZ.TILE), r = Math.floor(y / AZ.TILE);
  if (c < 1 || c > AZ.COLS - 2 || r < 1 || r > AZ.ROWS - 2) return false;   /* البطل لازم يبقى جوه الساحة */
  if (c < 0 || c >= AZ.COLS || r < 0 || r >= AZ.ROWS) return false;
  if (this.path.cellSet[c + ',' + r]) return false;
  if (this.towerAt(c, r)) return false;
  for (var i = 0; i < this.heroes.length; i++) {
    if (Math.abs(this.heroes[i].x - x) < 14 && Math.abs(this.heroes[i].y - y) < 14) return false;
  }
  return true;
};

/* ---------------- المصايد ---------------- */
Game.prototype.canTrap = function (c, r) {
  if (!this.path.cellSet[c + ',' + r]) return false;
  for (var i = 0; i < this.traps.length; i++) {
    if (this.traps[i].c === c && this.traps[i].r === r) return false;
  }
  return true;
};
Game.prototype.placeTrap = function (kind, c, r) {
  var def = AZ.TRAPS[kind];
  if (!def || this.trapLeft[kind] <= 0) return null;
  if (!this.canTrap(c, r)) return null;
  if (this.gold < def.cost) return null;
  this.gold -= def.cost;
  this.trapLeft[kind]--;
  var t = {kind:kind, c:c, r:r, x:c * AZ.TILE + AZ.TILE / 2, y:r * AZ.TILE + AZ.TILE / 2,
    hits:def.hits || 0, life:def.dur || 0, ready:true};
  this.traps.push(t);
  SFX.place();
  return t;
};

/* ---------------- القدرات ---------------- */
Game.prototype.powerCd = function (k) { return AZ.POWERS[k].cd * this.U.cool; };
Game.prototype.usePower = function (k, x, y) {
  if (this.power[k] > 0) return false;
  var p = AZ.POWERS[k];
  if (k === 'bolt') {
    this.power[k] = this.powerCd(k);
    this.fx.push({type:'bolt', x:x, y:y, t:0, dur:0.5});
    var rad = p.radius * this.U.range;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (e.dead) continue;
      if (Math.hypot(e.x - x, e.y - y) < rad) this.damage(e, p.dmg * this.U.dmg, {magic:true, noText:false});
    }
    SFX.bolt();
  } else if (k === 'freeze') {
    this.power[k] = this.powerCd(k);
    for (var j = 0; j < this.enemies.length; j++) {
      var en = this.enemies[j];
      en.slowT = Math.max(en.slowT, p.dur);
      en.slow = Math.max(en.slow, p.slow);
    }
    this.fx.push({type:'freeze', x:AZ.W / 2, y:AZ.H / 2, t:0, dur:0.6});
    SFX.freeze();
  } else {
    this.power[k] = this.powerCd(k);
    this.falcon = {x:AZ.W / 2, y:40, t:0, dur:p.dur, cd:0, target:null, a:0};
    SFX.falcon();
  }
  return true;
};

/* ---------------- الموجات ---------------- */
Game.prototype.startWave = function (early) {
  if (this.phase !== 'prep') return;
  if (this.waveIdx >= this.waves.length && this.mode !== 'endless') return;
  if (early && this.waveTimer > 0) {
    var bonus = Math.round(this.waveTimer * 3);
    this.gold += bonus;
    if (bonus > 0 && this.onToast) this.onToast('+' + AZ.ar(bonus) + ' ذهب بدري');
  }
  var wave = this.waves[this.waveIdx];
  if (!wave) {
    if (this.mode === 'endless') {
      this.endlessMul *= 1.12;
      wave = this.genEndlessWave(this.waveIdx);
      this.waves.push(wave);
    } else return;
  }
  this.spawnQueue = [];
  var t0 = 0;
  for (var i = 0; i < wave.groups.length; i++) {
    var g = wave.groups[i];
    for (var k = 0; k < g.count; k++) {
      this.spawnQueue.push({at:t0 + g.delay + k * g.gap, type:g.type, boss:false});
    }
  }
  if (wave.boss) {
    this.spawnQueue.push({at:t0 + 2.5, type:wave.boss, boss:true});
    SFX.boss();
    this.flags.boss = true;
  } else SFX.wave();
  this.spawnQueue.sort(function (a, b) { return a.at - b.at; });
  this.waveTimer = 0;
  this.phase = 'run';
  this.waveT = 0;
};

Game.prototype.genEndlessWave = function (idx) {
  var rnd = AZ.rng(idx * 977 + 5);
  var pool = AZ.ENEMY_ORDER.filter(function (t, i) { return idx >= i * 2; });
  if (!pool.length) pool = ['bandit'];
  var groups = [], n = 2 + Math.floor(idx / 3);
  for (var i = 0; i < n; i++) {
    var type = pool[Math.floor(rnd() * pool.length)];
    groups.push(AZ.g(type, 4 + Math.floor(rnd() * 5) + Math.floor(idx * 0.6), 0.9 + rnd() * 0.6, i * 1.4));
  }
  return AZ.wave(groups, idx % 5 === 4 ? AZ.BOSS_ORDER[idx % AZ.BOSS_ORDER.length] : null, false);
};

Game.prototype.spawn = function (type, isBoss) {
  var d = isBoss ? AZ.BOSSES[type] : AZ.ENEMIES[type];
  if (!d) return;
  var mul = (isBoss ? 0.78 : 1) * this.level.hpMul * (this.mode === 'endless' ? this.endlessMul : 1);
  var hp = Math.round(d.hp * mul);
  var e = {
    type:type, boss:!!isBoss, d:d, t:0, hp:hp, maxHp:hp,
    speed:d.speed * this.level.speedMul * (0.95 + Math.random() * 0.1),
    armor:d.armor || 0, gold:Math.round(d.gold * this.level.goldMul),
    lives:d.lives || 1, flying:!!d.flying, size:d.size || 11,
    slow:0, slowT:0, hitT:0, anim:0, dead:false, face:1, x:0, y:0,
    atkCd:0, healCd:0, powerCd:2, blocked:null, died:0, flash:0
  };
  var p = this.pos(0);
  e.x = p.x; e.y = p.y;
  this.enemies.push(e);
  return e;
};

/* ---------------- الضرر ---------------- */
Game.prototype.damage = function (e, dmg, o) {
  if (e.dead) return;
  o = o || {};
  var d = dmg;
  if (!o.magic && e.armor) d = Math.max(dmg * 0.45, dmg - e.armor);
  d = Math.round(d);
  e.hp -= d;
  e.flash = 0.12;
  if (!o.silent) this.addText(e.x + (Math.random() - 0.5) * 6, e.y - 12, String(AZ.ar(d)), o.crit ? '#ffd75e' : '#ffffff');
  if (o.slow) { e.slow = Math.max(e.slow, o.slow); e.slowT = Math.max(e.slowT, o.slowT || 2); }
  if (e.hp <= 0) this.kill(e);
};

Game.prototype.kill = function (e) {
  if (e.dead) return;
  e.dead = true; e.died = 0;
  this.kills++;
  var g = e.gold;
  this.gold += g; this.earned += g;
  this.score += e.boss ? 250 : 10;
  this.addText(e.x, e.y - 16, '+' + AZ.ar(g), '#ffcf5e');
  this.burst(e.x, e.y - 6, e.boss ? '#ffb020' : '#c8392b', e.boss ? 16 : 6, 50);
  SFX.hit();
  if (e.boss) {
    var pw = e.d.power;
    if (pw === 'split') {
      for (var i = 0; i < 2; i++) {
        var s = this.spawn('bandit', false);
        if (s) { s.t = Math.max(0, e.t - 6 + i * 6); }
      }
    }
    this.burst(e.x, e.y - 10, '#f2bd45', 22, 70);
  }
};

/* ---------------- التحديث ---------------- */
Game.prototype.update = function (dt) {
  if (this.phase === 'won' || this.phase === 'lost') return;
  dt = Math.min(dt, 0.05);
  this.time += dt;

  /* تحضير الموجة */
  if (this.phase === 'prep') {
    this.waveTimer -= dt;
    if (this.waveTimer <= 0) this.startWave(false);
  } else {
    this.waveT += dt;
    /* توليد الأعداء */
    for (var i = this.spawnQueue.length - 1; i >= 0; i--) {
      if (this.spawnQueue[i].at <= this.waveT) {
        var q = this.spawnQueue.splice(i, 1)[0];
        this.spawn(q.type, q.boss);
      }
    }
  }

  this.updateEnemies(dt);
  this.updateTowers(dt);
  this.updateSoldiers(dt);
  this.updateHeroes(dt);
  this.updateProjs(dt);
  this.updateTraps(dt);
  this.updateFalcon(dt);
  this.updateFx(dt);

  /* القدرات */
  for (var k in this.power) if (this.power[k] > 0) this.power[k] = Math.max(0, this.power[k] - dt);

  /* خلصت الموجة؟ */
  if (this.phase === 'run' && this.spawnQueue.length === 0) {
    var alive = 0;
    for (var j = 0; j < this.enemies.length; j++) if (!this.enemies[j].dead) alive++;
    if (alive === 0) {
      var bonus = Math.round(26 + this.waveIdx * 7);
      this.gold += bonus; this.earned += bonus;
      if (this.onToast && this.mode === 'campaign') this.onToast('الموجة ' + AZ.ar(this.waveIdx + 1) + ' خلصت +' + AZ.ar(bonus));
      this.waveIdx++;
      this.flags.boss = false;
      if (this.mode === 'campaign' && this.waveIdx >= this.waves.length) {
        this.phase = 'won';
        SFX.win();
      } else {
        this.phase = 'prep';
        this.waveTimer = 16;
        if (this.mode === 'endless') this.score += 100;
      }
    }
  }

  if (this.lives <= 0 && this.phase !== 'lost') {
    this.lives = 0;
    this.phase = 'lost';
    SFX.lose();
  }
};

Game.prototype.updateEnemies = function (dt) {
  var i, e;
  for (i = this.enemies.length - 1; i >= 0; i--) {
    e = this.enemies[i];
    if (e.dead) {
      e.died += dt;
      if (e.died > 0.5) this.enemies.splice(i, 1);
      continue;
    }
    if (e.flash > 0) e.flash -= dt;
    if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slow = 0; }

    /* هل في جندي بيوقفه؟ */
    var blocker = null;
    if (!e.flying) {
      var bestD = 11;
      for (var s = 0; s < this.soldiers.length; s++) {
        var sd = this.soldiers[s];
        if (!sd.alive) continue;
        var dd = Math.hypot(sd.x - e.x, sd.y - e.y);
        if (dd < bestD) { bestD = dd; blocker = sd; }
      }
      /* الأبطال بيسدوا الطريق برضه لو على الطريق */
    }
    e.blocked = blocker;

    /* أعداء بيضربوا */
    e.atkCd -= dt;
    if (blocker && e.atkCd <= 0) {
      e.atkCd = 1.0;
      blocker.hp -= 5 + this.level.n * 0.35;
      blocker.hitT = 0.12;
      this.burst(blocker.x, blocker.y - 6, '#c8392b', 3, 30);
      if (blocker.hp <= 0) this.killSoldier(blocker);
    }
    /* ساحر الظلام بيضرب من بعيد */
    if (e.d.bolt) {
      e.powerCd -= dt;
      if (e.powerCd <= 0) {
        var tg = this.nearestDefender(e.x, e.y, e.d.bolt.range);
        if (tg) {
          e.powerCd = 1 / e.d.bolt.rate;
          tg.hp -= e.d.bolt.dmg;
          tg.hitT = 0.12;
          this.projs.push({x:e.x, y:e.y - 8, tx:tg.x, ty:tg.y - 6, vx:0, vy:0, kind:'dark',
            speed:70, dmg:0, splash:0, target:null, life:1.2, dummy:true});
        }
      }
    }
    /* المداوي بيشفي */
    if (e.d.heal) {
      e.healCd -= dt;
      if (e.healCd <= 0) {
        e.healCd = 1;
        for (var h = 0; h < this.enemies.length; h++) {
          var o = this.enemies[h];
          if (o.dead || o === e) continue;
          if (Math.hypot(o.x - e.x, o.y - e.y) < e.d.healRange) {
            o.hp = Math.min(o.maxHp, o.hp + e.d.heal);
            this.burst(o.x, o.y - 8, '#9ad08a', 1, 20);
          }
        }
      }
    }
    /* قدرات الزعماء */
    if (e.boss) this.bossPower(e, dt);

    /* حركة */
    var sp = e.speed * (1 - e.slow);
    if (e.blocked) sp = 0;
    e.t += sp * dt;
    var p = this.pos(e.t);
    if (Math.abs(p.x - e.x) > 0.2) e.face = p.x > e.x ? 1 : -1;
    e.x = p.x; e.y = p.y;
    e.anim += dt * (e.blocked ? 3 : (sp > 0 ? 4.5 : 0));

    if (e.t >= this.path.total) {
      this.lives -= e.lives;
      e.dead = true; e.died = 1;
      SFX.hurt();
      this.fx.push({type:'leak', x:e.x, y:e.y, t:0, dur:0.5});
      this.enemies.splice(i, 1);
    }
  }
};

Game.prototype.bossPower = function (e, dt) {
  e.powerCd -= dt;
  if (e.powerCd > 0) return;
  var pw = e.d.power;
  if (pw === 'regen') { e.powerCd = 1; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.012); }
  else if (pw === 'summon') {
    e.powerCd = 6;
    var s = this.spawn('bandit', false);
    if (s) s.t = Math.max(0, e.t - 10);
  } else if (pw === 'haste') {
    e.powerCd = 1.5;
    for (var i = 0; i < this.enemies.length; i++) {
      var o = this.enemies[i];
      if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) < 46) {
        o.slowT = 0; o.slow = -0.25;
      }
    }
  } else if (pw === 'curse') {
    e.powerCd = 7;
    var best = null, bd = 70;
    for (var t = 0; t < this.towers.length; t++) {
      var d = Math.hypot(this.towers[t].x - e.x, this.towers[t].y - e.y);
      if (d < bd) { bd = d; best = this.towers[t]; }
    }
    if (best) { best.stun = 2.5; this.fx.push({type:'curse', x:best.x, y:best.y, t:0, dur:0.6}); }
  } else if (pw === 'dive') {
    e.powerCd = 3;
    var tg = this.nearestDefender(e.x, e.y, 40);
    if (tg) { tg.hp -= 14; tg.hitT = 0.15; this.burst(tg.x, tg.y - 8, '#7a4a8c', 4, 40); }
  }
};

Game.prototype.nearestDefender = function (x, y, range) {
  var best = null, bd = range || 999;
  var i;
  for (i = 0; i < this.soldiers.length; i++) {
    var s = this.soldiers[i];
    if (!s.alive) continue;
    var d = Math.hypot(s.x - x, s.y - y);
    if (d < bd) { bd = d; best = s; }
  }
  for (i = 0; i < this.heroes.length; i++) {
    var h = this.heroes[i];
    if (h.dead) continue;
    var d2 = Math.hypot(h.x - x, h.y - y);
    if (d2 < bd) { bd = d2; best = h; }
  }
  return best;
};

Game.prototype.targetFor = function (x, y, range) {
  var best = null, bp = -1;
  for (var i = 0; i < this.enemies.length; i++) {
    var e = this.enemies[i];
    if (e.dead) continue;
    var d = Math.hypot(e.x - x, e.y - y);
    if (d <= range && e.t > bp) { bp = e.t; best = e; }
  }
  return best;
};

Game.prototype.updateTowers = function (dt) {
  for (var i = 0; i < this.towers.length; i++) {
    var tw = this.towers[i];
    if (tw.stun > 0) { tw.stun -= dt; continue; }
    var lv = tw.def.lv[tw.lvl];
    tw.anim += dt;
    tw.cd -= dt;
    if (tw.type === 'barracks') { this.updateBarracks(tw, dt); continue; }
    var range = lv.range * this.U.range;
    var target = this.targetFor(tw.x, tw.y - 6, range);
    if (!target) continue;
    tw.angle = Math.atan2(target.y - (tw.y - 6), target.x - tw.x);
    tw.face = target.x >= tw.x ? 1 : -1;
    if (tw.cd <= 0) {
      tw.cd = 1 / lv.rate;
      tw.hitT = 0.14;
      this.fire(tw, lv, target);
    }
  }
};

Game.prototype.fire = function (tw, lv, target) {
  var dmg = lv.dmg * this.U.dmg;
  if (tw.type === 'archer') {
    this.projs.push({x:tw.x, y:tw.y - 20, tx:target.x, ty:target.y - 6, vx:0, vy:0,
      kind:'arrow', speed:lv.pspeed, dmg:dmg, target:target, life:2, magic:false});
    if (lv.double && Math.random() < lv.double) {
      this.projs.push({x:tw.x, y:tw.y - 20, tx:target.x + 4, ty:target.y - 8, vx:0, vy:0,
        kind:'arrow', speed:lv.pspeed, dmg:dmg * 0.7, target:target, life:2, magic:false});
    }
    SFX.arrow();
  } else if (tw.type === 'bomb') {
    this.projs.push({x:tw.x, y:tw.y - 18, tx:target.x, ty:target.y - 4, vx:0, vy:0,
      kind:'bomb', speed:lv.pspeed, dmg:dmg, target:target, life:3, splash:lv.splash * this.U.range});
    SFX.bomb();
  } else {
    this.projs.push({x:tw.x, y:tw.y - 18, tx:target.x, ty:target.y - 8, vx:0, vy:0,
      kind:'magic', speed:lv.pspeed, dmg:dmg, target:target, life:3, magic:true,
      slow:lv.slow, chain:lv.chain});
    SFX.magic();
  }
};

Game.prototype.updateBarracks = function (tw, dt) {
  var lv = tw.def.lv[tw.lvl];
  for (var i = 0; i < tw.soldiers.length; i++) {
    var s = tw.soldiers[i];
    if (!s.alive) {
      s.respawn -= dt;
      if (s.respawn <= 0) {
        s.alive = true; s.hp = s.maxHp; s.x = s.homeX; s.y = s.homeY;
        this.burst(s.x, s.y - 6, '#f2bd45', 4, 30);
      }
      continue;
    }
    if (s.hitT > 0) s.hitT -= dt;
    /* هدف قريب */
    var tgt = null, bd = 30;
    for (var j = 0; j < this.enemies.length; j++) {
      var e = this.enemies[j];
      if (e.dead || e.flying) continue;
      var d = Math.hypot(e.x - s.x, e.y - s.y);
      if (d < bd) { bd = d; tgt = e; }
    }
    if (tgt) {
      s.face = tgt.x >= s.x ? 1 : -1;
      s.anim += dt * 4;
      s.cd -= dt;
      if (s.cd <= 0) {
        s.cd = 1 / s.rate;
        this.damage(tgt, s.dmg, {});
        this.burst(tgt.x, tgt.y - 6, '#c3cbd3', 2, 30);
      }
      /* يقف مكانه ويصد */
      var ang = Math.atan2(tgt.y - s.y, tgt.x - s.x);
      var want = 8;
      var dist = Math.hypot(tgt.x - s.x, tgt.y - s.y);
      if (dist > want) { s.x += Math.cos(ang) * 22 * dt; s.y += Math.sin(ang) * 22 * dt; }
    } else {
      /* يرجع لمكانه */
      var dx = s.homeX - s.x, dy = s.homeY - s.y, dl = Math.hypot(dx, dy);
      if (dl > 1) { s.x += dx / dl * 24 * dt; s.y += dy / dl * 24 * dt; s.anim += dt * 4; }
      else s.anim = 0;
    }
  }
};

Game.prototype.killSoldier = function (s) {
  s.alive = false;
  s.respawn = s.tower.def.lv[s.tower.lvl].respawn;
  this.burst(s.x, s.y - 6, '#c8392b', 6, 40);
  s.x = s.homeX; s.y = s.homeY;
};

Game.prototype.updateSoldiers = function () { /* الحركة جوه الثكنة */ };

Game.prototype.updateHeroes = function (dt) {
  for (var i = 0; i < this.heroes.length; i++) {
    var h = this.heroes[i];
    if (h.hitT > 0) h.hitT -= dt;
    if (h.dead) {
      h.revive -= dt;
      if (h.revive <= 0) { h.dead = false; h.hp = h.maxHp * 0.6; this.burst(h.x, h.y - 8, '#9ad08a', 8, 40); }
      continue;
    }
    var d = h.def;
    h.cd -= dt; h.anim += dt;
    if (h.ultCd > 0) h.ultCd -= dt;
    var range = d.range * this.U.range;
    var target = this.targetFor(h.x, h.y - 6, range);
    if (target) {
      h.face = target.x >= h.x ? 1 : -1;
      if (h.cd <= 0) {
        h.cd = 1 / d.rate;
        h.attackT = 0.25;
        this.heroHit(h, target);
      }
    }
    if (h.attackT > 0) h.attackT -= dt;
    /* شفاء نور */
    if (d.heal) {
      h.healCd = (h.healCd || 0) - dt;
      if (h.healCd <= 0) {
        h.healCd = 1;
        for (var s = 0; s < this.soldiers.length; s++) {
          var sd = this.soldiers[s];
          if (!sd.alive) continue;
          if (Math.hypot(sd.x - h.x, sd.y - h.y) < d.healRange) {
            sd.hp = Math.min(sd.maxHp, sd.hp + d.heal);
            this.burst(sd.x, sd.y - 8, '#9ad08a', 1, 20);
          }
        }
        var others = this.heroes;
        for (var o = 0; o < others.length; o++) {
          var oh = others[o];
          if (oh.dead || oh === h) continue;
          if (Math.hypot(oh.x - h.x, oh.y - h.y) < d.healRange) {
            oh.hp = Math.min(oh.maxHp, oh.hp + d.heal);
            this.burst(oh.x, oh.y - 10, '#9ad08a', 1, 20);
          }
        }
      }
    }
    /* وحوش مازن */
    if (d.minions) {
      h.minionCd = (h.minionCd || 0) - dt;
      if (h.minionCd <= 0 && h.minions.length < d.minions) {
        h.minionCd = 4;
        h.minions.push({x:h.x + (h.minions.length ? 10 : -10), y:h.y + 4, cd:0, hp:d.mhp});
      }
      for (var m = 0; m < h.minions.length; m++) {
        var mn = h.minions[m];
        mn.cd -= dt;
        var t2 = this.targetFor(mn.x, mn.y, 40);
        if (t2) {
          var ang = Math.atan2(t2.y - mn.y, t2.x - mn.x);
          var dist = Math.hypot(t2.x - mn.x, t2.y - mn.y);
          if (dist > 8) { mn.x += Math.cos(ang) * 26 * dt; mn.y += Math.sin(ang) * 26 * dt; }
          if (mn.cd <= 0 && dist < 14) { mn.cd = 1.1; this.damage(t2, d.mdmg, {}); }
        } else {
          var bx = h.x + (m ? 10 : -10), by = h.y + 4;
          mn.x += (bx - mn.x) * dt * 2; mn.y += (by - mn.y) * dt * 2;
        }
      }
    }
    /* الوحش الكبير */
    if (h.big) {
      h.bigT -= dt;
      var big = h.big;
      big.cd -= dt;
      var bt = this.targetFor(big.x, big.y, 34);
      if (bt) {
        var ang2 = Math.atan2(bt.y - big.y, bt.x - big.x);
        var dd = Math.hypot(bt.x - big.x, bt.y - big.y);
        if (dd > 9) { big.x += Math.cos(ang2) * 30 * dt; big.y += Math.sin(ang2) * 30 * dt; }
        if (big.cd <= 0) { big.cd = 0.9; this.damage(bt, 22 * this.U.dmg, {}); }
      }
      if (h.bigT <= 0) { this.burst(big.x, big.y, '#7a4a8c', 10, 40); h.big = null; }
    }
  }
};

Game.prototype.heroHit = function (h, target) {
  var d = h.def;
  var dmg = d.dmg * this.U.dmg;
  if (d.ranged) {
    this.projs.push({x:h.x, y:h.y - 12, tx:target.x, ty:target.y - 6, vx:0, vy:0,
      kind:d.magic ? 'book' : 'grenade', speed:130, dmg:dmg, target:target, life:2.5,
      magic:!!d.magic, splash:d.splash || 0, knock:d.knock || 0});
    SFX.arrow();
  } else {
    var targets = [target];
    if (d.cleave) {
      for (var i = 0; i < this.enemies.length && targets.length < d.cleave; i++) {
        var e = this.enemies[i];
        if (e.dead || e === target) continue;
        if (Math.hypot(e.x - h.x, e.y - h.y) < d.range + 10) targets.push(e);
      }
    }
    for (var k = 0; k < targets.length; k++) {
      this.damage(targets[k], dmg, {slow:d.slow, slowT:2});
      if (d.poison) targets[k].poison = (targets[k].poison || 0) + d.poison;
      this.burst(targets[k].x, targets[k].y - 6, d.magic ? '#7a4a8c' : '#ffd75e', 3, 40);
    }
  }
};

Game.prototype.heroUlt = function (h) {
  if (h.dead || h.ultCd > 0) return false;
  var u = h.def.ult;
  h.ultCd = u.cd * this.U.cool;
  this.fx.push({type:'ring', x:h.x, y:h.y - 4, t:0, dur:0.6, r:u.radius || 50});
  if (u.healAll) {
    for (var i = 0; i < this.heroes.length; i++) if (!this.heroes[i].dead) this.heroes[i].hp = Math.min(this.heroes[i].maxHp, this.heroes[i].hp + u.healAll);
    for (var s = 0; s < this.soldiers.length; s++) {
      var sd = this.soldiers[s];
      if (sd.alive) sd.hp = Math.min(sd.maxHp, sd.hp + u.healAll);
    }
    this.burst(h.x, h.y - 10, '#9ad08a', 14, 50);
    SFX.freeze();
  } else if (u.dur && u.dps) {
    this.fx.push({type:'cloud', x:h.x, y:h.y - 6, t:0, dur:u.dur, r:u.radius, dps:u.dps});
    SFX.magic();
  } else if (h.id === 'mazen') {
    h.big = {x:h.x + 12, y:h.y, cd:0};
    h.bigT = u.dur;
    SFX.boss();
  } else {
    var rad = u.radius || 50;
    for (var j = 0; j < this.enemies.length; j++) {
      var e = this.enemies[j];
      if (e.dead) continue;
      if (Math.hypot(e.x - h.x, e.y - h.y) < rad) {
        this.damage(e, (u.dmg || 100) * this.U.dmg, {magic:true});
        if (u.stun) { e.slow = 1; e.slowT = u.stun; }
        if (u.slowT) { e.slow = Math.max(e.slow, 0.6); e.slowT = Math.max(e.slowT, u.slowT); }
        if (u.knock) e.t = Math.max(0, e.t - u.knock);
      }
    }
    SFX.bomb();
  }
  return true;
};

Game.prototype.updateProjs = function (dt) {
  for (var i = this.projs.length - 1; i >= 0; i--) {
    var p = this.projs[i];
    if (p.dummy) {
      var d = Math.hypot(p.tx - p.x, p.ty - p.y);
      if (d < 4) { this.projs.splice(i, 1); continue; }
      p.x += (p.tx - p.x) / d * p.speed * dt;
      p.y += (p.ty - p.y) / d * p.speed * dt;
      continue;
    }
    if (p.target && !p.target.dead) { p.tx = p.target.x; p.ty = p.target.y - 6; }
    var dx = p.tx - p.x, dy = p.ty - p.y, dist = Math.hypot(dx, dy);
    var step = p.speed * dt;
    if (dist <= step) {
      this.projHit(p);
      this.projs.splice(i, 1);
      continue;
    }
    p.x += dx / dist * step;
    p.y += dy / dist * step;
    p.ang = Math.atan2(dy, dx);
    p.life -= dt;
    if (p.life <= 0) this.projs.splice(i, 1);
  }
};

Game.prototype.projHit = function (p) {
  var i, e;
  if (p.splash) {
    var rad = p.splash;
    this.fx.push({type:'boom', x:p.tx, y:p.ty, t:0, dur:0.32, r:rad});
    this.burst(p.tx, p.ty, '#ffb020', 8, 60);
    for (i = 0; i < this.enemies.length; i++) {
      e = this.enemies[i];
      if (e.dead) continue;
      if (Math.hypot(e.x - p.tx, e.y - p.ty) < rad) {
        this.damage(e, p.dmg, {magic:p.magic});
        if (p.knock) e.t = Math.max(0, e.t - p.knock);
      }
    }
    if (p.kind === 'bomb' || p.kind === 'grenade') SFX.bomb();
    return;
  }
  if (p.target && !p.target.dead) {
    this.damage(p.target, p.dmg, {magic:p.magic, slow:p.slow, slowT:2.5});
    this.burst(p.tx, p.ty, p.magic ? '#c8a0e0' : '#ffd75e', 3, 35);
    if (p.knock) p.target.t = Math.max(0, p.target.t - p.knock);
    if (p.chain) {
      for (i = 0; i < this.enemies.length; i++) {
        e = this.enemies[i];
        if (e.dead || e === p.target) continue;
        if (Math.hypot(e.x - p.target.x, e.y - p.target.y) < 30) {
          this.damage(e, p.dmg * 0.5, {magic:true, slow:p.slow, slowT:2});
          break;
        }
      }
    }
  }
};

Game.prototype.updateTraps = function (dt) {
  for (var i = this.traps.length - 1; i >= 0; i--) {
    var tr = this.traps[i];
    var def = AZ.TRAPS[tr.kind];
    if (tr.kind === 'tar') {
      tr.life -= dt;
      if (tr.life <= 0) { this.traps.splice(i, 1); continue; }
      for (var j = 0; j < this.enemies.length; j++) {
        var e = this.enemies[j];
        if (e.dead || e.flying) continue;
        if (Math.abs(e.x - tr.x) < 9 && Math.abs(e.y - tr.y) < 9) {
          e.slow = Math.max(e.slow, def.slow); e.slowT = Math.max(e.slowT, 1.2);
        }
      }
    } else {
      for (var k = 0; k < this.enemies.length; k++) {
        var en = this.enemies[k];
        if (en.dead || en.flying) continue;
        if (Math.abs(en.x - tr.x) < 8 && Math.abs(en.y - tr.y) < 8) {
          if (!en.trapHit || en.trapHit !== tr) {
            en.trapHit = tr;
            tr.hits--;
            this.damage(en, def.dmg, {});
            this.burst(en.x, en.y - 4, '#c3cbd3', 3, 30);
            if (tr.hits <= 0) { this.traps.splice(i, 1); return; }
          }
        } else if (en.trapHit === tr) en.trapHit = null;
      }
    }
  }
};

Game.prototype.updateFalcon = function (dt) {
  if (!this.falcon) return;
  var f = this.falcon;
  f.t += dt;
  if (f.t > f.dur) { this.falcon = null; return; }
  var tgt = this.targetFor(f.x, f.y, 60);
  if (tgt) { f.target = tgt; }
  if (f.target && !f.target.dead) {
    var dx = f.target.x - f.x, dy = f.target.y - 8 - f.y, d = Math.hypot(dx, dy);
    if (d > 6) { f.x += dx / d * 85 * dt; f.y += dy / d * 85 * dt; }
    f.cd -= dt;
    if (f.cd <= 0 && d < 20) {
      f.cd = 0.45;
      this.damage(f.target, AZ.POWERS.falcon.dps * 0.45 * this.U.dmg, {});
      this.burst(f.target.x, f.target.y - 8, '#f2bd45', 3, 30);
    }
  } else {
    f.a += dt * 2;
    var cx = AZ.W / 2 + Math.cos(f.a) * 60, cy = 80 + Math.sin(f.a) * 40;
    f.x += (cx - f.x) * dt * 2; f.y += (cy - f.y) * dt * 2;
  }
};

Game.prototype.updateFx = function (dt) {
  var i;
  for (i = this.fx.length - 1; i >= 0; i--) {
    var f = this.fx[i];
    f.t += dt;
    if (f.type === 'cloud') {
      for (var j = 0; j < this.enemies.length; j++) {
        var e = this.enemies[j];
        if (!e.dead && Math.hypot(e.x - f.x, e.y - f.y) < f.r) {
          this.damage(e, f.dps * dt, {silent:true});
        }
      }
    }
    if (f.t > f.dur) this.fx.splice(i, 1);
  }
  for (i = this.parts.length - 1; i >= 0; i--) {
    var p = this.parts[i];
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 90 * dt; p.vx *= 0.98;
    if (p.life <= 0) this.parts.splice(i, 1);
  }
  for (i = this.texts.length - 1; i >= 0; i--) {
    var t = this.texts[i];
    t.life -= dt; t.y -= 18 * dt;
    if (t.life <= 0) this.texts.splice(i, 1);
  }
  /* سم الأعداء */
  for (i = 0; i < this.enemies.length; i++) {
    var en = this.enemies[i];
    if (en.dead) continue;
    if (en.poison) { this.damage(en, en.poison * dt, {silent:true}); en.poison -= dt * 4; }
    if (en.hitT > 0) en.hitT -= dt;
  }
};

/* ---------------- نهاية المرحلة ---------------- */
Game.prototype.stars = function () {
  if (this.lives >= this.maxLives - 2) return 3;
  if (this.lives >= Math.ceil(this.maxLives * 0.5)) return 2;
  return 1;
};

/* ---------------- محاكاة سريعة للاختبار ---------------- */
AZ.simulate = function (levelN, opts) {
  opts = opts || {};
  /* الترقيات الدائمة اللي اللاعب بيكسبها وهو طالع بالمراحل */
  var saved = AZ.SAVE.ups;
  if (opts.ups !== false) {
    var keys = ['dmg','range','gold','lives','cheap','cool','herohp','soldier'];
    var maxes = {}; AZ.UPGRADES.forEach(function (u) { maxes[u.key] = u.max; });
    var pts = Math.floor((levelN - 1) * 0.85), ups = {}, i0 = 0;
    while (pts-- > 0) {
      var k = keys[i0++ % keys.length];
      ups[k] = Math.min(maxes[k], (ups[k] || 0) + 1);
    }
    AZ.SAVE.ups = ups;
  }
  var g = new Game({level:AZ.LEVELS[levelN - 1], mode:opts.mode || 'campaign', headless:true});
  var _savedUps = saved;
  var dt = 1 / 30, guard = 0;
  var buildOrder = ['archer','archer','mage','barracks','bomb','archer','mage','bomb','archer','barracks','mage','bomb','archer','mage'];
  var built = 0;
  var deadSpot = {};
  function tryBuild(tp) {
    for (var i2 = 0; i2 < spots.length; i2++) {
      var sp = spots[i2], kk = sp.c + ',' + sp.r;
      if (deadSpot[kk] || !g.canBuild(sp.c, sp.r)) continue;
      if (g.build(tp, sp.c, sp.r)) return true;
      deadSpot[kk] = 1;
    }
    return false;
  }
  var spots = g.map.spots.filter(function (sp) { return !g.path.cellSet[sp.c + ',' + sp.r]; }).map(function (sp) {
    var cover = 0;
    for (var i = 0; i < g.path.nodes.length; i++) {
      var n = g.path.nodes[i];
      if (Math.hypot(n.x - sp.x, n.y - sp.y) < 62) cover++;
    }
    sp.cover = cover;
    return sp;
  }).sort(function (a, b) { return b.cover - a.cover; });
  var heroesOut = {}, trapsOut = 0;
  var heroList = ['sha3rawy', 'khaled', 'mohamed', 'mahrous'];
  var heroSpot = spots.slice(-4);
  while (guard++ < 30 * 60 * 20) {
    if (g.phase === 'prep' || g.phase === 'run') {
      var acted = true;
      while (acted) {
        acted = false;
        if (built < 4) {
          var t0 = buildOrder[built];
          if (g.gold >= g.towerCost(t0) && tryBuild(t0)) { built++; acted = true; }
        } else {
          var best = null, bestC = 1e9;
          for (var j = 0; j < g.towers.length; j++) {
            var c = g.upCost(g.towers[j]);
            if (c && c < bestC && g.gold >= c) { bestC = c; best = g.towers[j]; }
          }
          if (best) { g.upgrade(best); acted = true; }
          else if (built < buildOrder.length && g.gold >= g.towerCost(buildOrder[built]) * 1.2) {
            if (tryBuild(buildOrder[built])) { built++; acted = true; }
          }
        }
        for (var hi = 0; hi < heroList.length; hi++) {
          var hid = heroList[hi];
          if (!heroesOut[hid] && g.gold >= AZ.HEROES[hid].cost + 80 && heroSpot[hi]) {
            if (g.placeHero(hid, heroSpot[hi].x, heroSpot[hi].y)) { heroesOut[hid] = 1; acted = true; }
          }
        }
        if (trapsOut < 2 && g.gold > 420) {
          var mid = g.path.nodes[Math.floor(g.path.nodes.length * 0.45)];
          if (g.placeTrap(trapsOut ? 'spikes' : 'tar', mid.c, mid.r)) { trapsOut++; acted = true; }
        }
      }
      if (g.phase === 'run' && g.enemies.length > 4) {
        if (g.power.bolt <= 0) g.usePower('bolt', g.enemies[0].x, g.enemies[0].y);
        if (g.power.freeze <= 0 && g.enemies.length > 7) g.usePower('freeze');
        if (g.power.falcon <= 0 && g.enemies.length > 6) g.usePower('falcon');
      }
    }
    g.update(dt);
    if (g.phase === 'won' || g.phase === 'lost') break;
  }
  AZ.SAVE.ups = _savedUps;
  return {n:levelN, won:g.phase === 'won', lives:g.lives, kills:g.kills, towers:g.towers.length,
    heroes:g.heroes.length, time:Math.round(g.time), phase:g.phase};
};
