// Inventory and slot selection share the same list. Only the slot selector shows locked story rewards.
let farmTier = 0,
  farmSet = 0,
  slotPage = 0;
const defaultFilters = () => ({ kind: -1, rarity: -1, group: -1, state: -1, order: 0 });
let filters = defaultFilters(),
  vaultPage = 0,
  vaultIndex = -1;
const pageSize = 9;
function resetVault(index = -1) {
  filters = defaultFilters();
  vaultIndex = index;
  vaultPage = 0;
}
function itemTime(e) {
  return e.rare
    ? itemNumber(g, e.id) * 100
    : (g.items[e.id].unlockedAt ?? equipment.length) * 100 + e.stage + 1;
}
function inventorySort(a, b) {
  const pa = g.items[a.id].plus,
    pb = g.items[b.id].plus;
  return (
    (filters.order === 1
      ? pb - pa || b.rare - a.rare
      : filters.order === 2
        ? b.rare - a.rare || pb - pa
        : filters.order === 3
          ? a.slot - b.slot || a.set - b.set
          : 0) || itemTime(b) - itemTime(a)
  );
}
function filteredGear(list) {
  const latest = filters.state === 7 ? new Set((g.lastFarm?.drops || []).map((d) => d.serial)) : null;
  return list
    .filter((e) => {
      const row = g.items[e.id];
      return (
        (filters.kind < 0 || filters.kind === e.slot) &&
        (filters.rarity < 0 || filters.rarity === e.rare) &&
        (filters.group < 0 || filters.group === e.set) &&
        (filters.state < 0 ||
          [
            row.plus > 0,
            row.plus === 0,
            row.plus === MAX_FORGE,
            row[gearMode] >= 0,
            row[gearMode] === -1,
            !!row.pinned,
            sellable(g, e.id),
            latest?.has(itemNumber(g, e.id)),
          ][filters.state])
      );
    })
    .sort(inventorySort);
}
function chooseFilter(key, title, labels, all = true) {
  const options = (all ? [[-1, title]] : []).concat(labels.map((text, i) => [i, text]));
  return (
    '<select data-filter="' +
    key +
    '" aria-label="' +
    title +
    '" class="' +
    (filters[key] > (all ? -1 : 0) ? 'filtering' : '') +
    '">' +
    options
      .map(
        ([value, text]) =>
          '<option value="' +
          value +
          '" ' +
          (filters[key] === value ? 'selected' : '') +
          '>' +
          text +
          '</option>',
      )
      .join('') +
    '</select>'
  );
}
document.addEventListener('change', (ev) => {
  const key = ev.target.dataset.filter;
  if (page !== 'vault' || dialog || !Object.hasOwn(filters, key)) return;
  filters[key] = Number(ev.target.value);
  vaultPage = 0;
  vaultIndex = -1;
  render();
});
function pager(cmd, page, total, label) {
  const max = Math.max(1, total);
  return (
    '<div class="pager">' +
    btn(cmd + ':' + (page - 1), ic('back', 17), 'tiny', 'หน้าก่อนหน้า', !page) +
    '<span>' +
    label +
    '　' +
    (page + 1) +
    ' / ' +
    max +
    '</span>' +
    btn(cmd + ':' + (page + 1), ic('next', 17), 'tiny', 'หน้าถัดไป', page >= max - 1) +
    '</div>'
  );
}
function itemLabel(e) {
  return '<span class="grade" style="color:' + grades[e.rare][1] + '">' + grades[e.rare][0] + '</span>';
}
function ownerName(i, mode = gearMode) {
  const owner = g.items[i][mode];
  return owner >= 0 ? heroes[owner].name : 'ว่าง';
}
function gearTile(e, active, slotMode = false) {
  const sale = selling && !slotMode;
  const row = g.items[e.id],
    locked = !ownedGear(g, e.id);
  const owner = locked
    ? ic('lock', 14) + ' ' + stages[e.stage].code
    : slotMode && row[gearMode] === focusId
      ? 'สวมอยู่'
      : sale && row[gearMode] < 0 && inUse(row)
        ? 'สวมใน' + gearModeLabel(gearMode === STORY_GEAR ? FARM_GEAR : STORY_GEAR)
        : ownerName(e.id);
  const itemKey = locked ? '' : e.rare ? '#' + itemNumber(g, e.id) : 'ด่าน ' + stages[e.stage].code;
  const status = locked ? '' : ' +' + row.plus + (row.plus === MAX_FORGE ? ' ✦' : '');
  return btn(
    (slotMode ? 'piece:' : sale ? 'markitem:' : 'selectitem:') + e.id,
    tileIndicator(e, slotMode) +
      itemArt(e) +
      '<span class="tileText"><b>' +
      e.name +
      '</b><span>' +
      itemLabel(e) +
      '<small>' +
      itemKey +
      '</small></span>' +
      '<span class="tileFoot"><strong class="' +
      (row.plus ? 'upgraded' : '') +
      '">' +
      (locked ? 'ยังไม่ปลด' : status) +
      '</strong><span>' +
      (row[gearMode] >= 0 ? face(row[gearMode]) : '') +
      (sale && sellable(g, e.id) ? coin(resale(g, e.id), 15) : owner) +
      '</span></span></span>',
    'gearTile ' +
      (sale ? (marked.has(e.id) ? 'checked ' : '') : active ? 'chosen ' : '') +
      (locked ? 'sealed ' : '') +
      'tier' +
      e.rare,
    e.name +
      ' ' +
      grades[e.rare][0] +
      status +
      ' · ' +
      (locked
        ? 'ยังไม่ปลดล็อก'
        : (row.pinned ? 'ล็อกไว้ · ' : '') +
          'สตอรี่ ' +
          ownerName(e.id, STORY_GEAR) +
          ' · ฟาร์มของ ' +
          ownerName(e.id, FARM_GEAR)),
    sale && !sellable(g, e.id),
  );
}
function subStats(e) {
  return (
    '<div class="rolls">' +
    (e.rare
      ? Object.entries(e.sub)
          .map(([k, v]) => '<span>' + statNames[k] + ' <b>+' + v + (k === 'spd' ? '' : '%') + '</b></span>')
          .join('')
      : '<span class="basicItem">ของเนื้อเรื่อง · ไม่มีค่าสุ่ม</span>') +
    '</div>'
  );
}
function gearDetail(e, slotMode = false) {
  const row = g.items[e.id],
    owner = row[gearMode],
    owned = ownedGear(g, e.id),
    putOn = owner !== focusId;
  const name = owned
    ? gearModes
        .map(
          (mode) =>
            '<span class="' +
            (mode === gearMode ? 'modeOwner' : '') +
            '">' +
            gearModeLabel(mode) +
            ' · ' +
            ownerName(e.id, mode) +
            '</span>',
        )
        .join('　')
    : 'ยังไม่ปลดล็อก';
  const head =
    '<div class="relicHead" style="--grade:' +
    grades[e.rare][1] +
    '">' +
    itemArt(e) +
    '<div><b>' +
    e.name +
    ' +' +
    row.plus +
    '</b><span>' +
    itemLabel(e) +
    '　' +
    (e.rare ? '#' + itemNumber(g, e.id) : 'ด่าน ' + stages[e.stage].code) +
    '</span><small>' +
    name +
    '</small></div>' +
    (owned ? pinButton(e.id) : '') +
    '</div>';
  const lines =
    '<div class="baseStats"><small>ค่าหลัก</small><b>' +
    gearText(modifier(e, row.plus)) +
    '</b></div><div class="subTitle">ค่าสเตตัสรอง' +
    (e.rare ? ' · ' + e.rare + ' ค่า' : '') +
    '</div>' +
    subStats(e);
  let compare = '',
    setInfo;
  if (slotMode && owned) {
    const kit = equipped(g, focusId, gearMode).filter((x) => x.slot !== e.slot);
    if (putOn) kit.push(e);
    setInfo = setLine(g, focusId, e.set, kit.filter((v) => v.set === e.set).length);
    compare = diffPanel(kitStats(g, focusId, gearMode), stats(g, focusId, modifiers(g, focusId, kit)));
  } else setInfo = setLine(g, owner, e.set, owner < 0 ? 0 : sameSet(g, owner, e.set, gearMode));
  const info = '<div class="setInfo">' + setInfo + '</div>';
  const preview =
    row.plus < MAX_FORGE
      ? 'ถัดไป +' + (row.plus + 1) + ' / ' + MAX_FORGE + '　' + gearText(modifier(e, row.plus + 1))
      : 'เสริมพลังสูงสุดแล้ว';
  const actions = owned
    ? '<div class="forgeHint">' +
      preview +
      '</div>' +
      compare +
      '<div class="itemActions">' +
      '<small>โอกาสสำเร็จ ' + (row.plus >= MAX_FORGE ? 'สูงสุด' : forgeRate(g.items[e.id]) + '%') + '</small>' +
      forgeButtons(e.id) +
      (slotMode
        ? btn(
            'wear:' + e.id,
            !putOn ? 'ถอดเก็บ' : owner >= 0 ? 'ย้ายจาก ' + ownerName(e.id) : 'สวมใส่',
            putOn ? 'gold' : 'ghost',
          )
        : btn('assign:' + e.id, owner >= 0 ? 'ย้าย / ถอด' : 'สวมใส่', 'gold')) +
      '</div>'
    : '<div class="unlockInfo">' +
      ic('lock', 19) +
      ' ผ่านด่าน ' +
      stages[e.stage].code +
      ' เพื่อรับชิ้นนี้</div>';
  return '<div class="itemDetail box">' + head + lines + info + actions + '</div>';
}
function vaultView() {
  const owned = allGear(g),
    list = filteredGear(owned),
    total = Math.ceil(list.length / pageSize);
  vaultPage = clamp(vaultPage, Math.max(0, total - 1));
  const part = list.slice(vaultPage * pageSize, (vaultPage + 1) * pageSize);
  const chosen = part.find((e) => e.id === vaultIndex) || part[0];
  vaultIndex = chosen?.id ?? -1;
  const counts = [
    ['ทั้งหมด', owned.length],
    ['เสริมแล้ว', owned.filter((e) => g.items[e.id].plus).length],
    ['ถึง +' + MAX_FORGE, owned.filter((e) => g.items[e.id].plus === MAX_FORGE).length],
    ['กำลังสวม', owned.filter((e) => g.items[e.id][gearMode] >= 0).length],
  ];
  const tabs = counts
    .map(([text, count], k) => {
      const flag = [-1, 0, 2, 3][k];
      return btn(
        'filtercount:' + flag,
        text + ' <b>' + count + '</b>',
        filters.state === flag ? 'on' : '',
        k ? 'ดูชิ้นที่' + text : 'ดูอุปกรณ์ทั้งหมด',
      );
    })
    .join('');
  const tools =
    gearModeTabs() +
    chooseFilter('kind', 'ทุกช่อง', slotNames) +
    chooseFilter(
      'rarity',
      'ทุกระดับ',
      grades.map((v) => v[0]),
    ) +
    chooseFilter(
      'group',
      'ทุกเซต',
      collections.map((v) => v[0]),
    ) +
    chooseFilter('state', 'ทุกสถานะ', [
      'เสริมแล้ว',
      'ยังไม่เสริม',
      'สูงสุด +' + MAX_FORGE,
      'กำลังสวม',
      'ว่าง',
      'ล็อกไว้',
      'ขายได้',
      'ฟาร์มล่าสุด',
    ]) +
    chooseFilter('order', 'เรียงตาม', ['ได้ล่าสุด', 'เสริมสูงสุด', 'หายากสุด', 'ประเภท'], false) +
    btn('clearfilters', 'ล้าง', 'clearFilters');
  const bar = ribbon(
    'คลังอุปกรณ์',
    '<span class="bagCounts">' + tabs + '</span>',
    '<div class="row bagActions">' +
      (selling
        ? ''
        : btn(
            'stripMode',
            'ถอดทั้งหมด',
            'ghost',
            'ถอดอุปกรณ์ของวีรชนทุกคนในโหมด' + gearModeLabel(),
            !counts[3][1],
          )) +
      btn(
        'sellmode',
        selling ? ic('x', 18) + ' ยกเลิกการขาย' : ic('sell', 20) + ' ขายหลายชิ้น',
        selling ? 'ghost' : 'gold',
        '',
        !selling && !owned.length,
      ) +
      (!selling ? btn('go:farm', ic('flag', 20) + ' ด่านฟาร์ม', 'ghost') : '') +
      '</div>',
  );
  let body;
  if (chosen || selling)
    body =
      '<div class="vaultLayout"><div class="bagList"><div class="gearGrid">' +
      (part.length
        ? part.map((v) => gearTile(v, chosen.id === v.id)).join('')
        : '<div class="emptySale">ไม่พบของตามตัวกรอง ' +
          btn('clearfilters', 'ล้างตัวกรอง', 'ghost') +
          '</div>') +
      '</div><div class="listFoot"><small>แสดง ' +
      (list.length ? vaultPage * pageSize + 1 : 0) +
      '–' +
      (vaultPage * pageSize + part.length) +
      ' จาก ' +
      fmt(list.length) +
      ' ชิ้น</small>' +
      pager('bagpage', vaultPage, total, 'หน้า') +
      '</div></div>' +
      (selling ? salePanel(list, part, chosen) : gearDetail(chosen)) +
      '</div>';
  else
    body =
      '<div class="emptyBag box">' +
      art('gear3') +
      '<b>' +
      (owned.length ? 'ไม่พบอุปกรณ์ตามตัวกรอง' : 'คลังอุปกรณ์ยังว่างอยู่') +
      '</b><p>' +
      (owned.length
        ? 'ลองเลือกช่องหรือสถานะอื่น'
        : 'ชนะด่านฟาร์มเพื่อรับอุปกรณ์ 1 ชิ้น หรือผ่านด่านเนื้อเรื่อง 1-1') +
      '</p>' +
      btn(owned.length ? 'clearfilters' : 'go:farm', owned.length ? 'ล้างตัวกรอง' : 'ไปด่านฟาร์ม', 'gold') +
      '</div>';
  return (
    '<section class="page vault">' +
    bar +
    '<div class="vaultBody"><div class="filterRow">' +
    tools +
    '</div>' +
    body +
    '</div></section>'
  );
}
function slotList(slot) {
  return allGear(g, true)
    .filter((v) => v.slot === slot)
    .sort(
      (a, b) =>
        Number(ownedGear(g, b.id)) - Number(ownedGear(g, a.id)) ||
        Number(g.items[b.id][gearMode] === focusId) - Number(g.items[a.id][gearMode] === focusId) ||
        b.rare - a.rare ||
        g.items[b.id].plus - g.items[a.id].plus ||
        a.id - b.id,
    );
}
function displayGear(index) {
  const e = gearAt(g, index),
    list = slotList(e.slot);
  gearIndex = index;
  slotPage = Math.floor(list.findIndex((v) => v.id === index) / 6);
  const block = list.slice(slotPage * 6, slotPage * 6 + 6);
  dialog = 'gear';
  panel(
    slotNames[e.slot] + ' · ' + heroes[focusId].name,
    gearModeTabs() +
      '<div class="slotGrid"><div class="bagList"><div class="gearGrid">' +
      block.map((v) => gearTile(v, v.id === index, true)).join('') +
      '</div><div class="listFoot"><small>มี ' +
      list.filter((v) => ownedGear(g, v.id)).length +
      ' ชิ้น</small>' +
      pager('piecepage', slotPage, Math.ceil(list.length / 6), 'หน้า') +
      '</div></div>' +
      gearDetail(e, true) +
      '</div>',
    'locker',
  );
}
function assignPanel(index) {
  const e = gearAt(g, index),
    owner = g.items[index][gearMode];
  dialog = 'assign';
  const ids = Array.from(new Set([...g.team, ...heroes.filter((h) => g.roster[h.id].lv).map((h) => h.id)]));
  const body = ids
    .map((id) => {
      const kit = equipped(g, id, gearMode).filter((v) => v.slot !== e.slot);
      if (owner !== id) kit.push(e);
      const delta = rating(stats(g, id, modifiers(g, id, kit))) - power(id);
      return btn(
        'give:' + id,
        face(id) +
          '<span><b>' +
          heroes[id].name +
          (g.team.includes(id) ? ' · ทีม' : '') +
          '</b><small>' +
          (id === owner ? 'ถอดเก็บ' : owner >= 0 ? 'ย้ายมาสวม' : 'สวมใส่') +
          '　<em class="' +
          (delta >= 0 ? 'mint' : 'red') +
          '">' +
          (delta >= 0 ? '+' : '') +
          fmt(delta) +
          '</em></small></span>',
        'receiver ' + (owner === id ? 'nowWorn' : ''),
      );
    })
    .join('');
  panel(
    e.name + ' +' + g.items[index].plus,
    gearModeTabs() +
      '<p class="center">' +
      (owner >= 0
        ? 'สวมโดย ' + heroes[owner].name + ' · เลือกเจ้าของเดิมเพื่อถอด หรือเลือกคนอื่นเพื่อย้าย'
        : 'เลือกวีรชนที่จะสวม · ของในช่องเดิมจะกลับเข้าคลัง') +
      '</p><div class="receivers">' +
      body +
      '</div>',
    'giveBox giveMode',
  );
}
function focusItem(index) {
  if (!Number.isInteger(index) || !ownedGear(g, index)) return;
  let n = filteredGear(allGear(g)).findIndex((e) => e.id === index);
  if (n < 0) {
    resetVault();
    n = filteredGear(allGear(g)).findIndex((e) => e.id === index);
  }
  vaultIndex = index;
  vaultPage = Math.floor(n / pageSize);
}
function openGearSlot(slot) {
  const list = slotList(slot);
  if (!list.length) return notice('ไม่มีอุปกรณ์ช่องนี้ ลองไปด่านฟาร์มเพื่อรับเพิ่ม');
  displayGear(
    (
      list.find((e) => g.items[e.id][gearMode] === focusId) ||
      list.find((e) => g.items[e.id][gearMode] < 0 && ownedGear(g, e.id)) ||
      list[0]
    ).id,
  );
}
function gearModeLabel(mode = gearMode) {
  return mode === FARM_GEAR ? 'ฟาร์มของ' : 'สตอรี่';
}
function gearModeTabs() {
  return (
    '<div class="gearModes" role="group" aria-label="ชุดอุปกรณ์แยกตามโหมด">' +
    gearModes
      .map((mode, i) =>
        btn(
          'kitMode:' + i,
          ic(i ? 'chest' : 'flag', 17) + gearModeLabel(mode),
          mode === gearMode ? 'chosen' : '',
          'ชุดอุปกรณ์' + gearModeLabel(mode),
          selling,
        ),
      )
      .join('') +
    '</div>'
  );
}
function confirmStrip(id) {
  const items = g.items.filter((x) => x[gearMode] >= 0 && (id === null || x[gearMode] === id));
  if (!items.length) return;
  const who =
    id === null ? 'วีรชนทุกคน (' + new Set(items.map((x) => x[gearMode])).size + ' คน)' : heroes[id].name;
  dialog = 'stripGear';
  panel(
    'ถอดอุปกรณ์ทั้งหมด',
    '<div class="stripSummary">' +
      ic(gearMode === FARM_GEAR ? 'chest' : 'flag', 25) +
      ' ชุด' +
      gearModeLabel() +
      ' · ' +
      items.length +
      ' ชิ้น</div>' +
      '<p class="center">ถอดอุปกรณ์ของ<b>' +
      who +
      '</b>ในโหมดนี้กลับเข้าคลังหรือไม่<br>ชุด' +
      gearModeLabel(gearMode === STORY_GEAR ? FARM_GEAR : STORY_GEAR) +
      ' ระดับเสริม และสถานะล็อกจะคงเดิม</p>' +
      '<div class="row actions">' +
      btn('close', 'ยกเลิก', 'ghost') +
      btn('confirmStrip', 'ยืนยันถอดทั้งหมด', 'gold') +
      '</div>',
    'stripBox',
  );
}
function vaultClick(cmd, n) {
  if (
    cmd === 'kitMode' &&
    gearModes[n] &&
    !selling &&
    (page === 'vault' || page === 'heroes') &&
    (!dialog || dialog === 'gear' || dialog === 'assign')
  ) {
    if (gearMode === gearModes[n]) return true;
    gearMode = gearModes[n];
    const slot = dialog === 'gear' ? gearAt(g, gearIndex).slot : null;
    const index = vaultIndex;
    if (page === 'vault') {
      if (dialog === 'assign') focusItem(index);
      else {
        vaultPage = 0;
        vaultIndex = -1;
      }
    }
    render();
    if (dialog === 'gear') openGearSlot(slot);
    if (dialog === 'assign') assignPanel(index);
    return true;
  }
  if (
    !dialog &&
    !selling &&
    ((cmd === 'stripHero' && page === 'heroes' && n === focusId && heroTab === 1) ||
      (cmd === 'stripMode' && page === 'vault'))
  ) {
    confirmStrip(page === 'vault' ? null : focusId);
    return true;
  }
  if (cmd === 'confirmStrip' && dialog === 'stripGear' && (page === 'heroes' || page === 'vault')) {
    const removed = unequipAll(g, gearMode, page === 'heroes' ? focusId : null);
    if (removed) save();
    closePanel();
    render();
    if (removed && saveOK) notice('ถอดชุด' + gearModeLabel() + 'แล้ว ' + removed + ' ชิ้น');
    return true;
  }
  if (cmd === 'teamtips') {
    showTeams(0);
    return true;
  }
  if (cmd === 'viewplan' && dialog === 'plans') {
    showTeams(n);
    return true;
  }
  if (cmd === 'useplan' && dialog === 'plans' && teamPlans[n].ids.every((id) => g.roster[id].lv)) {
    g.team = teamPlans[n].ids.slice();
    g.activeSquad = activeSquad(g);
    slot = 0;
    focusId = g.team[0];
    save();
    go('team');
    notice('เลือก ' + teamPlans[n].title + ' แล้ว');
    return true;
  }
  if (cmd === 'showloot' && dialog === 'outcome' && bt?.farm && bt.reward?.drop === n) {
    resetVault();
    focusItem(n);
    go('vault');
    return true;
  }
  if (page === 'farm') {
    if (cmd === 'farmtier') {
      farmTier = n;
      render();
      return true;
    }
    if (cmd === 'farmset') {
      farmSet = n;
      render();
      return true;
    }
    if (cmd === 'farmplay') {
      begin({ tier: farmTier, set: farmSet });
      return true;
    }
    if (cmd === 'ratesloot') {
      showRates();
      return true;
    }
  }
  if (page === 'heroes' && g.roster[focusId].lv) {
    if (cmd === 'equipbest' && n === focusId) {
      const old = power(n);
      if (autoEquip(g, n, gearMode)) {
        save();
        render();
        sfx('good');
        notice(
          'สวมให้' +
            heroes[n].name +
            'แล้ว · พลัง ' +
            fmt(old) +
            ' → ' +
            fmt(power(n)) +
            ' (+' +
            fmt(power(n) - old) +
            ')',
        );
      } else
        notice(
          !equipped(g, n, gearMode).length && !allGear(g).some((e) => g.items[e.id][gearMode] < 0)
            ? 'ไม่มีของว่าง · ไปด่านฟาร์มเพื่อรับเพิ่ม'
            : 'ชุดปัจจุบันให้พลังสูงสุดจากของที่ใช้ได้แล้ว',
        );
      return true;
    }
    if (cmd === 'gear') {
      openGearSlot(n);
      return true;
    }
    if (cmd === 'piece' && dialog === 'gear') {
      displayGear(n);
      return true;
    }
    if (cmd === 'piecepage' && dialog === 'gear') {
      displayGear(slotList(gearAt(g, gearIndex).slot)[n * 6].id);
      return true;
    }
    if (cmd === 'wear' && dialog === 'gear' && n === gearIndex) {
      if (wear(g, focusId, n, true, gearMode)) {
        save();
        closePanel();
        render();
        sfx('good');
      }
      return true;
    }
  }
  if (page === 'vault') {
    if (cmd === 'filtercount') {
      resetVault();
      filters.state = n;
      render();
      return true;
    }
    if (cmd === 'selectitem') {
      vaultIndex = n;
      render();
      return true;
    }
    if (cmd === 'bagpage') {
      vaultPage = n;
      render();
      return true;
    }
    if (cmd === 'clearfilters') {
      resetVault();
      render();
      return true;
    }
    if (cmd === 'assign' && n === vaultIndex) {
      assignPanel(n);
      return true;
    }
    if (cmd === 'give' && dialog === 'assign') {
      if (wear(g, n, vaultIndex, true, gearMode)) {
        save();
        closePanel();
        focusItem(vaultIndex);
        render();
        sfx('good');
      }
      return true;
    }
  }
  if (
    (cmd === 'forge' || cmd === 'autoforge') &&
    ((page === 'heroes' && dialog === 'gear' && n === gearIndex) ||
      (page === 'vault' && !dialog && !selling && n === vaultIndex)) &&
    ownedGear(g, n)
  ) {
    if (cmd === 'autoforge') {
      chooseAutoForge(n);
      return true;
    }
    const prior=g.items[n].plus;
    if (!forge(g, n)) {
      notice('ทองไม่พอ ลองรับรางวัลภารกิจหรือเล่นด่านซ้ำ');
      return true;
    }
    save();
    sfx(g.items[n].plus>prior?'good':'lose');
    notice(g.items[n].plus>prior?'เสริมพลังสำเร็จ':'เสริมพลังพลาด · โอกาสถัดไป '+forgeRate(g.items[n])+'%');
    if (page === 'vault') focusItem(n);
    render();
    if (page === 'heroes') displayGear(n);
    $('.itemDetail .itemArt')?.animate([{ filter: 'brightness(2)' }, { filter: 'brightness(1)' }], 560);
    return true;
  }
  return false;
}
function farmView() {
  const f = farms[farmTier],
    zone = stages[f.stage],
    lv = levelCurve[f.stage],
    ok = farmAllowed(g, farmTier, farmSet);
  const route = farms
    .map((v) =>
      btn(
        'farmtier:' + v.i,
        '<span class="roman">' +
          v.label +
          '</span><span><b>' +
          v.name +
          '</b><small>Lv. ' +
          levelCurve[v.stage] +
          '　·　' +
          fmt(expectedPower(v.stage)) +
          ' พลัง</small></span>' +
          (farmAllowed(g, v.i, farmSet) ? ic('next', 17) : ic('lock', 18)),
        'farmRow ' + (v === f ? 'chosen' : ''),
      ),
    )
    .join('');
  const mobs = f.pack
    .map(
      (id, k) =>
        '<span class="mobView ' +
        (monsters[id].fx === 'boss' ? 'bossView' : '') +
        '">' +
        art('m' + id) +
        '<small>' +
        badge(monsters[id].e, 19) +
        monsters[id].name +
        '</small></span>',
    )
    .join('');
  const banner =
    '<div class="farmBackdrop art ' +
    fields[zone.chapter] +
    '"><div class="farmTitle"><small>ระดับ ' +
    f.label +
    '　·　Lv. ' +
    lv +
    '</small><h2>' +
    f.name +
    '</h2></div><div class="farmPack">' +
    mobs +
    '</div></div>';
  const odds = f.rates
    .map(
      (pct, i) =>
        '<div style="color:' +
        grades[i + 1][1] +
        '"><span>' +
        grades[i + 1][0] +
        '</span><b>' +
        pct +
        '%</b></div>',
    )
    .join('');
  const power = expectedPower(f.stage);
  const routes = '<div class="farmRoutes"><h3>เลือกระดับ</h3>' + route + '</div>';
  const scene =
    '<div class="box farmScene">' +
    banner +
    '<div class="farmPower"><span>พลังแนะนำ <b>' +
    fmt(power) +
    '</b></span><span><span class="currentSquadName">' +
    squadName() +
    '</span> <b class="' +
    (teamScore(g, g.team, FARM_GEAR) >= power ? 'mint' : 'golden') +
    '">' +
    pwr(FARM_GEAR) +
    '</b></span></div><div class="oddsTitle"><b>โอกาสดรอปต่อชัยชนะ</b>' +
    btn('ratesloot', ic('help', 18) + ' รายละเอียด', 'textbtn') +
    '</div><div class="odds">' +
    odds +
    '</div></div>';
  const choices = collections
    .map(([name, c, mod2, mod3], i) =>
      btn(
        'farmset:' + i,
        art('gear' + i) +
          '<span><b style="color:' +
          c +
          '">' +
          name +
          '</b><small>② ' +
          gearText(mod2) +
          '　③ ' +
          gearText(mod3) +
          '</small></span>' +
          (i === farmSet ? ic('check', 22) : ''),
        'chooseSet ' + (farmSet === i ? 'chosen' : ''),
      ),
    )
    .join('');
  const prizes =
    '<div class="payout"><div class="previewGear">' +
    [0, 4, 8].map((i) => art('gear' + (i + farmSet))).join('') +
    '</div><span>สุ่ม 1 ชิ้น</span>' +
    coin(f.gold, 20) +
    '</div>';
  const target =
    '<div class="box farmTarget"><h3>เลือกเซตที่ต้องการ</h3>' +
    choices +
    prizes +
    '<div class="farmButtons">' +
    btn(
      'farmplay',
      ok
        ? ic('battle', 19) + ' ฟาร์ม 1 รอบ'
        : ic('lock', 19) + ' ผ่านด่าน ' + stages[f.unlock - 1].code + ' ก่อน',
      ok ? 'ghost' : 'gold full',
      '',
      !ok,
    ) +
    (ok ? btn('autorun', ic(autoFarmAllowed(g) ? 'auto' : 'lock', 19) + ' ' + autoFarmLabel(g), 'gold', '', !autoFarmAllowed(g)) : '') +
    '</div></div>';
  return (
    '<section class="page farms">' +
    ribbon(
      'ด่านฟาร์ม',
      '<div class="row currencyLinks">' + btn('sunRaid', art('sunStone') + ' บอสหินปลุกพลัง', 'raidShortcut') +
      btn('currencyOpen:gold', coin(0, 19).replace('0</span>', '</span>') + ' ฟาร์มทอง', 'ghost') +
      btn('currencyOpen:gems', jewel(0, 19).replace('0</span>', '</span>') + ' ฟาร์มเพชร', 'ghost') + '</div>',
      '<div class="row farmLinks">' +
        (g.lastFarm ? btn('lastfarm', ic('scroll', 19) + ' สรุปล่าสุด', 'ghost') : '') +
        btn('squads', ic('cards', 19) + 'สลับทีม', 'ghost quickSquads', 'ทีมที่บันทึก') +
        btn('go:team', ic('team', 19) + ' จัดทีม', 'ghost') +
        btn('go:vault', ic('chest', 19) + ' คลังอุปกรณ์', 'ghost') +
        '</div>',
    ) +
    '<div class="farmLayout">' +
    routes +
    scene +
    target +
    '</div></section>'
  );
}
function showRates() {
  dialog = 'ratesloot';
  const body = farms
    .map(
      (f) =>
        '<div class="rateLevel ' +
        (f.i === farmTier ? 'current' : '') +
        '"><b>' +
        f.label +
        '　' +
        f.name +
        '</b>' +
        f.rates.map((n, i) => '<span style="color:' + grades[i + 1][1] + '">' + n + '%</span>').join('') +
        '</div>',
    )
    .join('');
  const head =
    '<div class="rateLevel"><b>ระดับด่าน</b>' +
    grades
      .slice(1)
      .map((v) => '<b style="color:' + v[1] + '">' + v[0] + '</b>')
      .join('') +
    '</div>';
  panel(
    'อัตราดรอปและค่าสุ่ม',
    head +
      body +
      '<p>ชนะรับ 1 ชิ้นจากเซตที่เลือก เข็มกลัด เกราะ และรองเท้ามีโอกาสเท่ากัน แต่ละชิ้นสุ่มค่าสเตตัสรองคนละชนิดกัน ค่าที่สุ่มได้จะติดกับของชิ้นนั้นเมื่อเสริมพลังหรือย้ายผู้สวม</p><div class="rangeGrid">' +
      grades
        .slice(1)
        .map(
          ([s, c, lo, hi, l, h], i) =>
            '<div><b style="color:' +
            c +
            '">' +
            s +
            ' · ' +
            (i + 1) +
            ' ค่า</b><small>HP / ATK / DEF　+' +
            lo +
            '–' +
            hi +
            '%<br>SPD　+' +
            l +
            '–' +
            h +
            '　·　CRIT　+' +
            l +
            '–' +
            h +
            '%</small></div>',
        )
        .join('') +
      '</div>',
    'wide ratePanel',
  );
}
function farmResult(b, refresh = false) {
  const f = farms[b.farm.tier],
    won = b.over === 'win',
    r = b.reward;
  let body = '<p class="center">' + f.label + ' · ' + f.name + '　/　' + b.round + ' รอบ</p>';
  if (won) {
    const e = gearAt(g, r.drop);
    body +=
      '<div class="dropHero" style="--grade:' +
      grades[e.rare][1] +
      '">' +
      itemArt(e) +
      '<div><h3>' +
      e.name +
      '</h3>' +
      itemLabel(e) +
      ' · #' +
      itemNumber(g, e.id) +
      '　' +
      coin(r.gold, 21) +
      '</div>' +
      pinButton(r.drop) +
      '</div><div class="baseStats"><small>ค่าหลัก</small><b>' +
      gearText(modifier(e, 0)) +
      '</b></div><div class="subTitle">สุ่มค่าสเตตัสรองได้ ' +
      e.rare +
      ' ค่า</div>' +
      subStats(e);
  } else body += '<p>ยังไม่ได้รับอุปกรณ์ ลองสลับทีม เสริมพลังของที่สวม หรือเลือกฟาร์มระดับก่อนหน้า</p>';
  body +=
    '<div class="row actions">' +
    btn('go:farm', 'ด่านฟาร์ม', 'ghost') +
    (won ? btn('showloot:' + r.drop, 'ดูในคลัง', 'ghost') : btn('go:team', 'จัดทีม', 'ghost')) +
    btn('again', 'ฟาร์มอีกครั้ง', 'gold') +
    '</div>';
  panel(won ? 'ได้รับอุปกรณ์' : 'พ่ายแพ้', body, 'wide farmResult', false);
  if (!refresh) sfx(won ? 'win' : 'lose');
}
function showTeams(n = 0) {
  const v = teamPlans[n],
    missing = v.ids.filter((i) => !g.roster[i].lv);
  dialog = 'plans';
  const list = teamPlans
    .map((plan, i) =>
      btn(
        'viewplan:' + i,
        '<b>' + plan.title + '</b><small>' + plan.use + '</small>',
        'planChoice ' + (n === i ? 'chosen' : ''),
      ),
    )
    .join('');
  const trio = v.ids
    .map(
      (id) =>
        '<span>' +
        face(id) +
        '<b>' +
        heroes[id].name +
        '</b><small>' +
        (formationRow(v.ids.indexOf(id)) === 'front' ? 'หน้า' : 'หลัง') +
        ' · ' +
        (g.roster[id].lv ? 'Lv. ' + g.roster[id].lv : 'ยังไม่มี') +
        '</small></span>',
    )
    .join('');
  panel(
    'ทีมแนะนำ',
    '<div class="plans"><div>' +
      list +
      '</div><div class="planDetails"><div class="teamPeople">' +
      trio +
      '</div>' +
      '<p><b class="mint">จุดเด่น</b> ' +
      v.good +
      '</p><p><b class="red">จุดด้อย</b> ' +
      v.bad +
      '</p><p><b>วิธีเล่น</b> ' +
      v.tip +
      '</p><p><b>เซตที่แนะนำ</b> ' +
      v.gear +
      '</p>' +
      btn(
        'useplan:' + n,
        missing.length ? 'ขาด ' + missing.map((i) => heroes[i].name).join(' · ') : 'จัดทีมนี้',
        'gold full',
        '',
        !!missing.length,
      ) +
      '</div></div>',
    'teamBook',
  );
}
