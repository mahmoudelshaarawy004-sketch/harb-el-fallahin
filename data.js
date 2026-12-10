'use strict';
/* عزبة السوق — البيانات: الأبراج، الأبطال، الأعداء، الخرائط، المراحل */
var AZ = window.AZ || {};
window.AZ = AZ;

AZ.FIELD = { w: 1000, h: 1600 };

AZ.PALETTE = {
  sand: '#e9c98d', sandDark: '#c9a066', road: '#d9b87a', roadEdge: '#b8935a',
  grass: '#6f9a44', grassDark: '#4e7530', grassLight: '#8ab558',
  water: '#4b93b5', waterDark: '#2f6d8c',
  mud: '#b98a56', mudDark: '#8c6238', roof: '#c9b48c',
  ink: '#2a190f', gold: '#f5b93c', red: '#c9422c', cream: '#fff8e6'
};

/* ================= الأبراج ================= */
AZ.TOWERS = {
  archer: {
    key: 'archer', name: 'برج سهام', short: 'سهام',
    desc: 'سهام سريعة على هدف واحد. رخيص وبيلعب طول الوقت.',
    stats: [
      { name: 'برج السهام', cost: 70, dmg: 15, rate: 1.3, range: 245, pspeed: 950, up: 85 },
      { name: 'برج الرماة', cost: 0, dmg: 24, rate: 1.4, range: 265, pspeed: 1000, up: 130 },
      { name: 'قوس العزبة', cost: 0, dmg: 36, rate: 1.55, range: 290, pspeed: 1100, up: 0, double: 0.3 }
    ]
  },
  bomb: {
    key: 'bomb', name: 'برج قنابل', short: 'قنابل',
    desc: 'قنابل بتنفجر في دايرة. بتضرب كذا عدو مرة واحدة بس بطيء.',
    stats: [
      { name: 'مخزن البارود', cost: 110, dmg: 32, rate: 0.65, range: 220, splash: 98, pspeed: 520, up: 120 },
      { name: 'مدفع العزبة', cost: 0, dmg: 50, rate: 0.7, range: 240, splash: 112, pspeed: 560, up: 175 },
      { name: 'قنبلة النخيل', cost: 0, dmg: 74, rate: 0.76, range: 262, splash: 128, pspeed: 600, up: 0 }
    ]
  },
  mage: {
    key: 'mage', name: 'برج ساحر', short: 'ساحر',
    desc: 'ضرب سحري بيتجاهل الدروع. بيبطّأ الأعداء من المستوى التاني.',
    stats: [
      { name: 'برج الساحر', cost: 100, dmg: 26, rate: 0.9, range: 230, pspeed: 620, magic: true, up: 110 },
      { name: 'الساحر الكبير', cost: 0, dmg: 40, rate: 0.95, range: 250, pspeed: 660, magic: true, slow: 0.18, up: 165 },
      { name: 'برج الطلاسم', cost: 0, dmg: 58, rate: 1.02, range: 275, pspeed: 700, magic: true, slow: 0.28, up: 0, chain: 1 }
    ]
  },
  barracks: {
    key: 'barracks', name: 'برج الجنود', short: 'جنود',
    desc: 'بيطلّع عساكر بيقفوا على الطريق ويوقّفوا الأعداء.',
    stats: [
      { name: 'نقطة حراسة', cost: 90, count: 3, shp: 95, sdmg: 11, srate: 1.2, srange: 62, respawn: 9, range: 150, dmg: 0, rate: 0, up: 105 },
      { name: 'ثكنة العزبة', cost: 0, count: 3, shp: 145, sdmg: 18, srate: 1.2, srange: 64, respawn: 8, range: 165, up: 155 },
      { name: 'حصن الطين', cost: 0, count: 4, shp: 200, sdmg: 26, srate: 1.15, srange: 66, respawn: 7, range: 180, armor: 4, up: 0 }
    ]
  }
};
AZ.TOWER_ORDER = ['archer', 'bomb', 'mage', 'barracks'];

