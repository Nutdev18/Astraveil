function ribbon(title, subtitle, extra = '') {
  return (
    '<div class="ribbon"><h2>' +
    ic('shine', 23) +
    title +
    '</h2><span>' +
    subtitle +
    '</span>' +
    extra +
    '</div>'
  );
}
function library(team) {
  let ids = heroes.map((h) => h.id).sort((a, b) => !!g.roster[b].lv - !!g.roster[a].lv);
  return (
    '<div class="library">' +
    ids
      .map((id) =>
        card(
          id,
          'mini ' + ((team ? g.team[slot] : focusId) === id ? 'picked' : ''),
          team ? 'choose' : 'inspect',
          (g.team.includes(id) ? '<span class="tag">' + (g.team.indexOf(id) + 1) + '</span>' : '') +
            (canRank(id) ? '<span class="canrank" title="พร้อมเลื่อนดาว">↑</span>' : ''),
        ),
      )
      .join('') +
    '</div>'
  );
}
function pages() {
  let h = kitStats(g, focusId, gearMode),
    r = g.roster[h.id];
  let extra = btn(
    'go:' + (page === 'heroes' ? 'team' : 'heroes'),
    page === 'heroes' ? 'จัดทีม ' + ic('next', 18) : 'ดูวีรชน ' + ic('next', 18),
    'ghost',
  );
  let body = '';
  if (page === 'team') {
    body = formationEditor(extra);
  } else if (page === 'heroes') {
    body = heroView(h, r, extra);
  } else if (page === 'summon') {
    let cards = [23, 21, 24].map((id) => card(id, 'featured', 'inspectSummon')).join('');
    body =
      '<div class="summonstage"><div class="feature">' +
      cards +
      '</div><div class="summoncopy"><span class="eyebrow">✦　 S T A R L I T　 C A L L　 ✦</span><h1>คำอธิษฐานแห่งดวงดาว</h1><p>เรียกวีรชนจากทั่วอาณาจักรมาร่วมเดินทาง</p><div class="pity"><div class="row apart"><b>การันตี 5 ดาวในอีก ' +
      (10 - g.pity) +
      ' ครั้ง</b>' +
      btn('rates', 'ดูอัตราสุ่ม ' + ic('help', 18), 'textbtn') +
      '</div><div class="count">' +
      Array.from({ length: 10 }, (_, j) => '<i class="' + (g.pity > j ? 'on' : '') + '"></i>').join('') +
      '</div><small>ได้ตัวใหม่ก่อนเสมอ หากยังสะสมระดับนั้นไม่ครบ</small></div><div class="row actions">' +
      btn('roll:1', 'สุ่ม 1 ครั้ง ' + jewel(100, 26), 'ghost') +
      btn('roll:5', 'สุ่ม 5 ครั้ง ' + jewel(500, 26), 'gold') +
      '</div></div></div>';
  } else {
    const p = progress(g);
    body =
      ribbon(
        'ภารกิจ',
        'สำเร็จและรับแล้ว ' + g.claims.length + ' / ' + tasks.length,
        questPages() + btn('claimall', 'รับทั้งหมด', 'gold', '', !tasks.some((_, i) => ready(g, i))),
      ) +
      '<div class="tasks">' +
      tasks
        .map((t, i) => [...t, i])
        .slice(questPage * 8, questPage * 8 + 8)
        .map(
          ([name, desc, k, total, gold, gems, i]) =>
            '<div class="quest box ' +
            (ready(g, i) ? 'claimable' : '') +
            '"><div class="medal">' +
            ic(g.claims.includes(i) ? 'check' : 'chest', 32) +
            '</div><div class="questname"><b>' +
            name +
            '</b><p>' +
            (frames.some((f) => f.task === i) ? '✦ กรอบ · ' : '') +
            desc +
            ' · ' +
            (g.claims.includes(i) ? total : Math.min(total, p[k])) +
            '/' +
            total +
            '</p></div><div class="prizes">' +
            coin(gold) +
            jewel(gems) +
            '</div>' +
            btn(
              'claim:' + i,
              g.claims.includes(i) ? 'รับแล้ว' : ready(g, i) ? 'รับรางวัล' : 'ทำต่อ',
              ready(g, i) ? 'gold' : 'ghost',
              '',
              g.claims.includes(i),
            ) +
            '</div>',
        )
        .join('') +
      '</div>';
  }
  return '<section class="page ' + page + '">' + body + '</section>';
}
function applyPortrait() {
  if (
    dialog !== 'portrait' ||
    !unlockedFrame(g, portraitDraft.frame) ||
    !setAvatar(g, portraitDraft.id, !!portraitDraft.awake)
  )
    return;
  g.frameId = portraitDraft.frame;
  save();
  $('header .profile').outerHTML = avatarButton();
  closePanel();
  if (saveOK) {
    sfx('good');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $(dialog === 'settings' ? '.miniProfile .face' : '.profile .face').animate(
        [{ filter: 'brightness(1.6) drop-shadow(0 0 8rem #ffda8d)' }, { filter: 'none' }],
        520,
      );
    }
  }
}
function closePortrait() {
  const { player } = portraitDraft;
  portraitDraft = null;
  if (player !== null) {
    show('settings');
    $('#player').value = player;
    $('.miniProfile').focus({ preventScroll: true });
  } else {
    popup.innerHTML = '';
    dialog = '';
    $('.profile').focus({ preventScroll: true });
  }
}
function menuClick(cmd, n) {
  if (cmd === 'slot' || cmd === 'choose' || cmd === 'swap') {
    if (page === 'team') editFormation(cmd, n);
    return;
  }
  if (cmd === 'inspect' || cmd === 'inspectSummon') {
    if (cmd === 'inspectSummon') heroTab = 0;
    focusId = n;
    go('heroes');
  }
  if (cmd === 'up') {
    if (!upgrade(g, n)) {
      notice('ทองไม่พอ เล่นด่านซ้ำหรือรับรางวัลภารกิจเพื่อหาทอง');
      return;
    }
    save();
    render();
    sfx('good');
    document
      .querySelector('.profileart')
      .animate([{ filter: 'brightness(2)' }, { filter: 'brightness(1)' }], 440);
  }
  if (cmd === 'claimall' || cmd === 'claim') {
    if (cmd === 'claim' && !ready(g, n)) {
      questGo(tasks[n][2]);
      return;
    }
    const lockedFrames = frames.map((f, id) => !unlockedFrame(g, id));
    let a = g.gold,
      b = g.gems;
    tasks.forEach((_, i) => {
      if (cmd === 'claimall' || i === n) claim(g, i);
    });
    save();
    render();
    const earned = frames.filter((f, id) => lockedFrames[id] && unlockedFrame(g, id));
    notice(
      'ได้รับ ' +
        (g.gold - a) +
        ' ทอง และ ' +
        (g.gems - b) +
        ' เพชรดาว' +
        (earned.length ? ' · ปลดล็อก ' + earned.length + ' กรอบ' : ''),
    );
    sfx('good');
  }
  if (cmd === 'roll') {
    let got = draw(g, n);
    if (!got.length) {
      notice('เพชรดาวไม่พอ เล่นด่านซ้ำหรือรับรางวัลภารกิจเพื่อสะสมเพิ่ม');
      return;
    }
    save();
    render();
    sfx('roll');
    dialog = 'draw';
    panel(
      'วีรชนที่อัญเชิญได้',
      '<div class="row results">' +
        got
          .map(
            ({ id, tag }, i) =>
              '<div style="animation-delay:' +
              i * 0.11 +
              's">' +
              card(id, 'reward', 'hero') +
              '<b>' +
              tag +
              '</b></div>',
          )
          .join('') +
        '</div><p class="center">แตะการ์ดเพื่อดูสกิล · เหลือ ' +
        g.gems +
        ' เพชรดาว</p><div class="row actions">' +
        btn('go:team', 'จัดทีม', 'ghost') +
        btn('close', 'ตกลง', 'gold') +
        '</div>',
      'rollbox n' + n,
    );
  }
  if (cmd === 'name') {
    let text = $('#player').value.trim();
    if (!text) {
      notice('ใส่ชื่อก่อนบันทึก');
      return;
    }
    g.name = text;
    save();
    render();
    closePanel();
    notice('บันทึกชื่อแล้ว');
  }
  if (cmd === 'music' || cmd === 'sfx') {
    if (cmd === 'music') {
      g.music = !g.music;
      playMusic();
    } else {
      g.sound = !g.sound;
      sfx('good');
    }
    save();
    render();
    let text = $('#player').value;
    show('settings');
    $('#player').value = text;
  }
  if (cmd === 'export') {
    let a = document.createElement('a');
    a.download = 'Astraveil-save.json';
    const href = URL.createObjectURL(new Blob([JSON.stringify(g)], { type: 'application/json' }));
    a.href = href;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 2000);
  }
  if (cmd === 'import') $('#loadFile').click();
  if (cmd === 'confirmReset' || cmd === 'doImport') {
    hardMode = false;
    hardIndex = 0;
    g = cmd === 'confirmReset' ? fresh() : pending;
    pending = null;
    focusId = g.team[0];
    chapter = Math.floor(Math.min(LAST, progress(g).clear) / 5);
    selected = Math.min(LAST, progress(g).clear);
    slot = 0;
    heroTab = 0;
    questPage = 0;
    resetVault();
    farmTier = 0;
    farmSet = 0;
    playMusic();
    save();
    go('map');
    notice(cmd === 'confirmReset' ? 'เริ่มต้นการเดินทางครั้งใหม่' : 'นำเข้าเซฟสำเร็จ');
  }
}
let pending;
$('#loadFile').onchange = async function () {
  let f = this.files[0];
  this.value = '';
  if (!f) return;
  try {
    if (f.size > 6 * 1024 * 1024) throw Error();
    pending = readSave(await f.text());
    dialog = 'import';
    panel(
      'นำเข้าเซฟ',
      '<p>แทนที่ความคืบหน้าปัจจุบันด้วยเซฟของ <b>' +
        esc(pending.name) +
        '</b> ที่ผ่านแล้ว ' +
        progress(pending).clear +
        ' ด่านหรือไม่</p><div class="row actions">' +
        btn('close', 'ยกเลิก', 'ghost') +
        btn('doImport', 'นำเข้า', 'gold') +
        '</div>',
    );
  } catch (e) {
    pending = null;
    notice('ไฟล์นี้ไม่ใช่เซฟ Astraveil ที่ใช้ได้');
  }
};
function show(cmd) {
  dialog = cmd;
  if (!locked) clearTimeout(timer);
  const hardStory = cmd === 'story' && hardMode && page === 'map';
  let p = hardStory ? hardStages[hardIndex] : stages[selected];
  if (cmd === 'chapters')
    panel(
      'เลือกบท',
      '<div class="chapGrid">' +
        chapters
          .map(([name], i) =>
            btn(
              'chapter:' + i,
              '<span>0' +
                (i + 1) +
                '</span><b>' +
                name +
                '</b>' +
                (progress(g).clear < 5 * i
                  ? ic('lock', 23)
                  : ic('star', 22, 'lit') + sum(g.stars.slice(5 * i, 5 * i + 5)) + ' / 15'),
              'chapterbtn artbg worldbg' + i,
            ),
          )
          .join('') +
        '</div>' +
        (g.stars[LAST] ? btn('credits', 'อ่านบทส่งท้าย', 'ghost full') : ''),
      'volumes',
    );
  if (cmd === 'story')
    panel(
      'ด่าน ' + p.code + ' · ' + p.name,
      '<p>' +
        p.story +
        '</p>' +
        (hardStory
          ? '<p class="stormTips">' + (p === vesperaTrial ? mirrorTips+'</p><p>'+mirrorRules : p === argusTrial ? argusTips + '</p><p>' + verdictTips : p === twinTrial ? twinTips + '</p><p>' + twinMoves : p === airaTrial ? windTips : stormTips) + '</p>'
          : rewardGear(prize(g, selected).drop, true) + stageFrameReward(selected, true)) +
        '<div class="bestiary">' +
        p.pack
          .map((id) => {
            let m = hardStory ? hardEnemy(id, hardIndex) : enemy(selected, id);
            return (
              '<div>' +
              art(m.art || 'm' + id) +
              '<b>' +
              badge(m.e, 21) +
              m.name +
              '</b><small>HP ' +
              m.hp +
              ' · ATK ' +
              m.atk +
              '</small><small>DEF ' +
              m.def +
              ' · SPD ' +
              m.spd +
              '</small></div>'
            );
          })
          .join('') +
        '</div><p class="center">เงื่อนไขดาว ' +
        rankStars(hardStory ? g[hardStarKey(hardIndex)] : g.stars[selected], 3, 18) +
        ' ชนะ / รอดครบทีม / จบใน ' +
        (hardStory ? p.limit : 7) +
        ' รอบ</p><div class="row actions">' +
        btn('go:team', 'จัดทีม', 'ghost') +
        btn('play', ic('battle') + ' เริ่มต่อสู้', 'gold') +
        '</div>',
      'wide stageInfo',
    );
  if (cmd === 'credits')
    panel(
      'ผู้ทอแสงดาว',
      '<p>' +
        chapters[chapters.length - 1][2] +
        '</p><h3 class="center">จบการเดินทาง · ' +
        progress(g).stars +
        ' / ' +
        stages.length * 3 +
        ' ดาว</h3><div class="row actions">' +
        btn('go:map', 'กลับแผนที่', 'gold') +
        '</div>',
    );
  if (cmd === 'gold' || cmd === 'gems') {
    let is = cmd === 'gold';
    panel(
      is ? 'ทอง' : 'เพชรดาว',
      '<p>' +
        (is
          ? 'ใช้ที่หน้าวีรชนเพื่ออัปเลเวลถึง 40 หรือเสริมอุปกรณ์ถึง +15'
          : 'ใช้ 100 เพชรดาวต่อการอัญเชิญ 1 ครั้ง ไม่มีการซื้อด้วยเงินจริง') +
        ' รับเพิ่มได้จากภารกิจและการเล่นด่านซ้ำโดยไม่จำกัดจำนวนครั้ง</p><div class="row actions">' +
        btn('go:quests', 'ภารกิจ', 'ghost') +
        btn(is ? 'go:heroes' : 'go:summon', is ? 'ไปอัปเลเวล' : 'ไปอัญเชิญ', 'gold') +
        '</div>',
    );
  }
  if (cmd === 'rates')
    panel(
      'โอกาสอัญเชิญ',
      '<div class="rates">' +
        [5, 4, 3]
          .map(
            (r, i) =>
              '<div>' +
              rankStars(r, r, 18) +
              '<b>' +
              [8, 32, 60][i] +
              '%</b><p>' +
              heroes
                .filter((h) => h.rarity === r)
                .map((h) => h.name)
                .join(' · ') +
              '</p></div>',
          )
          .join('') +
        '</div><h3>การันตี 5 ดาว</h3><p>หากไม่ได้ 5 ดาว 9 ครั้งติดกัน ครั้งถัดไปจะเป็น 5 ดาวแน่นอน เริ่มนับใหม่เมื่อได้รับ 5 ดาว สุ่มครั้งเดียวและสุ่ม 5 ครั้งใช้ตัวนับเดียวกัน</p><h3>ลำดับการสุ่มและตัวซ้ำ</h3><p>สุ่มระดับดาวก่อน แล้วเลือกในกลุ่มที่ยังไม่มีของระดับนั้นด้วยโอกาสเท่ากัน เมื่อครบแล้วจะสุ่มทุกคนในระดับนั้นเท่ากัน ตัวซ้ำเพิ่มสายใยครั้งละ 1 ขั้น เพิ่ม HP และ ATK ขั้นละ 4.5% สูงสุด 5 ขั้น ใช้ตัวซ้ำเลื่อนดาวได้ที่หน้าวีรชน สูงสุด 6 ดาว ตัวเริ่มต้น 3 / 4 / 5 ดาวใช้รวม 9 / 5 / 2 ตัวตามลำดับ เมื่อครบ 6 ดาว ตัวซ้ำที่เหลือและที่ได้ใหม่จะเปลี่ยนเป็น 350 ทองต่อตัว</p>',
      'wide',
    );
  if (cmd === 'settings')
    panel(
      'ตั้งค่า',
      '<div class="row">' +
        avatarButton(true) +
        '<input id="player" aria-label="ชื่อผู้เล่น" maxlength="16" value="' +
        esc(g.name) +
        '">' +
        btn('name', 'บันทึกชื่อ', 'ghost') +
        '</div><div class="setting"><b>เสียงเอฟเฟกต์</b>' +
        btn('sfx', g.sound ? 'เปิด' : 'ปิด', g.sound ? 'toggle on' : 'toggle') +
        '</div><div class="setting"><b>เพลงประกอบ</b>' +
        btn('music', g.music ? 'เปิด' : 'ปิด', g.music ? 'toggle on' : 'toggle') +
        '</div>' +
        btn('fxsettings', ic('summon', 20) + ' คัตซีนและเอฟเฟกต์ ' + ic('next', 18), 'ghost full fxmenu') +
        '<h3>ความคืบหน้า</h3><p>' +
        (saveOK
          ? 'บันทึกอัตโนมัติในเบราว์เซอร์นี้หลังจบศึกและทุกครั้งที่เปลี่ยนทีม สุ่ม หรืออัปเลเวล'
          : 'เซฟอัตโนมัติไม่พร้อมใช้งาน') +
        ' หากย้ายไฟล์หรือเปลี่ยนเบราว์เซอร์ ให้ส่งออกเซฟเก็บไว้ก่อน</p><div class="row actions">' +
        btn('export', 'ส่งออกเซฟ', 'ghost') +
        btn('import', 'นำเข้าเซฟ', 'ghost') +
        '</div><div class="row actions">' +
        btn('reset', 'เริ่มเกมใหม่', 'textbtn red') +
        '</div>',
    );
  if (cmd === 'reset')
    panel(
      'เริ่มเกมใหม่หรือไม่',
      '<p>ข้อมูลเกมปัจจุบันในเบราว์เซอร์นี้จะถูกแทนที่ รวมถึงวีรชนและรางวัลทั้งหมด คุณสามารถส่งออกเซฟจากหน้าตั้งค่าก่อนเริ่มใหม่ได้</p><div class="row actions">' +
        btn('settings', 'ย้อนกลับ', 'ghost') +
        btn('confirmReset', 'ล้างเซฟและเริ่มใหม่', 'danger') +
        '</div>',
    );
  if (cmd === 'help')
    panel(
      'คู่มือนักเดินทาง',
      '<div class="manual"><h3>1 · ออกเดินทาง</h3><p>เลือกด่านแล้วกด <b>เริ่มต่อสู้</b> แตะชื่อด่านบนแผนที่ซ้ำหรือไอคอนม้วนกระดาษเพื่ออ่านเนื้อเรื่องและดูค่าสถานะศัตรู</p><h3>2 · วางแผนตามลำดับเทิร์น</h3><p>SPD สูงได้ออกท่าก่อน แตะศัตรูเพื่อเลือกเป้าหมาย แล้วกดท่าเพื่อใช้ทันที หรือกด 1–4 ตามลำดับปุ่ม กด <b>อัตโนมัติ</b> ให้ทีมตัดสินใจเองได้ทุกเมื่อ</p><h3>3 · ใช้พลังงานให้คุ้ม</h3><p>เริ่มที่ 20/100 ยกเว้นเซลีนเริ่มที่ 50 และออโรราเริ่มที่ 35 ถ้ามีเอลวินในทีม ทุกคนได้รับเพิ่ม 10 หน่วย โจมตีปกติ +32 สกิล +28 และพักใช้ 2 เทิร์น ถูกโจมตี +12 ตั้งรับ +40 และลดความเสียหายตรง 64% จนถึงเทิร์นถัดไป เมื่อเต็ม 100 ใช้ไม้ตายได้ ศัตรูใช้ท่าพิเศษทุกเทิร์นที่ 3 ของตัวเอง</p><h3>4 · ธาตุ</h3><div class="row cycle">' +
        [0, 2, 1, 0].map((e) => badge(e, 26) + elements[e]).join(' → ') +
        '　' +
        badge(3, 26) +
        'แสง ↔ ' +
        badge(4, 26) +
        'มืด</div><p>ได้เปรียบทำความเสียหาย 135% เสียเปรียบ 80% แสงกับมืดโจมตีสวนกันแรงทั้งคู่ โล่รับความเสียหายก่อน HP โล่ใหม่ใช้ค่าที่สูงกว่าเดิมและไม่บวกทบกัน</p><h3>5 · พัฒนาทีม</h3><p>ATK เพิ่มพลังโจมตีและการรักษา DEF ลดความเสียหาย CRIT คือโอกาสโจมตีแรง 150% เก็บดาวจากการชนะ รอดครบทีม และชนะใน 7 รอบ สะสมทองและเพชรได้จากด่านซ้ำและภารกิจ</p><h3>6 · อุปกรณ์และดาว</h3><p>ผ่านด่านที่ 1, 3 และ 5 ในบท 1–4 เพื่อรับอุปกรณ์ที่เมนูวีรชน สวมชุดเดียวกัน 2 หรือ 3 ชิ้นเพื่อรับโบนัส เมนูด่านฟาร์มให้เลือกเซตและสุ่มของชิ้นใหม่ทุกครั้งที่ชนะ ใช้คลังอุปกรณ์ดูทุกชิ้นและกรองระดับเสริมได้ เสริมค่าหลักได้ถึง +15 โดยค่าสุ่มรองคงเดิม เลือกอุปกรณ์แล้วกด <b>อัปอัตโนมัติ</b> เพื่อเสริมทีละขั้นจนถึง +15 หรือจนทองไม่พอ กดหยุดเสริมพลังหรือ Esc เพื่อหยุดได้ทุกเมื่อ เปิด วีรชน → อุปกรณ์ แล้วเลือกสตอรี่หรือฟาร์มของ แต่ละโหมดเลือกผู้สวมได้แยกกัน ใช้ระดับเสริมและสถานะล็อกร่วมกัน ปุ่มถอดทั้งหมดในหน้าวีรชนใช้กับคนเดียว ในคลังใช้กับทุกคนเฉพาะโหมดที่เลือก ปุ่มสวมอัตโนมัติจะใช้ของว่างและของที่ใส่อยู่เพื่อให้พลังรวมของคนนั้นสูงสุด เลือกเลื่อนดาวเพื่อใช้ตัวซ้ำของวีรชนคนนั้น สายใยยังอยู่ครบ</p><h3>7 · ฟาร์มและขายอุปกรณ์</h3><p>ในด่านฟาร์ม กดฟาร์มอัตโนมัติแล้วเลือก 1–100 รอบ ชนะจึงได้ของ กดหยุดและดูสรุปเพื่อจบก่อนกำหนด ล็อกของที่ต้องการจากสรุปได้ทันที ในคลังเลือกขายหลายชิ้นแล้วตรวจยอดก่อนยืนยัน ของที่ล็อกหรือสวมอยู่จะขายไม่ได้ ของเนื้อเรื่องขายแล้วรับซ้ำไม่ได้</p><h3>8 · รูปโปรไฟล์</h3><p>แตะรูปมุมซ้ายบน เลือกวีรชนที่มีแล้วกด <b>ใช้รูปนี้</b> รูปที่เลือกจะอยู่เหมือนเดิมแม้เปลี่ยนทีม เปลี่ยนชื่อได้ที่ปุ่มเฟือง เลือกแท็บกรอบเพื่อดูเงื่อนไข ผ่านด่านหรือรับรางวัลภารกิจที่ระบุเพื่อปลดล็อก</p><h3>9 · จัดแถวและสลับทีม</h3><p>เลือกช่องแล้วกดสลับที่เพื่อนอีกคน แถวหน้าสองคนรับความเสียหายตรงลดลง 15% และถูกเลือกเป็นเป้าเดี่ยวรวม 80% เมื่อยังมีคนอยู่ทั้งสองแถว แถวหลังสามคนโจมตี ฟื้นฟูและสร้างโล่จาก ATK แรงขึ้น 12% กดโบนัสธาตุในหน้าจัดทีมเพื่อดูทั้ง 7 แบบ บันทึกสมาชิกและตำแหน่งได้ 6 ทีม กดสลับทีมบนแผนที่หรือด่านฟาร์มเพื่อเลือกใช้</p>' +
        '<h3>10 · สถานะหลังปลุกพลัง</h3><p>เมื่อมีวีรชนปลุกพลังในทีม กดม้วนกระดาษด้านบนเพื่อดูสถานะทั้งหมดและความเร็วปัจจุบันของศัตรูแต่ละตัว</p><p><b>ไค</b> ไฟของไคเพิ่ม 1 ชั้นทุกครั้งที่เผา สูงสุด 3 ชั้นต่อตัว ไฟดับแล้วชั้นยังอยู่ ไม้ตายใช้ทุกชั้นเพิ่ม 50% ATK ต่อชั้น ท่าปลุกพลังเพิ่ม 85% ATK ต่อชั้น</p><p><b>เซลีน</b> คลื่นทลายเกราะลด SPD 25% นาน 2 เทิร์น เรียงคิวที่เหลือใหม่ทันที ไม้ตายแช่แข็งเป้าที่เลือก ท่าปลุกพลังแช่ทั้งกลุ่ม ศัตรูข้าม 1 เทิร์นแต่ยังโดนเผา บอส ตัวที่ถูกแช่อยู่ และตัวที่เพิ่งละลายจะถูกชะลอแทน ป้ายกันแช่หายเมื่อศัตรูได้ออกท่าหนึ่งครั้ง</p><h3>11 · ฟีอา เทพีแห่งพฤกษานิรันดร์</h3><p>ใช้หิน 5 ชิ้นตอนครบ 6 ดาว ต้นเทิร์นฟีอามอบพรให้คนที่มีสัดส่วน HP ต่ำที่สุด รับฮีลเพิ่ม 30% นาน 2 เทิร์น สวนผลิฝันฟื้นต่อเนื่อง 3 ครั้ง ระบำปีกวสันต์ล้างและกันสถานะลบ 2 เทิร์น</p><p>กด 5 เมื่อเกจม่วงเต็มเพื่อชุบชีวิตที่ 50% HP และฟื้นผู้รอด 50% ของ HP สูงสุด ทั้งทีมได้เมล็ดแห่งชีวิต เมื่อ HP หมด เมล็ดจะล้างสถานะลบแล้วฟื้น 35% HP ได้คนละครั้งต่อศึก กดม้วนกระดาษดูสถานะทีมได้</p>' +
        '<h3>12 · เลออน ราชสีห์พิทักษ์นคร</h3><p>ครบ 6 ดาว ใช้หิน 5 ชิ้น เปิดศึกด้วยโล่ 30% HP เมื่อถูกโจมตีโดยตรงได้เกจม่วง +5 ใช้คำรามท้าศึกดึงท่าเดี่ยวมาที่เลออนและลดดาเมจตรง 30% นาน 2 เทิร์น</p><p>แนวโล่อรุณให้โล่ทีม 22% HP ของเลออนและคุ้มกัน 2 เทิร์น แบ่งความเสียหายตรงจากเพื่อน 40% มารับเองเพียงครึ่งเดียว หยุดคุ้มกันเมื่อเลออนล้ม</p><p>เกจม่วงเต็ม กด 5 ใช้ทวารราชสีห์ โจมตีหมู่ ให้โล่ทีม 35% HP ของเลออน และมอบตราราชันให้ทุกคน กันการโจมตีพร้อมสถานะลบได้คนละครั้งภายใน 2 เทิร์น ไม่กันไฟที่เผาอยู่หรือความเสียหายที่รับแทน</p>' +
        '<h3>13 · ลูน่า ผู้บรรเลงจันทรกาล</h3><p>ครบ 6 ดาว ใช้หิน 5 ชิ้น กระดิ่งจันทร์ติดตราจันทร์ ทำให้ศัตรูรับดาเมจตรงเพิ่ม 20% นาน 2 เทิร์น ม่านกาลลด DEF และลดคูลดาวน์เพื่อน 1 เทิร์น ทุกครั้งที่เพื่อนใช้ไม้ตาย ลูน่าที่อยู่ในสนามได้ 8 EN</p><p>ราตรีประสานเติม 45 EN ให้เพื่อน จังหวะเร่งเพิ่ม SPD ทั้งทีม 25% นาน 2 เทิร์น เรียงคิวใหม่เฉพาะคนที่ยังไม่ได้ออกท่า</p><p>กด 5 หลังเพื่อนใช้ไม้ตาย จันทราย้อนกาลทำให้เพื่อนที่ยังยืนอยู่ยกเว้นลูน่ามี EN เต็ม ใช้สกิลได้อีกครั้ง และเพิ่มเกจม่วง 20 ให้คนที่ปลุกพลังแล้ว เสียงสะท้อนคืน 35 EN เมื่อใช้ไม้ตายครั้งถัดไปภายใน 2 เทิร์น</p>' +
        '<h3>14 · HARD 1-2 · กังหันบนเมฆ</h3><p>ผ่านด่านปกติครบ 45 ด่าน แล้วชนะ HARD 1-1 เพื่อเปิดด่านไอรา ใช้ชุดสตอรี่ แนะนำพลัง 100,000 รอดครบทีมและชนะใน 16 รอบเพื่อรับ 3 ดาว</p><p>' + windTips + '</p>' +
        '<h3>15 · HARD 1-3 ศาลากลางสายธาร</h3><p>ชนะ HARD 1-2 ก่อน ใช้ชุดสตอรี่ พลังแนะนำ 110,000 ชนะใน 17 รอบและรอดครบทีมเพื่อเก็บ 3 ดาว</p><p>'+twinTips+'</p><p>'+twinMoves+'</p>' +
        '<h3>16 · HARD 1-4 สะพานสู่เวหา</h3><p>ผ่าน HARD 1-3 แล้วเลือก 1-4 ใช้ชุดสตอรี่ แนะนำพลัง 118,000 ชนะใน 20 รอบและรอดครบทีมเพื่อรับ 3 ดาว</p><p>'+argusTips+'</p><p>'+verdictTips+'</p>' +
        '<h3>17 · HARD 1-5 บันทึกเงา</h3><p>ผ่าน HARD 1-4 เพื่อท้าชิงบัลลังก์ของเวสเพรา เก็บสามดาวเมื่อชนะใน 22 รอบและรอดครบทีม</p><p>'+mirrorTips+'</p><p>'+mirrorRules+'</p>'+
        (page !== 'fight' ? btn('teamtips', 'ดูทีมแนะนำ', 'ghost full') : '') +
        '</div>',
      'wide',
    );
  if (cmd === 'log')
    panel(
      'บันทึกการต่อสู้',
      '<div class="manual">' + (bt.mirrors ? '<h3>บันทึกเงา</h3><p>'+mirrorTips+'</p><p>'+mirrorRules+'</p>' : bt.judge ? '<h3>คำพิพากษาสองคม</h3><p>'+argusTips+'</p><p>'+verdictTips+'</p>' : bt.twins ? '<h3>ด้ายผูกวิญญาณ</h3><p>' + twinTips + '</p><p>'+twinMoves+'</p>' : bt.wind ? '<h3>สายลมถอนราก</h3><p>' + windTips + '</p>' : '') + statusReport(bt) + bt.log.map((line) => '<p>' + line + '</p>').join('') + '</div>',
    );
  if (cmd === 'retreat')
    panel(
      'ออกจากการต่อสู้',
      '<p>ออกจากด่านโดยไม่ได้รับรางวัลรอบนี้หรือไม่ ทีมของคุณจะฟื้นพลังเต็มเมื่อเริ่มศึกใหม่</p><div class="row actions">' +
        btn('close', 'สู้ต่อ', 'ghost') +
        btn(bt?.raid ? 'sunRaid' : bt?.farm?.kind ? 'go:currency' : bt?.farm ? 'go:farm' : 'go:map', 'ออกจากด่าน', 'danger') +
        '</div>',
    );
}
