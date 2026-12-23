// Presets store member IDs in formation order. Power and bonuses always use current equipment.
function bonusText(team = g.team) {
  return statBoostText(formationBonuses(team).bonus);
}
function statBoostText(bonus) {
  return Object.entries(bonus)
    .map(([key, value]) => statNames[key] + ' +' + value + (key === 'spd' ? '' : '%'))
    .join(' · ');
}
function squadName() {
  const i = activeSquad(g);
  return i == null ? 'ทีมของฉัน' : esc(g.squads[i].name);
}
function squadFaces(team) {
  const cells = team.map(
    (id) =>
      '<span class="squadFace" title="' +
      heroes[id].name +
      ' · Lv. ' +
      g.roster[id].lv +
      '">' +
      face(id) +
      badge(heroes[id].e, 16) +
      '</span>',
  );
  return (
    '<div class="squadFaces"><div>' +
    cells.slice(0, 3).join('') +
    '</div><div>' +
    cells.slice(3).join('') +
    '</div></div>'
  );
}
function squadInfo(team) {
  const info = formationBonuses(team);
  return (
    squadFaces(team) +
    '<div class="squadDetails"><span title="' +
    bonusText(team) +
    '">' +
    ic('shine', 15) +
    info.name +
    '</span><strong>' +
    ic('bolt', 16) +
    fmt(teamScore(g, team, gearMode)) +
    '</strong></div>'
  );
}
const removeMark =
  '<svg viewBox="0 0 24 24" style="width:18rem;height:18rem" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7"/></svg>';
