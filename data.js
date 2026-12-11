'use strict';
/* ============================================================
   حرب الفلاحين — البيانات
   كل الأرقام في وحدات بيكسل الشاشة المنطقية (البلاطة = 18)
   ============================================================ */
var AZ = {};

AZ.TILE = 18;
AZ.COLS = 12;
AZ.ROWS = 18;
AZ.W = AZ.COLS * AZ.TILE;   /* 216 */
AZ.H = AZ.ROWS * AZ.TILE;   /* 324 */

/* ---------- لوحة الألوان ---------- */
AZ.PAL = {
  ink:   '#1b1220', ink2: '#2c1e2b', ink3: '#3d2a3a',
  sand1: '#efd39a', sand2: '#e0b978', sand3: '#c99a5b', sand4: '#a97a44',
  sand5: '#845a33', sand6: '#5f4126',
  gr1:   '#a7cf62', gr2:   '#7fb04a', gr3:   '#5b8c3c', gr4:   '#3d6b31', gr5: '#294c28',
  sk1:   '#f4cba2', sk2:   '#dda87b', sk3:   '#b97e52', sk4:   '#8a5a38', sk5: '#5e3c26',
  cream: '#f6ecd2', cream2:'#dccaa4', cream3:'#b8a27c',
  red:   '#c8392b', red2:  '#96261d', red3:  '#61170f',
  blu:   '#3f6f96', blu2:  '#2a4d6b', blu3:  '#1b3348',
  org:   '#e0872b', org2:  '#b05f18', org3:  '#7a3f0e',
  tel:   '#3f9a8c', tel2:  '#2a6d63', tel3:  '#1b4a43',
  pur:   '#7a4a8c', pur2:  '#573368', pur3:  '#381f47',
  gold:  '#f2bd45', gold2: '#c48f1e', gold3: '#8a6110',
  steel: '#c3cbd3', steel2:'#8b98a4', steel3:'#5b6875',
  white: '#fbf7ea', grey:  '#8e8399', grey2: '#5d5468',
  wood:  '#8a5a34', wood2: '#6a4224', wood3: '#472b17',
  fire:  '#ffb020', fire2: '#f26d1c', ember: '#ffe28a',
  water: '#4a8fb0', water2:'#2f6885'
};

/* ---------- الأبراج ---------- */
AZ.TOWERS = {
  archer: {
    key:'archer', name:'برج سهام', short:'سهام', icon:'archer',
    desc:'رامي قاعد فوق برج خشب. سهام سريعة على هدف واحد.',
    costs:[60, 70, 110],
    lv:[
      {dmg:10, rate:1.15, range:64, pspeed:190},
      {dmg:17, rate:1.3,  range:72, pspeed:210},
      {dmg:26, rate:1.45, range:80, pspeed:230, double:0.35}
    ]
  },
  bomb: {
    key:'bomb', name:'برج قنابل', short:'قنابل', icon:'bomb',
    desc:'مدفع بارود. قنبلة واحدة تضرب كذا عدو في دايرة، بس بطيء.',
    costs:[95, 105, 150],
    lv:[
      {dmg:18, rate:0.6, range:56, pspeed:120, splash:26},
      {dmg:29, rate:0.65, range:62, pspeed:130, splash:30},
      {dmg:44, rate:0.7, range:68, pspeed:140, splash:34}
    ]
  },
  mage: {
    key:'mage', name:'برج ساحر', short:'ساحر', icon:'mage',
    desc:'ضرب سحري بيتجاهل الدروع، وبيبطّأ الأعداء من التانية.',
    costs:[85, 95, 140],
    lv:[
      {dmg:14, rate:0.85, range:60, pspeed:150, magic:true},
      {dmg:22, rate:0.9,  range:66, pspeed:160, magic:true, slow:0.18},
      {dmg:32, rate:0.95, range:72, pspeed:170, magic:true, slow:0.3, chain:1}
    ]
  },
  barracks: {
    key:'barracks', name:'برج ثكنة', short:'ثكنة', icon:'barracks',
    desc:'بيطلّع عساكر بيقفوا على الطريق ويستقبلوا الأعداء.',
    costs:[80, 95, 135],
    lv:[
      {count:3, shp:46, sdmg:7,  srate:1.0,  srange:26, respawn:9,  range:52},
      {count:3, shp:70, sdmg:11, srate:1.05, srange:28, respawn:8,  range:56},
      {count:4, shp:98, sdmg:16, srate:1.1,  srange:30, respawn:7,  range:60, armor:2}
    ]
  }
};
AZ.TOWER_ORDER = ['archer','bomb','mage','barracks'];