/* ================= القدرات ================= */
AZ.POWERS = {
  bolt: {
    key: 'bolt', name: 'الصاعقة', desc: 'صاعقة بتنزل على مكان تختاره وتضرب اللي حواليه.',
    cd: 24, radius: 155, dmg: 130
  },
  freeze: {
    key: 'freeze', name: 'التجميد', desc: 'بيبطّأ كل الأعداء على الخريطة لخمس ثواني.',
    cd: 34, slow: 0.65, dur: 5
  },
  falcon: {
    key: 'falcon', name: 'الصقر', desc: 'صقر بيطير فوق الخريطة وبيضرب أي عدو لمدة ١٤ ثانية.',
    cd: 42, dur: 14, dps: 52
  }
};
AZ.POWER_ORDER = ['bolt', 'freeze', 'falcon'];

/* ================= الأبطال ================= */
AZ.HEROES = {
  sha3rawy: {
    id: 'sha3rawy', name: 'الشعراوي', role: 'العملاق', cost: 140,
    desc: 'عملاق بعضلات واصلع ودقن. بيكسر كل حاجة بإيده.',
    hp: 1150, dmg: 62, rate: 0.8, range: 88, speed: 64, armor: 3, melee: true,
    ult: { name: 'زلزلة', cd: 20, desc: 'بيرزع الأرض: ضرر كبير وصدمة لكل اللي حواليه.' },
    tags: ['صدمة', 'كسر دروع'], art: 'sha3rawy'
  },
  mohamed: {
    id: 'mohamed', name: 'محمد السيد', role: 'الكيميائي', cost: 125,
    desc: 'كيميائي بشكل أنمي، سيجارة في بقه وسيف بيقطع بيه.',
    hp: 720, dmg: 36, rate: 1.85, range: 96, speed: 82, melee: true, poison: 14,
    ult: { name: 'سحابة كيمياء', cd: 18, desc: 'سحابة سامة بتفضل تأكل في الأعداء ست ثواني.' },
    tags: ['سم', 'سريع'], art: 'mohamed'
  },
  mazen: {
    id: 'mazen', name: 'مازن', role: 'المخترع', cost: 130,
    desc: 'شاب ذكي ومبتسم ماسك موبايل، بيبني وحوش صغيرة بتحارب معاه.',
    hp: 640, dmg: 24, rate: 1.2, range: 195, speed: 72, minions: 2,
    ult: { name: 'الوحش الكبير', cd: 22, desc: 'بينزّل وحش ضخم بيحارب معاه خمسة عشر ثانية.' },
    tags: ['وحوش', 'مدى بعيد'], art: 'mazen'
  },
  khaled: {
    id: 'khaled', name: 'خالد الوزير', role: 'السريع', cost: 130,
    desc: 'شاب أسمر سريع جدًا بيرمي قنابل على الأعداء.',
    hp: 660, dmg: 48, rate: 0.95, range: 215, speed: 102, splash: 82, ranged: true,
    ult: { name: 'وابل قنابل', cd: 18, desc: 'بيرمي وابل قنابل على منطقة واسعة.' },
    tags: ['انفجار', 'أسرع بطل'], art: 'khaled'
  },
  mahrous: {
    id: 'mahrous', name: 'الحاج محروس', role: 'الفلاح', cost: 110,
    desc: 'فلاح كبير بفأس بيهد الدرب، بيضرب كذا عدو مرة واحدة.',
    hp: 980, dmg: 50, rate: 1.0, range: 82, speed: 60, cleave: 3, slowHit: 0.15,
    ult: { name: 'خندق', cd: 20, desc: 'بيحفر خندق بيوقّف الأعداء ويأكل فيهم.' },
    tags: ['ضرب جماعي', 'تبطيء'], art: 'mahrous'
  },
  nour: {
    id: 'nour', name: 'نور', role: 'البيطرية', cost: 120,
    desc: 'بيطرية بتشفي الجنود والأبطال اللي حوالينها.',
    hp: 610, dmg: 18, rate: 1.1, range: 185, speed: 74, heal: 22, healRange: 165,
    ult: { name: 'علاج جماعي', cd: 20, desc: 'بتشفي كل الجنود والأبطال على الخريطة.' },
    tags: ['شفاء', 'دعم'], art: 'nour'
  },
  abbas: {
    id: 'abbas', name: 'عباس', role: 'المدرّس', cost: 120,
    desc: 'مدرّس بيضرب الأعداء بالكتب، وبيرجعهم لورا.',
    hp: 700, dmg: 42, rate: 0.85, range: 235, speed: 70, knock: 46, magic: true,
    ult: { name: 'عاصفة كتب', cd: 18, desc: 'بيقلب شنطة الكتب على الأعداء.' },
    tags: ['مدى بعيد', 'دفع'], art: 'abbas'
  }
};
AZ.HERO_ORDER = ['sha3rawy', 'mohamed', 'mazen', 'khaled', 'mahrous', 'nour', 'abbas'];

