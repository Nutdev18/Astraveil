let heroTab = 0,
  questPage = 0,
  gearIndex = 0;
const canRank = (id) => needed(g, id) > 0 && g.roster[id].copies >= needed(g, id);
const fmt = (n) => n.toLocaleString('en-US');
const gearText = (mods) =>
  Object.entries(mods)
    .map(([k, v]) => statNames[k] + ' +' + v + (k === 'spd' ? '' : '%'))
    .join('　');
function questPages() {
  return (
    '<div class="bookmarks">' +
    ['เดินทาง', 'พัฒนาทีม', 'ท้าทาย', 'กลุ่มดาว']
      .map((name, i) =>
        btn(
          'qpage:' + i,
          name + (tasks.slice(i * 8, i * 8 + 8).some((_, j) => ready(g, i * 8 + j)) ? '<i></i>' : ''),
          questPage === i ? 'active' : '',
        ),
      )
      .join('') +
    '</div>'
  );
}
function questGo(key) {
  if (['gear', 'clear', 'stars', 'wins'].includes(key)) hardMode = false;
  const tab = ['worn', 'forged', 'set', 'master', 'power'].includes(key)
    ? 1
    : ['promoted', 'maxstars'].includes(key)
      ? 2
      : ['levels', 'trained'].includes(key)
        ? 0
        : -1;
  if (tab >= 0) {
    heroTab = tab;
    focusId = tab === 2 ? (heroes.find((h) => canRank(h.id))?.id ?? g.team[0]) : g.team[0];
    go('heroes');
  } else if (key === 'gear') {
    selected = equipment
      .map((e) => e.stage)
      .sort((a, b) => a - b)
      .find((i) => !g.stars[i]);
    selected = Math.min(selected ?? LAST, progress(g).clear);
    chapter = stages[selected].chapter;
    go('map');
  } else go(['own', 'pulls'].includes(key) ? 'summon' : 'map');
}
function rewardGear(index, preview = false) {
  if (index == null) return '';
  return (
    '<div class="gearDrop">' +
    art('gear' + index) +
    '<span>' +
    (preview ? 'ผ่านครั้งแรกจะได้รับ' : 'ได้รับอุปกรณ์') +
    ' <b>' +
    equipment[index].name +
    '</b> · สวมใส่ที่เมนูวีรชน</span></div>'
  );
}
function heroView(h, r, extra) {
  const id = h.id,
    owned = r.lv > 0;
  const sun = isAwake(g, id);
  if (!awakenings[id] && heroTab === 3) heroTab = 0;
  const preview = heroTab === 3;
  const bright = sun || preview;
  const labels = ['สกิล', 'อุปกรณ์', 'เลื่อนดาว'];
  if (awakenings[id]) labels.push('ปลุกพลัง');
  const tabs =
    '<div class="bookmarks">' +
    labels
      .map((t, i) => {
        const flag = (i === 2 && canRank(id)) || (i === 3 && readyToAwaken());
        return btn(
          'htab:' + i,
          (i === 3 ? ic('shine', 16) : '') + t + (flag ? '<i></i>' : ''),
          heroTab === i ? 'active' : '',
        );
      })
      .join('') +
    '</div>';
  let statsBar =
    (heroTab === 1 && owned
      ? '<div class="kitHeader row">' +
        gearModeTabs() +
        '<small>สวมอยู่ ' +
        equipped(g, id, gearMode).length +
        ' / 3</small></div>'
      : '<div class="apart row"><b>Lv. ' +
        (owned ? r.lv : '—') +
        ' <small>/ ' +
        MAX_LEVEL +
        '</small></b><span>' +
        elements[h.e] +
        ' · ' +
        role[h.job] +
        '</span><small>สายใย ' +
        r.bond +
        '/5</small></div>') +
    '<div class="stats">' +
    Object.entries(statNames)
      .map(
        ([key, t]) =>
          '<span><small>' + t + '</small><b>' + h[key] + (key === 'crit' ? '%' : '') + '</b></span>',
      )
      .join('') +
    '</div>';
  const skills = heroSkillList(h, sun);
  let action = owned
    ? btn(
        'up:' + id,
        h.lv === MAX_LEVEL ? 'เลเวลสูงสุด' : 'อัปเลเวล ' + coin(cost(h.lv)),
        'gold full',
        '',
        h.lv === MAX_LEVEL,
      )
    : btn('go:summon', 'ไปอัญเชิญ ' + ic('summon'), 'gold full');
  let content =
    heroTab === 0
      ? skills + action
      : !owned
        ? '<div class="emptySlot">' +
          ic('lock', 34) +
          '<p>อัญเชิญ ' +
          h.name +
          ' เพื่อเริ่มพัฒนา</p></div>' +
          action
        : heroTab === 1
          ? loadout(h) +
            '<div class="kitControls">' +
            btn('go:vault', ic('chest', 19) + ' คลัง', 'ghost', 'คลังอุปกรณ์') +
            btn(
              'stripHero:' + id,
              'ถอดทั้งหมด',
              'ghost',
              'ถอดอุปกรณ์ทั้งหมดของ' + h.name + 'ในโหมด' + gearModeLabel(),
              !equipped(g, id, gearMode).length,
            ) +
            btn(
              'equipbest:' + id,
              ic('shine', 20) + ' สวมอัตโนมัติ',
              'gold',
              'เพิ่มพลังสูงสุดด้วยของที่ว่างและที่สวมอยู่',
            ) +
            '</div>'
          : starPanel(h, r);
  return (
    ribbon(
      'วีรชน',
      'สะสมแล้ว ' + progress(g).own + ' / ' + heroes.length + ' คน',
      tabs +
        '<div class="row demoactions">' +
        (bright ? solarPreviews() : btn('demo:' + id, playSymbol + ' ดูท่าไม้ตาย', 'gold')) +
        extra +
        '</div>',
    ) +
    '<div class="split"><div class="box detail' +
    (bright ? ' sunRank' : '') +
    '"><div class="profileart" style="--aura:' +
    palette[h.e] +
    '">' +
    portrait(h, bright) +
    (preview && !sun
      ? '<span class="rating sunExample">' + ic('shine', 17) + ' ตัวอย่างหลังปลุกพลัง</span>'
      : owned
        ? '<span class="rating">' +
          ic('bolt', 18) +
          ' ' +
          gearModeLabel() +
          ' · ' +
          fmt(power(id)) +
          '</span>'
        : '') +
    '<div>' +
    (bright ? rankStars(6, 6, 22) : rankStars(r.star, r.star, 22)) +
    '<h2>' +
    badge(h.e, 30) +
    h.name +
    '</h2><b>' +
    (bright ? awakenings[id].title : h.title) +
    '</b><p>' +
    h.bio +
    '</p></div></div>' +
    (preview ? sunAwakeView(h, r) : '<div class="attributes">' + statsBar + content + '</div>') +
    '</div>' +
    library(false) +
    '</div>'
  );
}
function loadout(h) {
  const worn = equipped(g, h.id, gearMode);
  let slots = slotNames
    .map((name, k) => {
      const e = worn.find((v) => v.slot === k);
      return btn(
        'gear:' + k,
        (e ? itemArt(e) : '<span class="emptyItem">+</span>') +
          '<span><b>' +
          (e ? e.name : name) +
          '</b><small>' +
          (e
            ? (e.rare
                ? '<em style="color:' + grades[e.rare][1] + '">' + grades[e.rare][0] + '</em> · '
                : '') + gearText(modifier(e, g.items[e.id].plus))
            : 'แตะเพื่อเลือกอุปกรณ์') +
          '</small></span>' +
          ic('next', 17),
        'wearSlot',
      );
    })
    .join('');
  let active = collections.findIndex((_, i) => sameSet(g, h.id, i, gearMode) >= 2);
  let info =
    active < 0
      ? progress(g).gear
        ? 'สวมชุดเดียวกัน 2 หรือ 3 ชิ้นเพื่อรับโบนัส'
        : 'ผ่านด่าน 1-1 เพื่อรับเข็มกลัดชิ้นแรก'
      : setLine(g, h.id, active);
  return '<div class="wornList">' + slots + '<div class="setInfo">' + info + '</div></div>';
}
function setLine(state, id, i, n = sameSet(state, id, i, gearMode)) {
  const [name, c, a, b] = collections[i];
  return (
    '<b style="color:' +
    c +
    '">' +
    name +
    ' ' +
    n +
    '/3</b><span class="' +
    (n >= 2 ? 'active' : '') +
    '">② ' +
    gearText(a) +
    '</span><span class="' +
    (n === 3 ? 'active' : '') +
    '">③ ' +
    gearText(b) +
    '</span>'
  );
}
function itemArt(e) {
  return (
    '<span class="itemArt" style="--hue:' +
    (e.rare ? grades[e.rare][1] : collections[e.set][1]) +
    '">' +
    art('gear' + (e.base ?? e.id)) +
    (g.items[e.id].plus ? '<b>+' + g.items[e.id].plus + '</b>' : '') +
    '</span>'
  );
}
function diffPanel(current, next) {
  let a = rating(current),
    b = rating(next);
  return (
    '<div class="ratingDiff">พลัง ' +
    fmt(a) +
    ic('next', 16) +
    '<b>' +
    fmt(b) +
    '</b><small class="' +
    (b < a ? 'red' : 'mint') +
    '">' +
    (b >= a ? '+' : '') +
    fmt(b - a) +
    '</small></div>'
  );
}
function starPanel(h, r) {
  const n = needed(g, h.id),
    ready = canRank(h.id);
  const path = copyCosts[h.rarity]
    .map((cost, k) => {
      const target = h.rarity + k + 1;
      return (
        '<div class="' +
        (target === r.star + 1 ? 'nextRank' : '') +
        '"><b>' +
        target +
        ' ดาว</b><small>' +
        (target <= r.star ? ic('check', 16) + ' สำเร็จ' : cost + ' ตัวซ้ำ') +
        '</small></div>'
      );
    })
    .join('');
  let after = {
    ...g,
    roster: g.roster.map((v, i) => (i === h.id ? { ...v, star: Math.min(6, r.star + 1) } : v)),
  };
  return (
    '<div class="rankCenter"><div class="rankPath">' +
    path +
    '</div>' +
    (n
      ? '<div class="copyLine">ตัวซ้ำของ' +
        h.name +
        ' <b>' +
        r.copies +
        ' / ' +
        n +
        '</b></div><div class="copyBar"><i style="width:' +
        Math.min(100, (r.copies / n) * 100) +
        '%"></i></div>' +
        diffPanel(h, kitStats(after, h.id, gearMode)) +
        '<p>แต่ละขั้นเพิ่ม HP และ ATK 12% · DEF 10%<br>SPD +2 และ CRIT +2% · เก็บโบนัสสายใยไว้ครบ' +
        (r.star === 5 ? '<br>เมื่อครบ 6 ดาว ตัวซ้ำที่เหลือเปลี่ยนเป็น 350 ทองต่อตัว' : '') +
        '</p>'
      : '<div class="sixStars">' +
        rankStars(6, 6, 35) +
        '</div><b>เลื่อนดาวสูงสุดแล้ว</b><p>ตัวซ้ำครั้งถัดไปรับ 350 ทองต่อตัว</p>') +
    '</div>' +
    (n
      ? ready
        ? btn('promote:' + h.id, 'ใช้ ' + n + ' ตัวซ้ำ · เลื่อนเป็น ' + (r.star + 1) + ' ดาว', 'gold full')
        : btn('go:summon', 'ไปอัญเชิญ · ขาดอีก ' + (n - r.copies) + ' ตัว', 'gold full')
      : awakenings[h.id] && !isAwake(g, h.id)
        ? btn('htab:3', ic('shine') + ' ดูการปลุกพลัง', 'ghost full sunButton')
        : btn('htab:1', 'ดูอุปกรณ์', 'ghost full'))
  );
}
function growthClick(cmd, n) {
  if (cmd === 'qpage') {
    questPage = n;
    render();
    return true;
  }
  if (page !== 'heroes') return false;
  let id = focusId;
  if (cmd === 'htab') {
    if (n === 3 && !awakenings[id]) return true;
    heroTab = n;
    render();
    return true;
  }
  if (!g.roster[id].lv) return false;
  if (cmd === 'promote' && id === n) {
    let old = g.gold;
    if (promote(g, id)) {
      save();
      render();
      sfx('roll');
      $('.profileart .starline').animate(
        [
          { transform: 'scale(.55)', filter: 'brightness(3)' },
          { transform: 'scale(1.45)', offset: 0.45 },
          { transform: 'scale(1)' },
        ],
        740,
      );
      notice(
        heroes[id].name +
          ' เลื่อนเป็น ' +
          g.roster[id].star +
          ' ดาวแล้ว' +
          (g.gold > old ? ' · ตัวซ้ำที่เหลือ +' + fmt(g.gold - old) + ' ทอง' : ''),
      );
    }
    return true;
  }
  return false;
}