/* ---------- الأبطال ---------- */
AZ.HEROES = {
  sha3rawy: { id:'sha3rawy', name:'الشعراوي', role:'العملاق', cost:130, art:'sha3rawy',
    desc:'ضخم وأصلع ودقنه كبيرة. بيكسر كل حاجة بإيده، وبيصد الضرب بجسمه.',
    hp:900, dmg:34, rate:0.85, range:26, melee:true, armor:3,
    ult:{name:'زلزلة', cd:22, desc:'بيرزع الأرض: ضرر كبير وصدمة لكل اللي حواليه.', radius:56, dmg:150, stun:1.4} },
  mohamed: { id:'mohamed', name:'محمد السيد', role:'السيف', cost:115, art:'mohamed',
    desc:'نحيف، سيجارة في بقه وسيف بيقطع بيه. سريع جدًا في الضرب.',
    hp:560, dmg:22, rate:1.9, range:28, melee:true, poison:8,
    ult:{name:'سحابة كيمياء', cd:18, desc:'سحابة سامة بتفضل تأكل في الأعداء ٦ ثواني.', radius:44, dps:26, dur:6} },
  mazen: { id:'mazen', name:'مازن', role:'المخترع', cost:125, art:'mazen',
    desc:'شاب مبتسم ماسك موبايله. بينزّل وحوش صغيرة بتضرب معاه.',
    hp:480, dmg:14, rate:1.1, range:78, ranged:true, minions:2, mhp:70, mdmg:9,
    ult:{name:'الوحش الكبير', cd:24, desc:'بينزّل وحش ضخم بيحارب معاه ١٥ ثانية.', dur:15} },
  khaled: { id:'khaled', name:'خالد الوزير', role:'السريع', cost:125, art:'khaled',
    desc:'أسمر وسريع جدًا، بيرمي قنابل بتفرقع في دايرة.',
    hp:500, dmg:26, rate:0.95, range:86, ranged:true, splash:26, speed:1,
    ult:{name:'وابل قنابل', cd:20, desc:'بيرمي وابل قنابل على منطقة واسعة.', radius:58, dmg:130} },
  mahrous: { id:'mahrous', name:'الحاج محروس', role:'الفلاح', cost:110, art:'mahrous',
    desc:'فلاح كبير بفأس. بيضرب كذا عدو مرة واحدة وبيبطّأهم.',
    hp:760, dmg:30, rate:1.0, range:30, melee:true, cleave:3, slow:0.2,
    ult:{name:'خندق', cd:20, desc:'بيحفر خندق بيوقّف الأعداء ويأكل فيهم.', radius:52, dmg:90, slowT:4} },
  nour: { id:'nour', name:'نور', role:'البيطرية', cost:115, art:'nour',
    desc:'بتشفي الجنود والأبطال اللي حوالينها وبتضرب من بعيد.',
    hp:520, dmg:16, rate:1.05, range:74, ranged:true, heal:12, healRange:52,
    ult:{name:'علاج جماعي', cd:22, desc:'بتشفي كل الجنود والأبطال على الخريطة.', healAll:200} },
  abbas: { id:'abbas', name:'عباس', role:'المدرّس', cost:115, art:'abbas',
    desc:'مدرّس بيرمي كتب على الأعداء من مسافة بعيدة، وبيرجعهم لورا.',
    hp:540, dmg:24, rate:0.9, range:92, ranged:true, magic:true, knock:7,
    ult:{name:'عاصفة كتب', cd:19, desc:'بيقلب شنطة الكتب على الأعداء في دايرة واسعة.', radius:54, dmg:110, knock:14} }
};
AZ.HERO_ORDER = ['sha3rawy','mohamed','mazen','khaled','mahrous','nour','abbas'];

/* ---------- الأعداء ---------- */
AZ.ENEMIES = {
  bandit:  {key:'bandit', name:'عيّار',    hp:36,  speed:24, armor:0, gold:5,  lives:1, size:11, art:'bandit'},
  runner:  {key:'runner', name:'شقي',      hp:26,  speed:44, armor:0, gold:5,  lives:1, size:10, art:'runner'},
  armored: {key:'armored',name:'مدرّع',    hp:68,  speed:20, armor:2, gold:9,  lives:1, size:12, art:'armored'},
  crow:    {key:'crow',   name:'غراب',     hp:30,  speed:36, armor:0, gold:6,  lives:1, size:10, art:'crow', flying:true},
  thief:   {key:'thief',  name:'حرامي',    hp:52,  speed:30, armor:1, gold:9,  lives:1, size:11, art:'thief', steal:5},
  healer:  {key:'healer', name:'مداوي',    hp:64,  speed:19, armor:1, gold:11, lives:1, size:11, art:'healer', heal:5, healRange:34},
  brute:   {key:'brute',  name:'ضخم',      hp:190, speed:15, armor:2, gold:20, lives:2, size:15, art:'brute'},
  warlock: {key:'warlock',name:'ساحر ظلام',hp:74,  speed:20, armor:2, gold:13, lives:1, size:11, art:'warlock', bolt:{dmg:9, range:52, rate:0.9}}
};
AZ.ENEMY_ORDER = ['bandit','runner','armored','crow','thief','healer','brute','warlock'];

