function begin(farm = null, raid = false) {
  const hard = hardMode && !farm && !raid;
  if (hard && !hardOpen(g, hardIndex)) return;
  if (
    raid
      ? !raidAllowed(g)
      : farm
        ? !battleFarmAllowed(g, farm)
        : !hard && selected > progress(g).clear
  )
    return;
  cancelMovie();
  clearTimeout(timer);
  popup.innerHTML = '';
  dialog = '';
  auto = false;
  locked = false;
  page = 'fight';
  bt = start(g, hard ? hardIndex : selected, farm, raid, hard);
  renderBattle();
  if (g.film.intro) playIntro(bt);
  else plan();
}
function forecast(a) {
  let s = intent(a);
  if (a.frozen) return 'แช่แข็ง · ข้าม ' + s.name;
  return s.fx ? s.name + (s.all ? ' · หมู่' : '') : s.name;
}
function getState(a) {
  return [
    [a.queueGroup === 1 && !a.foe, 'ท้ายคิว', 'bad'],
    [a.moonMark, 'ตราจันทร์ ' + a.moonMark, 'moonTag'],
    [a.encore, 'สะท้อน ' + a.encore, 'moonTag'],
    [a.tempo, 'เร่ง ' + a.tempo, 'tempoTag'],
    [a.crest, 'ตรา ' + a.crest, 'lionWard'],
    [a.challenge, 'ยั่ว ' + a.challenge, 'lionWard'],
    [a.intercept, 'คุ้ม ' + a.intercept, 'lionWard'],
    [a.lifeSeed, 'เมล็ด', 'seed'],
    [a.immune, 'ภูมิ ' + a.immune, 'ward'],
    [a.regen, 'ฟื้น ' + a.regen, 'up regen'],
    [a.nature, 'พร ' + a.nature, 'nature'],
    [a.frozen, 'แช่แข็ง', 'ice'],
    [a.embers, 'สะสม ' + a.embers, 'ember'],
    [a.thawed, 'กันแช่', 'sky'],
    [a.slow, 'SPD↓ ' + a.slow, 'ice'],
    [a.shield && !a.phase, 'โล่ ' + a.shield, 'sky'],
    [a.protect, 'ตั้งรับ', 'sky'],
    [a.buff, 'ATK↑ ' + a.buff, 'up'],
    [a.burn, 'ไฟ ' + a.burn, 'hot'],
    [a.weak, 'ATK↓ ' + a.weak, 'bad'],
    [a.crack, 'DEF↓ ' + a.crack, 'bad'],
  ]
    .filter((q) => q[0])
    .map(([, t, c]) => '<i class="' + c + '">' + t + '</i>')
    .join('');
}
function statusReport(b) {
  if (!b.heroes.some(a => a.awakened)) return '';
  const fia = b.heroes.some(u => u.awakened && u.id === 2);
  const lion = b.heroes.some(u => u.awakened && u.id === 12);
  const luna = b.heroes.some(u => u.awakened && u.id === 13);
  const garden = fia || lion || luna
    ? '<h3>' + [fia && 'พรของฟีอา',lion && 'โล่เลออน',luna && 'จังหวะลูน่า'].filter(Boolean).join(' · ') + ' · ทีมเรา</h3>' + b.heroes.map(u =>
        '<div class="statusReport"><b>' + u.name + '</b> · ' + (alive(u) ? u.hp + '/' + u.max + (luna ? ' · SPD ' + turnSpeed(u) + ' · EN ' + u.energy + ' · คูลดาวน์ ' + u.cd : '') : 'ล้มลง') +
        (u.seedSpent ? ' · ใช้เมล็ดแล้ว' : '') + '<div class="statuses">' + getState(u) + '</div></div>'
      ).join('') +
      (fia ? '<p>ฟื้นทุกต้นเทิร์น · พรรับฮีล +30% · ภูมิกันสถานะลบ · เมล็ดกันตาย 1 ครั้ง</p>' : '') +
      (luna ? '<p>เร่ง SPD +25% · สะท้อนคืน 35 EN หลังใช้ไม้ตายหนึ่งครั้ง · ตราจันทร์ทำให้ศัตรูรับดาเมจตรง +20% ตัวเลขคือเทิร์นที่เหลือ</p>' : '') +
      (lion ? '<p>ยั่วดึงท่าเดี่ยวและลดดาเมจตรง 30% · คุ้มกันแบ่ง 40% ให้เลออนรับครึ่งหนึ่ง · ตราราชันกันการโจมตีครั้งถัดไปพร้อมสถานะลบ ตัวเลขคือเทิร์นที่เหลือ</p>' : '')
    : '';
  return garden + '<h3>สถานะศัตรู · รอบที่ ' + b.round + '</h3>' +
    b.foes.filter(alive).map(d =>
      '<div class="statusReport"><b>' + d.name + '</b> · SPD ' + turnSpeed(d) +
      ' · ' + forecast(d) + '<div class="statuses">' + getState(d) + '</div></div>'
    ).join('') + '<h3>เหตุการณ์ล่าสุด</h3>';
}
function miniPortrait(a) {
  return (
    '<span title="' +
    a.name +
    (a.foe ? '' : a.row === 'front' ? ' · แถวหน้า' : ' · แถวหลัง') +
    ' · SPD ' +
    turnSpeed(a) +
    '" class="orderface ' + (bt?.mirrors?.active && mirrorCloser(bt)===a ? 'mirrorCloser ' : '') +
    (a.foe ? 'villain' + (a.frozen ? ' frozenTurn' : '') : a.awakened ? 'orderAwake' : '') +
    '">' +
    (a.foe ? art(a.art || 'm' + a.id) : face(a.id)) +
    '</span>'
  );
}
// Shared with the cinematic camera. The middle of the three back slots is staggered
// outwards, leaving room for labels even on short landscape screens.
function fieldPoint(idx, raid = false, twins = false) {
  if (twins && idx >= TEAM_SIZE) return [[63,37],[63,88],[88,38],[88,89]][idx-TEAM_SIZE];
  if (raid && idx >= TEAM_SIZE) return [74, 81];
  const [x, y] = [
    [23.3, 34],
    [8.1, 61],
    [23.3, 90.8],
    [39.6, 35.8],
    [39.6, 91.4],
  ][idx % TEAM_SIZE];
  return [idx >= TEAM_SIZE ? 100 - x : x, y];
}
function fieldRank(a) {
  if (a.foe) return '';
  const front = a.row === 'front';
  const tip = front
    ? 'ลดความเสียหายโดยตรง 15% · ศัตรูเลือกโจมตีเดี่ยวที่แถวหน้า 80% เมื่อมีเพื่อนอยู่ทั้งสองแถว'
    : 'โจมตีแรงขึ้น 12% · การรักษาและโล่ที่คิดจาก ATK แรงขึ้น 12%';
  return (
    '<span class="fieldRank ' +
    (front ? 'vanguard' : 'rearguard') +
    '" title="' +
    tip +
    '">' +
    ic(front ? 'shield' : 'bolt', 16) +
    (front ? 'แถวหน้า' : 'แถวหลัง') +
    '</span>'
  );
}
function solarMeter(a) {
  if (!a.awakened) return '';
  return (
    '<div class="meter solarMeter' +
    (a.solar === 100 ? ' ready' : '') +
    '" role="meter" aria-label="เกจปลุกพลัง" aria-valuenow="' +
    a.solar +
    '" aria-valuemin="0" aria-valuemax="100" title="ปลุกพลัง ' +
    a.solar +
    '/100 · โจมตีหรือสกิล +20 · ไม้ตาย +40 · ตั้งรับ +10"><i style="width:' +
    a.solar +
    '%"></i></div>'
  );
}
function awakenedAura(a) {
  if (!a.awakened || !alive(a)) return '';
  const sparks = Array.from(
    { length: 12 },
    (_, i) =>
      '<i style="left:' +
      (10 + ((i * 31) % 82)) +
      '%;--delay:-' +
      i * 0.37 +
      's;--sway:' +
      (i % 2 ? -1 : 1) * (8 + i) +
      'rem"></i>',
  ).join('');
  return '<span class="elementEmbers' + (a.id === 1 ? ' tideBubbles' : a.id === 2 ? ' leafAura' : a.id === 12 ? ' lionAura' : a.id === 13 ? ' lunaAura' : '') + '" aria-hidden="true">' + sparks + '</span>';
}
function unitArt(a) {
  const idx = a.idx,
    foe = a.foe,
    boss = foe && a.fx === 'boss',
    singleBoss = (bt.raid || bt.wind || bt.judge || bt.mirrors) && foe,
    selectedTarget = foe && bt.target === idx,
    acting = bt.now === a;
  const [x, y] = fieldPoint(idx, bt.raid || bt.wind || bt.judge || bt.mirrors, bt.twins);
  let warn = foe && !a.twin && !a.frozen && intent(a).fx ? '<i class="warning">' + ic('bolt', 14) + forecast(a) + '</i>' : '';
  return (
    '<div class="unit ' +
    idleClass(a) +
    ' ' +
    (boss ? 'big ' : '') +
    (singleBoss ? 'eclipseFoe ' : '') +
    (a.vespera ? 'judgeFoe queenFoe ' : a.argus ? 'judgeFoe ' : a.aira ? 'airaFoe ' : '') +
    (a.twin ? 'foxTwin ' + (a.fireRole ? 'fireFox ' : 'waveFox ') : a.attendant ? 'foxGuard ' : '') +
    (bt.wind?.rows.includes(a.row) && alive(a) ? (needsAnchor(bt,a) ? 'windMarked ' : 'windHeld ') : '') +
    (a.awakened ? 'awakenedUnit ' : '') +
    (foe ? 'monster ' : '') +
    (a.frozen ? 'frozenUnit ' : '') +
    (acting ? 'acting ' : '') +
    (selectedTarget ? 'aim ' : '') +
    (alive(a) ? '' : 'fallen') +
    '" id="u' +
    idx +
    '" style="left:' +
    x +
    '%;top:' +
    y +
    '%;--aura:' +
    palette[a.e] +
    idleTime(a) +
    ';z-index:' +
    round(y) +
    '">' +
    '<div class="ground"></div>' +
    (a.twin && !alive(a) && bt.twins.deadline ? '<span class="soulWisp">'+art('thread')+'<b>'+a.name+' · รอชุบ</b></span>' : '') +
    (bt.wind?.rows.includes(a.row) && alive(a) ? '<span class="windPin">' + art('anchor') +
      (needsAnchor(bt,a) ? windRow(a.row) : 'ยึดแล้ว') + '</span>' : '') +
    '<div class="puppet">' +
    awakenedAura(a) +
    fieldFigure(a) +
    (a.crest ? '<i class="lionCrest" aria-hidden="true"></i>' : '') +
    (a.frozen ? '<i class="icePrison" aria-hidden="true"></i>' : '') +
    idleDust(a) +
    '<div class="above"><div class="statuses">' +
    getState(a) +
    '</div>' +
    warn +
    (selectedTarget && !singleBoss && !bt.twins ? '<i class="cursor"></i>' : '') +
    '</div></div>' +
    '<div class="nameplate">' +
    fieldRank(a) +
    (a.twin ? '<span class="foxRole">' + ic(a.fireRole?'fire':'drop',18) +
       (a.chanting?'ชุบ':a.fireRole?'ไฟ':'คลื่น')+'</span>' : '') +
    '<div class="row">' +
    badge(a.e, 22) +
    (singleBoss ? '<span class="eclipseLevel">' + ic('boss', 17) + ' Lv. ' + (a.aira || a.argus || a.vespera ? a.lv : raidInfo.lv) + '</span>' : '') +
    '<b>' +
    a.name +
    '</b><small>' +
    (singleBoss || a.twin ? fmt(a.hp) + ' / ' + fmt(a.max) : a.hp + '/' + a.max) +
    '</small></div><div class="meter"><i style="width:' +
    100 * ratio(a) +
    '%"></i></div>' +
    (a.phase ? stormArmor(a) : '') +
    (a.twin && (bt.now===a || bt.order.includes(a)) && intent(a).fx && !a.chanting ? '<span class="foxCast">' + forecast(a) + '</span>' : '') +
    (foe ? '' : '<div class="meter energy"><i style="width:' + a.energy + '%"></i></div>') +
    solarMeter(a) +
    '</div>' +
    (foe && alive(a)
      ? btn('target:' + idx, '', 'targetBtn', a.name + ' · ธาตุ' + elements[a.e] + ' · ' + forecast(a))
      : '') +
    '</div>'
  );
}
function awakenedSkill(s, k, icon, tag, a) {
  const title = ['โจมตี', 'สกิล', 'ไม้ตาย', 'ป้องกัน', 'ปลุกพลัง'][k];
  const amount = s.mult ? round(s.mult * 100) + '% ATK' : '';
  const text = s.fx==='seal' ? 'ใช้ 1 เทิร์น • ไม่ทำดาเมจ' :
    k === 3
      ? 'ลดดาเมจตรง 64%'
      : a.id === 13
        ? ['เดี่ยว 130% ATK<br>ตราจันทร์ +20% × 2',
           'เดี่ยว 170% • DEF↓60%<br>คูลดาวน์เพื่อน −1',
           'หมู่ 210% • เพื่อน +45 EN<br>ทีม SPD +25% × 2', '',
           'EN เต็ม • สกิลพร้อม<br>เกจม่วง +20 • สะท้อน'][k]
      : a.id === 12
        ? ['เดี่ยว 120% ATK<br>+ 150% DEF',
           'ยั่ว • ลดดาเมจ 30%<br>2 เทิร์น • โล่ตน 20%',
           'หมู่ 220% • โล่ทีม 22%<br>คุ้มกัน 40% × 2 เทิร์น','',
           'หมู่ 300% (ATK+DEF)<br>โล่ 35% • กัน 1 ครั้ง'][k]
      : a.id === 2
        ? ['เดี่ยว 135% ATK<br>ฮีลคนเจ็บสุด 65% ATK',
           'ฮีลทีม 135% ATK<br>ฟื้น 45% ATK × 3 เทิร์น',
           'ล้างลบ • ฮีล 230% ATK<br>ภูมิคุ้มกัน 2 เทิร์น', '',
           'ชุบ / ฟื้นทีม 50% HP<br>เมล็ดกันตาย 1 ครั้ง'][k]
      : a.id === 1
        ? (s.all ? 'หมู่ ' : 'เดี่ยว ') + amount + '<br>' +
          ['เพื่อน EN ต่ำสุด +15 EN', 'DEF↓60% SPD↓25% × 2',
            'ATK↓30% × 3 • ' + (canFreeze(bt.units[bt.target]) ? 'แช่เป้า' : 'ชะลอเป้า'),
            '', (bt.foes.some(d => alive(d) && canFreeze(d)) ? 'แช่หมู่' : 'ชะลอ') + ' • ฟื้น ½ HP ที่เสีย'][k]
      : s.targets
        ? 'โจมตีสูงสุด ' + s.targets + ' เป้า<br>' + amount + ' ต่อเป้าหมาย'
        : 'หมู่ ' +
          amount + (s.detonate ? ' +' + s.detonate + '%/ชั้น' : '') +
          '<br>เผาไหม้ ' +
          round(s.burnRate * 100) +
          '% ATK × ' +
          s.burnTurns +
          ' เทิร์น';
  return (
    '<div class="skilldesc"><small>' +
    (k + 1) +
    ' · ' +
    title +
    '<i>' +
    tag +
    '</i></small>' +
    '<b>' +
    ic(icon, 21) +
    s.name +
    '</b><span>' +
    text +
    '</span>' +
    (k === 4 ? solarMeter(a) : '') +
    '</div>'
  );
}
function barSkills(a) {
  if (a.foe)
    return (
      '<div class="duelbar waiting"><div>' +
      ic('summon', 28) +
      ' เทิร์นศัตรู · ' +
      a.name +
      ' กำลังใช้ <b>' +
      intent(a).name +
      '</b></div></div>'
    );
  const id = a.id;
  const info =
    '<div class="activebio">' +
    face(id) +
    '<div><h3>' +
    badge(a.e, 25) +
    a.name +
    '</h3><span>HP ' +
    a.hp +
    ' / ' +
    a.max +
    '</span><div class="meter"><i style="width:' +
    100 * ratio(a) +
    '%"></i></div><span class="en">พลังงาน ' +
    a.energy +
    ' / 100</span><div class="meter energy"><i style="width:' +
    a.energy +
    '%"></i></div>' +
    (a.awakened ? '<span class="solarText">ปลุกพลัง ' + a.solar + ' / 100</span>' + solarMeter(a) : '') +
    '</div></div>';
  const moves = a.kit.slice(0, 3);
  moves.push({ name: needsAnchor(bt, a) ? 'ตั้งรับ (สมอ)' : 'ตั้งรับ', fx: 'guard' });
  if (a.awakened) moves.push(a.kit[3]);
  if (bt.sealTarget) {
    moves[0]={name:'ผนึก'+sealNames[bt.sealTarget],fx:'seal'};
    for(const k of [1,2,4]) if(moves[k]?.mult) moves[k]={...moves[k],name:moves[k].name+' → อาร์กัส'};
  }
  let skills = moves
    .map((s, k) => {
      let no = !legal(a, k),
        text = s.fx==='seal' ? 'ใช้ 1 เทิร์น • ไม่ทำดาเมจ' : k === 3 ? 'ลดดาเมจ 64%' : describe(s);
      let icon =
        k === 4
          ? (a.id === 1 ? 'drop' : a.id === 2 ? 'leaf' : a.id === 12 ? 'shield' : a.id === 13 ? runes[a.e] : 'sun')
          : k === 0
            ? 'battle'
            : k === 3
              ? 'shield'
              : k === 2
                ? 'summon'
                : s.fx === 'heal' || s.fx === 'light'
                  ? 'heal'
                  : s.fx === 'shield' || s.fx === 'challenge'
                    ? 'shield'
                    : runes[a.e];
      let tag =
        k === 4
          ? no
            ? a.solar + '/100'
            : 'พร้อม'
          : k === 1 && a.cd
            ? 'รอ ' + a.cd + ' เทิร์น'
            : k === 2
              ? no
                ? a.energy + '/100'
                : 'พร้อม'
              : ['+32 EN', a.id === 13 ? '+40 EN' : '+28 EN', '', '+40 EN'][k];
      return btn(
        'act:' + k,
        a.awakened
          ? awakenedSkill(s, k, icon, tag, a)
          : '<span class="skillorb">' +
              ic(icon, 31) +
              '</span><span class="skilldesc"><small>' +
              (k + 1) +
              ' · ' +
              ['โจมตี', 'สกิล', 'ไม้ตาย', 'ป้องกัน'][k] +
              '　' +
              tag +
              '</small><b>' +
              s.name +
              '</b><span>' +
              text +
              '</span></span>',
        'skill s' + k + (s.fx==='seal' ? ' sealing' : '') + (k === 3 && needsAnchor(bt,a) ? ' windGuard' : '') + ((k === 2 || k === 4) && !no ? ' charged' : ''),
        s.name +
          ' · ' +
          text +
          (a.awakened ? (k === 4 ? ' · ใช้เกจปลุกพลัง 100' : ' · เกจปลุกพลัง +' + solarGains[k]) : ''),
        no || auto,
      );
    })
    .join('');
  return (
    '<div class="duelbar' +
    (a.awakened ? ' solarKit' + (a.id === 1 ? ' tideKit' : '') : '') +
    '" style="--aura:' +
    palette[a.e] +
    '">' +
    info +
    '<div class="skillrow">' +
    skills +
    '</div></div>'
  );
}
function renderBattle() {
  let b = bt,
    a = b.now,
    p = battleStage(b),
    enemy = b.units[b.target],
    match = affinity(a, enemy);
  land.className =
    'art field ' + (p.arena || fields[p.chapter]) + (b.mirrors ? ' throneField' : b.judge ? ' judgmentField' : b.twins ? ' shrineField' : b.wind ? ' windField' : b.hard ? ' stormField' : '');
  $('#lights').className = 'arena';
  const pending = [a, ...b.order.filter(alive)];
  let top =
    '<div class="fighthead"><div class="row">' +
    btn('retreat', ic('back', 29), 'circle', 'ออกจากการต่อสู้') +
    '<div><b>' +
    p.code +
    ' · ' +
    p.name +
    '</b><small>รอบที่ ' +
    b.round +
    '　/　' +
    (b.hard ? 'HARD' : b.raid ? 'บอสปลุกพลัง' : b.farm?.kind ? 'ฟาร์มทรัพยากร' : b.farm ? 'ชิงอุปกรณ์' : p.boss ? 'ศึกบอส' : 'เนื้อเรื่อง') +
    '<span class="fieldResonance" title="โบนัสธาตุ · ' +
    bonusText(g.team) +
    '">' +
    ic('shine', 15) +
    b.formation.name +
    '</span>' +
    '</small></div></div><div class="row queue">' +
    pending.map(miniPortrait).join(ic('next', 16)) +
    '</div><div class="row controls">' +
    btn('fxsettings', ic('gear', 22), 'circle fxInBattle', 'คัตซีนและเอฟเฟกต์') +
    btn('log', ic('scroll', 23), 'circle', 'บันทึกการต่อสู้') +
    btn('help', ic('help', 23), 'circle', 'วิธีเล่น') +
    btn('speed', g.fast ? '×2' : '×1', 'speed') +
    btn('auto', ic('auto', 23) + ' อัตโนมัติ', 'auto ' + (auto ? 'on' : '')) +
    '</div></div>';
  let message = a.foe
    ? 'เทิร์นศัตรู · ' + a.name
    : auto
      ? 'ต่อสู้อัตโนมัติ'
      : 'เทิร์นของ' +
        a.name +
        '　·　' +
        (!b.raid && !b.hard && b.round === 1 && b.i === 0
          ? 'แตะศัตรูเพื่อเลือกเป้า แล้วกดใช้ท่า'
          : 'เป้าหมาย ' + enemy.name + '  ' + (match > 1 ? '▲ ชนะธาตุ' : match < 1 ? '▼ แพ้ธาตุ' : ''));
  if (!auto && !a.foe && a.awakened && !b.hard) {
    if (a.id === 1 && legal(a, 2))
      message = 'ทำนองเยือกแข็ง · ' + enemy.name + (canFreeze(enemy) ? ' จะข้าม 1 เทิร์น' : ' ต้านแช่แข็ง • SPD −25%');
    if (a.id === 0 && enemy.embers)
      message = enemy.name + ' · ไฟสะสม ' + enemy.embers + '/' + maxEmbers;
  }
  screenEl.innerHTML =
    top +
    '<div class="turnhint' +
    (b.mirrors ? ' hardHint judgeHint mirrorHint' : b.judge ? ' hardHint judgeHint' : b.twins ? ' hardHint twinHint' : b.wind ? ' hardHint windHint' : b.hard ? ' hardHint' : '') +
    '">' +
    (b.mirrors ? mirrorHint(b) : b.judge ? judgmentHint(b) : b.twins ? twinHint(b) : b.wind ? windHint(b) : b.hard ? stormHint(b, message) : message) +
    '</div><div id="board">' +
    (b.twins ? soulThread(b) : windLines(b)) +
    b.units.map(unitArt).join('') +
    scales(b) + mirrorGlass(b) +
    '</div>' +
    barSkills(a);
}
function plan() {
  clearTimeout(timer);
  if (!bt || locked || dialog || bt.over) return;
  if (bt.now.foe || auto)
    timer = setTimeout(
      () => {
        if (!bt || dialog || locked || (!bt.now.foe && !auto)) return;
        perform(autoPick(bt));
      },
      g.fast ? 220 : 620,
    );
}
function fightClick(cmd, n) {
  if (cmd === 'return') {
    if (bt.hard) {
      go('map');
      return;
    }
    selected = Math.min(LAST, bt.i + 1);
    chapter = stages[selected].chapter;
    go('map');
    return;
  }
  if (cmd === 'nextfight') {
    if (bt.hard) return;
    selected = Math.min(bt.i + 1, LAST);
    chapter = stages[selected].chapter;
    begin();
    return;
  }
  if (cmd === 'again') {
    begin(bt.farm, bt.raid);
    return;
  }
  if (locked || dialog || !bt || bt.over) return;
  if (cmd === 'speed' || cmd === 'auto') {
    if (cmd === 'speed') {
      g.fast = !g.fast;
      save();
    } else { auto = !auto; if(bt.judge) bt.sealTarget=''; }
    renderBattle();
    plan();
    return;
  }
  if (bt.now.foe || auto) return;
  if (cmd === 'seal') {
    const key=['blade','lamp'][n];
    if (key && chooseSeal(bt,bt.sealTarget===key?'':key)) renderBattle();
    return;
  }
  if (cmd === 'target' && bt.units[n]?.foe && alive(bt.units[n])) {
    if(bt.judge) bt.sealTarget='';
    bt.target = n;
    renderBattle();
  }
  if (cmd === 'act' && legal(bt.now, n)) perform(n);
}
function perform(k) {
  if (locked || dialog || !bt || bt.over) return;
  const b = bt,
    a = b.now,
    initial = b.units.map((u) => ({ ...u })),
    special = a.foe && intent(a).fx;
  clearTimeout(timer);
  if (!action(b, k)) return;
  // Resolve once before presentation. Skipping always ends at the same turn.
  if (b.over === 'win') {
    win(g, b);
    save();
  }
  const row = $('.turnhint');
  row.textContent = a.name + '　·　' + b.last.title;
  row.style.color = palette[a.e];
  playAction(b, initial, !!special, false, () => {
    if (bt !== b || page !== 'fight') return;
    renderBattle();
    if (b.over) result(b);
    else plan();
  });
}
function result(b) {
  auto = false;
  dialog = 'outcome';
  if (b.hard) return stormResult(b);
  if (b.raid) return raidResult(b);
  if (b.farm?.kind) return currencyResult(b);
  if (b.farm) return farmResult(b);
  const p = stages[b.i],
    won = b.over === 'win',
    r = b.reward,
    end = b.i === LAST;
  sfx(won ? 'win' : 'lose');
  let inner = '<p class="center">' + p.code + ' · ' + p.name + '　/　' + b.round + ' รอบ</p>';
  if (won) {
    inner +=
      '<div class="victory">' +
      rankStars(r.stars, 3, 56) +
      '</div><div class="row conditions">' +
      [
        ['ชนะการต่อสู้', true],
        ['รอดครบทีม', r.survive === b.heroes.length],
        ['ไม่เกิน 7 รอบ', b.round <= 7],
      ]
        .map(
          ([t, ok]) =>
            '<span class="' + (ok ? 'golden' : '') + '">' + ic(ok ? 'check' : 'x', 18) + ' ' + t + '</span>',
        )
        .join('') +
      '</div><div class="row earnings">' +
      (r.first ? 'ผ่านครั้งแรก' : 'เล่นซ้ำ') +
      coin(r.gold, 30) +
      jewel(r.gems, 30) +
      '</div>';
    if (r.first) inner += stageFrameReward(b.i);
    if (r.drop != null) inner += rewardGear(r.drop);
    if (p.boss) inner += '<p>' + chapters[p.chapter][2] + '</p>';
    else if (r.first)
      inner += '<p class="nextstory"><b>' + stages[b.i + 1].name + '</b>　' + stages[b.i + 1].story + '</p>';
    inner +=
      '<div class="row actions">' +
      btn('return', 'แผนที่', 'ghost') +
      btn('again', 'เล่นซ้ำ', 'ghost') +
      (p.boss ? btn('go:quests', 'รับภารกิจ', 'gold') : btn('nextfight', 'ด่านถัดไป' + ic('next'), 'gold')) +
      '</div>';
  } else {
    inner +=
      '<div class="loss">' +
      art('m' + p.pack[1]) +
      '</div><p>' +
      (levelCurve[b.i] > MAX_LEVEL
        ? 'วีรชนมีเลเวลสูงสุด ' +
          MAX_LEVEL +
          ' ลองเสริมอุปกรณ์ชุดสตอรี่ จัดแนวหน้าให้ทนทาน และเลือกวีรชนที่ชนะธาตุ'
        : 'ลองอัปเลเวลวีรชนให้ใกล้ Lv. ' + levelCurve[b.i] + ' สวมอุปกรณ์ และเลือกตัวละครที่ชนะธาตุ') +
      ' เตรียมตั้งรับเมื่อศัตรูแสดงชื่อท่าพิเศษ คุณกลับไปชนะด่านเก่าเพื่อเก็บทองได้ทุกเมื่อ</p><div class="row actions">' +
      btn('go:map', 'แผนที่', 'ghost') +
      btn('go:heroes', 'อัปเลเวล', 'ghost') +
      btn('again', 'ลองอีกครั้ง', 'gold') +
      '</div>';
  }
  panel(won ? (end ? 'จบการเดินทาง' : 'ชัยชนะ') : 'พ่ายแพ้', inner, 'wide ending', false);
}
function raidResult(b) {
  const won = b.over === 'win',
    id = raidHeroId(), name = heroes[id].name, ready = readyToAwaken(id);
  sfx(won ? 'win' : 'lose');
  const loot = won
    ? '<div class="sunPrize">' +
      art('sunStone') +
      '<div>หินปลุกพลัง <b>+' +
      b.reward.stones +
      '</b><small>มีทั้งหมด ' +
      fmt(g.stones) +
      ' ชิ้น</small></div></div>'
    : '<div class="loss">' + art(raidInfo.art) + '</div>';
  const hint = !won
    ? 'ลองเสริมชุดฟาร์มของ หรือกดตั้งรับก่อนบอสใช้ท่า' + raidInfo.special
    : isAwake(g, id)
      ? 'ปลุกพลังครบแล้ว · เก็บหินไว้ใช้ในภายหลังได้'
      : ready
        ? name + 'พร้อมปลุกพลังแล้ว'
        : 'ปลุกพลัง' + name + 'เมื่อมี 6 ดาวและหินปลุกพลัง ' + awakeCost(id) + ' ชิ้น';
  panel(
    won ? 'พิชิตบอสสำเร็จ' : 'พ่ายแพ้',
    '<p class="center">' +
      raidInfo.boss +
      '　·　' +
      b.round +
      ' รอบ</p>' +
      loot +
      '<p class="center">' +
      hint +
      '</p>' +
      '<div class="row actions">' +
      btn('sunRaid', 'วิหาร', 'ghost') +
      btn('sunHero', (ready ? 'ปลุกพลัง' : 'ดู') + name, ready ? 'gold' : 'ghost') +
      btn('again', won ? 'เล่นซ้ำ' : 'ลองอีกครั้ง', ready ? 'ghost' : 'gold') +
      '</div>',
    'wide ending raidEnding',
    false,
  );
}