/* ================= الأعداء ================= */
AZ.ENEMIES = {
  bandit:  { key:'bandit',  name:'عيّار',        hp: 72,  speed: 54, armor: 0,  gold: 6,  lives: 1, size: 15, art:'bandit' },
  runner:  { key:'runner',  name:'شقي',          hp: 54,  speed: 100, armor: 0, gold: 6,  lives: 1, size: 13, art:'runner' },
  armored: { key:'armored', name:'مدرّع',        hp: 165, speed: 44, armor: 13, gold: 12, lives: 1, size: 17, art:'armored' },
  crow:    { key:'crow',    name:'غراب',         hp: 62,  speed: 88, armor: 0,  gold: 8,  lives: 1, size: 13, art:'crow', flying: true },
  thief:   { key:'thief',   name:'حرامي',        hp: 100, speed: 76, armor: 2,  gold: 12, lives: 1, size: 15, art:'thief', steal: 6 },
  healer:  { key:'healer',  name:'مداوي',        hp: 120, speed: 48, armor: 2,  gold: 14, lives: 1, size: 15, art:'healer', heal: 11, healRange: 165 },
  brute:   { key:'brute',   name:'ضخم',          hp: 560, speed: 32, armor: 7,  gold: 28, lives: 3, size: 23, art:'brute' },
  warlock: { key:'warlock', name:'ساحر ظلام',    hp: 140, speed: 50, armor: 3,  gold: 16, lives: 1, size: 16, art:'warlock', bolt: { dmg: 11, range: 185, rate: 1.1 } }
};

AZ.BOSSES = {
  chief:  { key:'chief',  name:'زعيم القطاع', hp: 1500, speed: 36, armor: 6,  gold: 90,  lives: 5,  size: 30, art:'bossChief',  power:'split',  powerDesc:'بيتقسم لاتنين لما يموت' },
  croc:   { key:'croc',   name:'التمساح',     hp: 2400, speed: 40, armor: 18, gold: 110, lives: 6, size: 32, art:'bossCroc',   power:'regen',  powerDesc:'بيرجع صحة طول ما هو ماشي' },
  ghoul:  { key:'ghoul',  name:'الغول',       hp: 3000, speed: 34, armor: 8,  gold: 120, lives: 7, size: 34, art:'bossGhoul',  power:'summon', powerDesc:'بينزّل عياله على الطريق' },
  hawk:   { key:'hawk',   name:'صقر الظلام',  hp: 2200, speed: 62, armor: 10, gold: 110, lives: 6, size: 30, art:'bossHawk',   power:'dive',   powerDesc:'بيطير فوق الأبراج وبيضربها' },
  drummer:{ key:'drummer',name:'الطبال',      hp: 2600, speed: 38, armor: 12, gold: 110, lives: 6, size: 31, art:'bossDrummer',power:'haste',  powerDesc:'بيسرّع كل الأعداء اللي حواليه' },
  hawai:  { key:'hawai',  name:'الحاوي',      hp: 2100, speed: 44, armor: 8,  gold: 120, lives: 6, size: 30, art:'bossHawai',  power:'curse',  powerDesc:'بيشلّ برج قريب منه شوية' }
};
AZ.BOSS_ORDER = ['chief', 'croc', 'ghoul', 'hawk', 'drummer', 'hawai'];