AZ.BOSSES = {
  chief:  {key:'chief',  name:'زعيم القطاع', hp:520, speed:17, armor:2,  gold:70, lives:3, size:17, art:'chief',  power:'split',  pdesc:'بيتقسم لعيّارين لما يموت'},
  croc:   {key:'croc',   name:'التمساح',     hp:760, speed:19, armor:6,  gold:85, lives:3, size:18, art:'croc',   power:'regen',  pdesc:'بيرجع صحة وهو ماشي'},
  ghoul:  {key:'ghoul',  name:'الغول',       hp:950, speed:16, armor:4,  gold:90, lives:3, size:19, art:'ghoul',  power:'summon', pdesc:'بينزّل عياله على الطريق'},
  hawk:   {key:'hawk',   name:'صقر الظلام',  hp:700, speed:30, armor:4,  gold:85, lives:3, size:17, art:'hawk',   power:'dive',   pdesc:'بيطير بسرعة وبيهجم على الأبطال'},
  drummer:{key:'drummer',name:'الطبال',      hp:820, speed:18, armor:5,  gold:85, lives:3, size:18, art:'drummer',power:'haste',  pdesc:'بيسرّع كل الأعداء اللي حواليه'},
  hawai:  {key:'hawai',  name:'الحاوي',      hp:680, speed:21, armor:3,  gold:95, lives:3, size:17, art:'hawai',  power:'curse',  pdesc:'بيشلّ أقرب برج شوية'}
};
AZ.BOSS_ORDER = ['chief','croc','ghoul','hawk','drummer','hawai'];

/* ---------- القدرات ---------- */
AZ.POWERS = {
  bolt:    {key:'bolt',    name:'صاعقة', cd:26, radius:46, dmg:110, desc:'صاعقة بتنزل على مكان تختاره وتضرب اللي حواليه.'},
  freeze:  {key:'freeze',  name:'تجميد', cd:32, slow:0.75, dur:4.5, desc:'بيجمّد كل الأعداء على الخريطة ٤ ثواني ونص.'},
  falcon:  {key:'falcon',  name:'الصقر',  cd:40, dur:14, dps:26, desc:'صقر بيطير فوق الخريطة وبيضرب أي عدو ١٤ ثانية.'}
};
AZ.POWER_ORDER = ['bolt','freeze','falcon'];

/* ---------- المصايد ---------- */
AZ.TRAPS = {
  spikes: {key:'spikes', name:'أشواك', cost:40, max:3, hits:7, dmg:26, desc:'بتنزل على الطريق وتوجع كل عدو يعدي عليها ٧ مرات.'},
  tar:    {key:'tar',    name:'زفت',   cost:35, max:3, dur:26, slow:0.55, desc:'بقعة زفت بتبطّأ كل عدو يعدي عليها ٢٦ ثانية.'}
};
AZ.TRAP_ORDER = ['spikes','tar'];

/* ---------- الترقيات الدائمة ---------- */
AZ.UPGRADES = [
  {key:'dmg',    name:'إيد أقوى',     desc:'ضرر كل الأبراج +١٢٪',        max:6},
  {key:'range',  name:'نظر أطول',     desc:'مدى كل الأبراج +٨٪',         max:5},
  {key:'gold',   name:'كيس أكبر',     desc:'ذهب البداية +٤٠',            max:6},
  {key:'lives',  name:'حصن أعتى',     desc:'أرواح +٢ كل مرحلة',          max:5},
  {key:'cheap',  name:'سعر أقل',      desc:'ترقية الأبراج أرخص ١٠٪',     max:4},
  {key:'cool',   name:'استعداد أسرع', desc:'تبريد القدرات −١٢٪',         max:4},
  {key:'herohp', name:'أبطال أصلب',   desc:'صحة الأبطال +٢٠٪',           max:5},
  {key:'soldier',name:'جنود مدربة',   desc:'جنود الثكنة +١٨٪',           max:5}
];

