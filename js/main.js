$('#lights').innerHTML = Array.from(
  { length: 30 },
  (_, i) =>
    '<i style="left:' +
    ((i * 37) % 99) +
    '%;top:' +
    (35 + ((i * 53) % 69)) +
    '%;animation-delay:-' +
    ((i * 3.12) % 13) +
    's;animation-duration:' +
    (8 + ((i * 17) % 10)) +
    's"></i>',
).join('');
document.addEventListener('click', (e) => {
  let el = e.target.closest('[data-do]');
  if (!el) {
    if (e.target.dataset.dismiss && !locked) closePanel();
    return;
  }
  if (el.disabled || (dialog && !el.closest('#modal'))) return;
  audioOn();
  let [cmd, value] = el.dataset.do.split(':'),
    n = Number(value);
  if (dialog === 'forgeTarget') {
    if (cmd === 'forgeTarget') startAutoForge(forgeTargetItem, n);
    if (cmd === 'close') closePanel();
    return;
  }
  if (dialog === 'autoForge') {
    if (cmd === 'stopForge') stopAutoForge();
    if (cmd === 'close') closePanel();
    return;
  }
  if (cmd === 'skip') {
    movie?.finish();
    return;
  }
  if (movie?.wide) return;
  if (cmd === 'fxsettings') {
    if (!locked) filmSettings();
    return;
  }
  if (cmd === 'settings' && dialog === 'film') {
    show('settings');
    $('#player').value = lastPlayerName;
    return;
  }
  if (cmd === 'fxtoggle') {
    toggleFilm(value);
    return;
  }
  if (cmd === 'demo' && page === 'heroes') {
    previewUltimate(n);
    return;
  }
  if (locked && bt) {
    if (bt.over) return;
    if (cmd === 'speed') {
      g.fast = !g.fast;
      save();
      el.textContent = g.fast ? '×2' : '×1';
      return;
    }
    if (cmd === 'auto') {
      auto = !auto;
      el.classList.toggle('on', auto);
      return;
    }
    if (!['log', 'help', 'retreat', 'close', 'go'].includes(cmd)) return;
  }
  if (cmd !== 'sound' && cmd !== 'act') sfx();
  if (cmd === 'sunRaid') {
    go('raid');
    return;
  }
  if (cmd === 'raidFight' && page === 'raid' && !dialog && raidAllowed(g)) {
    begin(null, true);
    return;
  }
  if (currencyClick(cmd, value, n)) return;
  if (
    sunHeroClick(cmd, n) ||
    squadClick(cmd, n) ||
    batchClick(cmd, n) ||
    vaultClick(cmd, n) ||
    growthClick(cmd, n)
  )
    return;
  if (cmd === 'portrait') return openPortrait();
  if (cmd === 'portraitTab') return portraitTab(n);
  if (cmd === 'pickFrame') return previewFrame(n);
  if (cmd === 'pickPortrait') return previewPortrait(n);
  if (cmd === 'usePortrait') return applyPortrait();
  if (cmd === 'close') {
    closePanel();
    return;
  }
  if (cmd === 'go') {
    go(value);
    return;
  }
  if (cmd === 'sound') {
    g.sound = !g.sound;
    save();
    sfx();
    render();
    return;
  }
  if (cmd === 'hero') {
    heroTab = dialog === 'draw' && g.roster[n].copies ? 2 : 0;
    focusId = n;
    go('heroes');
    return;
  }
  if (cmd === 'difficulty' && page === 'map' && !dialog) {
    if (n === 1 && !hardAllowed(g)) return;
    hardMode = n === 1;
    render();
    return;
  }
  if (cmd === 'hardStage' && page === 'map' && hardMode && !dialog) {
    if (!hardOpen(g, n)) return notice('ชนะ HARD 1-' + n + ' เพื่อปลดล็อก');
    if (hardIndex === n) return show('story');
    hardIndex = n;
    render();
    return;
  }
  if (cmd === 'stage') {
    if (n > progress(g).clear) {
      notice('ผ่านด่าน ' + stages[n - 1].code + ' ก่อนเพื่อปลดล็อก');
      return;
    }
    if (n === selected) {
      show('story');
      return;
    }
    selected = n;
    render();
    return;
  }
  if (cmd === 'prev' || cmd === 'next' || cmd === 'chapter') {
    let ch = cmd === 'prev' ? chapter - 1 : cmd === 'next' ? chapter + 1 : n;
    if (ch < 0 || ch >= chapters.length) return;
    if (5 * ch > progress(g).clear) {
      notice('ผ่านบทที่ ' + ch + ' ก่อนเพื่อปลดล็อก');
      return;
    }
    chapter = ch;
    selected = Math.min(5 * ch + 4, progress(g).clear);
    go('map');
    return;
  }
  if (cmd === 'play') {
    begin();
    return;
  }
  if (
    [
      'settings',
      'help',
      'chapters',
      'story',
      'gold',
      'gems',
      'rates',
      'reset',
      'log',
      'retreat',
      'credits',
    ].includes(cmd)
  ) {
    show(cmd);
    return;
  }
  if (page === 'fight') {
    fightClick(cmd, n);
    return;
  }
  menuClick(cmd, n);
});
document.addEventListener('keydown', (e) => {
  if (movie?.wide && ['Escape', ' ', 'Enter'].includes(e.key)) {
    e.preventDefault();
    if (!e.repeat) movie.finish();
    return;
  }
  if (e.repeat) return;
  if (dialog === 'autoForge' && e.key === 'Escape') {
    e.preventDefault();
    closePanel();
    return;
  }
  if (
    dialog === 'squadForm' &&
    (e.key === 'Escape' || (e.key === 'Enter' && e.target.id === 'squadName' && !e.isComposing))
  ) {
    e.preventDefault();
    if (e.key === 'Escape') closePanel();
    else $('.squadDialog [data-do^="commitTeam:"]').click();
    return;
  }
  if (dialog === 'farmSetup' && e.key === 'Enter' && e.target.id === 'times') {
    e.preventDefault();
    beginBatch();
    return;
  }
  if (e.key === 'Escape' && dialog === 'farming') {
    e.preventDefault();
    togglePause();
    return;
  }
  if (e.key === 'Escape' && page === 'vault' && !dialog && selling) {
    endSelling();
    render();
    return;
  }
  if (e.key === 'Escape' && dialog === 'farmSetup') {
    closePanel();
    return;
  }
  if (['INPUT', 'SELECT'].includes(e.target.tagName)) return;
  if (e.key === 'Escape') {
    if (dialog && popup.querySelector('.exit')) closePanel();
    else if (!dialog && page === 'fight' && !locked) show('retreat');
    else if (!dialog && page !== 'map' && page !== 'fight') go('map');
  }
  if (page === 'fight' && !dialog && !locked && !auto && /^[12345]$/.test(e.key)) {
    audioOn();
    fightClick('act', Number(e.key) - 1);
  }
});
render();
if ('requestIdleCallback' in window)
  requestIdleCallback(() => {
    if (page === 'map') primeScene(start(g, selected));
  });
if (!saveOK) notice('โหลดเซฟไม่ได้ เริ่มเกมชั่วคราว');
