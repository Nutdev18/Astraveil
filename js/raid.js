function raidLobby() {
  const boss = raidBoss(g),
    canEnter = raidAllowed(g);
  const lineup = g.team
    .map((id) => '<div>' + face(id) + '<small>Lv. ' + g.roster[id].lv + '</small></div>')
    .join('');
  const label = canEnter ? 'ท้าทายบอส' : 'ผ่าน 1-5 เพื่อปลดล็อก';
  return (
    '<section class="page raidPage">' +
    ribbon(
      'บอสหินปลุกพลัง',
      'ท้าทายซ้ำได้ · ใช้ชุดฟาร์มของ',
      '<div class="row farmLinks">' +
        btn('go:farm', ic('back', 17) + ' ด่านฟาร์ม', 'ghost') +
        (g.lastRaid ? btn('lastfarm', ic('scroll', 19) + ' สรุปล่าสุด', 'ghost') : '') +
        btn('sunHero', art('sunStone') + ' ปลุกพลัง' + heroes[raidHeroId()].name, 'ghost') +
        btn('squads', ic('cards', 19) + ' สลับทีม', 'ghost') +
        btn('go:team', ic('team', 18) + ' จัดทีม', 'ghost') +
        '</div>',
    ) +
    '<div class="raidStage box">' +
    art('sunArena') +
    '<div class="raidFloor"></div>' +
    art('eclipse') +
    '<div class="raidName"><h3>' +
    badge(boss.e, 29) +
    boss.name +
    ' <small>Lv. ' +
    boss.lv +
    '</small></h3>' +
    '<div>HP <b>' +
    fmt(boss.hp) +
    '</b>　ATK <b>' +
    boss.atk +
    '</b>　DEF <b>' +
    boss.def +
    '</b>　SPD <b>' +
    boss.spd +
    '</b></div></div>' +
    '<div class="raidInfo">' +
    '<div><div class="raidEyebrow">' +
    ic('shine', 16) +
    ' ศึกบอสเดี่ยว　 5 VS 1</div><h1>' +
    raidInfo.name +
    '</h1>' +
    '<p>ทุกเทิร์นที่ 3 ของบอส <b>' +
    boss.special +
    '</b> จะโจมตีทั้งทีม<br>HP ของบอสเพิ่มตามพลังทีมที่เกิน ' +
    fmt(boss.power) +
    '</p></div>' +
    '<div class="raidLoot">' +
    art('sunStone') +
    '<div>หินปลุกพลัง <b>× ' +
    raidInfo.stones +
    '</b><small>ได้รับทุกครั้งที่ชนะ</small></div><span>มีอยู่ <b>' +
    fmt(g.stones) +
    '</b></span></div>' +
    '<div><div class="raidTeamPower"><strong>' +
    squadName() +
    '</strong><span>' +
    ic('bolt', 18) +
    ' ' +
    pwr(FARM_GEAR) +
    '</span></div><div class="raidParty">' +
    lineup +
    '</div></div>' +
    '<div class="raidActions">' +
    btn('raidFight', (canEnter ? ic('battle', 20) : ic('lock', 20)) + label, 'ghost', '', !canEnter) +
    btn(
      'autorun',
      ic(canEnter && autoFarmAllowed(g) ? 'auto' : 'lock', 20) + ' ' + autoFarmLabel(g),
      'gold',
      canEnter ? '' : 'ผ่านด่าน 1-5 เพื่อปลดล็อก',
      !canEnter || !autoFarmAllowed(g),
    ) +
    '</div>' +
    '</div></div></section>'
  );
}

function raidRunHeading() {
  return (
    '<div class="runHeader art sunArena raidRunBanner">' +
    '<div><small>' +
    raidInfo.name +
    '　·　Lv. ' +
    raidInfo.lv +
    '</small><b>' +
    raidInfo.boss +
    '</b></div>' +
    art(raidInfo.art) +
    '<span>' +
    art('sunStone') +
    ' หินปลุกพลัง × ' +
    raidInfo.stones +
    ' ต่อชัยชนะ</span></div>'
  );
}
function raidRunStatus() {
  const id = raidHeroId(), name = heroes[id].name, cost = awakeCost(id),
    missing = Math.max(0, cost - g.stones);
  const title = isAwake(g, id)
    ? 'ปลุกพลังครบแล้ว'
    : missing
      ? 'ขาดหินอีก ' + missing + ' ชิ้น'
      : readyToAwaken(id)
        ? name + 'พร้อมปลุกพลัง'
        : 'มีหินครบแล้ว';
  const hint = isAwake(g, id)
    ? 'หินที่ได้จะเก็บไว้ในคลัง'
    : g.roster[id].star === 6
      ? name + ' 6 ดาว · ใช้หินปลุกพลัง ' + cost + ' ชิ้น'
      : 'เลื่อน' + name + 'ให้ถึง 6 ดาวเพื่อปลุกพลัง';
  const gems = isAwake(g, id)
    ? ''
    : '<div class="stoneSlots" aria-hidden="true">' +
      Array.from({ length: cost }, (_, i) => art('sunStone', i < g.stones ? 'charged' : 'empty')).join('') +
      '</div>';
  return (
    '<div class="raidRunStatus">' +
    face(id) +
    '<div><b>' +
    title +
    '</b><small>' +
    hint +
    '</small></div>' +
    gems +
    '</div>'
  );
}
function raidRunSummary(r) {
  const id = raidHeroId();
  dialog = 'runReport';
  panel(
    'สรุปการฟาร์มหิน · ' + r.done + ' / ' + r.goal + ' รอบ',
    raidRunHeading() +
      (r.done < r.goal ? '<p class="center">จบก่อนกำหนด · นับเฉพาะรอบที่สู้จบแล้ว</p>' : '') +
      runCounts(r) +
      raidRunStatus() +
      '<div class="row actions">' +
      btn('close', 'กลับวิหาร', 'ghost') +
      btn(
        'sunHero',
        ic('shine', 18) + (isAwake(g, id) ? ' ดู' : ' ปลุกพลัง') + heroes[id].name,
        readyToAwaken(id) ? 'gold' : 'ghost',
      ) +
      btn('autorun', ic('auto', 20) + ' ' + autoFarmLabel(g), readyToAwaken(id) ? 'ghost' : 'gold', '', !autoFarmAllowed(g)) +
      '</div>',
    'wide summaryPanel raidReport',
  );
}