/* ---------- الخرائط ---------- */
AZ.MAPS = [
  {id:'souq',    name:'طريق السوق',     theme:'day',   seed:11,
   pts:[[-1,2],[9,2],[9,6],[2,6],[2,10],[10,10],[10,14],[3,14],[3,18]]},
  {id:'gheet',   name:'الغيط',          theme:'day',   seed:23,
   pts:[[-1,15],[7,15],[7,11],[1,11],[1,7],[9,7],[9,3],[3,3],[3,-1]]},
  {id:'tar3a',   name:'الترعة',         theme:'dusk',  seed:37,
   pts:[[12,1],[5,1],[5,5],[1,5],[1,9],[8,9],[8,13],[2,13],[2,17],[10,17],[10,18]]},
  {id:'beet',    name:'بيت الحاج',      theme:'dusk',  seed:41,
   pts:[[-1,16],[4,16],[4,12],[10,12],[10,8],[5,8],[5,4],[11,4],[11,1],[1,1],[1,-1]]},
  {id:'garn',    name:'الجرن',          theme:'day',   seed:53,
   pts:[[-1,3],[3,3],[3,7],[8,7],[8,3],[11,3],[11,11],[6,11],[6,15],[1,15],[1,18]]},
  {id:'gezira',  name:'جزيرة الطين',    theme:'night', seed:67,
   pts:[[6,-1],[6,4],[2,4],[2,8],[9,8],[9,12],[3,12],[3,16],[8,16],[8,18]]},
  {id:'mandara', name:'باب المندرة',    theme:'day',   seed:79,
   pts:[[12,14],[8,14],[8,10],[3,10],[3,14],[1,14],[1,6],[5,6],[5,2],[9,2],[9,-1]]},
  {id:'nakhl',   name:'النخيل',         theme:'dusk',  seed:83,
   pts:[[3,-1],[3,3],[8,3],[8,7],[4,7],[4,11],[10,11],[10,15],[2,15],[2,18]]},
  {id:'sahra',   name:'الطريق الصحراوي',theme:'night', seed:97,
   pts:[[-1,6],[2,6],[2,2],[7,2],[7,6],[10,6],[10,10],[5,10],[5,14],[1,14],[1,17],[8,17],[8,18]]},
  {id:'kebira',  name:'العزبة الكبيرة', theme:'dusk',  seed:113,
   pts:[[-1,1],[10,1],[10,5],[1,5],[1,9],[10,9],[10,13],[1,13],[1,17],[11,17],[11,18]]}
];

AZ.LEVEL_NAMES = [
  'أول الطريق','سوق الخميس','ترعة الغربان','بيت الحاج','الجرن','ليل الحصاد','جزيرة الطين','باب المندرة','زارع القصب','الزعيم الأول',
  'طريق الطين','غيط البطيخ','ساقية الحاج','كوبري خشب','غروب العزبة','حوش المواشي','نخيل الغربية','مخزن القمح','سطوح القرية','نص الليل',
  'صهد الظهر','جرن الحجر','عشة الفراخ','مدخل السوق','بيت العمدة','ورشة الحداد','جامع العزبة','حِمة الغربان','تل الرمل','الزعيم الكبير',
  'ريح الخماسين','سيل الترعة','ليل أبو فصادة','دير النخل','شادر البطيخ','طريق الفلاحين','كوم التراب','سور العزبة','مولد سيدي','نص الليل التاني',
  'ضلمة الغيط','مطب الصنابير','حريق الجرن','غارة الجراد','حصن الطين','عاصفة الرمل','دنيا الغربان','باب القبلة','آخر الليل','عزبة السوق'
];

AZ.LEVEL_TIP = {
  1:'عيّارين بيمشوا على الطريق. ابنِ برج سهام جنب الطريق قبل ما يوصلوا — الأبراج مبتتحطش على الطريق نفسه.',
  2:'الشقي بيجري بسرعة. برجين أحسن من واحد.',
  3:'المدرّع درعه تخين على السهام. برج الساحر بيضرب فيه من غير درع.',
  4:'الغراب بيطير. الأبراج اللي على الأرض بتمسكه عادي، بس هو سريع.',
  5:'الحرامي بياخد من ذهبك وهو ماشي. اقتله بسرعة.',
  6:'المداوي بيشفي اللي حواليه. ابدأ بيه.',
  7:'الضخم صحة كبيرة وبطيء. جهّز قنابل قبل ما يوصل.',
  8:'ساحر الظلام بيضرب جنودك من بعيد. حط بطل قدامه.',
  9:'كل حاجة مع بعض. جرّب المصايد على الطريق.',
  10:'الزعيم جاي في الآخر. وفّر قدراتك ليه.'
};

