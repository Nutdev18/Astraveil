const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s)),
  screenEl = $('#screen'),
  popup = $('#modal'),
  land = $('#land');
const artstyle = document.createElement('style');
artstyle.textContent = Object.entries(assets)
  .map(
    ([k, v]) =>
      '.art.' +
      k +
      (k.startsWith('world') ? ',.worldbg' + k.slice(-1) : '') +
      '{background-image:url(' +
      v +
      ')}',
  )
  .join('');
document.head.append(artstyle);
const saveKey = 'astraveil.th.v1';
let g = fresh(),
  saveOK = true;
try {
  const data = localStorage.getItem(saveKey);
  if (data) g = readSave(data);
} catch (e) {
  saveOK = false;
}
let selected = Math.min(LAST, progress(g).clear),
  chapter = stages[selected].chapter,
  page = 'map',
  focusId = g.team[0],
  slot = 0,
  bt = null,
  dialog = '',
  auto = false,
  locked = false,
  timer,
  toastTimer;
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(g));
    saveOK = true;
  } catch (e) {
    saveOK = false;
    notice('เบราว์เซอร์ปิดการบันทึก โปรดส่งออกเซฟในตั้งค่า');
  }
}
function esc(t) {
  return String(t)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
function size() {
  const viewportWidth = Math.min(document.documentElement.clientWidth, window.visualViewport?.width ?? innerWidth);
  const viewportHeight = Math.min(document.documentElement.clientHeight, window.visualViewport?.height ?? innerHeight);
  const portrait = viewportHeight > viewportWidth * 1.16;
  const inset = getComputedStyle($('#safeArea'));
  const horizontal = parseFloat(inset.paddingLeft) + parseFloat(inset.paddingRight);
  const vertical = parseFloat(inset.paddingTop) + parseFloat(inset.paddingBottom);
  const width = viewportWidth - horizontal, height = viewportHeight - vertical;
  const w = portrait ? height : width, h = portrait ? width : height;
  const z = Math.min(w / 1440, h / 704);
  const mobile = Math.min(viewportWidth, viewportHeight) <= 600 && Math.max(viewportWidth, viewportHeight) <= 1200;
  document.documentElement.classList.toggle('mobile', mobile);
  document.documentElement.classList.toggle('compact', h / z < 779);
  document.documentElement.style.fontSize = z + 'px';
  document.documentElement.style.setProperty('--tap', 44 / z + 'rem');
  document.documentElement.style.setProperty('--read', 14 / z + 'rem');
  $('#game').style.left = (parseFloat(inset.paddingLeft) + width / 2) + 'px';
  $('#game').style.top = (parseFloat(inset.paddingTop) + height / 2) + 'px';
  document.documentElement.style.setProperty('--gh', Math.min(1070, h / z) + 'rem');
  $('#game').classList.toggle('turn', portrait);
}
addEventListener('resize', size);
window.visualViewport?.addEventListener('resize', size);
size();
let ac,
  seq = 0,
  musicLoop = 0;
function audioOn() {
  try {
    if (!ac) ac = new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    if (g.music && !musicLoop) playMusic();
  } catch (e) {}
}
function note(f, t = 0, d = 0.16, v = 0.03, shape = 'sine') {
  if (!ac) return;
  const start = ac.currentTime + t,
    osc = ac.createOscillator(),
    vol = ac.createGain();
  osc.type = shape;
  osc.frequency.value = f;
  vol.gain.setValueAtTime(0.0001, start);
  vol.gain.exponentialRampToValueAtTime(v, start + 0.015);
  vol.gain.exponentialRampToValueAtTime(0.0001, start + d);
  osc.connect(vol);
  vol.connect(ac.destination);
  osc.start(start);
  osc.stop(start + d + 0.02);
}
function playMusic() {
  clearInterval(musicLoop);
  musicLoop = 0;
  if (!g.music || !ac) return;
  const step = () => {
    let q = [
      261.63, 392, 493.88, 587, 523, 392, 330, 392, 220, 330, 392, 494, 440, 330, 293.66, 330, 174.61, 261.63,
      330, 392, 440, 392, 330, 261.63, 196, 293.66, 392, 440, 493.88, 392, 330, 294,
    ];
    let f = q[seq++ % 32];
    if (!document.hidden) {
      note(f, 0, 1.4, 0.023);
      note(2 * f, 0.04, 0.85, 0.004);
      if (seq % 8 === 1) note(f / 2, 0, 2.6, 0.033, 'triangle');
    }
  };
  step();
  musicLoop = setInterval(step, 380);
}
function sfx(key = 'tap') {
  if (!g.sound || !ac) return;
  const tones = {
    tap: [600],
    good: [523, 784, 1046],
    cast: [310, 490, 820],
    attack: [160, 86],
    win: [392, 523, 659, 784, 1046],
    lose: [349, 293, 220],
    roll: [523, 659, 784, 988, 1046, 1568],
  };
  (tones[key] || tones.tap).forEach((f, i) =>
    note(
      f,
      i * (key === 'win' ? 0.11 : 0.065),
      key === 'tap' ? 0.075 : key === 'attack' ? 0.23 : 0.53,
      key === 'attack' ? 0.1 : 0.045,
      'triangle',
    ),
  );
}
function notice(t) {
  clearTimeout(toastTimer);
  $('#toast').textContent = t;
  $('#toast').classList.add('show');
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2500);
}
const btn = (action, label, cls = '', title = '', disabled = false) =>
  '<button class="' +
  cls +
  '" data-do="' +
  action +
  '" ' +
  (title ? 'title="' + title + '" aria-label="' + title + '"' : '') +
  (disabled ? ' disabled' : '') +
  '>' +
  label +
  '</button>';