/* ================= الترقيات الدائمة ================= */
AZ.UPGRADES = [
  { key:'dmg',    name:'إيد أقوى',        desc:'ضرر كل الأبراج +10%',            max:6, icon:'sword' },
  { key:'range',  name:'نظر أطول',        desc:'مدى كل الأبراج +8%',             max:5, icon:'eye' },
  { key:'gold',   name:'كيس أكبر',        desc:'ذهب البداية +40',                max:6, icon:'coin' },
  { key:'lives',  name:'حصن أعتى',        desc:'أرواح +3 كل مرحلة',              max:5, icon:'heart' },
  { key:'cheap',  name:'سعر أقل',         desc:'ترقية الأبراج أرخص 10%',         max:4, icon:'tag' },
  { key:'cool',   name:'استعداد أسرع',    desc:'تبريد القدرات -12%',             max:4, icon:'bolt' },
  { key:'herohp', name:'أبطال أصلب',      desc:'صحة الأبطال +20%',               max:5, icon:'shield' },
  { key:'soldier',name:'جنود مدربة',      desc:'جنود الثكنة +18% صحة وضرر',      max:5, icon:'helm' }
];

/* ================= الخرائط ================= */
AZ.MAPS = [
  { id:'souq',   name:'طريق السوق',  theme:'day',   seed: 11, points:[[120,-70],[120,280],[360,280],[360,600],[680,600],[680,300],[880,300],[880,900],[620,900],[620,1240],[300,1240],[300,1660]] },
  { id:'gheet',  name:'الغيط',       theme:'day',   seed: 23, points:[[-70,260],[260,260],[260,560],[560,560],[560,260],[820,260],[820,700],[500,700],[500,1080],[820,1080],[820,1660]] },
  { id:'tar3a',  name:'الترعة',      theme:'dusk',  seed: 37, points:[[-70,200],[300,200],[300,520],[120,520],[120,860],[420,860],[420,1200],[180,1200],[180,1500],[620,1500],[620,1120],[860,1120],[860,1660]] },
  { id:'beet',   name:'بيت الحاج',   theme:'dusk',  seed: 41, points:[[-70,300],[700,300],[700,700],[260,700],[260,1080],[820,1080],[820,1420],[420,1420],[420,1660]] },
  { id:'garn',   name:'الجرن',       theme:'day',   seed: 53, points:[[100,-70],[100,260],[460,260],[460,520],[140,520],[140,800],[520,800],[520,1060],[160,1060],[160,1340],[560,1340],[560,1660]] },
  { id:'gezira', name:'جزيرة الطين', theme:'night', seed: 67, points:[[-70,800],[240,800],[240,400],[600,400],[600,760],[860,760],[860,1200],[480,1200],[480,1520],[900,1520],[900,1660]] },
  { id:'mandara',name:'باب المندرة', theme:'day',   seed: 79, points:[[520,-70],[520,320],[220,320],[220,640],[760,640],[760,980],[300,980],[300,1300],[720,1300],[720,1660]] },
  { id:'nakhl',  name:'النخيل',      theme:'dusk',  seed: 83, points:[[-70,1100],[300,1100],[300,760],[60,760],[60,380],[420,380],[420,120],[800,120],[800,560],[1030,560]] },
  { id:'sahra',  name:'الطريق الصحراوي', theme:'night', seed: 97, points:[[-70,480],[360,480],[360,180],[700,180],[700,520],[440,520],[440,900],[860,900],[860,1300],[520,1300],[520,1660]] },
  { id:'kebira', name:'العزبة الكبيرة', theme:'day', seed: 113, points:[[80,-70],[80,240],[900,240],[900,560],[200,560],[200,880],[880,880],[880,1200],[160,1200],[160,1500],[940,1500],[940,1660]] }
];