/* ---------- مساعدات ---------- */
AZ.rng = function (seed) {
  var s = seed >>> 0;
  return function () {
    s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
};

/* يحوّل نقاط البلاط لعقد مسار + خلايا المسار */
AZ.buildPath = function (pts) {
  var cells = [], nodes = [], i, j, a, b, c, r, step;
  for (i = 0; i < pts.length; i++) nodes.push({c:pts[i][0], r:pts[i][1]});
  for (i = 1; i < nodes.length; i++) {
    a = nodes[i-1]; b = nodes[i];
    step = (b.c > a.c ? 1 : b.c < a.c ? -1 : 0);
    if (step) { for (c = a.c; step > 0 ? c <= b.c : c >= b.c; c += step) cells.push({c:c, r:a.r}); }
    else {
      step = (b.r > a.r ? 1 : -1);
      for (r = a.r; step > 0 ? r <= b.r : r >= b.r; r += step) cells.push({c:a.c, r:r});
    }
  }
  /* مركز كل بلاطة كعقدة مسار، مع حذف المكرر */
  var nodes2 = [], seen = {};
  for (i = 0; i < cells.length; i++) {
    var k = cells[i].c + ',' + cells[i].r;
    if (seen[k]) continue;
    seen[k] = 1;
    nodes2.push({x: cells[i].c * AZ.TILE + AZ.TILE/2, y: cells[i].r * AZ.TILE + AZ.TILE/2, c: cells[i].c, r: cells[i].r});
  }
  var total = 0;
  for (i = 0; i < nodes2.length; i++) {
    if (i) {
      total += Math.abs(nodes2[i].x - nodes2[i-1].x) + Math.abs(nodes2[i].y - nodes2[i-1].y);
    }
    nodes2[i].d = total;
  }
  return {cells: cells, nodes: nodes2, total: total, cellSet: seen};
};

AZ.pointAt = function (path, dist) {
  var n = path.nodes;
  if (dist <= 0) return {x:n[0].x, y:n[0].y, a:0};
  if (dist >= path.total) {
    var L = n[n.length-1], P = n[n.length-2] || L;
    return {x:L.x, y:L.y, a:Math.atan2(L.y-P.y, L.x-P.x)};
  }
  var lo = 0, hi = n.length - 1, mid;
  while (lo < hi - 1) { mid = (lo + hi) >> 1; if (n[mid].d <= dist) lo = mid; else hi = mid; }
  var a = n[lo], b = n[hi], seg = (b.d - a.d) || 1, t = (dist - a.d) / seg;
  return {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: Math.atan2(b.y - a.y, b.x - a.x)};
};

AZ.distToPath = function (path, x, y) {
  var best = 1e9, n = path.nodes, i, dx, dy;
  for (i = 0; i < n.length; i++) {
    dx = n[i].x - x; dy = n[i].y - y;
    var d = dx*dx + dy*dy;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
};

/* ---------- بناء الخريطة (مسار + أماكن + ديكور) ---------- */
/* ---------- مسار متغير: الأبراج بتقفل البلاطات والأعداء بتدوّر ---------- */
AZ.pathFromCells = function (cells) {
  var nodes = [], seen = {}, total = 0, i;
  for (i = 0; i < cells.length; i++) {
    var k = cells[i].c + ',' + cells[i].r;
    if (seen[k]) continue;
    seen[k] = 1;
    nodes.push({x: cells[i].c * AZ.TILE + AZ.TILE / 2, y: cells[i].r * AZ.TILE + AZ.TILE / 2, c: cells[i].c, r: cells[i].r});
  }
  for (i = 0; i < nodes.length; i++) {
    if (i) total += Math.abs(nodes[i].x - nodes[i - 1].x) + Math.abs(nodes[i].y - nodes[i - 1].y);
    nodes[i].d = total;
  }
  return {cells: cells, nodes: nodes, total: total, cellSet: seen};
};

AZ.astarCells = function (map, blocked) {
  var COLS = AZ.COLS, ROWS = AZ.ROWS, band = map.band, cells = map.path.cells, i;
  var inside = function (c, r) { return c >= 0 && c < COLS && r >= 0 && r < ROWS; };
  /* أول وآخر بلاطة جوه الخريطة (البداية والنهاية بره الحواف) */
  var si = -1, ei = -1;
  for (i = 0; i < cells.length; i++) { if (inside(cells[i].c, cells[i].r)) { if (si < 0) si = i; ei = i; } }
  if (si < 0) return null;
  var sc = cells[si].c, sr = cells[si].r, ec = cells[ei].c, er = cells[ei].r;
  var key = function (c, r) { return c + ',' + r; };
  var gsc = {}, prev = {}, open = [{c: sc, r: sr}], guard = 0;
  gsc[key(sc, sr)] = 0;
  var D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var done = false;
  while (open.length && guard++ < 20000) {
    var bi = 0, bf = 1e9;
    for (i = 0; i < open.length; i++) {
      var f = gsc[key(open[i].c, open[i].r)] + Math.abs(open[i].c - ec) + Math.abs(open[i].r - er);
      if (f < bf) { bf = f; bi = i; }
    }
    var cur = open.splice(bi, 1)[0];
    if (cur.c === ec && cur.r === er) { done = true; break; }
    for (var d = 0; d < 4; d++) {
      var nc = cur.c + D[d][0], nr = cur.r + D[d][1];
      if (!inside(nc, nr)) continue;
      var k = key(nc, nr);
      if (!band[k]) continue;                      /* المشي جوه ممر الطريق بس */
      if (blocked[k] && !(nc === ec && nr === er)) continue;
      var stepCost = map.path.cellSet[k] ? 1 : 60;  /* يفضل يمشي على الطريق الأصلي — اللفة لازم تكون أرخص */
      var ng = gsc[key(cur.c, cur.r)] + stepCost;
      if (gsc[k] !== undefined && ng >= gsc[k]) continue;
      gsc[k] = ng; prev[k] = cur;
      open.push({c: nc, r: nr});
    }
  }
  if (!done) return null;
  var mid = [], node = {c: ec, r: er}, guard2 = 0;
  while (node && guard2++ < 4000) {
    mid.unshift({c: node.c, r: node.r});
    node = prev[key(node.c, node.r)];
  }
  /* نرجّع البداية والنهاية اللي بره الحواف زي ما كانت */
  var out = cells.slice(0, si).concat(mid, cells.slice(ei + 1));
  return out;
};

/* مفيش جيب مقفول: أي جزء من الطريق لازم يفضل موصول بالبداية والنهاية */
AZ.noPockets = function (map, blocked) {
  var COLS = AZ.COLS, ROWS = AZ.ROWS, band = map.band;
  var D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function flood(c0, r0) {
    var seen = {}, st = [[c0, r0]];
    seen[c0 + ',' + r0] = 1;
    while (st.length) {
      var n = st.pop();
      for (var d = 0; d < 4; d++) {
        var nc = n[0] + D[d][0], nr = n[1] + D[d][1];
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        var k = nc + ',' + nr;
        if (seen[k] || blocked[k] || !band[k]) continue;
        seen[k] = 1; st.push([nc, nr]);
      }
    }
    return seen;
  }
  var cells = map.path.cells, i, si = null, ei = null;
  for (i = 0; i < cells.length; i++) {
    if (cells[i].c >= 0 && cells[i].c < COLS && cells[i].r >= 0 && cells[i].r < ROWS) {
      if (!si) si = cells[i]; ei = cells[i];
    }
  }
  if (!si) return false;
  var fromS = flood(si.c, si.r), fromE = flood(ei.c, ei.r);
  for (i = 0; i < cells.length; i++) {
    var c = cells[i].c, r = cells[i].r;
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
    var k2 = c + ',' + r;
    if (blocked[k2]) continue;
    if (!fromS[k2] || !fromE[k2]) return false;
  }
  return true;
};

/* أقرب نقطة على المسار (عشان الأعداء اللي ماشية تلاقي مكانها بعد التغيير) */
AZ.projectOnPath = function (path, x, y) {
  var n = path.nodes, best = 1e9, bestD = 0, i;
  for (i = 1; i < n.length; i++) {
    var ax = n[i - 1].x, ay = n[i - 1].y, bx = n[i].x, by = n[i].y;
    var dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    var t = len2 ? ((x - ax) * dx + (y - ay) * dy) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    var px = ax + dx * t, py = ay + dy * t;
    var dd = (px - x) * (px - x) + (py - y) * (py - y);
    if (dd < best) { best = dd; bestD = n[i - 1].d + (n[i].d - n[i - 1].d) * t; }
  }
  return bestD;
};

AZ.buildMap = function (def) {
  var path = AZ.buildPath(def.pts);
  var rnd = AZ.rng(def.seed);
  var spots = [], props = [], i, c, r, x, y, key;

  /* أماكن الأبراج: بلاطات فاضية ملاصقة للطريق */
  var near = {};
  for (i = 0; i < path.cells.length; i++) {
    c = path.cells[i].c; r = path.cells[i].r;
    for (var dc = -1; dc <= 1; dc++) for (var dr = -1; dr <= 1; dr++) {
      if (!dc && !dr) continue;
      var cc = c + dc, rr = r + dr;
      if (cc < 0 || cc >= AZ.COLS || rr < 0 || rr >= AZ.ROWS) continue;
      near[cc + ',' + rr] = 1;
    }
  }
  for (key in near) {
    if (path.cellSet[key]) continue;
    var p = key.split(',');
    spots.push({c: +p[0], r: +p[1], x: +p[0]*AZ.TILE + AZ.TILE/2, y: +p[1]*AZ.TILE + AZ.TILE/2});
  }

  /* ممر المشي: بلاطات الطريق + البلاطات الملاصقة لها (مكان الأبراج) */
  var band = {};
  for (key in path.cellSet) band[key] = 1;
  for (i = 0; i < spots.length; i++) band[spots[i].c + ',' + spots[i].r] = 1;

  /* ديكور على البلاطات البعيدة عن الطريق */
  var kinds = ['palm','palm','house','field','hay','bush','rock','palm','field','house'];
  var tries = 0;
  var spotSet = {};
  for (i = 0; i < spots.length; i++) spotSet[spots[i].c + ',' + spots[i].r] = 1;
  while (props.length < 26 && tries < 900) {
    tries++;
    c = Math.floor(rnd() * AZ.COLS); r = Math.floor(rnd() * AZ.ROWS);
    key = c + ',' + r;
    if (path.cellSet[key] || spotSet[key]) continue;
    var tooClose = false;
    for (i = 0; i < props.length; i++) {
      if (Math.abs(props[i].c - c) <= 1 && Math.abs(props[i].r - r) <= 1) { tooClose = true; break; }
    }
    if (tooClose) continue;
    var k = kinds[Math.floor(rnd() * kinds.length)];
    props.push({kind:k, c:c, r:r, x:c*AZ.TILE + AZ.TILE/2, y:r*AZ.TILE + AZ.TILE/2, seed:Math.floor(rnd()*9999)});
  }
  props.sort(function (a, b) { return a.y - b.y; });

  return {def:def, path:path, spots:spots, props:props, band:band, theme:def.theme, seed:def.seed,
          entry: AZ.pointAt(path, 0), exit: AZ.pointAt(path, path.total)};
};

/* ---------- الموجات ---------- */
AZ.wave = function (groups, boss, elite) { return {groups:groups || [], boss:boss || null, elite: !!elite}; };
AZ.g = function (type, count, gap, delay) { return {type:type, count:count, gap:gap == null ? 1.2 : gap, delay:delay || 0}; };

AZ.HAND_WAVES = {
  1: [AZ.wave([AZ.g('bandit',5,1.5)]), AZ.wave([AZ.g('bandit',7,1.3)]), AZ.wave([AZ.g('bandit',9,1.2)],'chief')],
  2: [AZ.wave([AZ.g('bandit',6,1.2), AZ.g('runner',3,1.0,4)]), AZ.wave([AZ.g('runner',7,0.8), AZ.g('bandit',6,1.3,1)]), AZ.wave([AZ.g('bandit',8,1.1), AZ.g('runner',6,0.9,5)],'chief')],
  3: [AZ.wave([AZ.g('bandit',8,1.1), AZ.g('armored',2,2.2,3)]), AZ.wave([AZ.g('armored',5,1.8), AZ.g('runner',5,0.9,2)]), AZ.wave([AZ.g('armored',7,1.6), AZ.g('bandit',8,1.1,2)],'chief')],
  4: [AZ.wave([AZ.g('bandit',8,1.1), AZ.g('crow',4,1.6,4)]), AZ.wave([AZ.g('crow',8,1.1), AZ.g('runner',8,0.8,2)]), AZ.wave([AZ.g('crow',9,1.0), AZ.g('armored',4,2.0,3)],'croc')],
  5: [AZ.wave([AZ.g('thief',4,1.8), AZ.g('bandit',8,1.1)]), AZ.wave([AZ.g('thief',6,1.5), AZ.g('runner',8,0.8,2)]), AZ.wave([AZ.g('thief',7,1.3), AZ.g('armored',5,1.8,3)],'chief')],
  6: [AZ.wave([AZ.g('healer',3,2.2), AZ.g('bandit',9,1.1)]), AZ.wave([AZ.g('healer',4,2.0), AZ.g('armored',6,1.7,2)]), AZ.wave([AZ.g('healer',5,1.8), AZ.g('bandit',10,1.0,1), AZ.g('runner',6,0.9,6)],'ghoul')],
  7: [AZ.wave([AZ.g('brute',2,3.2), AZ.g('bandit',8,1.1)]), AZ.wave([AZ.g('brute',3,2.8), AZ.g('healer',3,2.2,2)]), AZ.wave([AZ.g('brute',4,2.6), AZ.g('armored',6,1.6,3)],'croc')],
  8: [AZ.wave([AZ.g('warlock',3,2.2), AZ.g('bandit',9,1.1)]), AZ.wave([AZ.g('warlock',5,1.9), AZ.g('crow',6,1.2,2)]), AZ.wave([AZ.g('warlock',6,1.7), AZ.g('brute',3,2.8,3)],'hawai')],
  9: [AZ.wave([AZ.g('bandit',10,1.0), AZ.g('armored',5,1.7,3), AZ.g('crow',5,1.2,6)]), AZ.wave([AZ.g('thief',6,1.4), AZ.g('healer',4,2.0,2), AZ.g('brute',3,2.8,4)]), AZ.wave([AZ.g('warlock',5,1.7), AZ.g('runner',10,0.7,2), AZ.g('armored',6,1.6,5)],'drummer')],
  10:[AZ.wave([AZ.g('bandit',12,0.9), AZ.g('armored',7,1.5,3)]), AZ.wave([AZ.g('healer',5,1.8), AZ.g('brute',4,2.4,2), AZ.g('crow',8,1.1,5)]), AZ.wave([AZ.g('warlock',6,1.6), AZ.g('thief',7,1.2,2), AZ.g('armored',8,1.4,4)]), AZ.wave([AZ.g('bandit',12,0.8), AZ.g('brute',4,2.2,4)],'ghoul',true)]
};

AZ.UNLOCK = [['bandit',1],['runner',2],['armored',3],['crow',4],['thief',5],['healer',6],['brute',7],['warlock',8]];
AZ.WEIGHT = {bandit:1, runner:1, armored:0.55, crow:0.6, thief:0.4, healer:0.28, brute:0.18, warlock:0.36};

AZ.genWaves = function (i) {
  var rnd = AZ.rng(i * 7919 + 13);
  var pool = AZ.UNLOCK.filter(function (u) { return i >= u[1]; }).map(function (u) { return u[0]; });
  var wc = Math.min(8, 4 + Math.floor(i / 4));
  var waves = [], k, t, groups, types, pick, base, cnt, gap, type;
  for (k = 0; k < wc; k++) {
    groups = []; types = [];
    var nTypes = 1 + Math.floor(rnd() * 3);
    while (types.length < nTypes) {
      pick = pool[Math.floor(rnd() * pool.length)];
      if (types.indexOf(pick) < 0) types.push(pick);
    }
    base = (AZ.TUNE.baseA + i * AZ.TUNE.baseB) * (0.55 + k * 0.13);
    for (t = 0; t < types.length; t++) {
      type = types[t];
      cnt = Math.max(1, Math.min(14, Math.round(base * AZ.WEIGHT[type] * (0.85 + rnd() * 0.4))));
      gap = type === 'brute' ? 2.6 : (type === 'runner' ? 0.85 : 1.25);
      groups.push(AZ.g(type, cnt, gap, t * 1.7));
    }
    waves.push(AZ.wave(groups, (k === wc - 1) ? AZ.BOSS_ORDER[(i - 1) % AZ.BOSS_ORDER.length] : null, false));
  }
  if (i % 10 === 0) waves[waves.length - 1].elite = true;
  return waves;
};

AZ.TUNE = {hpMul:0.22, baseA:5.5, baseB:0.42, goldA:250, goldB:11, goldMax:820};

AZ.buildLevel = function (i) {
  var mapIdx = (i - 1) % AZ.MAPS.length;
  return {
    n: i,
    name: AZ.LEVEL_NAMES[i-1] || ('مرحلة ' + i),
    mapIdx: mapIdx,
    map: AZ.MAPS[mapIdx],
    gold: Math.min(AZ.TUNE.goldMax, AZ.TUNE.goldA + i * AZ.TUNE.goldB),
    lives: 22,
    waves: AZ.HAND_WAVES[i] || AZ.genWaves(i),
    tip: AZ.LEVEL_TIP[i] || (i > 10 ? 'موجات أقوى وزعيم جديد. راجع أبراجك قبل ما تبدأ.' : ''),
    hpMul: 1 + (i - 1) * AZ.TUNE.hpMul,
    goldMul: 1 + (i - 1) * 0.055,
    speedMul: 1 + Math.min(0.22, (i - 1) * 0.0065)
  };
};

AZ.LEVELS = [];
AZ.rebuildLevels = function () {
  AZ.LEVELS = [];
  for (var _i = 1; _i <= 50; _i++) AZ.LEVELS.push(AZ.buildLevel(_i));
};
AZ.rebuildLevels();

AZ._maps = {};
AZ.getMap = function (idx) {
  if (!AZ._maps[idx]) AZ._maps[idx] = AZ.buildMap(AZ.MAPS[idx]);
  return AZ._maps[idx];
};

/* أرقام عربية */
AZ.ar = function (n) {
  var s = String(n), out = '', d = '٠١٢٣٤٥٦٧٨٩';
  for (var i = 0; i < s.length; i++) {
    var ch = s[i];
    out += (ch >= '0' && ch <= '9') ? d[+ch] : ch;
  }
  return out;
};