function squadCard(s, i, current) {
  const head = '<i class="squadIndex">0' + (i + 1) + '</i>';
  if (!s)
    return btn(
      'storeTeam:' + i,
      head + '<i class="emptyPlus">+</i><b>บันทึกทีมปัจจุบัน</b><small>ช่องว่าง</small>',
      'squadCard blankSquad',
      'บันทึกทีมปัจจุบันลงช่อง ' + (i + 1),
    );
  const active = current === i;
  return (
    '<section class="squadCard' +
    (active ? ' squadCurrent' : '') +
    '"><div class="squadTitle">' +
    head +
    '<b>' +
    esc(s.name) +
    '</b>' +
    btn('labelTeam:' + i, ic('edit', 16), 'squadTool', 'เปลี่ยนชื่อทีมช่อง ' + (i + 1)) +
    btn('removeTeam:' + i, removeMark, 'squadTool deleteTool', 'ลบทีมช่อง ' + (i + 1)) +
    '</div>' +
    squadInfo(s.team) +
    '<div class="squadButtons">' +
    btn('storeTeam:' + i, 'บันทึกทับ', 'ghost', 'บันทึกทีมปัจจุบันทับช่อง ' + (i + 1), active) +
    btn(
      'applyTeam:' + i,
      active ? ic('check', 17) + 'ใช้อยู่' : 'ใช้ทีมนี้',
      active ? 'squadUsed' : 'gold',
      'เลือกทีมช่อง ' + (i + 1),
      active,
    ) +
    '</div></section>'
  );
}
let squadReturn = null;
function showSquads() {
  if (dialog === 'farmSetup') squadReturn = { times: $('#times').value };
  else if (dialog !== 'squadForm') squadReturn = null;
  dialog = 'squads';
  const current = activeSquad(g);
  panel(
    'ทีมที่บันทึก',
    '<div class="squadHelp"><span>เก็บสมาชิกและตำแหน่งได้ 6 ทีม · ใช้ชุด' +
      gearModeLabel() +
      'ของวีรชน</span><span class="rearTag">' +
      ic('bolt', 17) +
      'หลัง 3</span><span class="frontTag">' +
      ic('shield', 17) +
      'หน้า 2</span></div>' +
      '<div class="squadGrid">' +
      g.squads.map((s, i) => squadCard(s, i, current)).join('') +
      '</div>',
    'squadBook',
  );
}
function squadForm(mode, i) {
  if (!validSquadSlot(i) || dialog !== 'squads') return;
  const s = g.squads[i],
    remove = mode === 'removeTeam',
    rename = mode === 'labelTeam';
  if ((remove || rename) && !s) return;
  dialog = 'squadForm';
  const title = remove
    ? 'ลบทีมที่บันทึก'
    : rename
      ? 'เปลี่ยนชื่อทีม'
      : s
        ? 'บันทึกทับทีมเดิม'
        : 'บันทึกทีมปัจจุบัน';
  const text = remove
    ? 'ลบ “' + esc(s.name) + '” ออกจากช่องนี้เท่านั้น ทีมที่กำลังใช้อยู่และวีรชนจะยังอยู่ครบ'
    : rename
      ? 'ชื่อใหม่จะใช้กับสมาชิกและตำแหน่งที่บันทึกไว้'
      : s
        ? 'แทนที่ “' + esc(s.name) + '” ด้วยสมาชิกและตำแหน่งด้านบน'
        : 'บันทึกตำแหน่งทั้งห้าไว้ใช้บนแผนที่และด่านฟาร์ม';
  const name = s?.name || ['ทีมผจญภัย', 'ทีมฟาร์ม', 'ทีมปราบบอส'][i] || 'ทีม ' + (i + 1);
  panel(
    title + ' · ' + (i + 1),
    '<div class="squadSample">' +
      squadInfo(remove || rename ? s.team : g.team) +
      '</div><p class="center">' +
      text +
      '</p>' +
      (remove
        ? ''
        : '<label class="teamNameInput">ชื่อทีม<input id="squadName" maxlength="20" autocomplete="off" value="' +
          esc(name) +
          '"></label>') +
      '<div class="row actions">' +
      btn('close', 'ยกเลิก', 'ghost') +
      btn(
        'commitTeam:' + i,
        remove ? 'ยืนยันลบ' : s && !rename ? 'ยืนยันบันทึกทับ' : 'บันทึก',
        remove ? 'danger' : 'gold',
      ) +
      '</div>',
    'squadDialog',
  );
  $('.squadDialog').dataset.mode = mode;
  $('#squadName')?.select();
}
function leaveSquads() {
  const back = squadReturn;
  squadReturn = null;
  popup.innerHTML = '';
  dialog = '';
  if (back && (page === 'farm' || page === 'raid')) {
    farmSetup();
    $('#times').value = back.times;
    updateEstimate();
  }
}
function squadClick(cmd, i) {
  if (page === 'fight' || locked) return false;
  if (cmd === 'squads' && (!dialog || dialog === 'farmSetup')) {
    showSquads();
    return true;
  }
  if (cmd === 'resonance' && !dialog) {
    showResonance();
    return true;
  }
  if (dialog === 'squads' && ['labelTeam', 'removeTeam', 'storeTeam'].includes(cmd)) {
    squadForm(cmd, i);
    return true;
  }
  if (dialog === 'squads' && cmd === 'applyTeam') {
    if (!useSquad(g, i)) return true;
    slot = 0;
    focusId = g.team[0];
    save();
    render();
    leaveSquads();
    if (saveOK && !dialog) notice('เลือกทีม ' + g.squads[i].name + ' แล้ว');
    return true;
  }
  if (dialog === 'squadForm' && cmd === 'commitTeam' && validSquadSlot(i)) {
    const mode = $('.squadDialog').dataset.mode;
    const name = $('#squadName')?.value.trim();
    if (mode !== 'removeTeam' && !name) {
      notice('กรุณาใส่ชื่อทีม');
      return true;
    }
    if (mode === 'removeTeam') {
      if (!deleteSquad(g, i)) return true;
    } else if (mode === 'labelTeam') {
      g.squads[i] = squadSnapshot(g.squads[i].team, i, name);
    } else if (!saveSquad(g, i, name)) return true;
    save();
    render();
    showSquads();
    if (saveOK) sfx('good');
    return true;
  }
  return false;
}
function showResonance() {
  dialog = 'resonance';
  const active = formationBonuses(g.team);
  const rows = formationPatterns
    .map(({ key, name, bonus }) => {
      const selected = active.key === key;
      const dots = Array.from(key, (n, i) =>
        ('<i style="--tone:' + palette[i] + '"></i>').repeat(Number(n)),
      ).join('');
      return (
        '<div class="bonusRow' +
        (selected ? ' bonusOn' : '') +
        '"><span class="bonusCounts">' +
        key.split('').join(' + ') +
        '<span>' +
        dots +
        '</span></span><b>' +
        name +
        '</b><span>' +
        statBoostText(bonus) +
        '</span>' +
        (selected ? ic('check', 20) : '') +
        '</div>'
      );
    })
    .join('');
  panel(
    'ตำแหน่งและโบนัสธาตุ',
    '<div class="rowGuide"><article><b>' +
      ic('shield', 21) +
      'แถวหน้า · 2 คน</b>รับดาเมจตรงลดลง 15% เมื่อทั้งสองแถวมีคนยืนอยู่ ศัตรูที่โจมตีเดี่ยวจะเลือกแถวหน้า 80% ของครั้งที่โจมตี</article>' +
      '<article><b>' +
      ic('bolt', 21) +
      'แถวหลัง · 3 คน</b>ทำดาเมจเพิ่ม 12% รวมถึงการเผาไหม้ และเพิ่มการรักษากับโล่ที่คำนวณจาก ATK อีก 12%</article></div>' +
      '<div class="resonanceNote"><span>ตัวเลขคือจำนวนคนที่ใช้แต่ละธาตุ สีเป็นตัวอย่าง ทีมได้โบนัสเดียวตลอดศึก</span><b>' +
      g.team.map((id) => badge(heroes[id].e, 22)).join('') +
      '</b></div>' +
      rows,
    'resonanceGuide',
  );
}
