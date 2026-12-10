'use strict';
/* عزبة السوق — محرك اللعبة (منطق فقط، بدون رسم) */
(function () {
  var AZ = window.AZ;

  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function Game(opts) {
    this.level = opts.level;                       // كائن المرحلة
    this.map = AZ.getMap(opts.level.mapIdx);       // الخريطة
    this.skills = opts.skills || {};               // الترقيات الدائمة
    this.endless = !!opts.endless;
    this.onEvent = opts.onEvent || function () {};
    this.reset();
  }

  Game.prototype.skill = function (k) { return this.skills[k] || 0; };
  Game.prototype.dmgMul = function () { return 1 + this.skill('dmg') * 0.10; };
  Game.prototype.rangeMul = function () { return 1 + this.skill('range') * 0.08; };
  Game.prototype.cheapMul = function () { return 1 - this.skill('cheap') * 0.10; };
  Game.prototype.coolMul = function () { return 1 - this.skill('cool') * 0.12; };
  Game.prototype.heroHpMul = function () { return 1 + this.skill('herohp') * 0.20; };
  Game.prototype.soldierMul = function () { return 1 + this.skill('soldier') * 0.18; };

  Game.prototype.reset = function () {
    var lv = this.level;
    this.time = 0;
    this.gold = lv.gold + this.skill('gold') * 40;
    this.lives = lv.lives + this.skill('lives') * 3;
    this.startLives = this.lives;
    this.waveIndex = 0;
    this.phase = 'idle';           // idle | wave | won | lost
    this.towers = [];
    this.enemies = [];
    this.soldiers = [];
    this.heroes = [];
    this.allies = [];
    this.projectiles = [];
    this.effects = [];
    this.texts = [];
    this.pending = [];
    this.kills = 0;
    this.earned = 0;
    this.waveTimer = 0;            // وقت باقي للموجة الجاية
    this.speed = 1;
    this.paused = false;
    this.shake = 0;
    this.powerCd = { bolt: 0, freeze: 0, falcon: 0 };
    this.trapState = this.map.traps.map(function (t) { return { armed: false, cd: 0 }; });
    this.heroState = {};
    AZ.HERO_ORDER.forEach(function (id) {
      var h = AZ.HEROES[id];
      this.heroState[id] = { deployed: false, cost: h.cost, charge: 0 };
    }, this);
    this.waveTimer = 6;
  };

  /* ================= الموجات ================= */
  Game.prototype.waves = function () { return this.level.waves; };

  Game.prototype.startNextWave = function () {
    if (this.phase !== 'idle') return false;
    var w = this.level.waves[this.waveIndex];
    if (!w) return false;
    var bonus = this.waveIndex > 0 ? (14 + this.waveIndex * 4) : 0;
    if (bonus) { this.gold += bonus; this.float(this.map.path[0].x, this.map.path[0].y + 40, '+' + bonus, '#ffd97a'); }
    this.pending = [];
    var self = this;
    (w.groups || []).forEach(function (gr) {
      self.pending.push({ type: gr.type, count: gr.count, gap: gr.gap, nextAt: self.time + gr.delay, delay: gr.delay });
    });
    if (w.boss) {
      this.pending.push({ boss: w.boss, elite: !!w.elite, type: w.boss, count: 1, gap: 1, nextAt: this.time + 1.5 });
    }
    this.phase = 'wave';
    this.waveIndex++;
    this.onEvent('wave', { index: this.waveIndex, total: this.level.waves.length, boss: w.boss });
    return true;
  };

  Game.prototype.spawnEnemy = function (type, opts) {
    opts = opts || {};
    var isBoss = !!AZ.BOSSES[type];
    var def = isBoss ? AZ.BOSSES[type] : AZ.ENEMIES[type];
    if (!def) return null;
    var hpMul = this.level.hpMul * (opts.hpMul || 1);
    var e = {
      type: type, def: def, boss: isBoss, elite: !!opts.elite,
      hp: def.hp * hpMul * (isBoss ? 0.78 : 1), maxHp: def.hp * hpMul * (isBoss ? 0.78 : 1),
      speed: def.speed * this.level.speedMul * (opts.speedMul || 1),
      armor: def.armor || 0, flying: !!def.flying,
      size: def.size || 16, art: def.art || 'bandit',
      gold: Math.round(def.gold * this.level.goldMul),
      lives: def.lives || 1,
      d: opts.d != null ? opts.d : -Math.random() * 30,
      fd: 0, x: 0, y: 0, alive: true,
      slowUntil: 0, slowF: 0, stunUntil: 0, burnDps: 0, burnUntil: 0,
      atkCd: 1, healCd: 1, boltCd: 1, powerCd: 4 + Math.random() * 3,
      block: null, phase: Math.random() * 6.28, hurtFlash: 0
    };
    if (opts.x != null) { e.x = opts.x; e.y = opts.y; }
    this.placeEnemy(e);
    this.enemies.push(e);
    return e;
  };

  Game.prototype.placeEnemy = function (e) {
    if (e.flying) {
      var a = this.map.entry, b = this.map.gate;
      e.x = a.x + (b.x - a.x) * e.fd;
      e.y = a.y + (b.y - a.y) * e.fd;
    } else {
      var p = AZ.pointAt(this.map.path, Math.max(0, e.d));
      e.x = p.x; e.y = p.y; e.dir = p.a;
    }
  };

  /* ================= الحلقة ================= */
  Game.prototype.tick = function (dt) {
    if (this.paused || this.phase === 'won' || this.phase === 'lost') return;
    var steps = this.speed > 1 ? 2 : 1;
    for (var s = 0; s < steps; s++) this.step(dt);
  };

  Game.prototype.step = function (dt) {
    var i, e;
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3.2);

    // قدرات
    for (var k in this.powerCd) if (this.powerCd[k] > 0) this.powerCd[k] = Math.max(0, this.powerCd[k] - dt);

    // توليد الموجات
    if (this.phase === 'wave') {
      var spawning = false;
      for (i = 0; i < this.pending.length; i++) {
        var p = this.pending[i];
        if (p.count > 0) {
          spawning = true;
          if (this.time >= p.nextAt) {
            this.spawnEnemy(p.type, { elite: p.elite });
            p.count--;
            p.nextAt = this.time + p.gap;
          }
        }
      }
      if (!spawning && this.enemies.length === 0) {
        this.phase = 'idle';
        this.waveTimer = 9;
        this.onEvent('waveclear', { index: this.waveIndex });
        if (this.waveIndex >= this.level.waves.length) this.win();
      }
    } else if (this.phase === 'idle' && this.waveIndex < this.level.waves.length) {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) this.startNextWave();
    }

    // الأعداء
    for (i = this.enemies.length - 1; i >= 0; i--) {
      e = this.enemies[i];
      if (!e.alive) { this.enemies.splice(i, 1); continue; }
      this.updEnemy(e, dt);
    }

    // الأبراج والجنود
    for (i = 0; i < this.towers.length; i++) this.updTower(this.towers[i], dt);
    for (i = this.soldiers.length - 1; i >= 0; i--) this.updSoldier(this.soldiers[i], dt);

    // المصايد
    this.updTraps(dt);

    // الأبطال والحلفاء
    for (i = 0; i < this.heroes.length; i++) this.updHero(this.heroes[i], dt);
    for (i = this.allies.length - 1; i >= 0; i--) this.updAlly(this.allies[i], dt);

    // المقذوفات
    for (i = this.projectiles.length - 1; i >= 0; i--) this.updProjectile(this.projectiles[i], dt);

    // المؤثرات
    for (i = this.effects.length - 1; i >= 0; i--) {
      this.effects[i].t += dt;
      if (this.effects[i].t >= this.effects[i].life) this.effects.splice(i, 1);
    }
    for (i = this.texts.length - 1; i >= 0; i--) {
      var tx = this.texts[i];
      tx.t += dt; tx.y -= dt * 34;
      if (tx.t >= tx.life) this.texts.splice(i, 1);
    }
  };

  /* ================= الأعداء ================= */
  Game.prototype.updEnemy = function (e, dt) {
    if (e.hurtFlash > 0) e.hurtFlash -= dt;
    if (e.burnUntil > this.time) this.hurt(e, e.burnDps * dt, { silent: true, magic: true });
    if (!e.alive) return;

    // شفاء المداوي
    if (e.def.heal) {
      e.healCd -= dt;
      if (e.healCd <= 0) {
        e.healCd = 1.2;
        var healed = false;
        for (var i = 0; i < this.enemies.length; i++) {
          var o = this.enemies[i];
          if (o === e || !o.alive || o.hp >= o.maxHp) continue;
          if (dist(o.x, o.y, e.x, e.y) < e.def.healRange) {
            o.hp = Math.min(o.maxHp, o.hp + e.def.heal);
            healed = true;
          }
        }
        if (healed) this.effect('heal', e.x, e.y, { r: e.def.healRange });
      }
    }

    // حرامي بياخد ذهب
    if (e.def.steal) {
      e.stealCd = (e.stealCd || 0) - dt;
      if (e.stealCd <= 0) {
        e.stealCd = 2.6;
        if (this.gold > 0) {
          var take = Math.min(this.gold, e.def.steal);
          this.gold -= take;
          this.float(e.x, e.y - 20, '-' + take, '#ff9b6a');
          this.onEvent('steal', { amount: take });
        }
      }
    }

    // ساحر الظلام بيضرب الجنود والأبطال
    if (e.def.bolt) {
      e.boltCd -= dt;
      if (e.boltCd <= 0) {
        var tgt = this.nearestAlly(e.x, e.y, e.def.bolt.range);
        if (tgt) {
          e.boltCd = 1 / e.def.bolt.rate;
          this.projectiles.push({
            kind: 'dark', x: e.x, y: e.y - 12, tx: tgt.x, ty: tgt.y, target: tgt,
            speed: 420, dmg: e.def.bolt.dmg, magic: true, ally: true
          });
        }
      }
    }

    // قوة الزعيم
    if (e.boss) this.bossPower(e, dt);

    // ارتداد عن جندي
    if (e.block && (!e.block.alive || e.block.removed)) e.block = null;

    if (e.stunUntil > this.time) return;

    if (e.block) {
      e.atkCd -= dt;
      if (e.atkCd <= 0) {
        e.atkCd = 1.1;
        var blk = e.block;
        this.hitSoldier(blk, (e.boss ? 26 : 9) * (1 + this.level.n * 0.03));
        this.effect('spark', (e.x + blk.x) / 2, (e.y + blk.y) / 2, { n: 3, color: '#ffe0a0' });
      }
      return;
    }

    // بطل قريب بيوقّفه
    if (!e.flying) {
      var heroNear = null, hd = 44;
      for (var hi = 0; hi < this.heroes.length; hi++) {
        var hh = this.heroes[hi];
        if (hh.dead) continue;
        var hdist = dist(hh.x, hh.y, e.x, e.y);
        if (hdist < hd) { hd = hdist; heroNear = hh; }
      }
      if (heroNear) {
        e.atkCd -= dt;
        if (e.atkCd <= 0) {
          e.atkCd = 1.2;
          this.hurtHero(heroNear, (e.boss ? 30 : 11) * (1 + this.level.n * 0.03));
          this.effect('spark', (e.x + heroNear.x) / 2, (e.y + heroNear.y) / 2, { n: 3, color: '#ffb0a0' });
        }
        return;
      }
    }

    // وقوف عند جندي حر
    if (!e.flying) {
      var s = this.freeSoldierNear(e);
      if (s) { e.block = s; s.target = e; e.atkCd = 0.6; return; }
    }

    var slow = e.slowUntil > this.time ? (1 - e.slowF) : 1;
    var sp = e.speed * slow * dt;

    if (e.flying) {
      e.fd += sp / (this.map.total * 1.05);
      if (e.fd >= 1) { this.leak(e); return; }
      this.placeEnemy(e);
    } else {
      e.d += sp;
      if (e.d >= this.map.total) { this.leak(e); return; }
      this.placeEnemy(e);
    }
  };

  Game.prototype.freeSoldierNear = function (e) {
    var best = null, bd = 46;
    for (var i = 0; i < this.soldiers.length; i++) {
      var s = this.soldiers[i];
      if (!s.alive || s.removed) continue;
      var holding = 0;
      for (var j = 0; j < this.enemies.length; j++) if (this.enemies[j].block === s) holding++;
      if (holding >= s.capacity) continue;
      var d = dist(s.x, s.y, e.x, e.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };

  Game.prototype.leak = function (e) {
    e.alive = false;
    this.lives -= e.lives;
    this.shake = Math.min(1, this.shake + 0.55);
    this.effect('boom', this.map.gate.x, this.map.gate.y, { r: 60, color: '#ff7a4a' });
    this.onEvent('leak', { lives: e.lives });
    if (this.lives <= 0) { this.lives = 0; this.lose(); }
  };

  Game.prototype.bossPower = function (e, dt) {
    var pw = e.def.power;
    if (pw === 'regen') {
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.012 * dt);
    } else if (pw === 'haste') {
      for (var i = 0; i < this.enemies.length; i++) {
        var o = this.enemies[i];
        if (o !== e && o.alive && dist(o.x, o.y, e.x, e.y) < 260) {
          o.hasteUntil = this.time + 0.4;
        }
      }
    } else {
      e.powerCd -= dt;
      if (e.powerCd <= 0) {
        e.powerCd = pw === 'summon' ? 7 : (pw === 'dive' ? 6 : 8);
        if (pw === 'summon') {
          for (var k = 0; k < 2; k++) {
            var b = this.spawnEnemy('bandit', { d: Math.max(0, e.d - 20 - k * 24) });
            if (b) { b.hp *= 1.6; b.maxHp *= 1.6; }
          }
          this.effect('ring', e.x, e.y, { r: 70, color: '#8be08b' });
        } else if (pw === 'dive') {
          var tw = this.nearestTower(e.x, e.y, 420);
          if (tw) { tw.disabledUntil = this.time + 3.2; this.effect('ring', tw.x, tw.y, { r: 60, color: '#9fd4ff' }); this.onEvent('towerhit', { tower: tw }); }
        } else if (pw === 'curse') {
          var tw2 = this.nearestTower(e.x, e.y, 340);
          if (tw2) { tw2.disabledUntil = this.time + 4; this.effect('ring', tw2.x, tw2.y, { r: 60, color: '#c79bff' }); }
        }
      }
    }
  };

  Game.prototype.nearestTower = function (x, y, range) {
    var best = null, bd = range;
    for (var i = 0; i < this.towers.length; i++) {
      var t = this.towers[i];
      var d = dist(t.x, t.y, x, y);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  };

  Game.prototype.nearestAlly = function (x, y, range) {
    var best = null, bd = range;
    for (var i = 0; i < this.soldiers.length; i++) {
      var s = this.soldiers[i];
      if (!s.alive) continue;
      var d = dist(s.x, s.y, x, y);
      if (d < bd) { bd = d; best = s; }
    }
    for (var j = 0; j < this.heroes.length; j++) {
      var h = this.heroes[j];
      if (h.hp <= 0) continue;
      var d2 = dist(h.x, h.y, x, y);
      if (d2 < bd) { bd = d2; best = h; }
    }
    return best;
  };

  Game.prototype.nearestEnemy = function (x, y, range, opts) {
    opts = opts || {};
    var best = null, bd = range, i, e, d;
    for (i = 0; i < this.enemies.length; i++) {
      e = this.enemies[i];
      if (!e.alive) continue;
      if (opts.groundOnly && e.flying) continue;
      d = dist(x, y, e.x, e.y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  };

  window.AZGame = Game;
})();

(function () {
  var AZ = window.AZ, G = window.AZGame;
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }

  /* ================= مؤثرات وأرقام ================= */
  G.prototype.effect = function (kind, x, y, opts) {
    opts = opts || {};
    this.effects.push({
      kind: kind, x: x, y: y, t: 0, life: opts.life || (kind === 'boom' ? 0.55 : kind === 'ring' ? 0.5 : 0.4),
      r: opts.r || 40, color: opts.color || '#ffe0a0', n: opts.n || 6,
      a: opts.a || 0, seed: Math.random() * 6.28
    });
    if (this.effects.length > 220) this.effects.splice(0, this.effects.length - 220);
  };
  G.prototype.float = function (x, y, text, color) {
    this.texts.push({ x: x, y: y, text: text, color: color || '#fff', t: 0, life: 0.95 });
    if (this.texts.length > 60) this.texts.shift();
  };

  /* ================= الأبراج ================= */
  G.prototype.towerAt = function (spotId) {
    for (var i = 0; i < this.towers.length; i++) if (this.towers[i].spot.id === spotId) return this.towers[i];
    return null;
  };

  G.prototype.buildCost = function (type, level) {
    var st = AZ.TOWERS[type].stats[level || 0];
    return Math.round((level ? st.up : st.cost) * (level ? this.cheapMul() : 1));
  };

  G.prototype.canBuild = function (spotId, type) {
    var spot = this.map.spots.filter(function (s) { return s.id === spotId; })[0];
    if (!spot || this.towerAt(spotId)) return false;
    return this.gold >= this.buildCost(type, 0);
  };

  G.prototype.buildTower = function (spotId, type) {
    var spot = this.map.spots.filter(function (s) { return s.id === spotId; })[0];
    if (!spot || this.towerAt(spotId)) return null;
    var cost = this.buildCost(type, 0);
    if (this.gold < cost) return null;
    this.gold -= cost;
    var def = AZ.TOWERS[type], st = def.stats[0];
    var t = {
      spot: spot, x: spot.x, y: spot.y, type: type, level: 0, stats: st,
      cd: 0, angle: -Math.PI / 2, disabledUntil: 0, invested: cost, kills: 0,
      recoil: 0, pulse: Math.random() * 6.28
    };
    this.towers.push(t);
    if (type === 'barracks') this.makeSoldiers(t);
    this.effect('ring', spot.x, spot.y, { r: 52, color: '#ffe6a8', life: 0.45 });
    this.onEvent('build', { tower: t });
    return t;
  };

  G.prototype.upgradeTower = function (tower) {
    if (!tower || tower.level >= 2) return false;
    var cost = this.buildCost(tower.type, tower.level + 1);
    if (this.gold < cost) return false;
    this.gold -= cost;
    tower.level++;
    tower.stats = AZ.TOWERS[tower.type].stats[tower.level];
    tower.invested += cost;
    if (tower.type === 'barracks') {
      // ترقية الجنود الموجودين
      this.soldiers.filter(function (s) { return s.tower === tower; }).forEach(function (s) {
        var st = tower.stats;
        s.maxHp = st.shp * (1 + (tower.level) * 0.02);
        s.hp = s.maxHp; s.dps = st.sdmg; s.capacity = 1; s.armor = st.armor || 0;
      });
    }
    this.effect('ring', tower.x, tower.y, { r: 64, color: '#ffd06a', life: 0.5 });
    this.onEvent('upgrade', { tower: tower });
    return true;
  };

  G.prototype.sellTower = function (tower) {
    if (!tower) return;
    var back = Math.round(tower.invested * 0.65);
    this.gold += back;
    this.float(tower.x, tower.y - 30, '+' + back, '#ffd97a');
    this.towers = this.towers.filter(function (t) { return t !== tower; });
    this.soldiers = this.soldiers.filter(function (s) { return s.tower !== tower; });
    this.effect('dust', tower.x, tower.y, { r: 46, n: 8 });
  };

  G.prototype.makeSoldiers = function (tower) {
    var st = tower.stats;
    var rally = AZ.pointAt(this.map.path, this.rallyDist(tower));
    var self = this;
    for (var i = 0; i < st.count; i++) {
      var off = (i - (st.count - 1) / 2) * 30;
      var p = AZ.pointAt(this.map.path, this.rallyDist(tower) + off);
      this.soldiers.push({
        tower: tower, x: p.x, y: p.y, home: { x: p.x, y: p.y },
        maxHp: st.shp * this.soldierMul(), hp: st.shp * this.soldierMul(),
        dps: st.sdmg * this.soldierMul(), rate: st.srate, atkCd: 0,
        alive: true, capacity: 1, armor: st.armor || 0, target: null,
        respawnAt: 0, phase: Math.random() * 6.28, hurtFlash: 0
      });
    }
    void rally; void self;
  };

  // أقرب نقطة على الطريق للبرج (موقع الحراسة)
  G.prototype.rallyDist = function (tower) {
    var best = 0, bd = 1e9;
    for (var d = 0; d < this.map.total; d += 20) {
      var p = AZ.pointAt(this.map.path, d);
      var dd = dist(p.x, p.y, tower.x, tower.y);
      if (dd < bd) { bd = dd; best = d; }
    }
    return best;
  };

  G.prototype.updTower = function (t, dt) {
    t.pulse += dt;
    if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 4);
    if (t.disabledUntil > this.time) return;

    if (t.type === 'barracks') {
      var alive = 0, self = this;
      this.soldiers.forEach(function (s) { if (s.tower === t && s.alive) alive++; });
      if (alive === 0) {
        t.respawnTimer = (t.respawnTimer || 0) + dt;
        if (t.respawnTimer >= t.stats.respawn) { t.respawnTimer = 0; this.makeSoldiers(t); }
      }
      void self;
      return;
    }

    var st = t.stats;
    var range = st.range * this.rangeMul();
    var target = this.nearestEnemy(t.x, t.y, range);
    if (!target) return;
    t.angle = Math.atan2(target.y - t.y, target.x - t.x);
    t.cd -= dt;
    if (t.cd > 0) return;
    t.cd = 1 / st.rate;
    t.recoil = 1;
    this.fire(t, target);
  };

  G.prototype.fire = function (t, target) {
    var st = t.stats, dmg = st.dmg * this.dmgMul();
    if (t.type === 'archer') {
      this.projectiles.push({ kind: 'arrow', x: t.x, y: t.y - 26, target: target, speed: st.pspeed, dmg: dmg, tower: t });
      if (st.double && Math.random() < st.double) {
        var t2 = this.nearestEnemy(t.x, t.y, st.range * this.rangeMul());
        if (t2 && t2 !== target) this.projectiles.push({ kind: 'arrow', x: t.x, y: t.y - 26, target: t2, speed: st.pspeed, dmg: dmg * 0.7, tower: t });
      }
    } else if (t.type === 'bomb') {
      var lead = { x: target.x, y: target.y };
      if (!target.flying) {
        var sp = target.speed * ((target.slowUntil > this.time) ? (1 - target.slowF) : 1);
        var fly = dist(t.x, t.y, target.x, target.y) / st.pspeed;
        var pp = AZ.pointAt(this.map.path, Math.min(this.map.total, target.d + sp * fly));
        lead = { x: pp.x, y: pp.y };
      }
      this.projectiles.push({
        kind: 'bomb', x: t.x, y: t.y - 30, tx: lead.x, ty: lead.y, sx: t.x, sy: t.y - 30,
        p: 0, dur: Math.max(0.25, dist(t.x, t.y, lead.x, lead.y) / st.pspeed),
        dmg: dmg, splash: st.splash, tower: t, groundOnly: true
      });
    } else if (t.type === 'mage') {
      this.projectiles.push({ kind: 'orb', x: t.x, y: t.y - 30, target: target, speed: st.pspeed, dmg: dmg, magic: true, slow: st.slow, chain: st.chain, tower: t });
    }
    this.effect('muzzle', t.x, t.y - 26, { a: t.angle, color: t.type === 'mage' ? '#8fd3ff' : '#ffd06a' });
  };

  G.prototype.updSoldier = function (s, dt) {
    if (s.hurtFlash > 0) s.hurtFlash -= dt;
    if (!s.alive) {
      if (this.time >= s.respawnAt) {
        s.alive = true; s.hp = s.maxHp; s.target = null;
        this.effect('ring', s.home.x, s.home.y, { r: 30, color: '#ffe6a8', life: 0.35 });
      }
      return;
    }
    if (!s.target || !s.target.alive) {
      s.target = null;
      var tgt = this.nearestEnemy(s.x, s.y, 78);
      if (tgt) s.target = tgt;
    }
    if (s.target) {
      s.atkCd -= dt;
      if (s.atkCd <= 0) {
        s.atkCd = 1 / s.rate;
        this.hurt(s.target, s.dps, { physical: true });
        this.effect('spark', s.target.x, s.target.y, { n: 3, color: '#ffe6a8' });
      }
    }
    // رجوع للمكان
    var dx = s.home.x - s.x, dy = s.home.y - s.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 4) { s.x += dx / d * 26 * dt; s.y += dy / d * 26 * dt; }
  };

  G.prototype.hitSoldier = function (s, dmg) {
    if (!s.alive) return;
    var real = Math.max(1, dmg - (s.armor || 0));
    s.hp -= real; s.hurtFlash = 0.2;
    if (s.hp <= 0) {
      s.hp = 0; s.alive = false;
      s.respawnAt = this.time + (s.tower.stats.respawn || 9);
      if (s.target) s.target.block = null;
      s.target = null;
      this.effect('dust', s.x, s.y, { r: 26, n: 6 });
    }
  };

  /* ================= المقذوفات ================= */
  G.prototype.updProjectile = function (p, dt) {
    var self = this;
    if (p.kind === 'bomb') {
      p.p += dt / p.dur;
      if (p.p >= 1) {
        this.explode(p);
        this.projectiles.splice(this.projectiles.indexOf(p), 1);
        return;
      }
      p.x = p.sx + (p.tx - p.sx) * p.p;
      p.y = p.sy + (p.ty - p.sy) * p.p;
      p.h = Math.sin(Math.PI * p.p) * 62;
      return;
    }
    var tx, ty;
    if (p.ally) {
      if (p.target && (p.target.alive === undefined || p.target.alive) && p.target.hp > 0) { tx = p.target.x; ty = p.target.y - 10; }
      else { p.dead = true; }
    } else if (p.target && p.target.alive) { tx = p.target.x; ty = p.target.y - 8; }
    else { p.dead = true; }
    if (p.dead) {
      this.projectiles.splice(this.projectiles.indexOf(p), 1);
      return;
    }
    var dx = tx - p.x, dy = ty - p.y, d = Math.sqrt(dx * dx + dy * dy);
    var step = p.speed * dt;
    if (d <= step) {
      if (p.ally) {
        this.hitAllyTarget(p);
      } else {
        this.hurt(p.target, p.dmg, { magic: p.magic, physical: !p.magic });
        if (p.slow) { p.target.slowUntil = this.time + 1.6; p.target.slowF = Math.max(p.target.slowF, p.slow); }
        if (p.knock) { p.target.d = Math.max(0, p.target.d - p.knock); }
        if (p.chain) {
          var other = null, bd = 160;
          for (var i = 0; i < this.enemies.length; i++) {
            var e = this.enemies[i];
            if (e === p.target || !e.alive) continue;
            var dd = dist(e.x, e.y, p.target.x, p.target.y);
            if (dd < bd) { bd = dd; other = e; }
          }
          if (other) this.hurt(other, p.dmg * 0.55, { magic: true });
        }
        this.effect(p.kind === 'orb' ? 'spark' : 'hit', p.x, p.y, { n: 4, color: p.magic ? '#8fd3ff' : '#ffe6a8' });
      }
      this.projectiles.splice(this.projectiles.indexOf(p), 1);
      return;
    }
    p.x += dx / d * step;
    p.y += dy / d * step;
    p.a = Math.atan2(dy, dx);
    void self;
  };

  G.prototype.hitAllyTarget = function (p) {
    if (p.target && p.target.id && p.target.def) {
      this.hurtHero(p.target, p.dmg);
      this.effect('spark', p.x, p.y, { n: 4, color: '#c79bff' });
    } else if (p.target && p.target.hp !== undefined) {
      this.hitSoldier(p.target, p.dmg);
      this.effect('spark', p.x, p.y, { n: 4, color: '#c79bff' });
    }
  };

  G.prototype.explode = function (p) {
    var st = p.splash || 80;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (!e.alive) continue;
      if (p.groundOnly && e.flying) continue;
      if (dist(e.x, e.y, p.tx, p.ty) <= st) this.hurt(e, p.dmg, { physical: true });
    }
    this.effect('boom', p.tx, p.ty, { r: st, color: '#ffb055' });
    this.shake = Math.min(1, this.shake + 0.18);
  };

  /* ================= الضرر والموت ================= */
  G.prototype.hurt = function (e, amount, opts) {
    opts = opts || {};
    if (!e || !e.alive) return;
    var dmg = amount;
    if (!opts.magic) dmg = Math.max(amount * 0.18, amount - (e.armor || 0));
    e.hp -= dmg;
    e.hurtFlash = 0.16;
    if (!opts.silent) this.float(e.x, e.y - e.size - 6, Math.round(dmg), opts.magic ? '#a9dcff' : '#ffe6a8');
    if (opts.hero) { opts.hero.charge = Math.min(1, (opts.hero.charge || 0) + dmg * 0.0012); }
    if (e.hp <= 0) this.kill(e);
  };

  G.prototype.kill = function (e) {
    e.alive = false;
    this.gold += e.gold;
    this.earned += e.gold;
    this.kills++;
    this.float(e.x, e.y - e.size - 18, '+' + e.gold, '#ffd97a');
    this.effect('death', e.x, e.y, { r: e.size + 14, n: 8 });
    if (e.boss) {
      this.shake = Math.min(1, this.shake + 0.5);
      this.effect('boom', e.x, e.y, { r: 90, color: '#ffcf6a' });
      if (e.def.power === 'split' && !e.mini) {
        for (var i = 0; i < 2; i++) {
          var m = this.spawnEnemy('chief', { d: Math.max(0, e.d - 20 - i * 30) });
          if (m) { m.hp *= 0.32; m.maxHp *= 0.32; m.mini = true; m.size = 20; m.gold = 30; m.lives = 3; }
        }
      }
      this.onEvent('bossdead', { boss: e });
    }
    if (this.block) { /* لا شيء */ }
  };
})();

