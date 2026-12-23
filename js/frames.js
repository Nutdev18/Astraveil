// The same vector ornaments are used in the header, the preview and the unlock gallery.
let ornamentNumber = 0;
function frameArt(id) {
  if (!id || !frames[id]) return '';
  const [light, deep, gem] = frames[id].colors;
  const metal = 'metal' + ++ornamentNumber;
  const gradient =
    '<defs><linearGradient id="' +
    metal +
    '" x1="0%" y1="0%" x2="35%" y2="100%">' +
    [gem, light, '#ffffff', light, deep, light, gem]
      .map((c, i) => '<stop offset="' + [0, 23, 31, 46, 69, 83, 100][i] + '%" stop-color="' + c + '"/>')
      .join('') +
    '</linearGradient></defs>';
  const wing =
    '<path d="M16 64Q3 56 -7 23Q5 34 18 35L10 46L19 42L12 53L21 49Z"/><path fill="' +
    gem +
    '" d="M5 37L14 40L11 45Z M8 46L16 46L13 50Z"/>';
  const fire =
    '<path d="M20 76C-5 72 8 47 -3 37Q5 37 8 49Q0 22 23 12Q11 29 18 35L13 57L20 47Q28 60 20 76Z"/>';
  const crescent =
    '<path d="M28 12Q-7 55 34 90C-6 77 -10 29 28 12Z"/><path fill="' +
    gem +
    '" d="M10 39L14 48L10 57L5 48Z"/>';
  const crown = '<path d="M24 13L17 -3L38 6L50 -12L62 6L83 -3L76 13Q50 4 24 13Z"/>';
  const leaf =
    '<path d="M20 85Q-2 71 1 42Q15 56 20 85M10 62Q-4 37 13 21Q16 42 10 62M14 35Q12 13 34 8Q25 25 14 35"/>';
  const star = '<path d="M50 -6L54 3L61 6L54 9L50 19L46 9L39 6L46 3Z" fill="' + gem + '"/>';
  const repeat = (n, s) =>
    Array.from(
      { length: n },
      (_, i) => '<g transform="rotate(' + (i * 360) / n + ' 50 50)">' + s + '</g>',
    ).join('');
  const jewels = repeat(8, '<circle cx="50" cy="5" r="4.4" fill="' + gem + '"/>');
  const petals = repeat(
    12,
    '<path d="M50 10Q33 1 50 -5Q67 1 50 10Z"/><circle cx="50" cy="5" r="2.7" fill="' + gem + '"/>',
  );
  const mirror = (s) => s + '<g transform="translate(100 0) scale(-1 1)">' + s + '</g>';
  const trim = [
    null,
    mirror(wing) + star,
    mirror(fire) + star,
    mirror(crescent) + crown + star,
    jewels + mirror(wing),
    repeat(12, '<path d="M44 9L46 -2H54L56 9Z"/>') + repeat(4, star),
    mirror(wing) + crown + repeat(2, star),
    mirror(leaf) + star,
    petals,
    mirror(crescent) + repeat(4, star) + crown,
    petals + mirror(wing) + crown + repeat(2, star),
  ][id];
  return (
    '<svg aria-hidden="true" class="frameArt" viewBox="0 0 100 100" stroke-linejoin="round" style="--glow:' +
    deep +
    'aa" fill="url(#' +
    metal +
    ')" stroke="' +
    deep +
    '" stroke-width="1.25">' +
    gradient +
    '<circle cx="50" cy="50" r="45.5" fill="none" stroke-width="8"/><circle cx="50" cy="50" r="46" fill="none" stroke="url(#' +
    metal +
    ')" stroke-width="4.6"/><circle cx="50" cy="50" r="42" fill="none" stroke="' +
    gem +
    '" stroke-width="1.4"/>' +
    trim +
    repeat(16, '<circle cx="50" cy="7" r="1.15" fill="' + gem + '" stroke="none"/>') +
    '<path d="M38 92L50 86L62 92L50 104Z"/><path d="M44 94L50 89L56 94L50 100Z" fill="' +
    gem +
    '"/></svg>'
  );
}
function stageFrameReward(stage, preview = false) {
  const id = frames.findIndex((f) => f.stage === stage);
  if (id < 1) return '';
  return (
    '<div class="frameAward">' +
    ic('shine', 17) +
    (preview ? (unlockedFrame(g, id) ? 'ได้รับแล้ว' : 'ผ่านครั้งแรก') : 'ปลดล็อกแล้ว') +
    ' · กรอบ' +
    frames[id].name +
    '</div>'
  );
}
let portraitDraft = null;
function openPortrait() {
  portraitDraft = {
    id: g.avatarId,
    awake: !!g.awakeAvatar,
    frame: g.frameId,
    player: dialog === 'settings' ? $('#player').value : null,
    tab: 0,
  };
  dialog = 'portrait';
  panel(
    'โปรไฟล์',
    '<div class="portraitLayout"><div class="portraitPreview" aria-live="polite"></div><div class="portraitChoices">' +
      '<div class="profileTabs">' +
      btn('portraitTab:0', 'รูปโปรไฟล์') +
      btn('portraitTab:1', 'กรอบโปรไฟล์') +
      '</div>' +
      '<div class="portraitCount"></div><div class="portraitGrid"></div></div></div>' +
      '<div class="row actions">' +
      btn('close', 'ยกเลิก', 'ghost') +
      btn('usePortrait', '', 'gold') +
      '</div>',
    'portraitPicker',
  );
  portraitTab(0);
}
function portraitTab(tab) {
  if (dialog !== 'portrait' || ![0, 1].includes(tab)) return;
  const d = portraitDraft;
  if (tab === 0 && !unlockedFrame(g, d.frame)) d.frame = g.frameId;
  d.tab = tab;
  const choices = tab ? frames.map((f, i) => i) : heroes.filter((h) => ownsHero(g, h.id)).map((h) => h.id);
  const unlocked = awakenings.map((_, id) => id).filter(id => isAwake(g, id));
  if (!tab) for (const id of unlocked) choices.splice(choices.indexOf(id) + 1, 0, { id });
  const count = tab ? choices.filter((id) => unlockedFrame(g, id)).length : choices.length;
  const grid = $('.portraitGrid');
  $$('.profileTabs button').forEach((el, i) => el.setAttribute('aria-pressed', String(tab === i)));
  $('.portraitCount').innerHTML =
    '<b>' +
    (tab ? 'กรอบที่ปลดล็อก' : unlocked.length ? 'รูปที่ปลดล็อก' : 'วีรชนที่มี') +
    '</b><span>' +
    count +
    ' / ' +
    (tab ? frames.length : heroes.length + unlocked.length) +
    (tab ? ' กรอบ' : unlocked.length ? ' รูป' : ' คน') +
    '</span>';
  grid.className = 'portraitGrid' + (tab ? ' frameGrid' : '');
  grid.style.setProperty('--cols', tab ? 4 : choices.length <= 6 ? 3 : 4);
  grid.innerHTML = choices
    .map((choice) => {
      const sun = typeof choice === 'object',
        id = sun ? choice.id : choice;
      const active = tab ? id === g.frameId : id === g.avatarId && !!g.awakeAvatar === sun;
      const locked = tab && !unlockedFrame(g, id);
      const name = sun ? heroes[id].name + ' · ปลุกพลัง' : (tab ? frames : heroes)[id].name;
      const icon =
        '<span class="frameFace">' +
        profileFace(tab ? d.id : id, tab ? d.awake : sun) +
        frameArt(tab ? id : d.frame) +
        '</span>';
      return btn(
        sun ? ('pickSunPortrait' + (id ? ':' + id : '')) : (tab ? 'pickFrame:' : 'pickPortrait:') + id,
        icon +
          '<b>' +
          name +
          '</b>' +
          (active
            ? '<i class="inUse">' + ic('check', 13) + ' ใช้อยู่</i>'
            : locked
              ? '<i class="frameLock">' + ic('lock', 15) + '</i>'
              : ''),
        'portraitOption' + (sun ? ' sunVariant' : '') + (locked ? ' unearned' : ''),
        name + (tab ? ' · ' + frameHint(id) : '') + (active ? ' · ใช้อยู่' : ''),
      );
    })
    .join('');
  grid.scrollTop = 0;
  updatePortrait();
  const chosen = grid.querySelector('[aria-pressed=true]');
  if (chosen) {
    chosen.scrollIntoView({ block: 'nearest' });
    if (!tab) chosen.focus({ preventScroll: true });
  }
}
function previewPortrait(id, awake = false) {
  if (dialog !== 'portrait' || portraitDraft.tab || !ownsHero(g, id)) return;
  if (awake && !isAwake(g, id)) return;
  portraitDraft.id = id;
  portraitDraft.awake = awake;
  updatePortrait();
}
function previewFrame(id) {
  if (dialog !== 'portrait' || !portraitDraft.tab || !Number.isInteger(id) || !frames[id]) return;
  portraitDraft.frame = id;
  updatePortrait();
}
function updatePortrait() {
  const { id, tab, frame, awake } = portraitDraft;
  const hero = heroes[id],
    f = frames[frame],
    samePortrait = id === g.avatarId && awake === !!g.awakeAvatar,
    active = samePortrait && frame === g.frameId;
  const allowed = unlockedFrame(g, frame);
  for (const el of $$('.portraitOption'))
    el.setAttribute(
      'aria-pressed',
      String(
        el.dataset.do === (tab ? 'pickFrame:' + frame : awake ? ('pickSunPortrait' + (id ? ':' + id : '')) : 'pickPortrait:' + id),
      ),
    );
  const preview = $('.portraitPreview');
  preview.style.setProperty('--tint', tab ? f.colors[1] : palette[hero.e]);
  preview.innerHTML =
    '<span>' +
    (active ? 'กำลังใช้อยู่' : allowed ? 'ตัวอย่าง' : 'ตัวอย่าง · ยังล็อก') +
    '</span>' +
    '<div class="portraitRing">' +
    profileFace(id, awake) +
    (frame ? frameArt(frame) : ic('shine', 24)) +
    '</div>' +
    '<strong>' +
    (tab ? f.name : badge(hero.e, 25) + hero.name) +
    '</strong>' +
    '<small>' +
    (tab || !allowed
      ? frameHint(frame) + (f.task != null ? '<br>' + tasks[f.task][1] : '')
      : awake
        ? awakenings[id].title + ' · ปลุกพลัง'
        : hero.title) +
    '</small>';
  const apply = $('[data-do="usePortrait"]');
  apply.innerHTML = allowed
    ? ic('check', 21) + (frame !== g.frameId ? (!samePortrait ? 'บันทึกโปรไฟล์' : 'ใช้กรอบนี้') : 'ใช้รูปนี้')
    : ic('lock', 18) + ' ยังไม่ปลดล็อก';
  apply.disabled = active || !allowed;
}
