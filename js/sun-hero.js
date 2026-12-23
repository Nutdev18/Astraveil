// The awakening page previews the upgraded kit without touching combat or the saved portrait.
function readyToAwaken(id = focusId) {
  return !!awakenings[id] && ownsHero(g, id) && g.roster[id].star === 6 && !isAwake(g, id) && g.stones >= awakeCost(id);
}
function raidHeroId() {
  const ids = awakenings.map((_, id) => id).filter(id => !isAwake(g, id));
  return ids.find(id => g.roster[id].star === 6) ?? ids[0] ?? 0;
}

function solarPreviews() {
  return (
    btn('sunDemo:2', playSymbol + ' ดูไม้ตาย', 'gold', 'ดูตัวอย่าง ' + awakenings[focusId].kit[2].name + ' หลังปลุกพลัง') +
    btn('sunDemo:4', playSymbol + ' ดูท่าปลุกพลัง', 'ghost sunButton', 'ดูตัวอย่าง ' + awakenings[focusId].kit[3].name)
  );
}

function heroSkillList(h, sun = false) {
  const types = ['โจมตี', 'สกิล', 'ไม้ตาย', 'ปลุกพลัง'];
  const kit = sun ? awakenings[h.id].kit : heroKit(g, h.id);
  return (
    '<div class="skillset' +
    (sun ? ' sunSkills' : '') +
    '">' +
    kit
      .map(
        (s, k) =>
          '<div' +
          (k === 3 ? ' class="sunSpecial"' : '') +
          '><b>' +
          s.name +
          '</b><small>' +
          types[k] +
          '</small>' +
          (k === 3 ? '<em>' + ic('bolt', 13) + ' เกจม่วง 100</em>' : '') +
          '<p>' +
          describe(s) +
          '</p></div>',
      )
      .join('') +
    '<div><b>' +
    h.trait +
    '</b><small>ติดตัว</small><p>' +
    (sun ? awakenings[h.id].passive : heroPassive(g, h.id)) +
    '</p></div></div>'
  );
}

function sunAwakeView(h, r) {
  const done = isAwake(g, h.id),
    price = awakeCost(h.id);
  const cost = done
    ? '<div class="sunDone">' + ic('check', 19) + ' ปลุกพลังแล้ว</div>'
    : '<div class="sunGoal">' +
      btn(
        'htab:2',
        ic('star', 19) + ' ' + (r.lv ? r.star : 0) + ' / 6 ' + ic(r.star === 6 ? 'check' : 'next', 15),
        '',
        'ไปเลื่อนดาว',
      ) +
      '<span>' +
      art('sunStone') +
      ' หินปลุกพลัง <b>' +
      fmt(g.stones) +
      ' / ' +
      price +
      '</b></span></div>';
  const gain =
    'โจมตี / สกิล +' + solarGains[0] + '　ไม้ตาย +' + solarGains[2] + '　ป้องกัน +' + solarGains[3];
  return (
    '<div class="attributes sunPane">' +
    cost +
    heroSkillList(h, true) +
    '<div class="sunGains">' +
    ic('bolt', 16) +
    ' เกจม่วง　' +
    gain +
    '</div>' +
    '<div class="sunLinks">' +
    btn('sunRaid', ic('boss', 19) + ' ฟาร์มหิน', 'ghost', 'ไปด่าน ' + raidInfo.name) +
    (done
      ? btn('portrait', ic('edit', 17) + ' เลือกรูปโปรไฟล์', 'ghost sunButton')
      : !r.lv
        ? btn('go:summon', 'ไปอัญเชิญ', 'gold')
        : r.star < 6
          ? btn('htab:2', ic('star', 17) + ' เลื่อนเป็น 6 ดาวก่อน', 'gold')
          : btn(
              'sunConfirm',
              readyToAwaken() ? ic('shine', 17) + ' ปลุกพลัง' : 'ขาดหินอีก ' + (price - g.stones) + ' ชิ้น',
              'ghost sunButton',
              'ใช้หินปลุกพลัง ' + price + ' ชิ้น',
              !readyToAwaken(),
            )) +
    '</div></div>'
  );
}

