function forgeButtons(id) {
  const plus = g.items[id].plus;
  const { cost } = forgePlan(plus, g.gold);
  const capped = plus === MAX_FORGE;
  const quote = cost
    ? 'เลือกเป้าหมาย +5, +10 หรือ +15'
    : capped
      ? 'เสริมพลังสูงสุดแล้ว'
      : 'ขาดอีก ' + fmt(forgeCost(plus) - g.gold) + ' ทอง';
  return (
    btn(
      'forge:' + id,
      capped ? 'สูงสุด +' + MAX_FORGE : 'อัป 1 ขั้น · '+forgeRate(g.items[id])+'% '+coin(forgeCost(plus),16),
      'ghost forgeOnce',
      'เสริมพลังทีละขั้น',
      capped,
    ) +
    btn(
      'autoforge:' + id,
      '<span>' +
        ic('auto', 16) +
        'อัปอัตโนมัติ</span>' +
        (cost
          ? '<span>เลือกเป้าหมาย</span>'
          : capped
            ? ''
            : '<span>ทองไม่พอ</span>'),
      'ghost forgeAuto',
      quote,
      !cost,
    )
  );
}

// One timer per item. Timers never reserve gold or put unfinished levels in the save.
let forgeRun = null;
let forgeTargetItem = null;
const forgeTargets = [5, 10, 15];
const forgeInterval = 640;
function clearAutoForge() {
  if (!forgeRun) return;
  clearTimeout(forgeRun.timer);
  screenEl.inert = false;
  forgeRun = null;
}

function forgingDial(e) {
  const ticks = Array.from(
    { length: 48 },
    (_, i) => '<path transform="rotate(' + i * 7.5 + ')" d="M0 -94v' + (i % 4 ? 5 : 10) + '"/>',
  ).join('');
  const stars = Array.from(
    { length: 8 },
    (_, i) =>
      '<path transform="rotate(' +
      i * 45 +
      ')" d="M0 -109 L3 -101 10 -98 3 -95 0 -86 -3 -95 -10 -98 -3 -101Z"/>',
  ).join('');
  return (
    '<div class="forgeScene" style="--aura:' +
    collections[e.set][1] +
    '">' +
    '<svg class="forgeDial" viewBox="-115 -115 230 230" aria-hidden="true">' +
    '<g fill="none" stroke="currentColor"><circle r="98"/><circle r="80" stroke-width=".7"/>' +
    '<circle r="104" stroke-dasharray="1 6" opacity=".65"/>' +
    ticks +
    '<path opacity=".4" d="M0 -97 97 0 0 97 -97 0Z M-69 -69H69V69H-69Z"/></g>' +
    '<g fill="currentColor">' +
    stars +
    '</g></svg>' +
    '<div class="forgeBurst" aria-hidden="true">' +
    Array.from(
      { length: 16 },
      (_, i) => '<i style="--angle:' + i * 22.5 + 'deg;--reach:' + (i % 2 ? 155 : 132) + 'rem"></i>',
    ).join('') +
    '</div>' +
    art('gear' + e.base, 'forgeRelic') +
    '<strong class="forgeLevel"></strong></div>'
  );
}

function chooseAutoForge(id) {
  if (forgeRun || !ownedGear(g, id)) return;
  const item = g.items[id], e = gearAt(g, id);
  if (!forgePlan(item.plus, g.gold).cost) return;
  forgeTargetItem = id;
  dialog = 'forgeTarget';
  panel(
    'เลือกเป้าหมายตีบวก',
    '<div class="forgeTargetItem">' + art('gear' + e.base) +
      '<div><b>' + e.name + '</b><span>ระดับปัจจุบัน +' + item.plus + '</span></div></div>' +
      '<div class="forgeTargetGold">ทองที่มี ' + coin(g.gold, 21) + '</div>' +
      '<div class="forgeTargetOptions">' +
      forgeTargets.map(target => {
        const reached = item.plus >= target;
        const cost = reached ? 0 : forgePrices.slice(item.plus, target).reduce((sum, price) => sum + price, 0);
        return btn('forgeTarget:' + target,
          '<strong>+' + target + '</strong><span>' +
          (reached ? 'ถึงระดับนี้แล้ว' : 'ขั้นต่ำ ' + coin(cost, 18)) + '</span>',
          'ghost forgeTargetOption', '', reached);
      }).join('') +
      '</div><p class="forgeTargetHint">เลือกเพื่อเริ่มทันที ระบบจะหยุดเมื่อถึงเป้าหมายหรือทองไม่พอ ราคาขั้นต่ำกรณีสำเร็จทุกครั้ง</p>',
    'forgeTargetPanel'
  );
}