const art = (id, cls = '') => '<i class="art ' + id + ' ' + cls + '"></i>';
const heroArt = (id) => (isAwake(g, id) ? awakenings[id].face : 'h' + id);
const heroSprite = (id) => (isAwake(g, id) ? awakenings[id].model : 'p' + id);
const face = (id, cls = '') => art(heroArt(id), 'face ' + cls);
// A player can keep Kai's original portrait after awakening.
const profileFace = (id, awake) => art(awake && isAwake(g, id) ? awakenings[id].face : 'h' + id, 'face');
// The editor follows the last destination. Battle rules always choose their own equipment.
let gearMode = STORY_GEAR;
const power = (id) => rating(kitStats(g, id, gearMode));
const pwr = (mode = gearMode) => teamScore(g, g.team, mode).toLocaleString('en-US');
function avatarButton(inSettings = false) {
  const picture =
    profileFace(g.avatarId, g.awakeAvatar) +
    frameArt(g.frameId) +
    '<i class="editPortrait">' +
    ic('edit', 14) +
    '</i>';
  const level = progress(g).clear;
  const info =
    '<div><b>' +
    esc(g.name) +
    '</b><small>Lv. ' +
    playerLevel(g) +
    ' <i class="rankbar"><i style="width:' +
    Math.min(100, (100 * level) / stages.length) +
    '%"></i></i></small></div>';
  return btn(
    'portrait',
    picture + (inSettings ? '' : info),
    inSettings ? 'profile miniProfile' : 'profile',
    'เปลี่ยนรูปโปรไฟล์ · ' + heroes[g.avatarId].name,
  );
}
function header() {
  return (
    '<header>' +
    avatarButton() +
    '<div class="logo">' +
    wing +
    '<span>ASTRA<span>V</span>EIL</span>' +
    wing +
    '</div><div class="resources">' +
    btn('gold', coin(g.gold, 30), 'resource', 'ทอง') +
    btn('gems', jewel(g.gems, 30), 'resource', 'เพชรดาว') +
    '<i class="divide"></i>' +
    btn('help', ic('help', 25), 'circle', 'วิธีเล่น') +
    btn('sound', ic(g.sound ? 'audio' : 'mute', 24), 'circle', 'เสียงเอฟเฟกต์') +
    btn('settings', ic('gear', 26), 'circle', 'ตั้งค่า') +
    '</div></header>'
  );
}
function nav() {
  const items = [
    ['map', 'compass', 'ผจญภัย'],
    ['farm', 'flag', 'ด่านฟาร์ม'],
    ['team', 'team', 'จัดทีม'],
    ['heroes', 'cards', 'วีรชน'],
    ['vault', 'chest', 'คลังอุปกรณ์'],
    ['summon', 'summon', 'อัญเชิญ'],
    ['quests', 'scroll', 'ภารกิจ'],
  ];
  return (
    '<nav>' +
    items
      .map(([a, i, t]) =>
        btn(
          'go:' + a,
          ic(i, 30) +
            '<b>' +
            t +
            '</b>' +
            ((a === 'heroes' && heroes.some((h) => canRank(h.id))) ||
            (a === 'quests' && tasks.some((_, i) => ready(g, i))) ||
            (a === 'summon' && g.gems >= 500)
              ? '<i class="ping"></i>'
              : ''),
          'tab ' + (page === a || (['raid','currency'].includes(page) && a === 'farm') ? 'active' : ''),
        ),
      )
      .join('') +
    '</nav>'
  );
}
function card(id, type = 'short', doWhat = 'hero', extra = '') {
  let h = heroes[id],
    r = g.roster[id],
    rank = ['reward', 'featured'].includes(type) ? h.rarity : r.star;
  return btn(
    doWhat + ':' + id,
    face(id) +
      badge(h.e, 26) +
      '<span class="cardfoot">' +
      rankStars(rank, rank, type === 'short' ? 13 : rank === 6 ? 14 : 16) +
      '<span><b>' +
      h.name +
      '</b>' +
      (r.lv ? '<small>Lv. ' + r.lv + '</small>' : ic('lock', 16)) +
      '</span></span>' +
      extra,
    'card ' +
      type +
      ' rank' +
      rank +
      (isAwake(g, id) && rank === 6 ? ' sunRank' : '') +
      (r.lv ? '' : ' unseen'),
    h.name + ' · ' + role[h.job] + ' ธาตุ' + elements[h.e],
  );
}
const positions = [
  [
    [16, 49],
    [34, 39.4],
    [49, 53],
    [86, 39.5],
    [69, 29.5],
  ],
  [
    [15, 49],
    [33, 39],
    [47, 54],
    [84, 39.5],
    [66, 30],
  ],
  [
    [16, 47],
    [31, 36],
    [45, 49],
    [65, 45],
    [77, 30],
  ],
  [
    [15, 48],
    [30, 36],
    [43, 48],
    [57, 40],
    [72, 29],
  ],
  [
    [16, 48],
    [31, 37],
    [44, 49],
    [81, 42],
    [67, 29],
  ],
  [
    [16, 47],
    [32, 36],
    [47, 52],
    [81, 41],
    [68, 28],
  ],
  [
    [15, 50],
    [29, 35],
    [46, 48],
    [59, 32],
    [76, 39],
  ],
  [
    [15, 39],
    [32, 48],
    [49, 36],
    [63, 50],
    [80, 30],
  ],
  [
    [16, 35],
    [30, 49],
    [45, 35],
    [62, 51],
    [78, 34],
  ],
];
let hardMode = false, hardIndex = 0;
function world() {
  const pts = hardMode ? [] : positions[chapter],
    p = hardMode ? hardStages[hardIndex] : stages[selected],
    r = hardMode ? hardPrize(g, hardIndex) : prize(g, selected),
    total = progress(g).clear;
  const paths = pts
    .map(([x, y], i) => {
      if (!i) return '';
      let [u, v] = pts[i - 1];
      let d =
        'M' +
        u * 14.4 +
        ' ' +
        v * 8 +
        ' C' +
        (u + x) * 7.2 +
        ' ' +
        v * 8 +
        ' ' +
        (u + x) * 7.2 +
        ' ' +
        y * 8 +
        ' ' +
        x * 14.4 +
        ' ' +
        y * 8;
      return (
        '<path class="track" d="' +
        d +
        '"/><path class="trail ' +
        (g.stars[i + 5 * chapter - 1] ? 'done' : '') +
        '" d="' +
        d +
        '"/>'
      );
    })
    .join('');
  const pins = pts
    .map(([x, y], j) => {
      let i = j + chapter * 5,
        s = stages[i],
        cur = i === selected,
        done = g.stars[i] > 0,
        closed = total < i;
      return (
        '<div class="pin ' +
        (cur ? 'chosen ' : '') +
        (s.boss ? 'boss ' : '') +
        (closed ? 'closed' : done ? 'won' : 'open') +
        '" style="left:' +
        x +
        '%;top:' +
        y +
        '%">' +
        btn(
          'stage:' + i,
          (cur ? '<i class="pointer"></i>' : '') +
            '<span class="seal">' +
            ic(
              s.boss ? 'boss' : closed ? 'lock' : done && !cur ? 'check' : 'battle',
              s.boss ? 38 : closed ? 24 : 31,
            ) +
            '</span><span class="pinname">' +
            (s.boss ? 'BOSS  ' : '') +
            s.code +
            '</span>' +
            (done ? rankStars(g.stars[i], 3, 15) : ''),
          'mark',
          s.code + ' ' + s.name + (closed ? ' · ยังไม่ปลดล็อก' : ''),
        ) +
        '</div>'
      );
    })
    .join('');
  return (
    '<section class="world' +
    (hardMode ? ' stormMap' : '') +
    '">' +
    difficultyTabs() +
    (hardMode
      ? stormMap()
      : '<div class="chapter"><div class="chapterlabel">' +
        ic('shine', 17) +
        ' บทที่ 0' +
        (chapter + 1) +
        '<i></i></div><h1>' +
        chapters[chapter][0] +
        '</h1><div class="row chprogress">' +
        btn('prev', ic('back', 17), 'tiny', 'บทก่อนหน้า', chapter === 0) +
        btn(
          'chapters',
          ic('star', 18, 'lit') +
            sum(g.stars.slice(5 * chapter, 5 * chapter + 5)) +
            ' <span>/ 15</span>' +
            ic('down', 14),
          'chselect',
          'เลือกบท',
        ) +
        btn('next', ic('next', 17), 'tiny', 'บทต่อไป', chapter === chapters.length - 1) +
        '</div></div>' +
        '<svg viewBox="0 0 1440 800" preserveAspectRatio="none" class="route">' +
        paths +
        '</svg>' +
        pins) +
    '<div class="squad"><div class="squadhead"><b>' +
    squadName() +
    '</b><span>' +
    ic('bolt', 19) +
    pwr(STORY_GEAR) +
    '</span>' +
    btn('resonance', formationBonuses(g.team).name, 'miniResonance', bonusText()) +
    btn('squads', ic('cards', 17) + 'สลับทีม', 'quickSquads', 'ทีมที่บันทึก') +
    btn('go:team', ic('edit', 16), 'tiny', 'จัดทีม') +
    '</div><div class="row">' +
    g.team
      .map((id, i) =>
        card(
          id,
          'short',
          'hero',
          '<i class="rowEmblem ' +
            formationRow(i) +
            '" title="' +
            (i < 3 ? 'แถวหลัง' : 'แถวหน้า') +
            '">' +
            ic(i < 3 ? 'bolt' : 'shield', 15) +
            '</i>',
        ),
      )
      .join('') +
    '</div></div>' +
    '<article class="preview"><div class="pvhead"><span>' +
    p.code +
    '</span><b>' +
    p.name +
    '</b>' +
    btn('story', ic('scroll', 21), 'circle', 'เนื้อเรื่องและข้อมูลด่าน') +
    '</div><div class="foerow"><span>ศัตรู Lv. ' +
    (hardMode ? p.level : levelCurve[selected]) +
    '<small class="targetPower">พลังแนะนำ ' +
    fmt(hardMode ? p.power : expectedPower(selected)) +
    '</small>' +
    '</span><div class="row">' +
    p.pack
      .map((id) => {
        const m = hardMode ? hardEnemy(id, hardIndex) : monsters[id];
        return btn('story',art(m.art || 'm' + id) + badge(m.e, 18),'mobicon',m.name + ' · ' + elements[m.e]);
      })
      .join('') +
    '</div></div><div class="loot"><span>' +
    (r.first ? 'รางวัลครั้งแรก' : 'รางวัลเล่นซ้ำ') +
    '</span>' +
    coin(r.gold, 23) +
    jewel(r.gems, 23) +
    (r.drop != null ? btn('story', art('gear' + r.drop), 'miniLoot', equipment[r.drop].name) : '') +
    '</div>' +
    btn('play', ic('battle', 27) + (hardMode ? 'ท้าทาย HARD' : 'เริ่มต่อสู้') + ic('next', 23), 'gold play') +
    '</article></section>'
  );
}
function render() {
  if (!hardAllowed(g)) hardMode = false;
  if (hardIndex && !hardOpen(g, hardIndex)) hardIndex = 0;
  const libraryScroll = $('.library')?.scrollTop;
  document.documentElement.classList.toggle('noIdle', !g.film.idle);
  if (page === 'fight') {
    renderBattle();
    return;
  }
  const other = page !== 'map';
  land.className =
    'art world' +
    (!other && hardMode
      ? (hardIndex ? 'Map ' + hardStages[hardIndex].arena : '0 stormSky')
      : page === 'summon'
        ? 2
        : page === 'farm'
          ? stages[farms[farmTier].stage].chapter
          : chapter) +
    (other ? ' fog' : '') +
    (page === 'summon' ? ' wishing' : '');
  $('#lights').className = page;
  let view =
    page === 'map'
      ? world()
      : page === 'currency'
        ? currencyLobby()
      : page === 'raid'
        ? raidLobby()
        : page === 'farm'
          ? farmView()
          : page === 'vault'
            ? vaultView()
            : pages();
  screenEl.innerHTML = header() + view + nav();
  const library = $('.library');
  if (library) {
    library.scrollTop = libraryScroll || 0;
    if (page === 'heroes') library.querySelector('.picked')?.scrollIntoView({ block: 'nearest' });
  }
}
function go(p) {
  clearAutoForge();
  endSelling();
  clearFarmTimer();
  clearTimeout(toastTimer);
  $('#toast').classList.remove('show');
  cancelMovie();
  clearTimeout(timer);
  screenEl.classList.remove('animating');
  dialog = '';
  popup.innerHTML = '';
  bt = null;
  locked = false;
  auto = false;
  if (p === 'map') gearMode = STORY_GEAR;
  if (p === 'farm' || p === 'raid' || p === 'currency') {
    hardMode = false;
    gearMode = FARM_GEAR;
  }
  page = p;
  render();
}
function panel(title, content, cls = '', canClose = true) {
  popup.innerHTML =
    '<div class="veil" ' +
    (canClose ? 'data-dismiss="true"' : '') +
    '><section role="dialog" aria-label="' +
    title +
    '" class="panel ' +
    cls +
    '">' +
    (canClose ? btn('close', ic('x', 22), 'circle exit', 'ปิด') : '') +
    '<div class="ornate">' +
    ic('shine', 18) +
    '<h2>' +
    title +
    '</h2>' +
    ic('shine', 18) +
    '</div>' +
    content +
    '</section></div>';
}
function closePanel() {
  if (dialog === 'currencyRunning') return stopCurrencyRun();
  if (dialog === 'currencyReport') {
    popup.innerHTML = '';
    dialog = '';
    render();
    return;
  }
  if (dialog === 'forgeTarget') return cancelForgeTarget();
  if (dialog === 'autoForge') return exitAutoForge();
  if (dialog === 'squads') return leaveSquads();
  if (dialog === 'squadForm') return showSquads();
  if (dialog === 'portrait') {
    closePortrait();
    return;
  }
  popup.innerHTML = '';
  dialog = '';
  if (page === 'fight' && !locked) plan();
}
