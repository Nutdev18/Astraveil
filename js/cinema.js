const playSymbol =
  '<svg class="ico" viewBox="0 0 20 20" style="width:19rem;height:19rem" aria-hidden="true"><path fill="currentColor" d="M4 2v16l13-8z"/></svg>';
const filmOptions = [
  ['idle', 'ท่ายืนและภาพวีรชน', 'ขยับตัวในสนามและแสดงภาพเคลื่อนไหวในหน้าวีรชน'],
  ['intro', 'ฉากเข้าด่าน', 'กล้องเปิดสนามและแนะนำทีม'],
  ['ultimate', 'คัตซีนท่าไม้ตาย', 'ปิดเพื่อข้ามคัตซีนทุกครั้งตอนต่อสู้'],
  ['slow', 'สโลว์โมชั่น', 'ชะลอจังหวะปล่อยท่าไม้ตายและกระทบเป้า'],
  ['camera', 'กล้องเคลื่อนไหว', 'ซูมและเลื่อนกล้องตามตัวละคร'],
  ['shake', 'กล้องสั่น', 'เพิ่มแรงกระแทกตอนโจมตี'],
  ['full', 'เอฟเฟกต์เต็มรูปแบบ', 'ปิดเพื่อย่อเวลาท่าในสนามและลดแสงกับอนุภาค'],
];
let lastPlayerName = '';
function filmSettings() {
  if (dialog === 'settings') lastPlayerName = $('#player').value;
  clearTimeout(timer);
  dialog = 'film';
  panel(
    'คัตซีนและเอฟเฟกต์',
    '<div class="filmPrefs">' +
      filmOptions
        .map(
          ([id, label, hint]) =>
            '<div class="setting"><div><b>' +
            label +
            '</b><small>' +
            hint +
            '</small></div>' +
            btn('fxtoggle:' + id, g.film[id] ? 'เปิด' : 'ปิด', 'toggle' + (g.film[id] ? ' on' : ''), label) +
            '</div>',
        )
        .join('') +
      '</div><p>กด “ข้าม” หรือ Space ระหว่างคัตซีนเพื่อข้ามเฉพาะครั้งนั้น</p><div class="row actions">' +
      btn(
        page === 'fight' ? 'close' : 'settings',
        page === 'fight' ? 'กลับไปสู้ต่อ' : 'กลับไปตั้งค่า',
        'gold',
      ) +
      '</div>',
    'cinemenu',
  );
  for (const [key] of filmOptions)
    popup.querySelector('[data-do="fxtoggle:' + key + '"]').setAttribute('aria-pressed', g.film[key]);
}
function toggleFilm(key) {
  if (dialog !== 'film' || !Object.hasOwn(filmDefaults, key)) return;
  const active = (g.film[key] = !g.film[key]);
  save();
  const el = popup.querySelector('[data-do="fxtoggle:' + key + '"]');
  el.classList.toggle('on', active);
  el.textContent = active ? 'เปิด' : 'ปิด';
  el.setAttribute('aria-pressed', active);
  if (key === 'idle') document.documentElement.classList.toggle('noIdle', !active);
  sfx();
}
let movie = null;
const textureCache = new Map();
function texture(id) {
  if (!textureCache.has(id)) {
    const img = new Image();
    img.src = assets[id];
    textureCache.set(id, img);
  }
  return textureCache.get(id);
}
function unitTexture(u) {
  return u.foe ? u.art || 'm' + u.id : u.awakened ? awakenings[u.id].model : 'p' + u.id;
}
function primeScene(b) {
  const arena = battleStage(b).arena;
  const ids = arena ? [arena] : [fields[stages[b.i].chapter], 'world' + stages[b.i].chapter];
  for (const u of b.units) {
    ids.push(unitTexture(u));
    if (u.awakened && u.id === 13) ids.push('lunaFace','lunaCut','lunaClock','lunaSky');
    else if (u.awakened && u.id === 12) ids.push('lionFace','lionCut','lionGate','lionTitan');
    else if (u.awakened && u.id === 2) ids.push('floraFace', 'floraCut', 'floraDusk', 'floraDawn', 'skyTree');
    else if (u.awakened && u.id === 1) ids.push('tideFace', 'tideHarp', 'tideWhale');
    else if (u.awakened) ids.push('sunFace', 'sunCut', 'solarGlobe', 'solarFlare');
    if (!u.foe) ids.push('cut' + u.id);
  }
  if (b.mirrors) ids.push('mirror');
  if (b.judge) ids.push('blade','lamp');
  ids.forEach(texture);
}
function cancelMovie() {
  if (movie) movie.finish(false);
}
function playIntro(b) {
  runScene({ b, initial: b.units, kind: 'intro', wide: true, duration: 2180 }, () => {
    if (bt === b) plan();
  });
}
function previewUltimate(id, k = 2, awakened = isAwake(g, id)) {
  if (movie || locked || dialog || !heroes[id]) return;
  const demo = fresh();
  demo.team = [id, ...starterTeam.filter((j) => j !== id)].slice(0, TEAM_SIZE);
  demo.roster.forEach((r) => (r.lv = 12));
  if (awakenings[id] && awakened) {
    demo.roster[id].star = 6;
    demo[awakenings[id].key] = true;
  }
  const b = start(demo, chapter * 5 + 4);
  b.now = b.heroes[0];
  b.now.energy = 100;
  if (b.now.awakened) {
    b.now.solar = 100;
    // Leave enough HP on the practice targets for both damage multipliers to be visible.
    b.foes.forEach((d) => {
      d.hp = d.max = Math.max(d.max, 10 * b.now.atk);
    });
  }
  b.target = b.foes[1].idx;
  b.heroes.forEach((a) => (a.hp = round(0.48 * a.max)));
  if (id === 13 && awakened) b.heroes.slice(1).forEach(u=>{u.cd=3;u.energy=15});
  if (id === 8 || (id === 2 && k === 4)) b.heroes[1].hp = 0;
  if (id === 2 && k === 2 && awakened) b.heroes[2].burn = 2;
  const initial = b.units.map((u) => ({ ...u }));
  if (!action(b, k, () => 0.45)) return;
  playAction(b, initial, false, true, () => {});
}
function playAction(b, initial, special, preview, done) {
  const a = initial[b.last.actor],
    k = b.last.k;
  const ult = (k === 2 || k === 4) && (preview || g.film.ultimate),
    big = k === 1 || k === 2 || k === 4 || special;
  const kind = ult ? 'ultimate' : k === 3 ? 'guard' : big ? 'skill' : 'attack';
  const solar = ult && a.awakened && a.id === 0;
  const tide = ult && a.awakened && a.id === 1;
  const flora = ult && a.awakened && a.id === 2;
  const lion = ult && a.awakened && a.id === 12;
  const luna = ult && a.awakened && a.id === 13;
  const duration = g.film.full && b.last.reflections?.length ? (b.last.reflections.length===2 ? 2240 : 1510) : luna
    ? (k === 4 ? 9600 : 6400) * (g.film.slow ? 1 : 0.82)
    : lion
    ? (k === 4 ? 10000 : 6500) * (g.film.slow ? 1 : 0.82)
    : flora
    ? (k === 4 ? 10300 : 6600) * (g.film.slow ? 1 : 0.82)
    : tide
    ? (k === 4 ? 8800 : 5900) * (g.film.slow ? 1 : 0.82)
    : solar
    ? (k === 4 ? 9400 : 6000) * (g.film.slow ? 1 : 0.82)
    : ult
      ? g.film.slow
        ? 4620
        : 3690
      : !g.film.full
        ? 310
        : k === 3
          ? 650
          : big
            ? 1230
            : 810;
  runScene({ b, initial, a, kind, wide: ult, preview, big, solar, tide, flora, lion, luna, duration }, done);
}
// Every run owns a single animation clock, sound bus and canvas, including fast forward and skip.
function runScene(options, done) {
  cancelMovie();
  const wide = options.wide;
  const layer = document.createElement('div');
  layer.className = 'filmLayer ' + (wide ? 'wideview' : 'combatview');
  layer.innerHTML =
    '<canvas aria-hidden="true"></canvas>' +
    (wide
      ? btn('skip', 'ข้าม ' + ic('next', 18) + ic('next', 18), 'skipFilm', 'ข้ามคัตซีน') +
        '<i class="progressFilm"></i>'
      : '');
  screenEl.appendChild(layer);
  screenEl.classList.add('animating', 'inFilm');
  if (wide) screenEl.classList.add('fullFilm');
  locked = true;
  const canvas = layer.firstElementChild,
    rail = layer.querySelector('i.progressFilm');
  const movieSound = new Soundtrack();
  let clock = 0,
    raf = 0,
    prev = performance.now(),
    closed = false,
    painter;
  const scene = (movie = { ...options, layer, canvas, finish, draw, elapsed: 0 });
  function finish(advance = true) {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    movieSound.stop();
    layer.remove();
    screenEl.classList.remove('animating', 'inFilm', 'fullFilm');
    movie = null;
    locked = false;
    if (advance) done();
  }
  function draw(t) {
    if (!painter || closed) return;
    painter.draw(Math.max(0, Math.min(1, t)));
    if (rail) rail.style.transform = 'scaleX(' + t + ')';
  }
  function step(now) {
    if (closed) return;
    if (!dialog && !document.hidden) {
      const dt = Math.max(0, Math.min(110, now - prev));
      clock += dt * (!options.preview && g.fast ? 2 : 1);
      scene.elapsed = clock;
      if (clock >= options.duration) {
        finish();
        return;
      }
      try {
        draw(clock / options.duration);
      } catch (e) {
        console.error(e);
        finish();
        return;
      }
    }
    prev = now;
    raf = requestAnimationFrame(step);
  }
  try {
    primeScene(options.b);
    painter = new FilmPainter(canvas, options, movieSound);
    draw(0);
    raf = requestAnimationFrame(step);
  } catch (e) {
    console.error(e);
    finish();
  }
}
class Soundtrack {
  constructor() {
    this.played = new Set();
    if (!g.sound || !ac) return;
    this.mix = ac.createGain();
    this.mix.gain.value = 0.67;
    this.mix.connect(ac.destination);
  }
  stop() {
    if (!this.mix) return;
    const m = this.mix;
    m.gain.setTargetAtTime(0.0001, ac.currentTime, 0.018);
    setTimeout(() => m.disconnect(), 120);
  }
  at(key, test, fx) {
    if (!test || !this.mix || this.played.has(key)) return;
    this.played.add(key);
    fx();
  }
  glide(start, end, t, len, amp, type = 'sine') {
    const n = ac.currentTime + t,
      osc = ac.createOscillator(),
      gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(start, n);
    osc.frequency.exponentialRampToValueAtTime(end, n + len);
    gain.gain.setValueAtTime(0.0001, n);
    gain.gain.exponentialRampToValueAtTime(amp, n + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, n + len);
    osc.connect(gain).connect(this.mix);
    osc.start(n);
    osc.stop(n + len + 0.01);
  }
  wind(len, bass = false) {
    const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate),
      data = buf.getChannelData(0);
    let seed = 3583;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 2147483648 - 1) * Math.sin(Math.PI * (i / data.length) ** 0.7) ** 2;
    }
    const src = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      gain = ac.createGain();
    filter.type = 'bandpass';
    filter.Q.value = 0.92;
    filter.frequency.setValueAtTime(bass ? 620 : 260, ac.currentTime);
    filter.frequency.exponentialRampToValueAtTime(bass ? 55 : 3400, ac.currentTime + len);
    gain.gain.value = bass ? 0.24 : 0.1;
    src.buffer = buf;
    src.connect(filter).connect(gain).connect(this.mix);
    src.start();
  }
  chord(base) {
    [1, 1.5, 2, 2.5, 3].forEach((x, i) =>
      this.glide(base * x * 0.99, base * x, 0.067 * i, 0.72, 0.066 / (1 + 0.13 * i), 'triangle'),
    );
  }
}
