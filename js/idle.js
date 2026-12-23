// Eye centres, angle and eyelid colour in the original portrait sheet.
const gaze = [
  [[134, 109, 16, -14], [192, 94, 17, -11], '#e6ab89'],
  [[484, 92, 19, 12], [539, 108, 15, 22], '#edc5c7'],
  [[758, 126, 18, -30], [816, 98, 20, -17], '#edb7a4'],
  [[1097, 80, 18, 8], [1150, 90, 16, 20], '#c87d53'],
  [[150, 553, 16, -22], [211, 529, 20, -14], '#dab0c5'],
  [[504, 509, 16, 13], [556, 531, 13, 27], '#e4b294'],
  [[793, 530, 18, -27], [846, 510, 14, -16], '#efb7a7'],
  [[1124, 511, 19, 8], [1176, 527, 12, 26], '#be784f'],
  [[161, 961, 17, -18], [219, 952, 16, 0], '#f2bdab'],
  [[447, 950, 15, -25], [500, 931, 17, -14], '#c495aa'],
  [[789, 960, 20, -14], [845, 950, 14, -1], '#ebb1a3'],
  [[1109, 935, 17, 8], [1162, 950, 12, 21], '#e8b69e'],
  // New portrait sheets use a local 310 by 414 coordinate system per card.
  [[181, 96, 19, 14], [232, 115, 13, 20], '#955437'],
  [[155, 107, 21, -3], [218, 124, 15, 26], '#e8b3c5'],
  [[191, 114, 18, -9], [250, 115, 14, 10], '#e0a283'],
  [[182, 104, 20, 4], [243, 119, 13, 20], '#e5b9b9'],
  [[140, 119, 18, -20], [210, 100, 18, -12], '#fbb997'],
  [[188, 102, 16, -17], [238, 98, 12, 5], '#b27148'],
  [[182, 111, 18, -24], [237, 96, 12, -17], '#dbb1b1'],
  [[179, 90, 16, 0], [224, 101, 10, 18], '#bb7d58'],
  [[158, 118, 19, -19], [224, 109, 14, -13], '#d2a7b1'],
  [[176, 101, 19, -28], [221, 79, 12, -27], '#e7be97'],
  [[205, 92, 12, 15], [243, 111, 9, 15], '#bd6c4a'],
  [[165, 119, 19, -21], [224, 107, 14, -13], '#f5c3a8'],
  [[174, 91, 16, 5], [229, 107, 11, 16], '#bc8d96'],
  [[172, 99, 17, -12], [231, 97, 14, 1], '#f4d4d1'],
];
function portrait(h, solar = isAwake(g, h.id)) {
  const id = h.id,
    coords = gaze[id],
    start = id < 12 ? [2, 315, 629, 942][id % 4] : 0,
    w = id < 12 ? [309, 310, 309, 310][id % 4] : 310;
  const eyes = coords
    .slice(0, 2)
    .map(
      ([x, y, r, a], i) =>
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ') rotate(' +
        a +
        ') scale(' +
        ((i ? 1 : -1) * r) / 18 +
        ' 1)"><path d="M-18 3 Q-10 -14 18 -6 L20 -4 Q16 7 -12 7Z" fill="url(#lid)"/><path d="M-18 2 Q2 8 22 -2 Q17 3 14 4 L18 4 Q3 11 -18 2" fill="#391727"/><path d="M-15 -4 Q0 -9 14 -5" fill="none" stroke="#7d3646" opacity=".35"/></g>',
    )
    .join('');
  const panel = solar
    ? art(awakenings[h.id].face, 'face liveFace')
    : '<i class="art face liveFace h' +
      id +
      '"><svg class="eyelids" viewBox="' +
      start +
      ' ' +
      (id < 12 ? 2 + 418 * (id >> 2) : 0) +
      ' ' +
      w +
      ' 414" preserveAspectRatio="xMidYMin slice"><defs><linearGradient id="lid" x1="0" x2="0" y1="0" y2="1"><stop stop-color="' +
      coords[2] +
      '"/><stop offset=".72" stop-color="' +
      coords[2] +
      '"/><stop offset="1" stop-color="#975968"/></linearGradient></defs>' +
      eyes +
      '</svg></i>';
  const dust = Array.from(
    { length: 15 },
    (_, i) =>
      '<i style="left:' +
      ((i * 37 + 9) % 100) +
      '%;--delay:-' +
      ((i * 3.27) % 6) +
      's;--life:' +
      (3.4 + (i % 4) * 0.85) +
      's;--drift:' +
      (i % 2 ? 22 : -19) +
      'rem"></i>',
  ).join('');
  return (
    panel + '<span aria-hidden="true" class="starVapor">' + dust + '</span><span class="arcLight"></span>'
  );
}
function idleClass(a) {
  return a.foe
    ? [3, 8, 10, 12, 15].includes(a.id)
      ? 'hovering'
      : a.fx === 'boss' || a.id === 4
        ? 'heavy'
        : 'roaming'
    : [1, 4, 8, 13, 16, 17, 18, 20, 21, 24, 25].includes(a.id)
      ? 'casting'
      : 'poised';
}
function idleTime(a) {
  const tempo = (a.foe ? 2.2 : 2.8) + ((a.id * 7 + 3 * a.idx) % 9) / 10;
  return (
    ';--tempo:' +
    tempo +
    's;--phase:-' +
    ((performance.now() / 1000 + 1.37 * a.idx + 0.53 * a.id) % (tempo * 3)) +
    's'
  );
}
function idleDust(a) {
  if (!alive(a)) return '';
  return '<span class="idleDust"><i></i><i></i><i></i></span>';
}
// Keep boot contact steady while the upper stance moves independently.
const chibiEyes = [
  [194, 125, 17, 14, 230, 133],
  [511, 126, 16, 15, 544, 134],
  [801, 129, 18, 15, 839, 139],
  [1120, 115, 16, 12, 1151, 126],
  [197, 553, 18, 14, 231, 560],
  [529, 545, 16, 13, 563, 553],
  [835, 552, 17, 14, 866, 560],
  [1148, 548, 17, 13, 1181, 557],
  [206, 975, 16, 14, 239, 981],
  [521, 966, 16, 12, 554, 976],
  [832, 976, 16, 14, 862, 982],
  [1151, 971, 17, 14, 1184, 981],
  [286, 147, 16, 13, 337, 157],
  [722, 180, 17, 16, 764, 178],
  [1198, 167, 18, 14, 1248, 174],
  [292, 749, 18, 14, 339, 756],
  [709, 738, 15, 15, 757, 740],
  [1186, 749, 17, 14, 1234, 757],
  [278, 136, 14, 12, 310, 140],
  [645, 127, 13, 12, 674, 130],
  [1059, 141, 15, 13, 1098, 144],
  [1405, 134, 14, 11, 1434, 136],
  [245, 625, 11, 10, 283, 629],
  [641, 637, 16, 14, 682, 641],
  [1012, 624, 14, 11, 1045, 629],
  [1402, 638, 14, 12, 1433, 647],
];
function fieldFigure(a) {
  const name = a.foe ? a.art || 'm' + a.id : a.awakened ? awakenings[a.id].model : 'p' + a.id;
  if (a.foe || !alive(a)) return art(name, 'sprite');
  if (a.awakened) return '<i class="sprite stanceParts">' + art(name, 'feet') + art(name, 'upper') + '</i>';
  const id = a.id,
    sheet = id < 12 ? 0 : id < 18 ? 1 : 2,
    k = id - [0, 12, 18][sheet],
    columns = sheet === 1 ? 3 : 4,
    row = Math.floor(k / columns),
    col = k % columns,
    xs =
      sheet === 1
        ? [0, 443, 886, 1330]
        : sheet === 2
          ? row
            ? [0, 374, 755, 1126, 1536]
            : [0, 372, 748, 1154, 1536]
          : [
              [0, 298, 617, 930, 1254],
              [0, 302, 611, 934, 1254],
              [0, 300, 615, 939, 1254],
            ][row],
    ys = sheet === 1 ? [0, 575, 1182] : sheet === 2 ? [0, 492, 1024] : [0, 398, 827, 1254],
    [x, y, r, h, x2, y2] = chibiEyes[id],
    tone = [
      '#ffdfc7',
      '#ffe5d3',
      '#ffe6d1',
      '#da976f',
      '#ffe3d6',
      '#ffe1c1',
      '#ffe4cd',
      '#b56d49',
      '#ffe4d2',
      '#f2d8d0',
      '#ffe6d1',
      '#ffe2c5',
      '#ac7144',
      '#f3d5d7',
      '#ffd9b8',
      '#ffe2da',
      '#ffd5ac',
      '#e8b588',
      '#ffe4da',
      '#d59868',
      '#f8d9dc',
      '#ffe2b8',
      '#bc7040',
      '#ffdfc9',
      '#e5bdb6',
      '#f5dad5',
    ][id];
  const lid = (xx, yy, w, v) =>
    '<g transform="translate(' +
    xx +
    ' ' +
    yy +
    ') scale(' +
    w / 18 +
    ' ' +
    v / 14 +
    ')"><path d="M-18 -5 Q-16 -21 8 -11 Q19 -7 17 6 L13 14 Q-11 17 -18 -5" fill="' +
    tone +
    '"/><path fill="#301321" d="M-19 -3 Q-6 6 18 3 Q-6 14 -19 -3"/></g>';
  const eyes =
    '<svg class="eyelids smallEyes" aria-hidden="true" viewBox="' +
    [xs[col], ys[row], xs[col + 1] - xs[col], ys[row + 1] - ys[row]].join(' ') +
    '" preserveAspectRatio="xMidYMax meet">' +
    lid(x, y, r, h) +
    lid(x2, y2, 4, 9) +
    '</svg>';
  return (
    '<i class="sprite stanceParts">' +
    art(name, 'feet') +
    '<i class="art ' +
    name +
    ' upper">' +
    eyes +
    '</i></i>'
  );
}
