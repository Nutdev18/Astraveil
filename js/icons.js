const icons = {
  unlock:
    '<rect x="4.5" y="10" width="15" height="12" rx="2.5"/><path d="M8 10V7a4.5 4.5 0 0 1 9 0M12 15v3" stroke-width="2.2"/>',
  sell: '<path d="m3 4 9-1 9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1.7"/><path d="m11 16 5-5"/>',
  star: '<path d="M12 1 15.1 8.1 23 9 17 14.3 18.8 22 12 18 5.2 22 7 14.3 1 9 8.9 8.1Z" fill="currentColor" stroke="none"/>',
  shine:
    '<path d="m12 1 2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="currentColor" stroke="none"/>',
  fire: '<path fill="currentColor" stroke="none" d="M10 0C12 9 4 8 6 14q-3-1-2-5C-2 18 8 23 11 23c-5-5 1-8 1-11 4 4 6 7 2 11C26 20 22 9 18 6q1 4-2 5Q17 5 10 0Z"/>',
  drop: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 0C9 7 3 11 3 15a9 9 0 0 0 18 0C21 10 15 7 12 0ZM6 14q0 6 6 6-4-2-6-6"/>',
  leaf: '<path d="M3 21C8 14 11 14 16 8M6 17C2 6 14 6 21 2c0 13-5 19-13 17l8-11" fill="currentColor" fill-opacity=".38"/><path d="M1 8q4-5 10-5m3 19q7-2 8-9"/>',
  sun: '<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  moon: '<path fill="currentColor" d="M11 2A10 10 0 1 0 22 15Q9 19 11 2Z"/><path d="m18 2 1 4 3 1-3 1-1 4-1-4-3-1 3-1z" fill="currentColor" stroke="none"/>',
  lock: '<rect x="4.5" y="10" width="15" height="12" rx="2.5" fill="currentColor" stroke="none"/><path d="M7.5 11V7a4.5 4.5 0 0 1 9 0v4" stroke-width="2.7"/><path d="M12 15v2.8" stroke="#1c3047" stroke-width="2.6"/>',
  map: '<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3z" fill="currentColor" fill-opacity=".12"/><path d="M8 3v15m8-12v15"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/><path d="M12 0v5m0 14v5M0 12h5m14 0h5"/><path d="m17.7 6.3-3.4 8-8 3.4 3.4-8z" fill="currentColor"/><circle cx="12" cy="12" r="1" stroke="#243951"/>',
  team: '<circle cx="12" cy="7" r="3.5"/><path d="M5.5 21v-2a6.5 6.5 0 0 1 13 0v2zM5 6a3 3 0 0 0 0 6m14-6a3 3 0 0 1 0 6M4 14c-2 0-3 2-3 5h2m17-5c2 0 3 2 3 5h-2" fill="currentColor" fill-opacity=".2"/>',
  cards:
    '<rect x="7.5" y="2" width="13.5" height="18" rx="1.5" fill="currentColor" fill-opacity=".15"/><path d="m5 6-3 1 3 15 10-1"/><path d="m14 5 1.5 4.5 3 1.5-3 1.5L14 17l-1.5-4.5-3-1.5 3-1.5z" fill="currentColor" stroke="none"/>',
  summon:
    '<path d="M12 0 15 9 24 12 15 15 12 24 9 15 0 12 9 9Z" stroke="none" fill="currentColor"/><path d="M8 4 4 4 4 8M16 20 20 20 20 16M4 16v4h4M16 4h4v4"/>',
  scroll:
    '<path d="M6 20V5a2 2 0 0 0-4 0v2h4m-2-4h14a2 2 0 0 1 2 2v11M8 22a2 2 0 0 0 2-2v-2h12v2l-2 2H8q-2 0-2-2M10 8h6m-6 4h4"/>',
  gear: '<path d="m10 2-.7 2.3-2 .9L5 4.4 2.6 8l1.7 2-.3 2 .3 2-1.7 2L5 19.6l2.3-.8 2 .9L10 22h4l.7-2.3 2-.9 2.3.8 2.4-3.6-1.7-2 .3-2-.3-2 1.7-2L19 4.4l-2.3.8-2-.9L14 2z"/><circle cx="12" cy="12" r="3.2"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M8.7 8.8a3.4 3.4 0 1 1 5 3c-1 .6-1.7 1.3-1.7 2.5M12 17.5v.2" stroke-width="2.3"/>',
  audio: '<path d="M2 9h4l6-5v16l-6-5H2z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M2 9h4l6-5v16l-6-5H2z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
  back: '<path d="m15 5-7 7 7 7" stroke-width="2.6"/>',
  next: '<path d="m9 5 7 7-7 7" stroke-width="2.6"/>',
  down: '<path d="M4 8l8 8 8-8" stroke-width="2.4"/>',
  x: '<path d="m5 5 14 14M5 19 19 5" stroke-width="2.5"/>',
  check: '<path d="m4 12 5 5L20 6" stroke-width="3"/>',
  battle:
    '<g fill="currentColor" stroke="none"><path id="a" d="M1 1l5 1.2 11.2 12-3 3L2 6zm19 11 2 2-2.5 2.5L23 20l-3 3-3.5-3.5L14 22l-2-2zM23 1l-5 1.2-5 5.4 3.4 3.5L22 6zM8 13l-1.1 1.1L4 12l-2 2 2.5 2.5L1 20l3 3 3.5-3.5L10 22l2-2-2.7-2.8 1.8-1.8z"/></g>',
  boss: '<path d="M7 8Q3 8 1 3q-1 8 4 10c0 4 1 5 4 5l1 3h4l1-3q4 0 4-5 5-2 4-10-2 5-6 5Q12 3 7 8Z" fill="currentColor" stroke="none"/><path d="M7 12l3 2m7-2-3 2" stroke="#631933" stroke-width="2.5"/>',
  shield:
    '<path d="M12 2 3.5 6l1 9 7.5 7 7.5-7 1-9z" fill="currentColor" fill-opacity=".2"/><path d="M12 6v11M8 11h8"/>',
  bolt: '<path d="M15 1 3 14h8l-2 9 12-13h-8z" fill="currentColor" stroke="none"/>',
  heal: '<path fill="currentColor" d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  edit: '<path d="m4 16 13-13 4 4-13 13-5 1zM14 6l4 4M12 21h9"/>',
  gem: '<g stroke-width=".4" stroke="#e2ffff"><path fill="#6febff" d="m12 0 10 8-3 11-10 4-7-8 3-10z"/><path fill="#f8fbff" d="M12 0 9 8 2 15 5 5Z"/><path fill="#b1fafa" d="m12 0 4 5-7 3z"/><path fill="#408eff" d="m16 5-7 3-7 7 6 1z"/><path fill="#7848ff" d="m8 16 8-11 3 14-10 4z"/><path fill="#e493ff" d="m2 15 6 1 1 7z"/><path fill="#3979ed" d="m16 5 6 3-3 11z"/><path fill="#fac5ff" d="m8 16 11 3-10 4z"/></g>',
  gold: '<circle cx="12" cy="12" r="10.7" stroke="#ffed98" fill="#e79320"/><circle cx="12" cy="12" r="8.5" stroke="#bc6e0e" fill="#ffcb45"/><path d="m12 4 5 8-5 8-5-8z" fill="#e99414" stroke="#ffef9a" stroke-width="1.2"/><path d="M7 12 12 4 12 12Z" fill="#fff8bd" stroke="none"/>',
  chest:
    '<path d="M2 12V8q0-4 4-4h12q4 0 4 4v12H2z" fill="currentColor" fill-opacity=".25"/><path d="M2 11h20M6 5v14m12 0V5"/><rect x="10" y="10" width="4" height="5" fill="currentColor"/>',
  flag: '<path d="M5 22V3c5-4 9 5 16 1l-2 5 2 5c-7 4-10-4-16 0" fill="currentColor" fill-opacity=".35"/>',
  auto: '<path d="M2 12a10 10 0 0 1 17-7l2 3m0-5v5h-5m6 4a10 10 0 0 1-17 7l-2-3m0 5v-5h5"/><path fill="currentColor" d="m10 9 5 3-5 3z"/>',
};
function ic(name, size = 22, cls = '') {
  return (
    '<svg class="ico ' +
    cls +
    '" width="' +
    size +
    '" height="' +
    size +
    '" style="width:' +
    size +
    'rem;height:' +
    size +
    'rem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true">' +
    icons[name] +
    '</svg>'
  );
}
const badge = (e, size = 24) =>
  '<i title="' +
  elements[e] +
  '" class="element" style="--tone:' +
  palette[e] +
  ';width:' +
  size +
  'rem;height:' +
  size +
  'rem">' +
  ic(runes[e], size * 0.67) +
  '</i>';
const rankStars = (n, max = n, size = 15) =>
  '<span class="starline">' +
  Array.from({ length: max }, (_, i) => ic('star', size, i < n ? 'lit' : 'dim')).join('') +
  '</span>';
const coin = (g, n = 21) => '<span class="money">' + ic('gold', n) + g.toLocaleString('en-US') + '</span>';
const jewel = (g, n = 21) => '<span class="money">' + ic('gem', n) + g.toLocaleString('en-US') + '</span>';
const wing =
  '<svg class="wing" viewBox="0 0 100 34" fill="currentColor" aria-hidden="true"><path d="M0 5q70 4 89 7l10 8L36 14Zm30 11 57 3 10 7-47-5zm25 8 31 1 11 6z"/></svg>';