function startAutoForge(id, target = MAX_FORGE) {
  if (forgeRun || !ownedGear(g, id)) return;
  const item = g.items[id],
    e = gearAt(g, id);
  if (!forgeTargets.includes(target) || target <= item.plus) return;
  if (!forgePlan(item.plus, g.gold).cost) return;
  forgeTargetItem = null;
  const job = (forgeRun = {
    id, item, e, target, from: item.plus, spent: 0, succeeded: 0, failed: 0, active: true,
  });
  clearTimeout(toastTimer);
  $('#toast').classList.remove('show');
  screenEl.inert = true;
  dialog = 'autoForge';
  panel(
    'เสริมพลังอัตโนมัติ',
    forgingDial(e) +
      '<div class="forgeName">' +
      e.name +
      ' ' +
      itemLabel(e) +
      (e.rare ? ' <small>#' + itemNumber(g, id) + '</small>' : '') +
      '</div>' +
      '<div class="forgeMeter"><span>+' +
      job.from +
      '</span><div class="forgeTrack">' +
      '<i></i>'.repeat(target) +
      '</div><span>+' +
      target +
      '</span></div>' +
      '<div class="forgeStats"></div>' +
      '<div class="forgeBalance"></div><div class="forgeSummary" hidden></div>' +
      '<div class="forgeStatus" role="status"></div>' +
      '<div class="forgeControl">' +
      btn('stopForge', 'หยุดเสริมพลัง', 'ghost') +
      '</div>',
    'forgePanel',
    false,
  );
  $('.forgePanel').style.setProperty('--step-time', forgeInterval + 'ms');
  paintAutoForge(job);
  job.timer = setTimeout(() => stepAutoForge(job), forgeInterval);
}

function stepAutoForge(job) {
  if (job !== forgeRun || !job.active || dialog !== 'autoForge') return;
  const { item, id } = job;
  if (g.items[id] !== item || !ownedGear(g, id)) return stopAutoForge('อุปกรณ์ไม่พร้อมใช้งาน');
  const price = forgeCost(item.plus),oldPlus=item.plus,oldFails=item.forgeFails;
  if (!forge(g, id)) return stopAutoForge('ไม่สามารถเสริมต่อได้');
  save();
  if (!saveOK) {
    item.plus=oldPlus;item.forgeFails=oldFails;
    g.gold += price;
    return stopAutoForge('บันทึกไม่ได้ จึงคืนทองของขั้นนี้แล้ว');
  }
  job.spent += price;
  if (item.plus > oldPlus) job.succeeded++;
  else job.failed++;
  const reached = item.plus >= job.target;
  const short = reached ? 0 : forgeCost(item.plus) - g.gold;
  if (reached || short > 0) job.active = false;
  paintAutoForge(
    job,
    item.plus===oldPlus && !reached && short<=0 ? 'พลาด · โอกาสครั้งถัดไป '+forgeRate(item)+'%' : reached
      ? 'ถึงเป้าหมาย +' + job.target + ' แล้ว'
      : short > 0
        ? 'ทองไม่พอสำหรับ +' + (item.plus + 1) + ' · ขาดอีก ' + fmt(short) + ' ทอง'
        : '',
  );
  if (reached) sfx('roll');
  else if (g.sound) {
    const pitch = 440 * 2 ** (item.plus / 18);
    note(pitch, 0, 0.2, 0.035, 'triangle');
    note(pitch * 1.5, 0.07, 0.25, 0.018);
  }
  if (job.active) job.timer = setTimeout(() => stepAutoForge(job), forgeInterval);
}