function confirmSunAwakening() {
  const price = awakeCost(focusId);
  dialog = 'sunConfirm';
  panel(
    'ปลุกพลัง' + heroes[focusId].name,
    '<div class="sunTransform">' +
      profileFace(focusId, false) +
      ic('next', 29) +
      art(awakenings[focusId].face, 'face') +
      '</div>' +
      '<div class="sunOffering">' +
      art('sunStone') +
      ' ใช้หินปลุกพลัง ' +
      price +
      ' ชิ้น</div>' +
      '<p class="center">เปลี่ยน' + heroes[focusId].name + 'เป็น' +
      awakenings[focusId].title +
      'ถาวร<br>หลังปลุกพลังจะเหลือหิน ' +
      fmt(g.stones - price) +
      ' ชิ้น</p>' +
      '<div class="row actions">' +
      btn('close', 'ยกเลิก', 'ghost') +
      btn('sunAwaken', 'ยืนยันปลุกพลัง', 'ghost sunButton') +
      '</div>',
    'sunPrompt',
  );
}

function revealSunHero() {
  dialog = 'sunRevealed';
  const sparks = Array.from(
    { length: 22 },
    (_, k) =>
      '<i style="--deg:' +
      (k * 360) / 22 +
      'deg;--length:' +
      (k % 2 ? 245 : 191) +
      'rem;--t:' +
      (k % 4) * 65 +
      'ms"></i>',
  ).join('');
  panel(
    'ปลุกพลังสำเร็จ',
    '<div class="sunUnveiled"><div class="sunCanvas">' +
      art(awakenings[focusId].face, 'sunPortrait') +
      '<div class="sunCorona"><div class="sunFlight">' +
      sparks +
      '</div>' +
      art(awakenings[focusId].model, 'sunModel') +
      '</div></div>' +
      '<div class="sunInscription">' +
      '<div class="sunUnlocked">' +
      ic('shine') +
      ' ปลุกพลังสำเร็จ ' +
      ic('shine') +
      '</div>' +
      '<h2>' + heroes[focusId].name + '</h2><strong>' +
      awakenings[focusId].title +
      '</strong>' +
      rankStars(6, 6, 32) +
      '<div class="sunVerse"><b>' +
      awakenings[focusId].kit[3].name +
      '</b><p>ใช้ท่าปลุกพลังได้เมื่อเกจสีม่วงเต็ม</p></div>' +
      '<p class="sunNewPortrait">ปลดล็อกรูปใหม่แล้ว เลือกใช้ได้ที่โปรไฟล์</p>' +
      '<div class="row">' +
      btn('close', 'เสร็จสิ้น', 'ghost') +
      btn('sunDemo:4', playSymbol + ' ดูท่าปลุกพลัง', 'gold') +
      '</div></div></div>',
    'sunReveal sunRank' + (g.film.ultimate && g.film.full ? ' sunMotion' : ''),
  );
  if (g.film.ultimate && g.film.full) sfx('roll');
  else sfx('good');
}

function sunHeroClick(cmd, n) {
  if (cmd === 'pickSunPortrait') {
    previewPortrait(n || 0, true);
    return true;
  }
  if (cmd === 'sunHero' && (page !== 'fight' || dialog === 'outcome')) {
    focusId = raidHeroId();
    heroTab = 3;
    go('heroes');
    return true;
  }
  if (page !== 'heroes' || !awakenings[focusId]) return false;
  if (cmd === 'sunDemo' && [2, 4].includes(n) && (heroTab === 3 || isAwake(g, focusId))) {
    if (dialog === 'sunRevealed') closePanel();
    previewUltimate(focusId, n, true);
    return true;
  }
  if (heroTab !== 3) return false;
  if (cmd === 'sunConfirm' && !dialog && readyToAwaken()) {
    confirmSunAwakening();
    return true;
  }
  if (cmd === 'sunAwaken' && dialog === 'sunConfirm') {
    if (!awaken(g, focusId)) return true;
    save();
    if (!saveOK) {
      g[awakenings[focusId].key] = false;
      g.stones += awakeCost(focusId);
      closePanel();
      notice('บันทึกไม่ได้ คืนหินปลุกพลังแล้ว');
      return true;
    }
    render();
    revealSunHero();
    return true;
  }
  return false;
}
