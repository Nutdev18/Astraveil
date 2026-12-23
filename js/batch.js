let selling = false,
  saleQuote = null,
  reviewPage = 0;
const marked = new Set();
function endSelling() {
  selling = false;
  marked.clear();
  saleQuote = null;
  reviewPage = 0;
}
function pinButton(id) {
  const on = !!g.items[id].pinned;
  return btn(
    'pin:' + id,
    ic(on ? 'lock' : 'unlock', 19) + (on ? 'ล็อกอยู่' : 'ล็อก'),
    'pinButton ' + (on ? 'pinned' : ''),
    on ? 'ปลดล็อกอุปกรณ์' : 'ล็อกเพื่อกันขาย',
  );
}
function tileIndicator(e, slotMode) {
  const row = g.items[e.id];
  if (row.pinned) return '<span class="cornerPin">' + ic('lock', 15) + '</span>';
  if (!selling || slotMode) return '';
  return (
    '<span class="cornerCheck">' +
    (inUse(row) ? ic('team', 15) : marked.has(e.id) ? ic('check', 16) : '') +
    '</span>'
  );
}
function selectionAction(cmd, rows, label) {
  const available = rows.filter((e) => sellable(g, e.id));
  const all = available.length > 0 && available.every((e) => marked.has(e.id));
  return btn(
    cmd,
    (all ? 'ยกเลิก' : 'เลือก') + label + ' (' + available.length + ')',
    'ghost full',
    '',
    !available.length,
  );
}
function salePanel(list, part, chosen) {
  const entries = Array.from(marked),
    amount = sum(entries.map((i) => resale(g, i)));
  const shown = list.reduce((n, x) => n + Number(marked.has(x.id)), 0);
  const detail = chosen
    ? '<div class="sellingItem">' +
      itemArt(chosen) +
      '<div><b>' +
      chosen.name +
      ' +' +
      g.items[chosen.id].plus +
      '</b><small>' +
      itemLabel(chosen) +
      ' · ' +
      (sellable(g, chosen.id)
        ? fmt(resale(g, chosen.id)) + ' ทอง'
        : g.items[chosen.id].pinned
          ? 'ล็อกไว้'
          : 'กำลังสวม') +
      '</small></div>' +
      pinButton(chosen.id) +
      '</div>'
    : '';
  return (
    '<aside class="salePanel box"><div class="saleHead"><strong>เลือกขาย ' +
    marked.size +
    ' ชิ้น</strong>' +
    btn('unmark', 'ล้างที่เลือก', 'textbtn', '', !marked.size) +
    '</div>' +
    '<p>' +
    (shown < marked.size ? 'รวม ' + (marked.size - shown) + ' ชิ้นที่อยู่นอกตัวกรอง · ' : '') +
    'ขายได้เฉพาะของที่ไม่ล็อกและว่างทั้งสองโหมด</p>' +
    '<div class="saleSelect">' +
    selectionAction('markpage', part, 'หน้านี้') +
    selectionAction('markall', list, 'ทุกหน้าตามตัวกรอง') +
    '</div>' +
    detail +
    '<div class="sellTotal"><span>ทองที่จะได้รับ</span>' +
    coin(amount, 26) +
    '</div>' +
    btn('review', ic('sell', 20) + ' ตรวจรายการขาย (' + marked.size + ')', 'gold full', '', !marked.size) +
    '</aside>'
  );
}
function toggleGroup(rows) {
  const ids = rows.filter((e) => sellable(g, e.id)).map((e) => e.id);
  const all = ids.every((id) => marked.has(id));
  for (const id of ids)
    if (all) marked.delete(id);
    else marked.add(id);
  render();
}
function reviewSale(p = 0) {
  if (!saleQuote) return;
  const { ids, gold } = saleQuote,
    per = 5,
    pages = Math.ceil(ids.length / per);
  reviewPage = clamp(p, pages - 1);
  const count = (test) => ids.reduce((n, i) => n + Number(test(i)), 0);
  const forged = count((i) => g.items[i].plus > 0),
    story = count((i) => i < equipment.length),
    legend = count((i) => g.items[i].rare === 4);
  const rows = ids
    .slice(reviewPage * per, (reviewPage + 1) * per)
    .map((i) => {
      const e = gearAt(g, i);
      return (
        '<div class="sellRow">' +
        itemArt(e) +
        '<div><b>' +
        e.name +
        ' +' +
        g.items[i].plus +
        '</b><small>' +
        itemLabel(e) +
        ' · #' +
        itemNumber(g, i) +
        '</small></div><small>' +
        (e.rare ? gearText(e.sub) : 'ของเนื้อเรื่อง') +
        '</small>' +
        coin(resale(g, i)) +
        '</div>'
      );
    })
    .join('');
  const caution = [
    story ? 'ของเนื้อเรื่อง ' + story + ' ชิ้นที่รับซ้ำไม่ได้' : '',
    legend ? 'ตำนาน ' + legend + ' ชิ้น' : '',
    forged ? 'เสริมแล้ว ' + forged + ' ชิ้น' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  dialog = 'saleReview';
  panel(
    'ยืนยันการขาย ' + fmt(ids.length) + ' ชิ้น',
    '<div class="reviewNote">ขายแล้วซื้อคืนไม่ได้' +
      (caution ? '<br>' + caution : '') +
      '</div>' +
      rows +
      '<div class="reviewFoot">' +
      pager('reviewpage', reviewPage, pages, 'หน้า') +
      '<b>รับทั้งหมด ' +
      coin(gold, 24) +
      '</b></div>' +
      '<div class="row actions">' +
      btn('close', 'กลับไปเลือก', 'ghost') +
      btn('sellconfirm', 'ยืนยันขาย ' + fmt(ids.length) + ' ชิ้น', 'danger') +
      '</div>',
    'reviewPanel',
  );
}
function confirmSale() {
  if (!saleQuote || dialog !== 'saleReview' || !selling || page !== 'vault') return;
  const count = saleQuote.ids.length;
  const gained = sellItems(g, saleQuote);
  saleQuote = null;
  closePanel();
  endSelling();
  vaultIndex = -1;
  if (gained) {
    save();
    sfx('good');
  }
  render();
  if (!saveOK) return;
  notice(
    gained
      ? 'ขายแล้ว ' + fmt(count) + ' ชิ้น · ได้รับ ' + fmt(gained) + ' ทอง'
      : 'รายการเปลี่ยนไป กรุณาเลือกของใหม่',
  );
}
function togglePin(i) {
  const slot = dialog === 'gear' && gearIndex === i,
    drop = dialog === 'outcome' && bt?.farm && bt.reward?.drop === i;
  const report = dialog === 'runReport' && g.lastFarm?.drops.some((x) => x.serial === itemNumber(g, i));
  const vault = page === 'vault' && !dialog && i === vaultIndex;
  if (!ownedGear(g, i) || !(slot || drop || report || vault)) return;
  setPinned(g, i, !g.items[i].pinned);
  marked.delete(i);
  save();
  if (slot) displayGear(i);
  else if (drop) farmResult(bt, true);
  else if (report) runSummary(summaryPage);
  else render();
}

// Repeated fights use the same turn engine as the battle screen.
let runTimer = 0,
  paused = false,
  summaryPage = 0,
  runSpeed = 1,
  lastGoal = 10;
function clearFarmTimer() {
  clearTimeout(runTimer);
  runTimer = 0;
}
function currentRun() {
  return page === 'raid' ? g.lastRaid : page === 'farm' ? g.lastFarm : null;
}
function reportHeading(r) {
  if (page === 'raid') return raidRunHeading();
  const f = farms[r.tier],
    set = collections[r.set];
  return (
    '<div class="runHeader art world' +
    stages[f.stage].chapter +
    '"><div><small>ระดับ ' +
    f.label +
    '　·　Lv. ' +
    levelCurve[f.stage] +
    '</small><b>' +
    f.name +
    '</b></div>' +
    '<span>' +
    art('gear' + r.set) +
    '<span>เซต' +
    set[0] +
    '</span></span></div>'
  );
}
function farmSetup() {
  if (!autoFarmAllowed(g)) return;
  const raid = page === 'raid';
  if (raid ? !raidAllowed(g) : page !== 'farm' || !farmAllowed(g, farmTier, farmSet)) return;
  dialog = 'farmSetup';
  const p = raid ? null : expectedPower(farms[farmTier].stage);
  const team = g.team
    .map(
      (i) =>
        '<div>' +
        face(i) +
        '<span><b>' +
        heroes[i].name +
        '</b><small>Lv. ' +
        g.roster[i].lv +
        '</small></span></div>',
    )
    .join('');
  panel(
    'ฟาร์มอัตโนมัติ',
    reportHeading({ tier: farmTier, set: farmSet }) +
      '<div class="runSquadHead">' +
      btn('squads', ic('cards', 18) + '<b>' + squadName() + '</b> · สลับทีม', 'squadSetupLink') +
      '<span>' +
      formationBonuses(g.team).name +
      '</span></div>' +
      '<div class="runTeam">' +
      team +
      '<div class="runPower"><span>พลังทีม <b class="' +
      (raid || teamScore(g, g.team, FARM_GEAR) >= p ? 'mint' : 'golden') +
      '">' +
      pwr(FARM_GEAR) +
      '</b></span><small>' +
      (raid ? 'HP บอส ' + fmt(raidBoss(g).hp) : 'แนะนำ ' + fmt(p)) +
      '</small></div></div>' +
      '<div class="runInput"><label for="times">จำนวนรอบ <small>1–' +
      MAX_RUNS +
      '</small></label><div>' +
      btn('adjust:-1', '−', 'ghost', 'ลดรอบ') +
      '<input type="number" inputmode="numeric" min="1" step="1" max="' +
      MAX_RUNS +
      '" id="times" value="' +
      (raid ? (g.lastRaid?.goal ?? awakeCost(0)) : lastGoal) +
      '">' +
      btn('adjust:1', '+', 'ghost', 'เพิ่มรอบ') +
      '</div></div>' +
      '<div class="runPresets">' +
      [1, 5, 10, 20, 50, 100].map((n) => btn('times:' + n, n + ' รอบ', 'ghost')).join('') +
      '</div>' +
      '<p id="estimate"></p><p class="runAdvice">' +
      (raid
        ? 'ใช้ชุดฟาร์มของ สู้เองโดยข้ามคัตซีน นับทั้งชนะและแพ้ ได้หินเมื่อชนะ บันทึกหลังจบแต่ละรอบ'
        : 'ทีมต่อสู้เองโดยข้ามคัตซีน นับทั้งชัยชนะและความพ่ายแพ้ ชนะจึงได้รับของและทอง บันทึกหลังจบแต่ละรอบ') +
      '</p>' +
      '<div class="row actions">' +
      btn('close', 'ยกเลิก', 'ghost') +
      btn('runstart', 'เริ่มฟาร์ม', 'gold') +
      '</div>',
    'wide runSetup',
  );
  $('#times').addEventListener('input', updateEstimate);
  updateEstimate();
}
function updateEstimate() {
  const n = Number($('#times').value),
    valid = validRunGoal(n);
  const action = $('#modal [data-do="runstart"]');
  action.disabled = !valid;
  action.innerHTML = ic('auto', 21) + (valid ? ' เริ่มฟาร์ม ' + n + ' รอบ' : ' เริ่มฟาร์ม');
  $$('.runPresets button').forEach((el) => el.classList.toggle('selected', el.dataset.do === 'times:' + n));
  $('#estimate').innerHTML = valid
    ? page === 'raid'
      ? 'มีหิน ' + fmt(g.stones) + ' ชิ้น　·　ถ้าชนะทุกรอบจะได้เพิ่ม ' + fmt(n * raidInfo.stones) + ' ชิ้น'
      : 'ถ้าชนะทุกรอบ　' + n + ' ชิ้น　' + coin(n * farms[farmTier].gold)
    : 'ใส่จำนวนเต็มตั้งแต่ 1 ถึง ' + MAX_RUNS + ' รอบ';
}
function runCounts(r) {
  const raid = r === g.lastRaid;
  const n = raid ? r.wins : r.drops.length;
  return (
    '<div class="runCounts">' +
    [
      ['ชนะ', n],
      ['แพ้', r.done - n],
      raid ? ['หินที่ได้รับ', '+' + fmt(n * raidInfo.stones)] : ['อุปกรณ์', n + ' ชิ้น'],
      raid ? ['หินที่มีตอนนี้', fmt(g.stones)] : ['ทองที่ได้', coin(n * farms[r.tier].gold, 21)],
    ]
      .map(([k, v]) => '<div><small>' + k + '</small><b>' + v + '</b></div>')
      .join('') +
    '</div>'
  );
}
function runGrades(r) {
  return (
    '<div class="smallOdds">' +
    grades
      .slice(1)
      .map(
        ([name, c], i) =>
          '<div style="color:' +
          c +
          '">' +
          name +
          ' <b>× ' +
          r.drops.filter((x) => x.rare === i + 1).length +
          '</b></div>',
      )
      .join('') +
    '</div>'
  );
}
function activity(r) {
  const raid = r === g.lastRaid;
  const latest = raid ? null : r.drops.at(-1);
  return (
    '<div class="runProgress"><b>' +
    (paused ? 'หยุดพัก' : 'กำลังฟาร์ม') +
    '</b><strong>' +
    r.done +
    ' / ' +
    r.goal +
    ' รอบ</strong></div><div class="runTrack"><i style="width:' +
    (100 * r.done) / r.goal +
    '%"></i></div>' +
    runCounts(r) +
    (raid
      ? raidRunStatus()
      : runGrades(r) +
        (latest
          ? '<div class="latestLoot">' +
            art('gear' + latest.base) +
            '<div><small>ของล่าสุด · รอบที่ ' +
            latest.turn +
            '</small><b>' +
            equipment[latest.base].name +
            '　' +
            itemLabel(latest) +
            '</b></div></div>'
          : '<div class="latestLoot"><small>' +
            (r.done ? 'ยังไม่ชนะในรอบที่ผ่านมา' : 'กำลังเตรียมทีม') +
            '</small></div>'))
  );
}
function scheduleStep() {
  clearFarmTimer();
  const r = currentRun();
  if (!r || paused || dialog !== 'farming') return;
  runTimer = setTimeout(
    () => {
      runTimer = 0;
      if (paused || dialog !== 'farming' || currentRun() !== r) return;
      const completed = farmStep(g, r);
      if (completed) save();
      if (!completed || !saveOK || r.done === r.goal) {
        finishBatch();
        if (!completed) notice('หยุดฟาร์มเพราะการต่อสู้ไม่จบ');
        return;
      }
      $('#runStats').innerHTML = activity(r);
      scheduleStep();
    },
    runSpeed === 1 ? 680 : 220,
  );
}
function beginBatch() {
  if (!autoFarmAllowed(g)) return;
  if (dialog !== 'farmSetup' || (page !== 'farm' && page !== 'raid')) return;
  const goal = Number($('#times').value);
  const raid = page === 'raid',
    previous = currentRun();
  const r = raid ? createRaidRun(g, goal) : createRun(g, farmTier, farmSet, goal);
  if (!r) return;
  save();
  if (!saveOK) {
    if (raid) g.lastRaid = previous;
    else g.lastFarm = previous;
    return;
  }
  if (!raid) lastGoal = goal;
  paused = false;
  dialog = 'farming';
  panel(
    'ฟาร์มอัตโนมัติ',
    reportHeading(r) +
      '<div id="runStats" aria-live="polite">' +
      activity(r) +
      '</div>' +
      '<div class="row actions">' +
      btn('runpause', 'หยุดพัก', 'ghost') +
      btn('runfast', 'ความเร็ว ×' + runSpeed, 'ghost') +
      btn('runstop', 'หยุดและดูสรุป', 'gold') +
      '</div>',
    'wide inRun',
    false,
  );
  scheduleStep();
}
function togglePause() {
  if (dialog !== 'farming') return;
  paused = !paused;
  $('#modal [data-do="runpause"]').textContent = paused ? 'ฟาร์มต่อ' : 'หยุดพัก';
  $('#runStats').innerHTML = activity(currentRun());
  scheduleStep();
}
function finishBatch() {
  clearFarmTimer();
  paused = false;
  if (dialog !== 'farming') return;
  render();
  runSummary(0);
  const r = currentRun();
  sfx((page === 'raid' ? r.wins : r.drops.length) ? 'win' : 'good');
}
function runSummary(p = 0) {
  const r = currentRun();
  if (!r) return;
  if (page === 'raid') return raidRunSummary(r);
  const ids = new Map(g.items.map((it, i) => [itemNumber(g, i), i]));
  const per = 4,
    pages = Math.ceil(r.drops.length / per);
  summaryPage = clamp(p, Math.max(0, pages - 1));
  const rows = r.drops
    .slice(summaryPage * per, (summaryPage + 1) * per)
    .map((x) => {
      const i = ids.get(x.serial);
      return (
        '<div class="summaryRow"><span class="dropRound">รอบ ' +
        x.turn +
        '</span>' +
        art('gear' + x.base) +
        '<div><b>' +
        equipment[x.base].name +
        '</b><small>' +
        itemLabel(x) +
        ' · #' +
        x.serial +
        '</small></div><small>' +
        gearText(x.sub) +
        '</small>' +
        (i === undefined ? '<em>ขายแล้ว</em>' : pinButton(i)) +
        '</div>'
      );
    })
    .join('');
  dialog = 'runReport';
  panel(
    'สรุปการฟาร์ม · ' + r.done + ' / ' + r.goal + ' รอบ',
    '<p class="center">' +
      farms[r.tier].label +
      '　' +
      farms[r.tier].name +
      '　·　เซต' +
      collections[r.set][0] +
      (r.done < r.goal ? '　·　จบก่อนกำหนด' : '') +
      '</p>' +
      runCounts(r) +
      runGrades(r) +
      (rows || '<div class="noDrops">ไม่ได้รับอุปกรณ์ในครั้งนี้ ลองปรับทีมหรือเลือกระดับใหม่</div>') +
      (pages > 1 ? pager('runpage', summaryPage, pages, 'หน้า') : '') +
      '<div class="row actions">' +
      btn('close', 'กลับด่านฟาร์ม', 'ghost') +
      btn(
        'runvault',
        ic('chest', 20) + ' ดูของรอบนี้ในคลัง',
        'gold',
        '',
        !r.drops.some((x) => ids.has(x.serial)),
      ) +
      '</div>',
    'summaryPanel',
  );
}
function batchClick(cmd, n) {
  if (cmd === 'pin') {
    togglePin(n);
    return true;
  }
  if (page === 'farm' || page === 'raid') {
    if (cmd === 'autorun' && (!dialog || (page === 'raid' && dialog === 'runReport'))) {
      farmSetup();
      return true;
    }
    if (cmd === 'lastfarm' && !dialog) {
      runSummary();
      return true;
    }
    if (dialog === 'farmSetup' && (cmd === 'adjust' || cmd === 'times')) {
      const input = $('#times');
      input.value = cmd === 'times' ? n : Math.max(1, clamp(Math.trunc(Number(input.value)) + n, MAX_RUNS));
      updateEstimate();
      return true;
    }
    if (cmd === 'runstart') {
      beginBatch();
      return true;
    }
    if (dialog === 'farming') {
      if (cmd === 'runpause') togglePause();
      if (cmd === 'runfast') {
        runSpeed = runSpeed === 1 ? 3 : 1;
        $('#modal [data-do="runfast"]').textContent = 'ความเร็ว ×' + runSpeed;
        scheduleStep();
      }
      if (cmd === 'runstop') finishBatch();
      return true;
    }
    if (page === 'farm' && dialog === 'runReport' && cmd === 'runpage') {
      runSummary(n);
      return true;
    }
    if (page === 'farm' && dialog === 'runReport' && cmd === 'runvault') {
      resetVault();
      filters.state = 7;
      go('vault');
      return true;
    }
  }
  if (page !== 'vault') return false;
  if (cmd === 'sellmode') {
    if (selling) endSelling();
    else selling = true;
    render();
    return true;
  }
  if (!selling) return false;
  if (cmd === 'markitem' && sellable(g, n)) {
    vaultIndex = n;
    if (marked.has(n)) marked.delete(n);
    else marked.add(n);
    render();
    return true;
  }
  if (cmd === 'markpage' || cmd === 'markall') {
    const list = filteredGear(allGear(g));
    toggleGroup(cmd === 'markall' ? list : list.slice(vaultPage * pageSize, (vaultPage + 1) * pageSize));
    return true;
  }
  if (cmd === 'unmark') {
    marked.clear();
    render();
    return true;
  }
  if (cmd === 'review') {
    saleQuote = quoteSale(g, [...marked]);
    reviewSale();
    return true;
  }
  if (cmd === 'reviewpage' && dialog === 'saleReview') {
    reviewSale(n);
    return true;
  }
  if (cmd === 'sellconfirm') {
    confirmSale();
    return true;
  }
  return false;
}