(function () {
  var AZ = window.AZ, G = window.AZGame;
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }

  /* ================= الأبطال ================= */
  G.prototype.heroCost = function (id) { return AZ.HEROES[id].cost; };

  G.prototype.placeHero = function (id, x, y) {
    var st = this.heroState[id];
    if (!st) return false;
    if (st.deployed) { return this.moveHero(id, x, y); }
    var cost = this.heroCost(id);
    if (this.gold < cost) return false;
    this.gold -= cost;
    st.deployed = true;
    var def = AZ.HEROES[id];
    var hp = def.hp * this.heroHpMul();
    var h = {
      id: id, def: def, x: x, y: y, home: { x: x, y: y },
      hp: hp, maxHp: hp, cd: 0, target: null, charge: 0,
      dead: false, respawnAt: 0, dir: 1, phase: Math.random() * 6.28,
      attackAnim: 0, hurtFlash: 0, healCd: 0, minions: []
    };
    this.heroes.push(h);
    if (def.minions) this.spawnMinions(h);
    this.effect('ring', x, y, { r: 60, color: '#ffe6a8', life: 0.5 });
    this.onEvent('hero', { hero: h });
    return true;
  };

  G.prototype.moveHero = function (id, x, y) {
    var h = this.heroes.filter(function (hh) { return hh.id === id; })[0];
    if (!h) return false;
    h.x = x; h.y = y; h.home = { x: x, y: y };
    h.target = null;
    this.effect('ring', x, y, { r: 40, color: '#ffe6a8', life: 0.35 });
    return true;
  };

  G.prototype.spawnMinions = function (h) {
    for (var i = 0; i < h.def.minions; i++) {
      h.minions.push({
        kind: 'minion', owner: h, x: h.x + (i ? 24 : -24), y: h.y + 10,
        hp: 150, maxHp: 150, dps: 16, cd: 0, target: null, until: 0, alive: true,
        respawnAt: 0, phase: Math.random() * 6.28
      });
    }
  };

  G.prototype.updHero = function (h, dt) {
    if (h.hurtFlash > 0) h.hurtFlash -= dt;
    if (h.attackAnim > 0) h.attackAnim = Math.max(0, h.attackAnim - dt * 3);
    if (h.dead) {
      if (this.time >= h.respawnAt) {
        h.dead = false;
        h.hp = h.maxHp * 0.65;
        h.x = h.home.x; h.y = h.home.y;
        this.effect('ring', h.x, h.y, { r: 50, color: '#8fd3ff', life: 0.5 });
      }
      return;
    }
    h.charge = Math.min(1, h.charge + dt / 22);
    var def = h.def;
    var range = def.range;

    if (!h.target || !h.target.alive) {
      h.target = this.nearestEnemy(h.x, h.y, def.melee ? range * 2.4 : range * 1.6);
    }

    // شفاء نور
    if (def.heal) {
      h.healCd -= dt;
      if (h.healCd <= 0) {
        h.healCd = 1;
        var healed = false;
        var self = this;
        this.soldiers.forEach(function (s) {
          if (s.alive && s.hp < s.maxHp && dist(s.x, s.y, h.x, h.y) < def.healRange) {
            s.hp = Math.min(s.maxHp, s.hp + def.heal); healed = true;
          }
        });
        this.heroes.forEach(function (o) {
          if (o !== h && !o.dead && o.hp < o.maxHp && dist(o.x, o.y, h.x, h.y) < def.healRange) {
            o.hp = Math.min(o.maxHp, o.hp + def.heal); healed = true;
          }
        });
        if (healed) this.effect('heal', h.x, h.y, { r: 60 });
        void self;
      }
    }

    if (!h.target) {
      var dx = h.home.x - h.x, dy = h.home.y - h.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 6) { h.x += dx / d * def.speed * 0.7 * dt; h.y += dy / d * def.speed * 0.7 * dt; }
      return;
    }

    var e = h.target;
    var dd = dist(h.x, h.y, e.x, e.y);
    var stopAt = def.melee ? range * 0.72 : range * 0.85;
    if (dd > stopAt) {
      var sp = def.speed * dt;
      h.x += (e.x - h.x) / dd * sp;
      h.y += (e.y - h.y) / dd * sp;
      h.dir = e.x >= h.x ? 1 : -1;
      return;
    }
    h.dir = e.x >= h.x ? 1 : -1;
    h.cd -= dt;
    if (h.cd > 0) return;
    h.cd = 1 / def.rate;
    h.attackAnim = 1;
    this.heroAttack(h, e);
  };

  G.prototype.heroAttack = function (h, e) {
    var def = h.def, dmg = def.dmg;
    if (def.splash) {
      this.projectiles.push({
        kind: 'grenade', x: h.x, y: h.y - 18, tx: e.x, ty: e.y, sx: h.x, sy: h.y - 18,
        p: 0, dur: Math.max(0.18, dist(h.x, h.y, e.x, e.y) / 520), dmg: dmg, splash: def.splash,
        tower: null, groundOnly: false, hero: h
      });
      return;
    }
    if (def.ranged || def.knock || def.magic) {
      this.projectiles.push({
        kind: def.knock ? 'book' : 'orb', x: h.x, y: h.y - 20, target: e,
        speed: def.knock ? 620 : 700, dmg: dmg, magic: !!def.magic, knock: def.knock, hero: h
      });
      return;
    }
    // قتال قريب
    if (def.cleave) {
      var hit = 0;
      for (var i = 0; i < this.enemies.length && hit < def.cleave; i++) {
        var o = this.enemies[i];
        if (!o.alive) continue;
        if (dist(o.x, o.y, h.x, h.y) < def.range * 1.1) {
          this.hurt(o, dmg, { physical: true, hero: h });
          if (def.slowHit) { o.slowUntil = this.time + 1.5; o.slowF = Math.max(o.slowF, def.slowHit); }
          hit++;
        }
      }
      this.effect('slash', h.x + h.dir * 24, h.y, { a: h.dir > 0 ? 0.4 : Math.PI - 0.4, color: '#ffe6a8' });
      return;
    }
    this.hurt(e, dmg, { physical: true, hero: h });
    if (def.poison) { e.burnDps = Math.max(e.burnDps || 0, def.poison); e.burnUntil = this.time + 4; }
    this.effect('slash', (h.x + e.x) / 2, (h.y + e.y) / 2, { a: Math.random() * 3, color: def.id === 'mohamed' ? '#b8ff9b' : '#ffe6a8' });
  };

  G.prototype.hurtHero = function (h, dmg) {
    h.hp -= dmg; h.hurtFlash = 0.2;
    if (h.hp <= 0) {
      h.hp = 0; h.dead = true; h.respawnAt = this.time + 18;
      this.effect('dust', h.x, h.y, { r: 34, n: 8 });
      this.onEvent('herodown', { hero: h });
    }
  };

  G.prototype.activateUlt = function (id) {
    var h = this.heroes.filter(function (hh) { return hh.id === id; })[0];
    if (!h || h.dead || h.charge < 1) return false;
    h.charge = 0;
    var self = this, i, e, d;
    var def = h.def;
    if (id === 'sha3rawy') {
      for (i = 0; i < this.enemies.length; i++) {
        e = this.enemies[i];
        if (!e.alive) continue;
        d = dist(e.x, e.y, h.x, h.y);
        if (d < 250) { this.hurt(e, 300, { physical: true, magic: true, hero: h }); e.stunUntil = this.time + 2.6; }
      }
      this.effect('quake', h.x, h.y, { r: 250, life: 0.9 });
      this.shake = 1;
    } else if (id === 'mohamed') {
      for (i = 0; i < this.enemies.length; i++) {
        e = this.enemies[i];
        if (!e.alive) continue;
        if (dist(e.x, e.y, h.x, h.y) < 190) { e.burnDps = 62; e.burnUntil = this.time + 6; }
      }
      this.effect('cloud', h.x, h.y, { r: 190, life: 6, color: '#9bd36a' });
    } else if (id === 'mazen') {
      this.allies.push({
        kind: 'bigmonster', x: h.x + 40, y: h.y, hp: 900, maxHp: 900, dps: 70,
        until: this.time + 16, target: null, cd: 0, phase: 0
      });
      this.effect('ring', h.x, h.y, { r: 80, color: '#c79bff' });
    } else if (id === 'khaled') {
      for (i = 0; i < 8; i++) {
        var tgt = this.nearestEnemy(h.x, h.y, 300);
        if (!tgt) break;
        var jx = tgt.x + (Math.random() - 0.5) * 60, jy = tgt.y + (Math.random() - 0.5) * 60;
        this.projectiles.push({
          kind: 'grenade', x: h.x, y: h.y - 20, tx: jx, ty: jy, sx: h.x, sy: h.y - 20,
          p: -i * 0.12, dur: 0.42, dmg: 70, splash: 95, hero: h
        });
      }
      this.effect('ring', h.x, h.y, { r: 70, color: '#ffb055' });
    } else if (id === 'mahrous') {
      for (i = 0; i < this.enemies.length; i++) {
        e = this.enemies[i];
        if (!e.alive) continue;
        if (dist(e.x, e.y, h.x, h.y) < 170) { e.stunUntil = this.time + 3; e.burnDps = Math.max(e.burnDps || 0, 24); e.burnUntil = this.time + 4; }
      }
      this.effect('pit', h.x, h.y, { r: 170, life: 4 });
    } else if (id === 'nour') {
      this.soldiers.forEach(function (s) { if (s.alive) s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.6); });
      this.heroes.forEach(function (o) { if (!o.dead) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.5); });
      this.effect('heal', h.x, h.y, { r: 320, life: 1.1 });
    } else if (id === 'abbas') {
      for (i = 0; i < this.enemies.length; i++) {
        e = this.enemies[i];
        if (!e.alive) continue;
        if (dist(e.x, e.y, h.x, h.y) < 260) {
          this.hurt(e, 95, { magic: true, hero: h });
          if (!e.flying) e.d = Math.max(0, e.d - 40);
        }
      }
      this.effect('books', h.x, h.y, { r: 260, life: 0.7 });
    }
    this.onEvent('ult', { id: id, name: def.ult.name });
    void self;
    return true;
  };

  /* ================= الحلفاء (صقر ووحوش) ================= */
  G.prototype.updAlly = function (a, dt) {
    if (a.until && this.time > a.until) {
      if (a.kind === 'minion') { a.respawnAt = this.time + 12; a.until = 0; a.hp = 0; return; }
      this.allies.splice(this.allies.indexOf(a), 1);
      return;
    }
    if (a.kind === 'minion' && a.hp <= 0) {
      if (this.time >= a.respawnAt && a.owner && !a.owner.dead) {
        a.hp = a.maxHp; a.x = a.owner.x + 22; a.y = a.owner.y + 8;
      } else return;
    }
    if (!a.target || !a.target.alive) a.target = this.nearestEnemy(a.x, a.y, 420);
    if (!a.target) {
      if (a.kind === 'minion' && a.owner) {
        var ox = a.owner.x + 24, oy = a.owner.y + 10;
        a.x += (ox - a.x) * Math.min(1, dt * 3);
        a.y += (oy - a.y) * Math.min(1, dt * 3);
      }
      return;
    }
    var e = a.target, d = dist(a.x, a.y, e.x, e.y);
    var reach = a.kind === 'falcon' ? 26 : 30;
    var sp = a.kind === 'falcon' ? 300 : 120;
    if (d > reach) {
      a.x += (e.x - a.x) / d * sp * dt;
      a.y += (e.y - a.y) / d * sp * dt;
      return;
    }
    a.cd -= dt;
    if (a.cd <= 0) {
      a.cd = 0.55;
      this.hurt(e, a.dps * 0.55, { physical: a.kind !== 'bigmonster' });
      this.effect('spark', e.x, e.y, { n: 2, color: '#ffe6a8' });
    }
  };

  /* ================= القدرات ================= */
  G.prototype.powerReady = function (key) { return (this.powerCd[key] || 0) <= 0; };

  G.prototype.usePower = function (key, x, y) {
    if (!this.powerReady(key)) return false;
    var p = AZ.POWERS[key];
    var i, e;
    if (key === 'bolt') {
      for (i = 0; i < this.enemies.length; i++) {
        e = this.enemies[i];
        if (!e.alive) continue;
        if (dist(e.x, e.y, x, y) < p.radius) { this.hurt(e, p.dmg, { magic: true }); e.stunUntil = this.time + 0.7; }
      }
      this.effect('bolt', x, y, { r: p.radius, life: 0.6 });
      this.shake = Math.min(1, this.shake + 0.3);
    } else if (key === 'freeze') {
      for (i = 0; i < this.enemies.length; i++) {
        e = this.enemies[i];
        if (!e.alive) continue;
        e.slowUntil = this.time + p.dur;
        e.slowF = Math.max(e.slowF, p.slow);
      }
      this.effect('frost', 500, 800, { r: 700, life: 0.8 });
    } else if (key === 'falcon') {
      this.allies.push({ kind: 'falcon', x: 500, y: 300, dps: p.dps, until: this.time + p.dur, target: null, cd: 0, phase: 0 });
      this.effect('ring', 500, 300, { r: 90, color: '#ffd06a' });
    }
    this.powerCd[key] = p.cd * this.coolMul();
    this.onEvent('power', { key: key });
    return true;
  };

  /* ================= المصايد ================= */
  G.prototype.trapCost = 70;
  G.prototype.buyTrap = function (id) {
    var st = this.trapState[id];
    if (!st || st.armed) return false;
    if (this.gold < this.trapCost) return false;
    this.gold -= this.trapCost;
    st.armed = true; st.cd = 0;
    var tr = this.map.traps[id];
    this.effect('ring', tr.x, tr.y, { r: 40, color: '#ffe6a8', life: 0.4 });
    return true;
  };

  G.prototype.updTraps = function (dt) {
    var i, j;
    for (i = 0; i < this.trapState.length; i++) {
      var st = this.trapState[i];
      if (!st.armed) continue;
      if (st.cd > 0) { st.cd -= dt; continue; }
      var tr = this.map.traps[i];
      for (j = 0; j < this.enemies.length; j++) {
        var e = this.enemies[j];
        if (!e.alive || e.flying) continue;
        if (dist(e.x, e.y, tr.x, tr.y) < 38) {
          st.cd = 9;
          if (tr.kind === 'pit') {
            e.stunUntil = this.time + 2.2;
            this.hurt(e, 55, { physical: true });
            this.effect('dust', tr.x, tr.y, { r: 50, n: 10 });
          } else {
            for (var k = 0; k < this.enemies.length; k++) {
              var o = this.enemies[k];
              if (!o.alive) continue;
              if (dist(o.x, o.y, tr.x, tr.y) < 95) {
                o.burnDps = Math.max(o.burnDps || 0, 20);
                o.burnUntil = this.time + 4;
                o.slowUntil = this.time + 3; o.slowF = Math.max(o.slowF, 0.3);
              }
            }
            this.effect('boom', tr.x, tr.y, { r: 95, color: '#ff9a4a' });
          }
          break;
        }
      }
    }
  };

  /* ================= نهاية المرحلة ================= */
  G.prototype.win = function () {
    if (this.phase === 'won') return;
    this.phase = 'won';
    var stars = this.lives >= this.startLives * 0.9 ? 3 : this.lives >= this.startLives * 0.5 ? 2 : 1;
    this.stars = stars;
    this.onEvent('win', { stars: stars, lives: this.lives, gold: this.gold, kills: this.kills });
  };
  G.prototype.lose = function () {
    if (this.phase === 'lost') return;
    this.phase = 'lost';
    this.onEvent('lose', { kills: this.kills });
  };
})();
