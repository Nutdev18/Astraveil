// The slots are shown in the same order and on the same side as the battlefield.
function formationEditor(extra) {
  const index = activeSquad(g);
  const title = index === null ? 'ทีมออกศึก' : esc(g.squads[index].name);
  const links =
    '<div class="row formationLinks">' +
    btn('teamtips', ic('scroll', 21) + 'ทีมแนะนำ', 'ghost') +
    extra +
    btn('squads', ic('cards', 22) + 'ทีมที่บันทึก', 'gold') +
    '</div>';
  return (
    ribbon('จัดทีม', 'เลือกช่องแล้วกด “สลับ” ที่อีกคน หรือเลือกวีรชนทางขวา', links) +
    '<div class="split"><div class="box linebox formationBoard">' +
    '<div class="formationHeading row">' +
    ic('team', 24) +
    '<h3>' +
    title +
    '</h3>' +
    '<span>พลัง' +
    gearModeLabel() +
    '</span><strong>' +
    ic('bolt', 20) +
    pwr() +
    '</strong>' +
    btn('go:map', 'กลับแผนที่' + ic('next', 16), 'ghost small') +
    '</div><div class="formationColumns">' +
    formationColumn('back') +
    formationColumn('front') +
    '</div>' +
    formationBonusStrip() +
    '</div>' +
    library(true) +
    '</div>'
  );
}
function formationColumn(row) {
  const front = row === 'front';
  const title = front ? 'แถวหน้า' : 'แถวหลัง';
  const boost = round((BACK_OUTPUT - 1) * 100);
  const effect = front
    ? 'รับดาเมจตรง −' +
      round((1 - FRONT_DAMAGE) * 100) +
      '% · ถูกเล็งเดี่ยว ' +
      round(FRONT_TARGET_SHARE * 100) +
      '%'
    : 'โจมตี +' + boost + '% · ฮีลและโล่จาก ATK +' + boost + '%';
  const detail = front
    ? 'เมื่อทั้งสองแถวยังมีคนยืนอยู่ ศัตรูจะเล็งแถวหน้าบ่อยกว่าเมื่อโจมตีเดี่ยว'
    : 'เพิ่มความเสียหายที่ทำได้ และเพิ่มการรักษากับโล่ที่คิดจาก ATK';
  const cells = g.team.map((id, i) => (formationRow(i) === row ? formationCell(id, i, title) : '')).join('');
  return (
    '<section class="formationColumn ' +
    row +
    '" aria-label="' +
    title +
    '">' +
    '<div class="formationRowLabel" title="' +
    detail +
    '"><b>' +
    ic(front ? 'shield' : 'bolt', 21) +
    title +
    '</b><span>' +
    effect +
    '</span></div>' +
    cells +
    '</section>'
  );
}
const switchArrows =
  '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 7h18l-4-4M21 17H3l4 4"/></svg>';
function formationCell(id, index, rowTitle) {
  const h = heroes[id];
  const selected = index === slot;
  const position = rowTitle + ' ช่อง ' + (index + 1);
  const swap = selected
    ? '<i class="formationTick">' + ic('check', 16) + 'เลือกอยู่</i>'
    : btn(
        'swap:' + index,
        switchArrows + 'สลับ',
        'formationSwap',
        'สลับ' + h.name + 'กับ' + heroes[g.team[slot]].name,
      );
  return (
    '<div class="formationCell' +
    (selected ? ' here' : '') +
    '" style="--phase:-' +
    (index * 0.7 + 0.3) +
    's;--tempo:' +
    (3 + index * 0.2) +
    's">' +
    btn(
      'slot:' + index,
      '<i class="slotNumber">' +
        (index + 1) +
        '</i>' +
        art(heroSprite(id)) +
        '<b>' +
        badge(h.e, 21) +
        h.name +
        '</b><small>' +
        role[h.job] +
        '</small>',
      'fighter',
      position + ' · ' + h.name + (selected ? ' · เลือกอยู่' : ''),
    ) +
    btn('hero:' + id, 'Lv. ' + g.roster[id].lv + ic('next', 13), 'formationLevel', 'อัปเลเวล' + h.name) +
    swap +
    '</div>'
  );
}
function formationBonusStrip() {
  const info = formationBonuses(g.team);
  const icons = g.team
    .map((id) => heroes[id].e)
    .sort((x, y) => x - y)
    .map((e) => badge(e, 28))
    .join('');
  return btn(
    'resonance',
    '<span class="rankElements">' +
      icons +
      '</span>' +
      '<span class="rankBonus"><small>โบนัสธาตุ</small><b>' +
      info.name +
      '</b></span>' +
      '<strong>' +
      bonusText(g.team) +
      '</strong>' +
      ic('next', 20),
    'formationBonus',
    'ดูโบนัสธาตุทั้งหมด · ' + info.name,
  );
}
function editFormation(cmd, n) {
  if (!Number.isInteger(n)) return;
  if (cmd === 'slot') {
    if (!formationRow(n)) return;
    slot = n;
    render();
    return;
  }
  const id = cmd === 'swap' ? g.team[n] : n;
  if (!ownsHero(g, id)) {
    notice('ยังไม่มีวีรชนคนนี้ เลือกเมนูอัญเชิญเพื่อรับเพิ่ม');
    return;
  }
  const other = g.team.indexOf(id);
  if (other === slot) return;
  const team = [...g.team];
  if (other >= 0) team[other] = team[slot];
  team[slot] = id;
  if (!validTeam(g, team)) return;
  const changedBonus = formationBonuses(g.team).key !== formationBonuses(team).key;
  g.team = team;
  g.activeSquad = activeSquad(g);
  save();
  render();
  sfx('good');
  if (!g.film.idle || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const index of [slot, other]) {
    if (index < 0) continue;
    $('[data-do="slot:' + index + '"]').animate(
      [
        { opacity: 0.5, transform: 'translateY(5rem)' },
        { opacity: 1, transform: 'none' },
      ],
      240,
    );
  }
  if (changedBonus) $('.formationBonus').animate([{ filter: 'brightness(1.8)' }, { filter: 'none' }], 450);
}
