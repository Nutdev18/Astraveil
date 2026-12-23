const stormTips =
  'ทำลายเกราะขณะขึ้นเตือนพายุเพื่อเปลี่ยนท่าหมู่เป็นโจมตีเบาใส่คนเดียว ถ้าเกราะหมดแล้วให้ตั้งรับหรือใช้โล่ หลังเทิร์นที่ 24 ของมังกร ATK เพิ่ม 8% ทุกเทิร์น';
function difficultyTabs() {
  return (
    '<div class="difficulty ' +
    (hardMode ? 'stormOn' : '') +
    '" role="group" aria-label="ระดับความยาก">' +
    [ic('star', 17) + ' ปกติ', ic(hardAllowed(g) ? 'boss' : 'lock', 19) +
      ' HARD <small>' + g.stars.filter(Boolean).length + '/' + stages.length + '</small>']
      .map(
        (label, i) =>
          '<button data-do="difficulty:' +
          i +
          '" aria-pressed="' +
          (Number(hardMode) === i) +
          '"' + (i === 1 ? ' title="ผ่านด่านปกติครบทุกบท อย่างน้อยด่านละ 1 ดาว"' +
            (!hardAllowed(g) ? ' disabled' : '') : '') + '>' +
          label +
          '</button>',
      )
      .join('') +
    (!hardAllowed(g) ? '<span class="hardUnlockHint">ผ่านด่านปกติครบทุกบทเพื่อปลดล็อก HARD</span>' : '') +
    '</div>'
  );
}
const windTips = 'ทุก 3 รอบ ไอราเล็งแถวหน้าและหลังสลับกัน เริ่มที่แถวหน้า ให้คนในแถวเป้าหมายกดตั้งรับ (4) แถวละ 1 คนก่อนจบรอบ เมื่อ HP ไอราเหลือ 50% จะเล็งทั้งสองแถว หากยึดครบ ไอราจะพลาดการตีปกติครั้งถัดไป แถวที่พลาดโดนลม 800% ATK และไปท้ายคิว 1 รอบ ยั่วยุเปลี่ยนเป้าไม่ได้ ตั้งแต่รอบ 23 ไอราเพิ่ม ATK 10% ทุกต้นรอบ';
const twinTips = 'แบ่งดาเมจให้ HP ของเพลิงกับเงาใกล้กัน เมื่อแฝดตัวหนึ่งล้ม อีกตัวจะหยุดโจมตีและเริ่มพิธี ต้องโค่นอีกตัวให้ทันจบรอบถัดไป มิฉะนั้นแฝดจะคืนชีพ 22%, 16%, 10% และ 4% ตามลำดับ พร้อมสลับหน้าที่ไฟและคลื่น ธาตุประจำตัวคงเดิม เมื่อแฝดล้มทั้งคู่ ผู้พิทักษ์ที่เหลือจะสลายทันที';
const twinMoves = 'ไฟ · เผา 2 เทิร์นในรอบ 2, 5, 8 …　คลื่น · เล็งคนติดไฟก่อนและลด ATK ทั้งทีม 30% ในรอบ 3, 6, 9 … ตั้งแต่รอบ 23 แฝดเพิ่ม ATK 10% ทุกรอบ';
function twinHint(b) {
  const t=b.twins, fallen=b.foes.find(u=>u.twin && !alive(u)), caster=b.foes.find(u=>u.chanting);
  let cue;
  if (t.deadline) {
    cue='<span class="stormAlert">' + (b.round===t.deadline?'รอบสุดท้าย':'ถึงจบรอบ '+t.deadline) +
      ' · โค่น'+caster.name+' ก่อนชุบ'+fallen.name+' '+revivePercent(t)+'%</span>';
  } else {
    const pair=b.foes.filter(u=>u.twin);
    cue=pair.map(u=>'<span class="threadRole">' + badge(u.fireRole?0:1,21) + u.name + ' ' + Math.ceil(ratio(u)*100) + '%</span>').join('') +
      '<span>'+(t.revives?'สลับหน้าที่ × '+t.revives:'โค่นให้ทันกัน')+'</span>';
  }
  return '<button data-do="log">' + art('thread') + cue + ic('help',18) + '</button>';
}
function soulThread(b) {
  const t=b.twins;
  if (!t || b.over) return '';
  const white=t.revives%2;
  return '<svg class="soulThread'+(white?' whiteThread':'')+(t.deadline?' ritualThread':'')+'" viewBox="0 0 1440 500" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M907 134 C1090 130 1000 402 907 386"/><path d="M907 134 C1052 179 1098 342 907 386"/>' +
    '</svg>';
}
const argusTips='ทุก 3 รอบ อาร์กัสจะยกตาชั่งและตัดสินท้ายรอบ แตะตราแล้วกดโจมตีปกติ (1) เพื่อผนึก 1 ฝั่ง ใช้ 1 เทิร์นและได้เกจตามปกติ แตะซ้ำหรือแตะบอสเพื่อยกเลิกก่อนลงมือ สกิลโจมตียังเล็งอาร์กัสเสมอ';
const verdictTips='ผนึกดาบเพื่อหยุดการฟันหมู่ แต่คนที่มี EN สูงสุดเสียไม่เกิน 80 EN ถ้าเสมอเลือกตามลำดับทีม ผนึกตะเกียงเพื่อเก็บ EN แต่โดนฟันทั้งทีม 550% ATK ใช้โล่ ตั้งรับ หรือตราราชันช่วยได้ ถ้าไม่ผนึกจะโดนดูด EN ก่อนฟัน ตั้งแต่รอบ 23 อาร์กัสเพิ่ม ATK 10% ทุกรอบ';
function judgmentHint(b) {
  const boss=b.judge;
  const seal=boss.sealed || b.sealTarget;
  const {victim,drain}=lampVictim(b,b.sealTarget==='blade');
  const risk=seal==='blade' ? victim?.name+' −'+drain+' EN' : 'ฟันหมู่ 550% ATK';
  let cue='ตาชั่งเปิดรอบ '+(b.round+argusTrial.interval-b.round%argusTrial.interval);
  if(boss.judging) {
    if(seal) cue=(boss.sealed?'ผนึก':'กดโจมตีเพื่อผนึก')+sealNames[seal]+' · '+risk;
    else cue=b.now.foe?'ดูด EN แล้วฟันทั้งทีม':'แตะตราแล้วกดโจมตี · ผนึกได้ 1 ฝั่ง';
  }
  return '<button data-do="log">' + art('blade')+' <span class="judgeActor">'+b.now.name+'　</span>'+
    '<span class="'+(boss.judging?(boss.sealed?'windSafe':'stormAlert'):'golden')+'">'+cue+'</span> '+ic('help',18)+'</button>';
}
const mirrorTips = 'รอบ 3 เวสเพราจะสะท้อนท่าสุดท้ายของทีม จากนั้นทุก 2 รอบ บานซ้ายล็อกท่าแรก บานขวาเปลี่ยนตามท่าถัดไปจนจบรอบ สะท้อนซ้ายก่อนขวา ดูคนปิดท้ายจากขีดใต้รูปในคิว ใช้ท่าใหญ่กลางรอบเพื่อให้เพื่อนเขียนทับทัน';
const mirrorRules = 'โจมตี → แทงผู้ใช้ 520% ATK ถ้าล้มแล้วจะพลาด · สกิล → คูลดาวน์ที่เหลือ +1 สูงสุด 3 · ไม้ตาย → คลื่นทั้งทีม 730% ATK · ตั้งรับ → บอสลดความเสียหายตรง 64% ถึงเทิร์นถัดไป · ปลุกพลัง → ลบพรที่มีระยะเวลา คงโล่ เมล็ดชีวิตและเกจไว้</p><p>นับเฉพาะคำสั่งที่ใช้สำเร็จ หากภาพยังไม่ครบจะบันทึกต่อรอบหน้า ตั้งแต่รอบ 23 บอสเพิ่ม ATK 10% ทุกรอบ';
function mirrorHint(b) {
  const m=b.mirrors, closer=mirrorCloser(b);
  const stage=m.casts?'กระจกคู่':'กระจกเงา';
  const hint=!m.active ? stage+' เปิดรอบ '+m.due+' · '+(m.casts?'จำท่าแรกกับท่าสุดท้าย':'จำท่าสุดท้าย') :
    !closer ? (m.last?'สะท้อนเงา':'รอบหน้าบันทึกต่อ') :
    m.casts && !m.first ? 'ท่านี้ล็อกซ้าย · '+(closer===b.now?'ขวารอบหน้า':closer.name+' ปิดท้าย') :
    closer===b.now ? 'ท่าของ'+closer.name+' จะถูกสะท้อน' : 'กำลังบันทึก · '+closer.name+' ปิดท้าย';
  return '<button data-do="log">'+art('mirror')+' '+hint+' '+ic('help',20)+'</button>';
}
function mirrorGlass(b) {
  const m=b.mirrors;
  if(!m?.active || b.over) return '';
  function glass(image,left) {
    const owner=image && b.heroes[image.idx], fixed=image && (left || b.now.foe);
    const label=fixed?'ล็อกแล้ว':left?'ล็อกท่าแรก':image?'เปลี่ยนได้':m.casts?'รอท่าถัดไป':'รอท่าแรก';
    return '<button data-do="log" class="shadowGlass '+(left || !m.casts?'west':'east')+(fixed?' fixed':'')+'">'+
      '<small>'+(fixed?ic('lock',17)+' ':'')+label+'</small>'+
      (owner ? face(owner.id)+'<b>'+owner.name+'</b><span>'+ic(['battle','fire','summon','shield','bolt'][image.k],18)+' '+mirrorMoves[image.k]+'</span><strong>'+mirrorEffects[image.k]+'</strong>' :
        art('mirror')+'<b>'+(left?'บานซ้าย':m.casts?'บานขวา':'กระจกเงา')+'</b><span>'+(left?'จำท่าแรก':'จำท่าสุดท้าย')+'</span>')+'</button>';
  }
  return (m.casts?glass(m.first,true):'')+glass(m.last,false);
}
function scales(b) {
  if (!b.judge?.judging || b.over) return '';
  const {victim,drain}=lampVictim(b,b.sealTarget==='blade');
  const closed=b.judge.sealed;
  return '<div class="scales" role="group" aria-label="ตาชั่งคำพิพากษา">' +
    ['blade','lamp'].map((key,i)=>{
      const locked=closed===key, picked=b.sealTarget===key;
      const label=(locked?'ผนึก':picked?'เลือก':'ตรา')+sealNames[key]+(locked?'แล้ว':'');
      const effect=key==='blade'?'ฟันหมู่ 550%':victim.name+' −'+drain+' EN';
      return '<button class="sealTile '+key+(locked?' closedSeal':'')+'" data-do="seal:'+i+
        '" aria-pressed="'+picked+'" '+(closed||auto||b.now.foe?'disabled':'')+'>'+art(key)+
        '<b>'+label+'</b><small>'+(locked?'หยุดแล้ว':picked?(key==='blade'?'หยุดฟันหมู่':'หยุดดูด EN'):effect)+'</small></button>';
    }).join('')+'</div>';
}
function stormMap() {
  const wind = hardIndex === 1, twins = hardIndex === 2, judge = hardIndex === 3, queen = hardIndex === 4;
  const choices = hardStages.map((stage,i)=>{
    const open = hardOpen(g,i), stars = g[hardStarKey(i)];
    return '<button data-do="hardStage:' + i + '" aria-pressed="' + (hardIndex===i) + '" ' +
      (open ? '' : 'aria-disabled="true"') + '>' + art(['m6','aira','thread','argus','vespera'][i]) +
      '<span><strong>1-' + (i+1) + '　' + stage.name + '</strong><small>' +
      (open ? rankStars(stars,3,17) : ic('lock',16) + ' ผ่าน 1-' + i) +
      '</small></span>' + (hardIndex===i ? ic('next',19) : '') + '</button>';
  }).join('');
  return '<div class="chapter"><div class="chapterlabel">' + ic('shine',18) +
    ' บทที่ 01　 /　 HARD</div><h1>หมู่เกาะลอยฟ้า</h1><div class="hardChoices">' + choices + '</div></div>' +
    '<button class="stormPortal' + (queen?' queenPortal':judge?' judgePortal':twins?' twinPortal':wind?' windPortal':'') + '" data-do="story" aria-label="ดูรายละเอียด' +
    (queen?'เวสเพรา':judge?'อาร์กัส':twins?'จิ้งจอกแฝด':wind?'ไอรา':'มังกรวายุ') + '"><i class="stormRing"></i>' + (queen ? art('vespera') : judge ? art('argus') : twins ? art('tide') + art('flame') + art('thread') : art(wind?'aira':'m6')) +
    '<strong>' + ic('boss',23) + (queen?' 1-5　เวสเพรา':judge?' 1-4　อาร์กัส':twins?' 1-3　จิ้งจอกแฝด':wind?' 1-2　ไอรา':' 1-1　มังกรวายุ') + '</strong></button>' +
    '<div class="stormBrief">' +
    (queen ? '<b>'+art('mirror')+' บันทึกเงา</b><p>รอบ 3 สะท้อนท่าสุดท้าย</p><p>จากนั้นจำทั้งท่าแรกและท่าปิด</p>'+
      btn('story','วิธีรับมือกระจก '+ic('next',15),'textbtn') :
      judge ? '<b>'+art('blade')+' คำพิพากษาสองคม</b><p>ทุก 3 รอบ เลือกผนึก 1 ฝั่ง</p><p>ดาบฟันหมู่ · ตะเกียงดูด EN</p>'+
      btn('story','วิธีผนึกตาชั่ง '+ic('next',15),'textbtn') :
      twins ? '<b>'+art('thread')+' ด้ายผูกวิญญาณ</b><p>โค่นแฝดให้ทันจบรอบถัดไป</p>' +
      '<p>ชุบสำเร็จจะสลับหน้าที่ไฟและคลื่น</p>'+btn('story','วิธีตัดด้าย '+ic('next',15),'textbtn') :
      wind ? '<b>' + art('anchor') + ' สายลมถอนราก</b><p>ทุก 3 รอบ ตั้งรับแถวละ 1 คน</p>' +
      '<p>HP เหลือ 50% เล็งทั้งสองแถว</p>' + btn('story','วิธีปักสมอ ' + ic('next',15),'textbtn') :
      '<b>' + ic('shield',21) + ' เกราะพายุ ' + fmt(hardTrial.armor) +
      '</b><p>HP เหลือ 50% ฟื้นเกราะและเข้าสู่ระยะ 2</p><p>ทุก 3 เทิร์น บอสจะโจมตีหมู่</p>' +
      btn('story','วิธีหยุดพายุ ' + ic('next',15),'textbtn')) + '</div>';
}
// Coordinates are percentages of the same board as the five hero bases.
function windLines(b) {
  if (!b.wind?.rows.length) return '';
  const marks = b.wind.rows.map(row=>{
    const points = b.heroes.filter(h=>h.row===row && alive(h)).map(h=>fieldPoint(h.idx));
    if (!points.length) return '';
    if (b.wind.anchored.includes(row)) {
      const coords=points.map(([x,y])=>[x*14.4,y*5].join(',')).join(' ');
      return '<polyline points="'+coords+'" stroke="#6b3c0b" stroke-width="9"/>' +
        '<polyline points="'+coords+'" stroke="#ffdc76" stroke-width="5" stroke-dasharray="8 6"/>';
    }
    return points.map(([x,y])=>'<path transform="translate('+(x*14.4+77)+' '+(y*5-7)+')" d="M18 -10 L8 0 L18 10 M35 -10 L25 0 L35 10" stroke="#fff0ae" stroke-width="5"/>').join('');
  }).join('');
  return '<svg aria-hidden="true" class="windLines" viewBox="0 0 1440 500" preserveAspectRatio="none" fill="none" stroke-linecap="round">'+marks+'</svg>';
}
function windHint(b) {
  const boss=b.foes[0], who=b.now.foe?'ไอรา':b.now.name;
  const rows=b.wind.rows.filter(row=>b.heroes.some(h=>alive(h)&&h.row===row));
  const remaining=rows.filter(row=>!b.wind.anchored.includes(row));
  const cue=rows.length ? rows.map(row=>'<span class="' + (remaining.includes(row)?'stormAlert':'windSafe') + '">' +
    windRow(row) + (remaining.includes(row)?' · ตั้งรับ':' ✓ ยึดแล้ว') + '</span>').join('　') :
    boss.stagger ? 'ลมสะท้อน · ไอราเสียหลัก' :
      'ลมรอบ ' + (b.round+airaTrial.interval-b.round%airaTrial.interval) +
      (ratio(boss)<=airaTrial.doubleAt?' · สองแถว':'') + (b.round>=airaTrial.enrageRound?' · ATK ↑':'');
  return '<button data-do="log">' + art('anchor') + ' <span class="windActor">' + who + '　</span>' + cue + '　' + ic('help',18) + '</button>';
}
function stormArmor(a) {
  return (
    '<div class="stormArmor"><span>ระยะ ' +
    a.phase +
    '</span><b>' +
    ic('shield', 13) +
    (a.shield ? fmt(a.shield) : 'เกราะแตก') +
    '</b></div>' +
    '<div class="meter stormBar"><i style="width:' +
    (100 * a.shield) / hardTrial.armor +
    '%"></i></div>'
  );
}
function stormHint(b, message) {
  const boss = b.foes.find((u) => u.phase);
  if (!alive(boss)) return message;
  const warning = intent(boss).all;
  const cue = boss.cancelled
    ? 'หยุดพายุสำเร็จ'
    : warning
      ? boss.shield
        ? 'พายุหมู่ · ทำลายเกราะหรือตั้งรับ'
        : 'พายุหมู่ · ตั้งรับหรือใช้โล่'
      : 'พายุใน ' + (3 - (boss.turns % 3)) + ' เทิร์นบอส';
  return (
    message +
    '　<span class="' +
    (warning ? 'stormAlert' : 'golden') +
    '">' +
    ic('bolt', 16) +
    ' ' +
    cue +
    '</span>'
  );
}
function stormResult(b) {
  const r = b.reward,
    won = b.over === 'win',
    stage = battleStage(b), cap = stage.limit;
  sfx(won ? 'win' : 'lose');
  const details = won
    ? '<div class="victory">' +
      rankStars(r.stars, 3, 56) +
      '</div><div class="row conditions">' +
      [
        ['ชนะการต่อสู้', true],
        ['รอดครบทีม', r.survive === b.heroes.length],
        ['ไม่เกิน ' + cap + ' รอบ', b.round <= cap],
      ]
        .map(
          ([label, ok]) =>
            '<span class="' +
            (ok ? 'golden' : '') +
            '">' +
            ic(ok ? 'check' : 'x', 18) +
            ' ' +
            label +
            '</span>',
        )
        .join('') +
      '</div><div class="row earnings">' +
      (r.first ? 'ผ่านครั้งแรก' : 'เล่นซ้ำ') +
      coin(r.gold, 30) +
      jewel(r.gems, 30) +
      '</div>'
    : '<div class="loss">' + art(b.mirrors ? 'vespera' : b.judge ? 'argus' : b.twins ? 'thread' : b.wind ? 'aira' : 'm6') + '</div><p>' + (b.mirrors ? mirrorTips : b.judge ? verdictTips : b.twins ? twinTips : b.wind ? windTips : stormTips) + '</p>';
  panel(
    won ? (b.mirrors ? 'พิชิตราชินีเงาดาว' : b.judge ? 'ผ่านคำพิพากษา' : b.twins ? 'ตัดด้ายผูกวิญญาณสำเร็จ' : b.wind ? 'พิชิตอินทรีทวนลม' : 'พิชิตพายุสำเร็จ') : 'พ่ายแพ้',
    '<p class="center">' +
      stage.code +
      ' · ' +
      stage.name +
      '　/　' +
      b.round +
      ' รอบ</p>' +
      details +
      (won && b.mirrors ? '<p class="center golden">ผ่าน HARD บทที่ 01 ครบทั้ง 5 ด่านแล้ว</p>' : '') +
      (won && r.first && hardStages[b.i+1] ? '<p class="center golden">ปลดล็อก ' + hardStages[b.i+1].code + ' · ' + hardStages[b.i+1].name + ' แล้ว</p>' : '') +
      '<div class="row actions">' +
      btn('return', 'แผนที่ HARD', 'ghost') +
      btn('go:team', 'จัดทีม', 'ghost') +
      btn('again', won ? 'เล่นซ้ำ' : 'ลองอีกครั้ง', 'gold') +
      '</div>',
    'wide ending',
    false,
  );
}