/* ================= هندسة الطريق ================= */
AZ.pathPoints = function (pts, step) {
  step = step || 7;
  var out = [], i, j, t, t2, t3, p0, p1, p2, p3, x, y, px, py, dx, dy, d, n;
  var P = [pts[0]].concat(pts, [pts[pts.length - 1]]);
  for (i = 1; i < P.length - 2; i++) {
    p0 = P[i - 1]; p1 = P[i]; p2 = P[i + 1]; p3 = P[i + 2];
    n = 24;
    for (j = 0; j < n; j++) {
      t = j / n; t2 = t * t; t3 = t2 * t;
      x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      if (!out.length || Math.abs(x - out[out.length - 1].x) + Math.abs(y - out[out.length - 1].y) > step * 0.55) {
        out.push({ x: x, y: y, d: 0 });
      }
    }
  }
  out.push({ x: pts[pts.length - 1][0], y: pts[pts.length - 1][1], d: 0 });
  d = 0;
  for (i = 1; i < out.length; i++) {
    px = out[i - 1].x; py = out[i - 1].y;
    dx = out[i].x - px; dy = out[i].y - py;
    d += Math.sqrt(dx * dx + dy * dy);
    out[i].d = d;
  }
  out.total = d;
  return out;
};

AZ.distToSeg = function (px, py, ax, ay, bx, by) {
  var vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay;
  var L = vx * vx + vy * vy, t = L ? (wx * vx + wy * vy) / L : 0;
  t = Math.max(0, Math.min(1, t));
  var dx = px - (ax + vx * t), dy = py - (ay + vy * t);
  return Math.sqrt(dx * dx + dy * dy);
};

AZ.distToPath = function (path, x, y) {
  var best = 1e9, i;
  for (i = 1; i < path.length; i++) {
    var d = AZ.distToSeg(x, y, path[i - 1].x, path[i - 1].y, path[i].x, path[i].y);
    if (d < best) best = d;
  }
  return best;
};

