let currencyKind = 'gold', currencyTier = 0, currencyRun = null;
const currencySelection = () => ({kind: currencyKind, tier: currencyTier});
const currencyMoney = (kind, amount, size = 22) => kind === 'gold' ? coin(amount, size) : jewel(amount, size);
function currencyLobby() {
  const d = currencyDungeons[currencyKind], f = currencySelection();
  const allowed = currencyAllowed(g, f);
  const tiers = farms.map((tier, i) => btn('currencyTier:' + i,
    '<b>ระดับ ' + tier.label + '</b><small>' + currencyMoney(currencyKind, d.reward[i], 17) +
    '</small><small>' + (farmAllowed(g, i, 0) ? 'Lv. ' + levelCurve[tier.stage] : 'ผ่าน ' + stages[tier.unlock-1].code) + '</small>',
    'ghost currencyTier ' + (i === currencyTier ? 'chosen' : ''), '', !farmAllowed(g, i, 0))).join('');
  return '<section class="page currencyPage">' + ribbon(d.label, d.name,
    '<div class="row">' + btn('go:farm','กลับด่านฟาร์ม','ghost') +
    btn('currencyOpen:gold','ฟาร์มทอง', currencyKind === 'gold' ? 'gold' : 'ghost') +
    btn('currencyOpen:gems','ฟาร์มเพชร', currencyKind === 'gems' ? 'gold' : 'ghost') + '</div>') +
    '<div class="currencyStage box currency-' + currencyKind + '">' + art(d.arena,'currencyBackdrop') +
    '<div class="currencyIntro"><h1>' + d.name + '</h1><p>5 VS 5 · ใช้ชุดฟาร์มของ</p><p>พลังทีม ' +
    fmt(teamScore(g, g.team, FARM_GEAR)) + ' · แนะนำ ' + fmt(expectedPower(farms[currencyTier].stage)) + '</p>' +
    '<div class="currencyReward">รางวัลเมื่อชนะ ' + currencyMoney(currencyKind,d.reward[currencyTier],30) +
    '</div><p>' + (currencyKind === 'gems' ? 'สิทธิ์ชนะวันนี้ ' + (gemDailyLimit-gemDailyUsed(g)) + ' / ' + gemDailyLimit + ' ครั้ง · รีเซ็ต 07:00 น. เวลาไทย' : 'ฟาร์มซ้ำได้ไม่จำกัด') +
    '</p><div class="row">' + g.team.map(id=>face(id)).join('') + '</div>' +
    btn('go:team','จัดทีม','ghost') + '</div><div class="currencyMonsters">' +
    d.foes.map(([name,key])=> '<div>' + art(key) + '<b>' + name + '</b></div>').join('') +
    '</div></div><div class="currencyTierRow">' + tiers + '</div><div class="row currencyActions">' +
    btn('currencyFight','ฟาร์ม 1 รอบ','ghost','',!allowed) +
    btn('currencySetup',autoFarmLabel(g),'gold','',!allowed || !autoFarmAllowed(g)) +
    (currencyRun && !currencyRun.active && currencyRun.kind === currencyKind ? btn('currencyReport','สรุปล่าสุด','ghost') : '') +
    '</div></section>';
}
function currencyResult(b) {
  const d = currencyDungeons[b.farm.kind], won = b.over === 'win' && !!b.reward;
  panel(won ? 'ชัยชนะ' : 'พ่ายแพ้',
    '<p class="center">' + d.name + ' · ระดับ ' + farms[b.farm.tier].label + '</p>' +
    '<div class="row earnings">' + currencyMoney(b.farm.kind, won ? b.reward[b.farm.kind] : 0, 35) + '</div>' +
    '<div class="row actions">' + btn('go:currency','กลับด่านฟาร์ม','ghost') +
    btn('again','ฟาร์มอีกครั้ง','gold','',!currencyAllowed(g,b.farm)) + '</div>', 'wide ending', false);
  sfx(won ? 'win' : 'lose');
}
function currencySetup() {
  if (!autoFarmAllowed(g)) return;
  if (!currencyAllowed(g,currencySelection())) return;
  dialog = 'currencySetup';
  panel('ฟาร์มอัตโนมัติ',
    '<p class="center">' + currencyDungeons[currencyKind].name + ' · ระดับ ' + farms[currencyTier].label + '</p>' +
    '<label class="currencyInput">จำนวนรอบ <input id="currencyTimes" type="number" min="1" max="100" value="' +
    (currencyKind === 'gems' ? gemDailyLimit-gemDailyUsed(g) : 10) + '"></label>' +
    '<p class="center">จำลองการต่อสู้ด้วยทีมฟาร์มปัจจุบัน · สูงสุด 100 รอบ</p>' +
    '<div class="row actions">' + btn('currencyStart','เริ่มฟาร์ม','gold') + '</div>');
}
function currencyRunPanel(r) {
  dialog = r.active ? 'currencyRunning' : 'currencyReport';
  panel(r.active ? 'กำลังฟาร์มอัตโนมัติ' : 'สรุปผลฟาร์ม',
    '<p class="center">' + currencyDungeons[r.kind].name + ' · ระดับ ' + farms[r.tier].label + '</p>' +
    '<div class="currencyProgress"><i style="width:' + 100*r.done/r.goal + '%"></i></div>' +
    '<div class="currencyCounts"><div>จบรอบ<b>' + r.done + ' / ' + r.goal + '</b></div><div>ชนะ<b>' + r.wins +
    '</b></div><div>แพ้<b>' + (r.done-r.wins) + '</b></div></div>' +
    '<div class="row earnings">ได้รับ ' + currencyMoney(r.kind,r.amount,32) + '</div>' +
    (r.active ? '' : '<p class="center">' + r.reason + '</p>') +
    '<div class="row actions">' + (r.active ? btn('currencyStop','หยุดฟาร์ม','ghost') : btn('close','เสร็จสิ้น','gold')) + '</div>',
    'wide', !r.active);
}
function stopCurrencyRun(reason = 'หยุดฟาร์มแล้ว') {
  if (!currencyRun?.active) return;
  currencyRun.active = false;
  currencyRun.reason = reason;
  clearTimeout(currencyRun.timer);
  currencyRunPanel(currencyRun);
}
function currencyStep(r) {
  if (!autoFarmAllowed(g)) return stopCurrencyRun('ปลดล็อกฟาร์มอัตโนมัติที่ Lv. ' + AUTO_FARM_LEVEL);
  if (r !== currencyRun || !r.active || page !== 'currency' || dialog !== 'currencyRunning') return;
  if (!currencyAllowed(g,r)) return stopCurrencyRun('ครบสิทธิ์ฟาร์มวันนี้');
  const b = start(g,0,{kind:r.kind,tier:r.tier});
  let moves = 0;
  while (!b.over && moves++ < 1500) if (!action(b,autoPick(b))) break;
  if (!b.over) return stopCurrencyRun('การต่อสู้ไม่จบ');
  r.done++;
  if (b.over === 'win') {
    win(g,b);
    if (b.reward) { r.wins++; r.amount += b.reward[r.kind]; }
  }
  save();
  if (!saveOK) return stopCurrencyRun('บันทึกเซฟไม่ได้');
  if (r.done >= r.goal) return stopCurrencyRun('ฟาร์มครบตามจำนวนรอบ');
  if (!currencyAllowed(g,r)) return stopCurrencyRun('ครบสิทธิ์ฟาร์มวันนี้');
  currencyRunPanel(r);
  r.timer = setTimeout(()=>currencyStep(r),350);
}
function currencyClick(cmd, value, n) {
  if (dialog === 'currencyRunning') {
    if (cmd === 'currencyStop' || cmd === 'close') stopCurrencyRun();
    return true;
  }
  if (cmd === 'currencyOpen' && Object.hasOwn(currencyDungeons,value)) {
    currencyKind=value; currencyTier=0; go('currency'); return true;
  }
  if (page !== 'currency') return false;
  if (cmd === 'currencyTier' && !dialog && farmAllowed(g,n,0)) {
    currencyTier=n; render(); return true;
  }
  if (cmd === 'currencyFight' && !dialog) { begin(currencySelection()); return true; }
  if (cmd === 'currencySetup' && !dialog) { currencySetup(); return true; }
  if (cmd === 'currencyReport' && !dialog && currencyRun && !currencyRun.active) {
    currencyRunPanel(currencyRun); return true;
  }
  if (cmd === 'currencyStart' && dialog === 'currencySetup') {
    if (!autoFarmAllowed(g)) return true;
    const goal = Number($('#currencyTimes').value);
    if (!validRunGoal(goal)) { notice('กรอกจำนวน 1–100 รอบ'); return true; }
    if (!currencyAllowed(g,currencySelection())) return true;
    currencyRun = {...currencySelection(),goal,done:0,wins:0,amount:0,active:true};
    currencyRunPanel(currencyRun);
    currencyRun.timer=setTimeout(()=>currencyStep(currencyRun),350);
    return true;
  }
  return false;
}
