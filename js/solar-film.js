// Awakened Kai. A single normalized timeline drives sound, field and orbital views.
// Nothing here mutates a combatant. Skipping never executes a second strike.
const solarFilm = (() => {
  const { sin, cos, PI, abs, min, max, floor, hypot } = Math,
    tau = PI * 2;
  const sat = (x) => min(1, max(0, x)),
    r = (t, a, b) => sat((t - a) / (b - a)),
    mix = (x, y, v) => x + (y - x) * v,
    s = (t, a = 0, b = 1) => {
      const v = r(t, a, b);
      return v * v * (3 - 2 * v);
    },
    out = (t) => 1 - (1 - sat(t)) ** 3,
    pulse = (t, mid, width) => s(1 - abs(t - mid) / width),
    seed = (i) => {
      const f = sin(i * 12.9898 + 78.233) * 4383.133;
      return f - floor(f);
    };
  const white = '#fff9df',
    gold = '#ffcf55',
    fire = '#ff5215';
  function poly(c, color, ...pts) {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function wash(p, col, alpha) {
    p.ink(col, alpha * (p.cfg.full ? 0.86 : 0.36));
  }
  function gleam(p, x, y, d, v = 1) {
    p.light(x, y, 3.3 * d, fire, 0.94 * v, 0.06);
    p.light(x, y, d, '#ffb228', 0.94 * v);
    p.light(x, y, d * 1.9, white, 0.91 * v, 0.018);
    p.star(x, y, d * 0.43, white, v, 0.17);
  }
  function rays(p, t, x, y, d, n = 110) {
    const c = p.c;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (p.cfg.full ? n : n * 0.32); i++) {
      const a = tau * seed(i),
        f = (seed(i + 54) + t * (1 + seed(i + 34))) % 1,
        dist = d * (0.16 + f * f * 1.43),
        w = 1 + seed(i + 7) * 3,
        len = d * f * (0.08 + 0.31 * seed(i + 81));
      c.globalAlpha = sin(f * PI) * (0.1 + 0.74 * seed(i + 28));
      const X = x + cos(a) * dist,
        Y = y + sin(a) * dist;
      poly(
        c,
        i % 3 ? fire : gold,
        X,
        Y,
        X - sin(a) * w - cos(a) * len,
        Y + cos(a) * w - sin(a) * len,
        X - cos(a) * len * 0.6,
        Y - sin(a) * len * 0.6,
      );
    }
    c.restore();
  }
  function fissures(p, x, y, t) {
    const c = p.c;
    c.save();
    c.translate(x, y);
    c.scale(1, 0.31);
    for (let i = 0; i < 14; i++) {
      const a = (tau * (i + seed(i + 44) * 0.38)) / 14,
        dist = 100 + seed(i + 12) * 145;
      const len = r(t, 0.08 + seed(i + 35) * 0.25, 0.95),
        f = out(len);
      let xx = 0,
        yy = 0;
      for (let j = 1; j <= 9; j++) {
        const v = min(f, j / 9),
          beta = a + (seed(51 * i + j) - 0.5) * 0.21;
        const X = dist * v * cos(beta),
          Y = dist * v * sin(beta);
        const width = 1 + 7 * (1 - v);
        p.line(xx, yy, X, Y, '#200821', width * 2.1);
        p.line(xx, yy, X, Y, fire, width);
        p.line(xx, yy, X, Y, white, width * 0.41, 0.92);
        if (j === 6 && v > 0.65)
          p.line(X, Y, X + 46 * cos(beta - 0.53), Y + 46 * sin(beta - 0.53), gold, 1.7, 0.97);
        xx = X;
        yy = Y;
        if (v >= f) break;
      }
      if (f > 0) p.light(xx, yy, 27 * (1 - len), gold, 0.92, 2.6);
    }
    c.restore();
  }
  function charge(p, t, ex) {
    const { hero: h, c, H } = p,
      v = out(t),
      power = s(t, 0, 0.94);
    c.save();
    p.lens(h.x + 22, h.mid, 1 + 1.65 * v, 1.8 * t, -0.035 * v);
    p.ink('#13041f', 0.68 * v);
    for (const u of p.order) if (u !== h && u.hp) p.sprite(u, u.x, u.y, 0, 1 - v * 0.84);
    const x = h.x,
      y = h.mid - 23 * power;
    p.light(x, y, 256, ex ? '#a43afa' : fire, 0.91 * v);
    if (ex) fissures(p, x, h.y, t);
    p.sigil(x, h.y, 144 * v, t * 1.4, v, 0.27, 12);
    p.sigil(x, y, 104 * v, -t * 0.85, v * 0.88, 1, 12);
    for (let j = 0; j < 3; j++) {
      let f = (t + j / 3) % 1;
      p.ring(x, h.y - 112 * f, 96 - 22 * f, gold, 1.5, v * (1 - f), 0.23);
    }
    p.sprite(h, x, h.y, 24 * power, 1, 0.24 * v);
    p.motes(t * 0.35, 83, x, y, 340, 242);
    gleam(p, x + 45, y - 48, 135 * power);
    c.restore();
    p.veil(0.7 * v);
    rays(p, t * 0.5, p.cfg.camera ? 720 : h.x, p.cfg.camera ? H * 0.5 : h.mid, 730, 63);
  }
  function eye(p, t) {
    const { c, H } = p,
      img = texture('sunFace'),
      zoom = p.cfg.camera ? 1.48 + 0.36 * t + 1.18 * t ** 5 : 1.68;
    let w = max(1440, H * 1.67) * zoom,
      h = (w * 4) / 3,
      x = 720 + 188 * (p.cfg.camera ? 1 - s(t) : 0.63),
      y = 0.472 * H;
    if (img.naturalWidth) c.drawImage(img, x - w * 0.604, y - h * 0.215, w, h);
    p.veil(0.94);
    p.motes(t * 0.26, 62);
    const k = s(t, 0.35, 0.95);
    gleam(p, x, y, 40 + 171 * k + 275 * t ** 8, 0.73 + k * 0.27);
    p.ring(x, y, 25 + 127 * s(t, 0.52, 1), gold, 1.5, k * (1 - k) * 3);
    p.light(x, y, 1280, fire, k * 0.7, 0.027);
  }
  function cut(p, t, ex) {
    const { c, H } = p,
      img = texture('sunCut'),
      f = p.cfg.camera ? t : 0.6;
    const w = max(1440, H * 1.778) * (1.02 + 0.48 * (1 - out(f * 1.82)) + 0.075 * f),
      h = (w * 9) / 16;
    const x = (1440 - w) * 0.19,
      y = (H - h) * 0.335;
    if (img.naturalWidth) c.drawImage(img, x, y, w, h);
    p.veil(0.57);
    p.motes(t * 0.6, 111);
    // Glint travels from the guard to the point.
    const v = 0.51 + 0.46 * s(t, 0.12, 0.96);
    gleam(p, x + w * v, y + h * (0.49 - (v - 0.5) * 0.89), 113 + 90 * sin(PI * t));
    const show = s(t, 0, 0.26) * (1 - s(t, 0.85, 1));
    c.save();
    c.globalAlpha = show;
    let shade = c.createLinearGradient(0, H, 320, H * 0.44);
    shade.addColorStop(0, '#050418');
    shade.addColorStop(0.5, '#10041ee0');
    shade.addColorStop(1, '#14062000');
    p.ink(shade);
    const L = 84 - 95 * (1 - show),
      Y = H * 0.782;
    p.type(ex ? 'A W A K E N I N G' : 'U L T I M A T E', L + 5, Y - 57, 20, gold, 'left', 700, 'Georgia');
    p.type(p.b.last.title, L, Y, 60, white, 'left', 700, undefined, 3);
    const len = 500 * show;
    p.line(L, Y + 48, L + len, Y + 48, gold, 1.7);
    p.star(L + len, Y + 48, 12, gold);
    p.light(L + len, Y + 48, 99, fire, 0.92, 0.15);
    c.restore();
  }
  function space(p, t, zoom) {
    const { c, H } = p;
    const sky = c.createLinearGradient(0, 0, 1440, H);
    sky.addColorStop(0, '#21081e');
    sky.addColorStop(0.49, '#07051e');
    sky.addColorStop(1, '#010514');
    p.ink(sky);
    p.light(1095, H * 0.28, 850, '#243c92', 0.71, 0.72);
    p.light(634, H * 0.49, 1120, '#752466', 0.52, 0.3);
    c.save();
    for (let i = 0; i < (p.cfg.full ? 590 : 182); i++) {
      let depth = seed(i + 81),
        x = 720 + (seed(i) - 0.5) * 1470 * (1 + zoom * depth) + depth * 35 * t,
        y = H * (0.5 + (seed(i + 800) - 0.5) * 1.14 * (1 + zoom * depth)),
        w = 0.45 + depth * depth * 1.8;
      c.globalAlpha = 0.54 + 0.42 * sin(t * 19 + i);
      c.fillStyle = i % 3 ? '#fff8ed' : '#a9cfff';
      c.fillRect(x, y, w, w);
      if (i % 41 === 1) p.star(x, y, 4 + w * 3, white, 0.74, i);
      if (zoom > 0.025)
        p.line(x, y, x + (x - 720) * zoom * 0.22, y + (y - H * 0.5) * zoom * 0.22, '#99bcff', w * 0.6, 0.82);
    }
    c.restore();
  }
  // A rotating photosphere, with flares carried by different angular velocities.
  function sun(p, x, y, d, t) {
    if (d < 1) return;
    const c = p.c,
      img = texture('solarFlare');
    p.light(x, y, d * 2.6, '#fc3509', 0.89);
    p.light(x, y, d * 1.59, gold, 0.95);
    c.save();
    c.translate(x, y);
    c.rotate(0.19 * t);
    if (img.naturalWidth) c.drawImage(img, -d, -d, 2 * d, 2 * d);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (p.cfg.full ? 78 : 23); i++) {
      const angle = i * 2.4 + t * (0.27 + seed(i + 77)),
        l = d * (0.09 + seed(i + 20) * 0.27),
        q = sin(i * 13 + t * 3),
        a = d * (0.93 + 0.042 * seed(i));
      c.save();
      c.rotate(angle);
      c.translate(0, -a);
      c.beginPath();
      c.moveTo(-l, 0);
      c.bezierCurveTo(-l * 0.95, -l * (0.45 + 0.85 * abs(q)), l * 0.77, -l * (0.26 + 0.59 * abs(q)), l, 0);
      c.strokeStyle = i % 3 ? '#ff4f0b' : '#ffb13a';
      c.globalAlpha = 0.29 + 0.24 * q;
      c.lineWidth = max(1, d * 0.03 * seed(i + 10));
      c.stroke();
      c.lineWidth = max(0.6, d * 0.005);
      c.strokeStyle = gold;
      c.stroke();
      c.restore();
    }
    c.restore();
    p.ring(x, y, d * 0.996, white, max(1, d * 0.012), 0.72);
    p.light(x, y, d * 0.97, '#ffa90d', 0.37);
  }

  // Partition the disc into interlocking shards. Shared vertices let the same
  // surface open along faults before the pieces spin off on separate paths.
  const shards = (() => {
    const pieces = [],
      grid = [];
    for (let i = 0; i <= 8; i++) {
      grid[i] = [];
      for (let j = 0; j <= 8; j++)
        grid[i].push([
          (i - 4) * 0.25 + (i === 0 || i === 8 ? 0 : (seed(i * 14 + j) - 0.5) * 0.18),
          (j - 4) * 0.25 + (j === 0 || j === 8 ? 0 : (seed(i * 24 + j + 19) - 0.5) * 0.18),
        ]);
    }
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const a = grid[i][j],
          b = grid[i + 1][j],
          d = grid[i][j + 1],
          e = grid[i + 1][j + 1];
        for (const points of seed(17 * i + j) < 0.5
          ? [
              [a, b, d],
              [d, b, e],
            ]
          : [
              [a, b, e],
              [a, e, d],
            ]) {
          const x = points.reduce((s, v) => s + v[0] / 3, 0),
            y = points.reduce((s, v) => s + v[1] / 3, 0);
          if (hypot(x, y) < 1.1) pieces.push({ x, y, points });
        }
      }
    return pieces;
  })();
  function earth(p, X, Y, d, t, b) {
    const img = texture('solarGlobe'),
      c = p.c;
    if (!img.naturalWidth) return;
    p.light(X, Y, d * 1.38, '#2c87ff', 1 - b);
    c.save();
    c.translate(X, Y);
    c.rotate(-0.1 + t * 0.24);
    if (!b) c.drawImage(img, -d, -d, d * 2, d * 2);
    else {
      const kick = s(b, 0, 0.25) * 0.055 + b * b * 5;
      for (let i = 0; i < shards.length; i++) {
        const { x, y, points } = shards[i],
          v = kick * (0.42 + seed(i + 31)),
          z = 1 + v * (seed(i + 69) - 0.39) * 0.51;
        const dx = x + v * (x + 0.38),
          dy = y + v * (y + 0.23) + v * v * 0.029;
        c.save();
        c.translate(dx * d, dy * d);
        c.rotate(v * (seed(i + 35) - 0.5) * 4);
        c.scale(z, z);
        c.translate(-x * d, -y * d);
        c.beginPath();
        for (const a of points) c.lineTo(a[0] * d, a[1] * d);
        c.closePath();
        c.clip();
        c.drawImage(img, -d, -d, 2 * d, 2 * d);
        // Cool the newly exposed rock while the fault nearest the core stays molten.
        const crust = s(b, 0.17, 0.65) * (0.45 + 0.51 * seed(118 + i));
        c.fillStyle = 'rgba(37,12,23,' + crust + ')';
        c.fill();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = b > 0.37 ? fire : gold;
        c.globalAlpha = 1 - 0.85 * s(b, 0.26, 0.52);
        c.lineWidth = d * (0.007 + 0.024 * s(b, 0, 0.33));
        c.stroke();
        c.restore();
        if (b > 0.22 && i % 3) {
          const a = s(b, 0.22, 0.58) * (1 - s(b, 0.69, 1));
          const tail = 0.053 + seed(i + 8) * 0.17;
          p.line(dx * d, dy * d, dx * d * (1 - tail), dy * d * (1 - tail), fire, 6, a * 0.74);
          p.light(dx * d, dy * d, 27, fire, a);
          p.star(dx * d, dy * d, 4, gold, a);
        }
      }
    }
    c.restore();
    if (!b) p.ring(X, Y, d * 0.996, '#a5efff', 1.8, 0.91);
  }
  function orbit(p, t) {
    const { H, c } = p;
    const zoom = p.cfg.camera ? 1 - out(r(t, 0.324, 0.475)) : 0;
    const f = s(t, 0.41, 0.6),
      approach = r(t, 0.512, 0.693) ** 2.6,
      br = r(t, 0.676, 0.864),
      boom = s(t, 0.66, 0.765);
    c.save();
    if (p.cfg.shake && br > 0) c.translate(10 * sin(573 * t) * (1 - br), 8 * cos(t * 311) * (1 - br));
    space(p, t, zoom);
    const x = 1008 - zoom * 184 - boom * 267,
      y = H * (0.624 + zoom * 0.63 - boom * 0.12),
      d = min(0.23 * H, 222) * (1 + zoom * 4.88);
    const R = min(H * 0.415, 368) * s(t, 0.367, 0.57) * (1 - 0.44 * approach) * (1 - s(t, 0.687, 0.762)),
      X = mix(358, x - d * 0.35, approach),
      Y = mix(0.36 * H, y - d * 0.31, approach);
    if (t < 0.685) {
      p.sigil(X, Y, 93 + R * 1.19, t * 2, s(t, 0.348, 0.407) * (1 - s(t, 0.535, 0.625)), 1, 12);
      p.light(X, Y, 880, '#ff7928', f * 0.88, 0.067);
      rays(p, t * 1.5, X, Y, 540, 106);
      if (approach > 0.12) {
        for (let j = 4; j > 0; j--)
          p.light(X - j * 94 * approach, Y - j * 41 * approach, R * 1.59, fire, 0.59);
      }
    }
    if (t < 0.759) sun(p, X, Y, R, t * 7);
    if (t < 0.54) gleam(p, X, Y, 172 * (1 - s(t, 0.41, 0.54)), s(t, 0.342, 0.384));
    // A hot contact band grows across the lit limb.
    const hx = x - d * 0.64,
      hy = y - d * 0.55;
    if (br > 0) {
      p.light(x, y, d * 3.5, fire, 0.86);
      sun(p, x, y, d * (0.13 + br) * 1.17, t * 8);
    }
    earth(p, x, y, d, t, br);
    const contact = s(t, 0.52, 0.677) * (1 - s(t, 0.68, 0.823));
    p.light(hx, hy, d * 2.07, '#ff5a05', contact);
    gleam(p, hx, hy, 410 * contact);
    if (br > 0) {
      const v = out(br * 0.97);
      rays(p, br * 0.6, x, y, 790, 180);
      c.save();
      c.translate(x, y);
      c.rotate(-0.31);
      for (let i = 0; i < 3; i++) {
        const a = sat((br - 0.055 * i) * 1.45);
        p.ring(
          0,
          0,
          1350 * out(a),
          i === 1 ? gold : white,
          (1 - a) * (i === 1 ? 16 : 4),
          0.87 * (1 - a),
          0.24 + i * 0.018,
        );
      }
      c.restore();
      p.explode(x, y, br, 1.81);
      for (let i = 0; i < (p.cfg.full ? 127 : 40); i++) {
        const a = tau * seed(i + 913),
          l = v * (190 + seed(i + 736) * 800),
          w = 1 + seed(i + 56) ** 5 * 14,
          px = x + cos(a) * l,
          py = y + sin(a) * l;
        p.line(px, py, px - cos(a) * w * 6, py - sin(a) * w * 6, fire, w * 0.84, 0.78);
        p.line(px, py, px - cos(a) * w * 4, py - sin(a) * w * 4, white, w * 0.25, 0.9);
        if (w > 4)
          poly(c, '#351127', px, py - w, px + w * 1.7, py, px + w * 0.2, py + w, px - w, py + 0.3 * w);
      }
      p.light(x, y, 1350, fire, 0.9, 0.082);
      gleam(p, x, y, 369 * (1 - br) + 161);
    }
    c.restore();
    p.veil(0.55);
    wash(p, '#fff4ce', pulse(t, 0.689, 0.021) * 0.92);
  }
  function sword(p, x, y, scale, angle, a) {
    const c = p.c;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    c.globalAlpha *= a;
    p.light(0, -165, 113, fire, 0.87, 3.7);
    const g = c.createLinearGradient(0, -655, 0, -132);
    g.addColorStop(0, '#ee161000');
    g.addColorStop(0.68, '#f63309a0');
    g.addColorStop(1, '#ffba25');
    poly(c, g, -81, -655, 66, -655, 11, -24, -14, -24);
    poly(c, fire, 0, 0, -31, -172, -22, -220, 22, -220, 31, -172);
    poly(c, white, 0, 0, -24, -172, -13, -220, 13, -220, 24, -172);
    poly(c, gold, 0, 0, 0, -212, 19, -172);
    poly(c, '#ff7720', 0, -66, -9, -171, 0, -208, 9, -171);
    poly(c, '#8e1222', 0, -100, -5, -174, 0, -208, 5, -174);
    for (let i = 0; i < 4; i++) p.star(0, -173 + i * 14, 5 - i * 0.73, white, 1, 0);
    poly(c, gold, -9, -214, -6, -291, 0, -310, 6, -291, 9, -214);
    poly(c, '#52122c', -5, -214, -4, -287, 4, -287, 5, -214);
    for (const dir of [-1, 1]) {
      c.save();
      c.scale(dir, 1);
      poly(c, gold, 0, -189, 19, -230, 42, -223, 78, -249, 64, -210, 24, -213);
      poly(c, white, 8, -203, 19, -230, 42, -223, 78, -249, 55, -217, 30, -217);
      poly(c, '#9b3014', 17, -214, 20, -223, 45, -218, 68, -236, 54, -214);
      poly(c, gold, 29, -214, 54, -214, 72, -188, 48, -204, 34, -198);
      poly(c, white, 12, -223, 18, -271, 24, -241, 44, -256, 37, -233, 23, -230);
      c.restore();
    }
    p.ring(0, -222, 24, gold, 3);
    p.ring(0, -222, 15, '#781024', 10);
    p.star(0, -222, 31, white);
    p.star(0, -222, 17, fire);
    p.star(0, -222, 8, white);
    p.light(0, -222, 112, gold, 0.79, 0.1);
    c.restore();
  }
  function blades(p, t) {
    const { c, H } = p;
    space(p, t, 0.11);
    const v = r(t, 0.386, 0.633),
      fall = r(v, 0.6, 1) ** 2;
    const X = 720,
      Y = H * 0.415,
      d = H * (0.225 + 0.083 * s(v, 0, 0.82));
    sun(p, X, Y, d * 0.93, t * 5);
    c.save();
    c.beginPath();
    c.arc(X, Y, d * 0.872, 0, tau);
    c.fillStyle = '#17071d';
    c.fill();
    c.restore();
    p.sigil(X, Y, d * 1.27, -v * 0.48, 0.93, 1, 12);
    p.ring(X, Y, d * 0.874, gold, 2);
    p.light(X, Y, d * 2.25, fire, 0.62);
    for (let j = -3; j <= 3; j++) {
      let a = j * 0.443,
        x = X + sin(a) * d * 1.74,
        y = Y + cos(a) * d * 0.68;
      if (!j) continue;
      const k = s(v, 0.022 * abs(j), 0.37 + abs(j) * 0.048);
      sword(p, x + fall * 338, y - 232 * (1 - k) + fall * H, 0.59 + k * 0.44, -0.33 + 0.14 * j, k);
    }
    rays(p, v * 0.51, X, Y, 670, 156);
    const angle = -0.35 + 0.11 * sin(v * PI),
      scale = H / 415,
      baseX = X + 68 + fall * 376,
      baseY = H * (0.854 + fall) - 127 * (1 - s(v, 0, 0.54));
    sword(p, baseX, baseY, scale, angle, s(v, 0, 0.28));
    gleam(
      p,
      baseX + 222 * scale * sin(angle),
      baseY - 222 * scale * cos(angle),
      90 + 167 * fall,
      s(v, 0, 0.36),
    );
    p.motes(v * 0.5, 93);
    p.veil(0.64);
  }

  function impact(p, t, ex) {
    const { c, H } = p,
      hit = ex ? 0.875 : 0.762,
      b = r(t, hit, 1),
      v = s(t, ex ? 0.835 : 0.62, hit),
      lock = 1 - s(b, 0.34, 1),
      jolt = p.cfg.full ? 10 : 4;
    c.save();
    p.lens(p.tx, p.ty, 1 + 0.44 * lock, jolt * (b > 0 ? (1 - b) ** 3 : 0), -0.024 * lock);
    const m = c.getTransform();
    p.project = (x, y) => [
      ((m.a * x + m.c * y + m.e) * 1440) / p.canvas.width,
      ((m.b * x + m.d * y + m.f) * p.H) / p.canvas.height,
    ];
    p.ink('#1a031c', 0.72 * lock);
    for (const u of p.order)
      if (u.hp) {
        const victim = p.b.last.targets.includes(u.idx);
        if (victim) p.sigil(u.x, u.y, 110 + 45 * v, t * 6, lock * 0.78, 0.27, 6);
        const recoil = victim ? sin(PI * out(b)) : 0;
        p.sprite(
          u,
          u.x + 27 * recoil,
          u.y,
          23 * recoil,
          p.b.units[u.idx].hp ? 1 : 1 - s(b, 0.5, 0.96),
          recoil * 0.68,
        );
        if (!victim) continue;
        if (!ex) {
          const d = (1 - v) * (H * 0.92 + u.idx * 13);
          if (b < 0.31) sword(p, u.x - 0.33 * d, u.y - d, 0.77, -0.32, 1 - s(b, 0, 0.31));
          if (v > 0.5) p.slash(u.x, u.mid, r(t, 0.722, 0.86), -0.38);
        } else {
          p.light(u.x, u.y - 90, 96, '#b136ff', 0.88 * lock, 4.4);
          p.light(u.x, u.y - 90, 74, fire, v * lock, 4.4);
          p.light(u.x, u.y - 90, 23, white, v * lock, 8.1);
        }
        if (b > 0) p.explode(u.x, u.mid, b, ex ? 1.03 : 0.65);
      }
    if (ex && b < 0.58) {
      c.save();
      c.globalAlpha = 1 - s(b, 0.04, 0.58);
      sun(p, p.tx, p.ty - 427 * (1 - v) - 83, (p.b.raid ? 205 : 285) * (1 + 0.35 * b), t * 5);
      c.restore();
    }
    if (b > 0) {
      p.ring(p.tx, p.ty + 63, 525 * out(b), gold, 11 * (1 - b), 1 - b, 0.32);
      p.light(p.tx, p.ty, 910, fire, 0.74 * (1 - b) ** 2, 0.23);
    }
    c.restore();
    p.veil(0.52 * lock);
    if (b > 0) p.numbers(b);
    wash(p, white, 0.69 * pulse(t, hit, 0.024));
  }
  function music(p, t, ex) {
    const a = p.snd;
    if (!a.mix) return;
    const cue = (time, fn) => a.at('sun' + time, t >= time, fn);
    const strike = (len, n) => {
      a.wind(len, true);
      a.glide(152, 27, 0, len, 0.36);
      a.glide(72, 35, 0.06, len * 1.32, 0.33, 'triangle');
      a.chord(n);
    };
    cue(0, () => {
      a.chord(110);
      a.wind(0.77);
      a.glide(64, 134, 0, 0.74, 0.21);
    });
    if (ex)
      cue(0.09, () => {
        a.glide(1244, 1318, 0, 0.78, 0.078);
        a.glide(492, 988, 0.09, 0.83, 0.073, 'triangle');
        a.wind(0.81);
      });
    cue(ex ? 0.186 : 0.15, () => {
      strike(0.74, 147);
      a.glide(1568, 698, 0.02, 0.47, 0.061);
    });
    if (ex) {
      cue(0.312, () => {
        a.wind(1.32, true);
        a.glide(138, 39, 0, 1.57, 0.26, 'triangle');
      });
      cue(0.389, () => {
        a.chord(164.8);
        a.glide(82, 114, 0, 2.45, 0.25);
        a.glide(165, 220, 0.2, 2.32, 0.12, 'triangle');
      });
      cue(0.494, () => {
        a.chord(220);
        a.wind(1.51);
        a.glide(46, 92, 0, 1.5, 0.32);
      });
      cue(0.624, () => {
        a.wind(0.55);
        a.glide(466, 1396, 0, 0.51, 0.08);
      });
      cue(0.675, () => {
        strike(1.87, 65.4);
        a.glide(235, 55, 0.17, 1.02, 0.23, 'triangle');
        a.glide(56, 27, 0.37, 1.36, 0.29);
      });
      cue(0.797, () => a.wind(0.71));
    } else {
      cue(0.385, () => {
        a.chord(196);
        a.wind(1);
        a.glide(72, 128, 0, 1.35, 0.27);
      });
      cue(0.555, () => {
        a.wind(1.08);
        for (let i = 0; i < 6; i++) a.glide(1345 - i * 61, 215, i * 0.11, 0.49, 0.066, 'triangle');
      });
      cue(0.695, () => a.glide(260, 57, 0, 0.52, 0.26));
    }
    cue(ex ? 0.87 : 0.756, () => strike(1.11, 98));
    cue(ex ? 0.918 : 0.839, () => a.chord(ex ? 261.6 : 196));
  }
  return function (p, t) {
    p.now = t;
    const ex = p.b.last.k === 4;
    music(p, t, ex);
    if (ex) {
      if (t < 0.083) charge(p, t / 0.083, true);
      else if (t < 0.189) eye(p, r(t, 0.083, 0.189));
      else if (t < 0.324) cut(p, r(t, 0.189, 0.324), true);
      else if (t < 0.847) orbit(p, t);
      else impact(p, t, true);
    } else {
      if (t < 0.15) charge(p, t / 0.15, false);
      else if (t < 0.386) cut(p, r(t, 0.15, 0.386), false);
      else if (t < 0.624) blades(p, t);
      else impact(p, t, false);
    }
    for (const at of ex ? [0.083, 0.189, 0.324, 0.847] : [0.15, 0.386, 0.624])
      wash(p, '#ffefc6', pulse(t, at, ex ? 0.014 : 0.022));
    p.bars(s(t, 0, 0.05) * (1 - s(t, 0.912, 1)));
  };
})();