function paintAutoForge(job, message = '') {
  const { item, e, from, spent, active } = job;
  const level = item.plus;
  const panelEl = $('.forgePanel');
  const base = modifier(e, from),
    stats = modifier(e, level);
  const maxed = level === MAX_FORGE;
  panelEl.classList.toggle('forgeMax', maxed);
  panelEl.classList.toggle('forgeFinished', !active);
  const changed = $('.forgeLevel').textContent !== '+' + level;
  $('.forgeLevel').textContent = '+' + level;
  $$('.forgeTrack i').forEach((segment, i) => {
    segment.className = i < from ? 'prior' : i < level ? 'earned' : i === level && active ? 'charging' : '';
  });
  $('.forgeStats').innerHTML = Object.entries(stats)
    .map(([k, value]) => {
      const unit = k === 'spd' ? '' : '%';
      return (
        '<span>' +
        statNames[k] +
        ' <small>+' +
        base[k] +
        unit +
        '</small>' +
        ic('next', 16) +
        '<b>+' +
        value +
        unit +
        '</b></span>'
      );
    })
    .join('');
  $('.forgeStats').insertAdjacentHTML('beforeend','<span>โอกาสขั้นถัดไป <b>'+ (maxed?'สูงสุด':forgeRate(item)+'%')+'</b></span>');
  $('.forgeBalance').innerHTML =
    '<span>ใช้ไป ' + coin(spent, 19) + '</span><span>คงเหลือ ' + coin(g.gold, 19) + '</span>';
  $('.forgeStatus').innerHTML = message || 'ขั้นถัดไป +' + (level + 1) + ' ใช้ ' + coin(forgeCost(level), 18);
  if (!active) {
    const summary = $('.forgeSummary');
    summary.innerHTML =
      '<div class="forgeSummaryHead"><h3>สรุปผลการตีบวก</h3><span>ทั้งหมด ' +
      fmt(job.succeeded + job.failed) +
      ' ครั้ง · เป้าหมาย +' + job.target + '</span></div>' +
      '<div class="forgeSummaryLevel">+' + from + ' ' + ic('next', 22) + ' <b>+' + level + '</b></div>' +
      '<div class="forgeSummaryGrid">' +
      '<div class="forgeSucceeded"><span>สำเร็จ</span><strong>' + fmt(job.succeeded) + ' <small>ครั้ง</small></strong></div>' +
      '<div class="forgeFailed"><span>พลาด</span><strong>' + fmt(job.failed) + ' <small>ครั้ง</small></strong></div>' +
      '<div class="forgeSpent"><span>ทองที่ใช้ทั้งหมด</span><strong>' + coin(spent, 23) + '</strong></div>' +
      '</div>';
    summary.hidden = false;
    $('.forgeControl').innerHTML = btn('close', 'เสร็จสิ้น', 'gold');
  }
  // Keep the orbit moving continuously, restarting only the impact on a new level.
  panelEl.classList.remove('forgeImpact');
  if (level > from && changed) {
    void panelEl.offsetWidth;
    panelEl.classList.add('forgeImpact');
  }
}

function stopAutoForge(message) {
  const job = forgeRun;
  if (!job?.active) return;
  clearTimeout(job.timer);
  job.active = false;
  paintAutoForge(job, message || 'หยุดเสริมพลังที่ +' + job.item.plus + ' แล้ว');
}

function exitAutoForge() {
  if (forgeRun?.active) return stopAutoForge();
  const id = forgeRun.id;
  clearAutoForge();
  returnFromForge(id);
}

function cancelForgeTarget() {
  const id = forgeTargetItem;
  forgeTargetItem = null;
  returnFromForge(id);
}

function returnFromForge(id) {
  popup.innerHTML = '';
  dialog = '';
  if (page === 'vault') focusItem(id);
  render();
  if (page === 'heroes') displayGear(id);
}