AZ.rng = function (seed) {
  var s = seed >>> 0;
  return function () {
    s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
};

/* يبني خريطة كاملة: المسار + أماكن الأبراج + المصايد + الديكور */
AZ.buildMap = function (def) {
  var path = AZ.pathPoints(def.points);
  var rnd = AZ.rng(def.seed);
  var spots = [], decor = [], i, j, ok, tries = 0, x, y, d;

  // أماكن الأبراج: نقاط بعيدة عن الطريق وبعيدة عن بعضها
  while (spots.length < 11 && tries < 4000) {
    tries++;
    x = 70 + rnd() * 860;
    y = 120 + rnd() * 1360;
    d = AZ.distToPath(path, x, y);
    if (d < 92 || d > 205) continue;
    ok = true;
    for (i = 0; i < spots.length; i++) {
      if (Math.hypot(spots[i].x - x, spots[i].y - y) < 118) { ok = false; break; }
    }
    if (!ok) continue;
    spots.push({ x: x, y: y, id: spots.length });
  }

  // المصايد على الطريق
  var traps = [];
  var kinds = ['pit', 'oil', 'pit', 'oil'];
  for (i = 0; i < 4; i++) {
    var frac = 0.22 + i * 0.19;
    var t = path.total * frac;
    var pt = AZ.pointAt(path, t);
    traps.push({ x: pt.x, y: pt.y, t: t, a: pt.a, kind: kinds[i], id: i });
  }

  // الديكور
  var kindsD = ['palm', 'palm', 'house', 'field', 'hay', 'tree', 'rock', 'fence'];
  var count = 34;
  tries = 0;
  while (decor.length < count && tries < 3000) {
    tries++;
    x = 20 + rnd() * 960;
    y = 20 + rnd() * 1560;
    d = AZ.distToPath(path, x, y);
    if (d < 74) continue;
    ok = true;
    for (i = 0; i < spots.length; i++) {
      if (Math.hypot(spots[i].x - x, spots[i].y - y) < 62) { ok = false; break; }
    }
    if (!ok) continue;
    for (i = 0; i < decor.length; i++) {
      if (Math.hypot(decor[i].x - x, decor[i].y - y) < (decor[i].kind === 'field' ? 120 : 78)) { ok = false; break; }
    }
    if (!ok) continue;
    var k = kindsD[Math.floor(rnd() * kindsD.length)];
    decor.push({ kind: k, x: x, y: y, s: 0.75 + rnd() * 0.6, r: (rnd() - 0.5) * 0.5, seed: Math.floor(rnd() * 9999) });
  }
  decor.sort(function (a, b) { return a.y - b.y; });

  return {
    def: def, path: path, total: path.total, spots: spots, traps: traps,
    decor: decor, theme: def.theme, seed: def.seed,
    gate: AZ.pointAt(path, path.total), entry: AZ.pointAt(path, 0)
  };
};

AZ.pointAt = function (path, dist) {
  var lo = 0, hi = path.length - 1, mid;
  if (dist <= 0) return { x: path[0].x, y: path[0].y, a: 0 };
  if (dist >= path.total) {
    var last = path[path.length - 1], prev = path[path.length - 2];
    return { x: last.x, y: last.y, a: Math.atan2(last.y - prev.y, last.x - prev.x) };
  }
  while (lo < hi - 1) {
    mid = (lo + hi) >> 1;
    if (path[mid].d <= dist) lo = mid; else hi = mid;
  }
  var a = path[lo], b = path[hi];
  var seg = b.d - a.d || 1;
  var t = (dist - a.d) / seg;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: Math.atan2(b.y - a.y, b.x - a.x) };
};

/* ================= المراحل ================= */
AZ.LEVEL_NAMES = [
  'أول الطريق','سوق الخميس','ترعة الغربان','بيت الحاج','الجرن','ليل الحصاد','جزيرة الطين','باب المندرة','زارع القصب','الزعيم الأول',
  'طريق الطين','غيط البطيخ','ساقية الحاج','كوبري خشب','غروب العزبة','حوش المواشي','نخيل الغربية','مخزن القمح','سطوح القرية','نص الليل',
  'صهد الظهر','جرن الحجر','عشة الفراخ','مدخل السوق','بيت العمدة','ورشة الحداد','جامع العزبة','حِمة الغربان','تل الرمل','الزعيم الكبير',
  'ريح الخماسين','سيل الترعة','ليل أبو فصادة','دير النخل','شادر البطيخ','طريق الفلاحين','كوم التراب','سور العزبة','مولد سيدي','نص الليل التاني',
  'ضلمة الغيط','مطب الصنابير','حريق الجرن','غارة الجراد','حصن الطين','عاصفة الرمل','دنيا الغربان','باب القبلة','آخر الليل','عزبة السوق'
];

AZ.LEVEL_DESC = {
  1: 'عيّارين بيمشوا على الطريق. ابني برج سهام واحد وشوف شغله.',
  2: 'الشقي بجري بسرعة. برجين أحسن من واحد.',
  3: 'المدرّع درعه تخين على السهام. برج الساحر بيضرب فيه من غير درع.',
  4: 'الغراب بيطير فوق الطريق على طول. الأبراج اللي على الطريق مش هتمنعه.',
  5: 'الحرامي بياخد من ذهبك وهو ماشي. اقتله بسرعة.',
  6: 'المداوي بيشفي اللي حواليه. ابدأ بيه.',
  7: 'الضخم صحة كبيرة وبطيء. جهز مدفع أو ساحر قبل ما يوصل.',
  8: 'ساحر الظلام بيضرب جنودك من بعيد. حط بطل قدامه.',
  9: 'كل حاجة مع بعض. جرب المصايد على الطريق.',
  10: 'الغول جاي في الآخر وبينزّل عياله. استعد.'
};

AZ.wave = function (groups, boss) {
  return { groups: groups || [], boss: boss || null };
};
AZ.g = function (type, count, gap, delay) {
  return { type: type, count: count, gap: gap == null ? 1.1 : gap, delay: delay || 0 };
};

AZ.HAND_WAVES = {
  1: [AZ.wave([AZ.g('bandit', 5, 1.3)]), AZ.wave([AZ.g('bandit', 7, 1.2)]), AZ.wave([AZ.g('bandit', 9, 1.1)], 'chief')],
  2: [AZ.wave([AZ.g('bandit', 6, 1.1), AZ.g('runner', 3, 0.9, 4)]), AZ.wave([AZ.g('runner', 7, 0.7), AZ.g('bandit', 6, 1.2, 1)]), AZ.wave([AZ.g('bandit', 8, 1), AZ.g('runner', 6, 0.8, 5)], 'chief')],
  3: [AZ.wave([AZ.g('bandit', 8, 1), AZ.g('armored', 2, 2, 3)]), AZ.wave([AZ.g('armored', 5, 1.6), AZ.g('runner', 5, 0.8, 2)]), AZ.wave([AZ.g('armored', 7, 1.4), AZ.g('bandit', 8, 1, 2)], 'chief')],
  4: [AZ.wave([AZ.g('bandit', 8, 1), AZ.g('crow', 4, 1.4, 4)]), AZ.wave([AZ.g('crow', 8, 1), AZ.g('runner', 8, 0.7, 2)]), AZ.wave([AZ.g('crow', 9, 0.9), AZ.g('armored', 4, 1.8, 3)], 'croc')],
  5: [AZ.wave([AZ.g('thief', 4, 1.6), AZ.g('bandit', 8, 1)]), AZ.wave([AZ.g('thief', 6, 1.3), AZ.g('runner', 8, 0.7, 2)]), AZ.wave([AZ.g('thief', 7, 1.2), AZ.g('armored', 5, 1.6, 3)], 'chief')],
  6: [AZ.wave([AZ.g('healer', 3, 2), AZ.g('bandit', 9, 1)]), AZ.wave([AZ.g('healer', 4, 1.8), AZ.g('armored', 6, 1.5, 2)]), AZ.wave([AZ.g('healer', 5, 1.6), AZ.g('bandit', 10, 0.9, 1), AZ.g('runner', 6, 0.8, 6)], 'ghoul')],
  7: [AZ.wave([AZ.g('brute', 2, 3), AZ.g('bandit', 8, 1)]), AZ.wave([AZ.g('brute', 3, 2.6), AZ.g('healer', 3, 2, 2)]), AZ.wave([AZ.g('brute', 4, 2.4), AZ.g('armored', 6, 1.4, 3)], 'croc')],
  8: [AZ.wave([AZ.g('warlock', 3, 2), AZ.g('bandit', 9, 1)]), AZ.wave([AZ.g('warlock', 5, 1.7), AZ.g('crow', 6, 1.1, 2)]), AZ.wave([AZ.g('warlock', 6, 1.5), AZ.g('brute', 3, 2.6, 3)], 'hawai')],
  9: [AZ.wave([AZ.g('bandit', 10, 0.9), AZ.g('armored', 5, 1.5, 3), AZ.g('crow', 5, 1.1, 6)]), AZ.wave([AZ.g('thief', 6, 1.2), AZ.g('healer', 4, 1.8, 2), AZ.g('brute', 3, 2.5, 4)]), AZ.wave([AZ.g('warlock', 5, 1.5), AZ.g('runner', 10, 0.6, 2), AZ.g('armored', 6, 1.4, 5)], 'drummer')],
  10: [AZ.wave([AZ.g('bandit', 12, 0.8), AZ.g('armored', 7, 1.3, 3)]), AZ.wave([AZ.g('healer', 5, 1.6), AZ.g('brute', 4, 2.2, 2), AZ.g('crow', 8, 1, 5)]), AZ.wave([AZ.g('warlock', 6, 1.4), AZ.g('thief', 7, 1.1, 2), AZ.g('armored', 8, 1.2, 4)]), AZ.wave([AZ.g('bandit', 12, 0.7), AZ.g('brute', 4, 2, 4)], 'ghoul')]
};

AZ.UNLOCK = [['bandit', 1], ['runner', 2], ['armored', 3], ['crow', 4], ['thief', 5], ['healer', 6], ['brute', 7], ['warlock', 8]];
AZ.WEIGHT = { bandit: 1, runner: 1, armored: 0.5, crow: 0.55, thief: 0.35, healer: 0.24, brute: 0.16, warlock: 0.32 };

AZ.genWaves = function (i) {
  var rnd = AZ.rng(i * 7919 + 13);
  var pool = AZ.UNLOCK.filter(function (u) { return i >= u[1]; }).map(function (u) { return u[0]; });
  var wc = Math.min(8, 4 + Math.floor(i / 4));
  var waves = [];
  for (var k = 0; k < wc; k++) {
    var groups = [];
    var types = [];
    var nTypes = 1 + Math.floor(rnd() * 3);
    while (types.length < nTypes) {
      var pick = pool[Math.floor(rnd() * pool.length)];
      if (types.indexOf(pick) < 0) types.push(pick);
    }
    var base = (6 + i * 0.2) * (0.9 + k * 0.09);
    for (var t = 0; t < types.length; t++) {
      var type = types[t];
      var cnt = Math.max(1, Math.round(base * AZ.WEIGHT[type] * (0.85 + rnd() * 0.4)));
      var gap = type === 'brute' ? 2.4 : (type === 'runner' ? 0.75 : 1.15);
      groups.push(AZ.g(type, cnt, gap, t * 1.6));
    }
    var isLast = (k === wc - 1);
    waves.push(AZ.wave(groups, isLast ? AZ.BOSS_ORDER[(i - 1) % AZ.BOSS_ORDER.length] : null));
  }
  // موجات الزعماء الكبار كل عشر مراحل
  if (i % 10 === 0) waves[waves.length - 1].elite = true;
  return waves;
};

AZ.buildLevel = function (i) {
  var mapIdx = (i - 1) % AZ.MAPS.length;
  var waves = AZ.HAND_WAVES[i] || AZ.genWaves(i);
  return {
    n: i,
    name: AZ.LEVEL_NAMES[i - 1] || ('مرحلة ' + i),
    mapIdx: mapIdx,
    gold: Math.min(520, 260 + i * 9),
    lives: 20,
    waves: waves,
    desc: AZ.LEVEL_DESC[i] || (i > 10 ? 'موجات أقوى وزعيم جديد. راجع أبراجك قبل ما تبدأ.' : ''),
    hpMul: 1 + (i - 1) * 0.062,
    goldMul: 1 + (i - 1) * 0.06,
    speedMul: 1 + Math.min(0.3, (i - 1) * 0.009)
  };
};

AZ.LEVELS = [];
for (var _i = 1; _i <= 50; _i++) AZ.LEVELS.push(AZ.buildLevel(_i));

AZ._maps = {};
AZ.getMap = function (idx) {
  if (!AZ._maps[idx]) AZ._maps[idx] = AZ.buildMap(AZ.MAPS[idx]);
  return AZ._maps[idx];
};
