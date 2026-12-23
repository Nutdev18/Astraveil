// The battlefield is a 1440-unit wide world. The lens, scene clock, particles and UI
// are independent of the system that resolves turns. All particles have deterministic paths.
const FilmPainter = (() => {
  const W = 1440,
    PI = Math.PI,
    T = 2 * PI,
    { cos, sin, pow, abs, sqrt, max, min } = Math;
  const sat = (x) => max(0, min(1, x)),
    mix = (a, b, x) => a + (b - a) * x;
  const ramp = (x, a = 0, b = 1) => sat((x - a) / (b - a));
  const smooth = (x, a = 0, b = 1) => {
    x = ramp(x, a, b);
    return x * x * (3 - 2 * x);
  };
  const ease = (x) => 1 - (1 - sat(x)) ** 3;
  const env = (t, a, b, c, d) => smooth(t, a, b) * (1 - smooth(t, c, d));
  const noise = (i) => {
    const n = sin(137 * i + 25.47) * 5417.13;
    return n - Math.floor(n);
  };
  const tones = [
    ['#ff4815', '#ffb023', '#fff7bc'],
    ['#0089fa', '#37e7ff', '#e7ffff'],
    ['#00c48e', '#9bff71', '#fcffd9'],
    ['#ed9513', '#ffe377', '#fffde4'],
    ['#962cff', '#ef78ff', '#fff0ff'],
  ];
  // Piecewise time remapping gives the spell a real deceleration before release
  // and a brief hold at impact. Every ballistic trail, sprite and camera uses this clock.
  function timeWarp(t) {
    const keys = [
      [0, 0],
      [0.22, 0.275],
      [0.44, 0.324],
      [0.56, 0.53],
      [0.62, 0.546],
      [0.8, 0.85],
      [1, 1],
    ];
    for (let i = 1; i < keys.length; i++) {
      const [b, v] = keys[i],
        [a, u] = keys[i - 1];
      if (t <= b) return mix(u, v, (t - a) / (b - a));
    }
    return 1;
  }
  class Painter {
    constructor(canvas, o, snd) {
      Object.assign(this, o);
      this.canvas = canvas;
      this.c = canvas.getContext('2d', { alpha: false });
      this.snd = snd;
      this.ult = o.kind === 'ultimate';
      this.intro = o.kind === 'intro';
      this.stage = battleStage(o.b);
      this.cfg = { ...g.film };
      this.cfg.idle &&= !matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.tone = tones[o.a?.e ?? 3];
      this.hits = o.b.events.filter((ev) => !['good', 'blue', 'burn', 'ice', 'flare'].includes(ev.type));
      this.support = !this.hits.length;
      this.guard = o.kind === 'guard';
      this.arcane = this.ult || this.big || this.guard;
      this.dir = o.a?.foe ? -1 : 1;
      this.lite = !this.wide && !this.cfg.full;
      this.shadeCache = new Map();
      this.scene = texture(this.stage.arena || fields[this.stage.chapter]);
      this.units = this.initial.map((u) => ({ ...u, image: texture(unitTexture(u)) }));
    }
    resize() {
      let h = parseFloat(document.documentElement.style.getPropertyValue('--gh')) || 810;
      if (this.H === h) return;
      this.H = h;
      this.cy = h * 0.49;
      const size = max(0.7, min(1.3, ($('#game').clientWidth * devicePixelRatio) / W));
      this.canvas.width = round(W * size);
      this.canvas.height = round(h * size);
      this.c.setTransform(this.canvas.width / W, 0, 0, this.canvas.height / h, 0, 0);
      for (const u of this.units) {
        const mobile = document.documentElement.classList.contains('mobile');
        const [x, y] = fieldPoint(u.idx, this.b.raid || this.b.wind || this.b.judge || this.b.mirrors, this.b.twins);
        const boss = u.foe && u.fx === 'boss',
          ht = max(101, min(175, (h - 320) * 0.275));
        u.x = x * 14.4;
        u.y = mobile ? 164 + ((h - 414) * y) / 100 : 148 + ((h - 320) * y) / 100;
        u.h = ht * (boss ? 1.16 : u.foe ? 0.88 : 1);
        u.w = boss ? 216 : 180;
        if (u.twin || u.attendant) {
          u.w = u.twin ? 288 : 180;
          u.h = min(225, (h - (mobile?414:320))*(u.twin ? (mobile ? .33 : .34) : (mobile ? .25 : .27)));
        }
        if (u.foe && (this.b.raid || this.b.wind || this.b.judge || this.b.mirrors)) {
          u.w = 580;
          u.h = mobile && (u.aira || u.argus || u.vespera) ? (h-414)*.66 : min(480, (h - 320) * 0.7);
        }
        u.mid = u.y - u.h * 0.46;
      }
      this.order = [...this.units].sort((a, b) => a.y - b.y);
      if (this.intro) return;
      this.hero = this.units[this.a.idx];
      this.targets = this.support
        ? this.guard
          ? [this.hero]
          : this.units.filter((u) => !u.foe && this.b.units[u.idx].hp > 0)
        : this.hits.map((v) => this.units[v.idx]);
      if ((this.hero.aira || this.hero.twin || this.hero.attendant) && this.support) this.targets = [this.hero];
      if (this.b.last.reflections) this.targets=[...new Set(this.b.last.targets)].map(i=>this.units[i]);
      if (this.b.last.seal) this.targets=[this.hero];
      if (this.b.last.verdict==='blade') this.targets=[this.units[this.b.last.drained]];
      if (!this.targets.length) this.targets = [this.hero];
      this.tx = sum(this.targets.map((u) => u.x)) / this.targets.length;
      this.ty = sum(this.targets.map((u) => u.mid)) / this.targets.length;
    }
    draw(t) {
      this.resize();
      const c = this.c,
        H = this.H;
      c.save();
      c.fillStyle = '#071122';
      c.fillRect(0, 0, W, H);
      if (this.intro) this.entry(t);
      else if (this.luna) lunaFilm(this, t);
      else if (this.lion) lionFilm(this, t);
      else if (this.flora) floraFilm(this, t);
      else if (this.tide) tideFilm(this, t);
      else if (this.solar) solarFilm(this, t);
      else this.battle(t);
      c.restore();
    }
    ink(col, opacity = 1) {
      if (opacity <= 0) return;
      const c = this.c;
      c.save();
      c.globalAlpha *= sat(opacity);
      c.fillStyle = col;
      c.fillRect(-25, -25, W + 50, this.H + 50);
      c.restore();
    }
    light(x, y, size, color, amount = 1, ratio = 1) {
      if (size < 0.1 || amount <= 0.001) return;
      let tex = this.shadeCache.get(color);
      if (!tex) {
        tex = document.createElement('canvas');
        tex.width = tex.height = 192;
        const ctx = tex.getContext('2d');
        const g = ctx.createRadialGradient(96, 96, 0, 96, 96, 96);
        g.addColorStop(0, color);
        g.addColorStop(0.16, color + 'bc');
        g.addColorStop(0.47, color + '46');
        g.addColorStop(1, color + '00');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 192, 192);
        this.shadeCache.set(color, tex);
      }
      const c = this.c;
      c.save();
      c.globalAlpha *= sat(amount);
      c.globalCompositeOperation = 'lighter';
      c.drawImage(tex, x - size, y - size * ratio, size * 2, size * ratio * 2);
      c.restore();
    }
    line(x, y, X, Y, col, width, alpha = 1) {
      const c = this.c;
      c.save();
      c.globalAlpha *= sat(alpha);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(X, Y);
      c.lineWidth = max(0.1, width);
      c.strokeStyle = col;
      c.stroke();
      c.restore();
    }
    ring(x, y, r, col, lw = 1, alpha = 1, ry = 1) {
      if (r <= 0) return;
      const c = this.c;
      c.save();
      c.globalAlpha *= sat(alpha);
      c.beginPath();
      c.ellipse(x, y, r, r * ry, 0, 0, T);
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.stroke();
      c.restore();
    }
    star(x, y, r, col, alpha = 1, rotation = 0) {
      if (r < 0.1) return;
      const c = this.c;
      c.save();
      c.translate(x, y);
      c.rotate(rotation);
      c.globalAlpha *= sat(alpha);
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4,
          R = i % 2 ? r * 0.19 : r;
        c.lineTo(R * cos(a), R * sin(a));
      }
      c.closePath();
      c.fill();
      c.restore();
    }
    type(
      str,
      x,
      y,
      size,
      col = '#fff',
      align = 'center',
      weight = 700,
      font = '"Leelawadee UI",Tahoma,sans-serif',
      stroke = 0,
    ) {
      const c = this.c;
      c.save();
      c.font = weight + ' ' + size + 'px ' + font;
      c.textAlign = align;
      c.textBaseline = 'middle';
      c.shadowColor = '#031022';
      c.shadowBlur = 13;
      c.shadowOffsetY = 3;
      c.lineJoin = 'round';
      if (stroke) {
        c.strokeStyle = '#101025';
        c.lineWidth = stroke;
        c.strokeText(str, x, y);
        c.shadowBlur = 0;
      }
      c.fillStyle = col;
      c.fillText(str, x, y);
      c.restore();
    }
    veil(s = 0.7) {
      const c = this.c,
        g = c.createRadialGradient(W / 2, this.cy, 230, W / 2, this.cy, 840);
      g.addColorStop(0, '#03071d00');
      g.addColorStop(1, '#020516');
      this.ink(g, s);
    }
    bars(op) {
      if (op <= 0) return;
      const c = this.c,
        h = op * this.H * 0.087;
      c.fillStyle = '#030917';
      c.fillRect(0, 0, W, h);
      c.fillRect(0, this.H - h, W, h);
      this.line(0, h, W, h, '#e6be76', 1, 0.57);
      this.line(0, this.H - h, W, this.H - h, '#e6be76', 1, 0.57);
    }
    // Tilted circles are projected onto the ground plane before any view transform.
    sigil(x, y, r, t, alpha = 1, tilt = 0.34, points = 8) {
      if (r < 2 || alpha <= 0.001) return;
      const c = this.c,
        [dark, col, hot] = this.tone;
      this.light(x, y, r * 1.25, dark, alpha * 0.48, tilt);
      c.save();
      c.translate(x, y);
      c.scale(1, tilt);
      c.rotate(t);
      c.globalAlpha *= sat(alpha);
      for (const R of [1, 0.966, 0.82, 0.78, 0.41]) {
        this.ring(0, 0, r * R, dark, 6, 0.48);
        this.ring(0, 0, r * R, hot, R === 1 ? 2.6 : 1.3, 0.95);
      }
      for (let i = 0; i < points * 12; i++) {
        const a = (i * T) / (points * 12),
          q = (i % 3 === 0 ? 0.91 : 0.934) * r;
        this.line(
          q * cos(a),
          q * sin(a),
          0.962 * r * cos(a),
          0.962 * r * sin(a),
          hot,
          i % 3 === 0 ? 2.5 : 1,
          0.87,
        );
      }
      c.rotate(-1.8 * t);
      for (let i = 0; i < points; i++) {
        c.rotate(T / points);
        const j = (T / points) * 2;
        this.line(r * 0.78, 0, cos(j) * r * 0.78, sin(j) * r * 0.78, col, 1.45, 0.94);
        this.star(r * 0.885, 0, 0.055 * r, hot);
        this.star(r * 0.78, 0, 0.032 * r, hot);
      }
      this.star(0, 0, r * 0.3, col, 0.88, t);
      c.restore();
    }
    motes(t, count = 95, x0 = 720, y0 = this.cy, width = 1440, height = this.H) {
      const c = this.c,
        [, b, d] = this.tone;
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < count; i++) {
        const z = (noise(i) + t * (0.27 + noise(183 + i) * 0.7)) % 1;
        const x = x0 + (noise(i + 80) - 0.5) * width + sin(t * 6 + i) * 27,
          y = y0 + (0.5 - z) * height;
        let r = 1 + pow(noise(i + 20), 3) * 7;
        this.star(x, y, r, i % 2 ? b : d, 0.86 * sin(z * PI), i + t);
        if (i % 5 === 0) this.light(x, y, r * 3, b, 0.37);
      }
      c.restore();
    }
    // Smooth camera framing, constrained to the painted world. Perspective offsets
    // on different depth planes keep the distant horizon behind the moving party.
    lens(x, y, z, shake = 0, tilt = 0, travel = 0) {
      const c = this.c,
        H = this.H;
      if (!this.cfg.camera || this.lite) {
        z = 1;
        tilt = travel = 0;
      }
      if (!this.cfg.shake || this.lite) shake = 0;
      const d = shake ? shake * 1.6 : 0;
      z += d / 360;
      const px = max(W - W * z, min(0, 720 - x * z)),
        py = max(H - H * z, min(0, H * 0.51 - y * z));
      const offX = px + shake * sin(153 * this.now),
        offY = py + shake * 0.62 * cos(247 * this.now);
      c.translate(offX, offY);
      c.scale(z, z);
      c.translate(x, y);
      c.rotate(tilt);
      c.translate(-x, -y);
      if (this.scene.naturalWidth) {
        c.drawImage(this.scene, -abs(travel) + travel - 2, -2, W + 2 * abs(travel) + 4, H - 86);
        c.drawImage(
          this.scene,
          0,
          this.scene.naturalHeight - 3,
          this.scene.naturalWidth,
          3,
          -20,
          H - 89,
          W + 40,
          100,
        );
      }
      const grad = c.createLinearGradient(0, 0, 0, H);
      if (this.b.hard && !this.b.wind && !this.b.twins && !this.b.judge && !this.b.mirrors) {
        grad.addColorStop(0, '#3a0525a3');
        grad.addColorStop(0.6, '#440d231c');
        grad.addColorStop(1, '#24051d70');
        this.ink(grad);
        return;
      }
      grad.addColorStop(0, '#07182d77');
      grad.addColorStop(0.37, '#07182d00');
      grad.addColorStop(0.74, '#04142f00');
      grad.addColorStop(1, '#051226ef');
      this.ink(grad);
    }
    drawMirror(q) {
      const c=this.c, images=this.b.last.reflections, im=texture('mirror');
      images.forEach(({idx,k,targets},i)=>{
        const p=images.length===1?q:(q-i*.42)/.58;
        const alpha=env(p,.02,.22,.75,1);
        if(!alpha) return;
        const x=this.hero.x+(i?224:-228), y=this.hero.mid, u=this.units[idx];
        const hue=['#ff9ac5','#86caff','#c49aff','#ffe089','#80ffed'][k];
        c.save();
        c.globalAlpha=alpha;
        this.sigil(x,y,126,p*2,alpha,.84,8);
        this.light(x,y,168,hue,alpha*.72);
        if(im.naturalWidth) c.drawImage(im,x-110,y-110,220,220);
        const rise=smooth(p,.14,.48);
        if(u.image.naturalWidth){
          c.save();
          c.translate(x-40*rise,y+75);
          c.scale(-1,1);
          const h=155*rise,w=h*u.image.naturalWidth/u.image.naturalHeight;
          c.shadowColor=hue;c.shadowBlur=22;
          c.drawImage(u.image,-w/2,-h,w,h);
          c.restore();
        }
        const t=smooth(p,.32,.65);
        if(t>0) for(const id of targets){
          const d=this.units[id], dx=x+(d.x-x)*t, dy=y+(d.mid-y)*t;
          c.lineWidth=3;c.strokeStyle=hue;c.shadowBlur=12;c.shadowColor=hue;
          c.beginPath();c.moveTo(x,y);c.lineTo(dx,dy);c.stroke();
          this.star(dx,dy,26+16*t,hue,alpha,p*6);
          if(t===1) this.sigil(dx,dy,74,p*5,alpha,.97,6);
        }
        c.restore();
      });
    }
    drawJudgment(q) {
      const c=this.c, {seal,verdict,drained}=this.b.last;
      const alpha=env(q,.08,.3,.64,.93);
      if (!alpha) return;
      c.save();
      c.globalAlpha=alpha;
      const mark=(key,x,y,size)=>{
        const im=texture(key);
        if(im.naturalWidth) c.drawImage(im,x-size/2,y-size/2,size,size);
      };
      if (seal) {
        const {x,mid}=this.hero;
        this.sigil(x,mid,102,q*2,alpha,.96,8);
        mark(seal,x,mid,145);
        c.strokeStyle='#ffdd89';c.lineWidth=7;c.shadowBlur=13;c.shadowColor='#ffad16';
        for (const sign of [-1,1]) {
          c.beginPath();c.moveTo(x-76,mid+sign*64);
          const p=smooth(q,.27,.52)*2;
          c.lineTo(x+76*(p-1),mid+sign*64*(1-p));c.stroke();
        }
      } else {
        if (drained!==undefined) {
          const d=this.units[drained];
          mark('lamp',d.x,d.mid-55,116);
          for(let i=0;i<12;i++){
            const p=(q*1.8+i/12)%1;
            this.light(d.x+(this.hero.x-d.x)*p,d.mid+(this.hero.mid-d.mid)*p-100*sin(PI*p),19,'#71dbff',.85);
          }
        }
        if (verdict!=='blade') {
          const fall=smooth(q,.22,.5);
          for(const idx of this.b.last.targets) {
            const d=this.units[idx], y=d.mid-220*(1-fall);
            this.line(d.x,y-270,d.x,y,'#ffb141',15,.6);
            this.line(d.x,y-270,d.x,y,'#fffade',4,.94);
            mark('blade',d.x,y,135);
          }
        }
      }
      c.restore();
    }
    drawSpiritLink(q) {
      const c=this.c, [a,b]=this.units.filter(u=>u.twin);
      if (!a || !b) return;
      const pulse=this.b.twins.deadline || !a.hp || !b.hp;
      c.save();
      const color=pulse?'#ffcd75':this.b.twins.revives%2?'#e3f9ff':'#ff4256';
      c.strokeStyle=color;c.shadowColor=color;c.shadowBlur=10;
      c.globalAlpha=this.b.over?1-smooth(q,.44,.76):.85;
      c.lineWidth=pulse?5:3;
      c.beginPath();c.moveTo(a.x,a.mid);
      c.bezierCurveTo(a.x+175,a.mid-24,b.x+145,b.mid+12,b.x,b.mid);c.stroke();
      c.setLineDash([12,14]);c.lineDashOffset=-q*110;
      c.strokeStyle='#fff1c3';c.lineWidth=2;c.stroke();
      c.restore();
      for (const u of [a,b]) {
        if (u.hp) continue;
        const revived=this.b.units[u.idx].hp>0;
        const glow=revived ? env(q,0,.32,.66,.98) : .48;
        this.light(u.x,u.mid,110,color,glow);
        this.sigil(u.x,u.mid,44+glow*22,q*4,.85,1,6);
        if(revived) this.motes(q,25,u.x,u.mid,100,140);
      }
    }
    windDive(q, bird) {
      const c = this.c, shine = env(q,.15,.39,.61,.88);
      if (!shine) return;
      c.save();
      c.globalCompositeOperation='lighter';
      const wind=this.b.last.wind;
      for (const u of this.units) {
        if (!u.hp || !wind.rows.includes(u.row)) continue;
        const held=wind.anchored.includes(u.row);
        const t=smooth(q,.16,.49) * (held ? 1-smooth(q,.49,.77) : 1);
        const x=bird.x+(u.x-bird.x)*t, y=bird.mid+(u.mid-bird.mid)*t;
        c.strokeStyle=held && q>.49 ? '#ffd175':'#68ffef';
        c.globalAlpha=shine*.64;
        for(let n=0;n<5;n++) {
          const z=(n-2)*13;
          c.lineWidth=n===2?5:2;
          c.beginPath();c.moveTo(x,y+z);
          c.quadraticCurveTo(x+120,y-98+z*1.4,x+290,y+z);
          c.stroke();
        }
        if(held) this.sigil(u.x,u.y,80,q*4,shine,.28,8);
      }
      c.restore();
    }
    sprite(u, x, y, jump = 0, alpha = 1, bright = 0, shadow = true) {
      const im = u.image;
      if (!im.naturalWidth || alpha < 0.006) return;
      const c = this.c,
        s = min(u.w / im.naturalWidth, u.h / im.naturalHeight),
        w = im.naturalWidth * s,
        h = im.naturalHeight * s;
      c.save();
      c.globalAlpha *= sat(alpha);
      if (shadow) {
        let gr = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        gr.addColorStop(0, '#1f1227b0');
        gr.addColorStop(1, '#1c0e2900');
        c.save();
        c.translate(x, y + 1);
        c.scale(w * 0.65, 19);
        c.fillStyle = gr;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      }
      if (u.awakened) {
        this.light(x, y - h * 0.38 - jump, w * 0.9, palette[u.e], 0.4);
        c.shadowColor = palette[u.e];
        c.shadowBlur = 14;
      }
      if (bright > 0) {
        c.shadowColor = this.tone[1];
        c.shadowBlur = 10 * bright;
      }
      if (this.cfg.idle && !this.intro && !this.preview && u !== this.hero && u.hp > 0) {
        const t = performance.now() / 1000 + 1.37 * u.idx + 0.53 * u.id;
        const phase = (t * 2 * PI) / ((u.foe ? 2.2 : 2.8) + ((u.id * 7 + 3 * u.idx) % 9) / 10);
        c.translate(x, y);
        c.rotate(-0.019 * cos(phase));
        c.translate(-x, -y);
        jump += (1 - cos(phase)) * (idleClass(u) === 'hovering' ? 7 : 1.1);
      }
      c.drawImage(im, x - w / 2, y - h - jump, w, h);
      if (bright > 0.1) {
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha *= sat(bright * 0.34);
        c.drawImage(im, x - w / 2, y - h - jump, w, h);
      }
      c.restore();
    }
    entry(t) {
      const c = this.c,
        H = this.H,
        st = this.stage,
        base = st.boss ? '#ff935c' : '#ffdfa0';
      this.now = t;
      this.snd.at('intro', t > 0.02, () => {
        this.snd.wind(0.5);
        this.snd.glide(97, 49, 0, 0.82, 0.14);
      });
      this.snd.at('start', t > 0.34, () => this.snd.chord(st.boss ? 164 : 261));
      const cam = smooth(t, 0.09, 0.74),
        drop = smooth(t, 0.85, 1);
      c.save();
      this.lens(mix(912, 720, cam), mix(H * 0.34, H * 0.5, cam), mix(1.48, 1, cam), 0, 0, 23 * (1 - cam));
      this.ink('#04172f', 0.27 * (1 - cam));
      for (const u of this.order) {
        const p = ramp(t, 0.25 + 0.035 * (u.idx % 3), 0.68 + 0.035 * (u.idx % 3)),
          s = this.cfg.camera ? 1 : 0;
        const x = u.x + (u.foe ? 1 : -1) * (1 - ease(p)) * 460 * s;
        const jump = pow(1 - p, 2) * 180 * s;
        const dust = ramp(p, 0.55, 1);
        if (dust > 0 && dust < 1) {
          this.ring(u.x, u.y, 36 + 98 * dust, base, 3, 1 - dust, 0.21);
          this.light(u.x, u.y, 150, base, sin(dust * PI) * 0.45, 0.21);
        }
        this.sprite(u, x, u.y, jump, smooth(p, 0, 0.34));
      }
      c.restore();
      const map = st.arena ? this.scene : texture('world' + st.chapter);
      if (t < 0.32 && map.naturalWidth) {
        const pt = this.b.hard ? [54, 42] : this.b.raid ? [68, 43] : positions[st.chapter][st.i % 5],
          cx = pt[0] * 14.4,
          cy = (pt[1] * H) / 100;
        c.save();
        c.globalAlpha = 1 - smooth(t, 0.08, 0.32);
        c.translate(cx, cy);
        const zoom = this.cfg.camera ? 1 + t * t * 14 : 1;
        c.scale(zoom, zoom);
        c.drawImage(map, -cx, -cy, W, H);
        c.restore();
        this.light(cx, cy, 650 * t * 3, base, sin((t / 0.32) * PI) * 0.7);
      }
      this.veil(0.76 * (1 - drop));
      this.motes(t * 0.82, 70);
      const appear = env(t, 0.15, 0.35, 0.79, 0.94),
        y = H * 0.28 + (1 - appear) * 13;
      if (appear > 0) {
        c.save();
        c.globalAlpha = appear;
        let gr = c.createLinearGradient(160, y, 1280, y);
        gr.addColorStop(0, '#06163100');
        gr.addColorStop(0.5, '#03102bd6');
        gr.addColorStop(1, '#06163100');
        c.fillStyle = gr;
        c.fillRect(160, y - 89, 1120, 162);
        this.type(
          (st.farming ? 'ชิงอุปกรณ์' : st.boss ? 'ศึกบอส' : 'บทที่ 0' + (st.chapter + 1)) +
            '    ✦    ' +
            st.code,
          720,
          y - 47,
          24,
          base,
        );
        for (let sign of [-1, 1]) {
          const end = 720 + sign * 360 * appear;
          this.line(720 + sign * 126, y - 47, end, y - 47, base, 1.3, 0.91);
          this.star(end, y - 47, 9, base);
        }
        this.type(st.name, 720, y + 12, 60, '#fff5d9');
        this.line(430, y + 66, 1010, y + 66, base, 1.3, 0.7);
        this.star(720, y + 66, 11, base);
        c.restore();
      }
      this.bars(1 - drop);
    }
    splash(t) {
      const c = this.c,
        H = this.H,
        im = texture('cut' + this.a.id),
        [base, col, hot] = this.tone;
      const reveal = smooth(t, 0, 0.145),
        hide = smooth(t, 0.797, 1);
      const slide = (reveal - hide) * (W + 390),
        start = hide * (W + 390) - 195,
        edge = start + slide;
      if (slide < 1 || !im.naturalWidth) return;
      c.save();
      c.beginPath();
      c.moveTo(start + 190, 0);
      c.lineTo(edge + 190, 0);
      c.lineTo(edge - 190, H);
      c.lineTo(start - 190, H);
      c.closePath();
      c.clip();
      c.fillStyle = '#0b122b';
      c.fillRect(0, 0, W, H);
      const z = this.cfg.camera ? 1 + 0.19 * (1 - ease(t / 0.37)) + 0.072 * t : 1;
      const sc = max(W / im.width, (H * 0.83) / im.height) * z;
      const width = im.width * sc,
        height = im.height * sc;
      const x = (W - width) * 0.32,
        y = (H - height) * 0.5 + height * 0.025;
      c.drawImage(im, x, y, width, height);
      this.veil(0.68);
      const cx = 1090,
        cy = H * 0.43;
      const m = env(t, 0, 0.19, 0.85, 1);
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 87; i++) {
        const a = T * noise(i + 9),
          r = 225 + ((t * 1.12 + noise(i + 87)) % 1) * 1000;
        const R = r + 42 + noise(i + 60) * 170;
        this.line(
          cx + r * cos(a),
          cy + r * sin(a),
          cx + R * cos(a),
          cy + R * sin(a),
          i % 3 ? hot : col,
          noise(i * 3 + 1) * 2.6,
          0.14 * m,
        );
      }
      c.restore();
      this.motes(t, 105);
      this.light(cx, cy, 140 + 23 * cos(t * 10), col, 0.28);
      this.light(cx, cy, 680, hot, 0.65, 0.009);
      this.light(cx, cy, 750, base, hide * 0.84);
      const side = this.H * 0.83;
      let bg = c.createLinearGradient(0, side - 215, 0, side + 80);
      bg.addColorStop(0, '#06081900');
      bg.addColorStop(0.75, '#060819ce');
      bg.addColorStop(1, '#04081af0');
      c.fillStyle = bg;
      c.fillRect(0, side - 215, W, 340);
      c.save();
      c.translate(81 + (ease(t / 0.32) - 1) * 192, side);
      c.globalAlpha *= m;
      const mainGrad = c.createLinearGradient(0, -53, 0, 28);
      mainGrad.addColorStop(0, '#ffffff');
      mainGrad.addColorStop(0.57, '#fff6dc');
      mainGrad.addColorStop(1, col);
      this.type(this.a.name + '    /    ' + heroes[this.a.id].title, 3, -85, 25, hot, 'left');
      this.type(this.b.last.title, 0, -22, 76, mainGrad, 'left');
      const len = 710 * ease(t / 0.49);
      this.line(5, 34, len, 34, col, 2, 0.89);
      this.star(len, 34, 12, hot);
      this.light(len, 34, 222, col, 0.81, 0.036);
      c.restore();
      c.restore();
      if (t < 0.14 || t > 0.798) {
        const xx = t < 0.14 ? edge : start;
        this.line(xx + 190, 0, xx - 190, H, col, 21, 0.33);
        this.line(xx + 190, 0, xx - 190, H, hot, 4, 0.97);
      }
    }
    battle(t) {
      const c = this.c,
        H = this.H,
        a = this.hero,
        ult = this.ult,
        [dark, col, hot] = this.tone;
      const windup = ult && t < 0.5;
      const base = ult ? ramp(t, 0.495, 1) : t;
      const q = ult && this.cfg.slow ? timeWarp(base) : base;
      const mirrors = !this.lite && this.b.last.reflections?.length;
      const hit = ramp(q, mirrors===2 ? .795 : mirrors ? .65 : .53, 1),
        fly = ramp(q, 0.2, 0.53);
      const rise = windup ? ease(t / 0.15) : env(q, 0, 0.17, 0.34, 0.56);
      const charge = ult ? max(env(t, 0, 0.08, 0.5, 0.73), rise) : rise;
      const body = windup ? 0 : env(q, 0.15, 0.5, 0.66, 0.98);
      const strength = ult ? 1 : this.big ? 0.65 : 0.36,
        shake = (this.support ? 1 : strength * 11) * sin(hit * PI) ** 0.4 * (1 - hit) ** 3;
      const focus = this.targets.length === 1 ? 1 : 0.58;
      this.now = windup ? t : q;
      const boost = env(q, 0.52, 0.55, 0.58, 0.76);
      const sub = ult ? 0.13 : this.big ? 0.1 : 0.06;
      const z = mirrors ? 1 + .034 * body :
        1 +
        charge * (windup ? 0.82 : ult ? 0.42 : sub) +
        body * (ult ? 0.58 : this.big ? 0.225 : 0.108) * focus +
        boost * 0.052;
      const follow = smooth(q, 0.14, 0.51);
      const fx = mix(a.x, this.tx, follow),
        fy = mix(a.mid, this.ty, smooth(q, 0.16, 0.53));
      const anchorX = mix(720, fx, smooth(z, 1, 1.075)),
        anchorY = mix(H * 0.51, fy, smooth(z, 1, 1.085));
      this.snd.at('open', t > 0.006, () => {
        if (ult) {
          this.snd.glide(80, 280, 0, 0.72, 0.13);
          this.snd.wind(0.57);
        } else if (this.arcane) this.snd.glide(165, 510, 0, 0.31, 0.071, 'triangle');
      });
      this.snd.at('portrait', ult && t > 0.132, () => {
        this.snd.chord([196, 293, 329, 392, 164][a.e]);
        this.snd.wind(0.48);
      });
      this.snd.at('release', !windup && q > 0.17, () => {
        this.snd.wind(ult ? 0.64 : this.big ? 0.34 : 0.18);
        if (ult) this.snd.glide(480, 52, 0, 0.56, 0.13);
      });
      if(mirrors===2) this.snd.at('glass',q>.377,()=>this.snd.chord(466));
      this.snd.at('hit', hit > 0, () => {
        if (this.support || this.guard) this.snd.chord(392);
        else {
          this.snd.glide(ult ? 152 : 215, 34, 0, ult ? 0.55 : 0.24, ult ? 0.35 : 0.27, 'triangle');
          this.snd.wind(ult ? 0.5 : 0.22, true);
          if (ult) this.snd.glide(84, 35, 0.15, 0.7, 0.22);
        }
      });
      c.save();
      this.lens(
        anchorX,
        anchorY,
        z,
        shake,
        0.013 * body * this.dir,
        windup ? 31 * charge : 11 * body * this.dir,
      );
      const m = c.getTransform();
      this.project = (x, y) => [
        ((m.a * x + m.c * y + m.e) * W) / this.canvas.width,
        ((m.b * x + m.d * y + m.f) * H) / this.canvas.height,
      ];
      const darken = ult ? 0.58 : this.big ? 0.26 : 0.12;
      const energy = max(charge, body);
      if (!this.lite) this.ink('#050924', darken * energy);
      const fierce = ult ? 1 : this.arcane ? 0.64 : 0.25;
      const melee =
        !this.arcane &&
        (a.foe ? [1, 2, 4, 5, 6, 7].includes(a.id) : [0, 3, 6, 9, 11, 12, 14, 15, 19, 22, 23].includes(a.id));
      const lunge = melee && !this.lite ? smooth(q, 0.18, 0.475) * (1 - smooth(q, 0.64, 0.93)) : 0;
      const dx = melee ? this.tx - a.x - 116 * this.dir : 0,
        dy = this.targets[0].y - a.y;
      const cx = a.x + lunge * dx + this.dir * (this.lite ? 0 : melee ? -16 * rise : 32 * body - 10 * rise);
      const cy = a.y + lunge * dy;
      const jump = this.lite ? 0 : melee ? sin(lunge * PI) * 42 : charge * (ult ? 43 : this.big ? 17 : 5);
      if (!this.lite && charge > 0.001) {
        if (this.arcane) {
          this.sigil(a.x, a.y - 1, charge * (ult ? 174 : 118), this.now * 1.55, charge, 0.32, 6 + a.e);
          if (ult) this.sigil(a.x, a.mid - jump, 160 + 60 * charge, -this.now * 2.5, charge * 0.67, 0.97, 9);
        }
        this.light(a.x, a.mid - jump, 220 * fierce, dark, charge * 0.54);
        this.motes(this.now, ult ? 64 : 17, a.x, a.mid, 200, 300);
      }
      if (!this.lite && !windup) {
        const halo = env(q, 0.12, 0.41, 0.69, 0.96);
        for (const u of this.targets) {
          if (this.arcane)
            this.sigil(
              u.x,
              u.y,
              (ult ? 187 : this.big ? 105 : 78) * (1 - 0.31 * (1 - halo)),
              -q * 2,
              halo,
              0.29,
              7 + a.e,
            );
          this.light(u.x, u.y, 152, dark, halo * 0.66, 0.2);
        }
        if (ult) this.signature(q, fly, hit);
      }
      if (this.b.twins && !this.lite) this.drawSpiritLink(q);
      for (const u of this.order) {
        const current = this.b.units[u.idx],
          target = this.targets.includes(u);
        const revived = !u.hp && current.hp > 0;
        if (!u.hp && !revived) continue;
        if (u.idx === a.idx) {
          if (lunge > 0 && lunge < 1)
            for (let i = 3; i > 0; i--) {
              const trail = max(0, lunge - 0.04 * i);
              this.sprite(a, a.x + trail * dx, a.y + trail * dy, jump, 0.32 / i, 1, false);
            }
          this.sprite(a, cx, cy, jump, 1, charge * (ult ? 0.85 : 0.3));
        } else {
          const kick = target && !this.support && !this.lite ? sin(pow(hit, 0.65) * PI) * (1 - hit) : 0;
          const opacity = revived ? smooth(hit, 0, 0.55) : !current.hp ? 1 - 0.86 * smooth(hit, 0.44, 1) : 1;
          this.sprite(
            u,
            u.x + this.dir * kick * (ult ? 50 : 19),
            u.y,
            kick * (ult ? 43 : 12),
            opacity,
            target ? boost : 0,
          );
        }
      }
      if (!windup && !this.lite) {
        if (this.b.last.reflections) this.drawMirror(q);
        if (this.b.last.wind) this.windDive(q, a);
        if (this.b.last.seal || this.b.last.verdict) this.drawJudgment(q);
        const startX = cx + this.dir * 38,
          startY = cy - a.h * 0.49 - jump;
        if (!melee && !this.guard && !this.support) {
          this.light(startX, startY, (ult ? 114 : this.big ? 78 : 52) * charge, col, 0.74);
          this.star(startX, startY, (ult ? 33 : 19) * charge, hot, 0.94, q * 3);
        }
        for (const u of this.targets) {
          if (this.b.last.reflections || this.b.last.seal || this.b.last.verdict==='blade') continue;
          if (!melee && !this.guard && fly > 0 && fly < 1 && u.idx !== a.idx)
            this.bolt(startX, startY, u.x, u.mid, fly, ult ? 1.42 : this.big ? 1.05 : 0.73);
          if (this.support) {
            this.blessing(u, q, hit);
          } else if (q > 0.478 && q < 0.985) {
            if (melee || a.id === 9 || a.id === 6) this.slash(u.x, u.mid, ramp(q, 0.478, 0.8), a.e + 0.3);
            if (hit > 0) this.explode(u.x, u.mid, hit, fierce);
          }
        }
        if (
          this.big &&
          !a.foe &&
          !this.support &&
          ['fort', 'rally', 'song'].includes(kits[a.id][this.b.last.k]?.fx)
        ) {
          for (let u of this.units.slice(0, TEAM_SIZE)) if (u.hp) this.blessing(u, q, hit);
        }
      }
      c.restore();
      if (!this.lite) {
        this.veil(energy * 0.72);
        if (ult && t < 0.55) this.splash(ramp(t, 0.115, 0.55));
        if (ult) {
          this.bars(env(t, 0, 0.086, 0.91, 1));
          if (t > 0.532 && t < 0.935) this.legend(q);
        }
        if (!this.support) this.ink(hot, boost * (ult ? 0.075 : 0.035));
      }
      if (mirrors===2) {
        const split=this.b.last.secondEvent;
        if (q>.377 && q<.79) this.numbers(ramp(q,.377,.79),this.b.events.slice(0,split));
        if (hit>0) this.numbers(hit,this.b.events.slice(split));
      } else if (hit > 0) this.numbers(hit);
      if (this.preview) {
        this.type('ตัวอย่างท่าไม้ตาย', 38, 39, 18, '#fff4cc', 'left');
      }
    }
    legend(q) {
      const c = this.c,
        x = 720,
        y = this.H * 0.16,
        [, col, hot] = this.tone;
      c.save();
      c.globalAlpha = env(q, 0, 0.21, 0.65, 0.88);
      const g = c.createLinearGradient(372, 0, 1068, 0);
      g.addColorStop(0, '#02092200');
      g.addColorStop(0.5, '#080e22ce');
      g.addColorStop(1, '#02092200');
      c.fillStyle = g;
      c.fillRect(372, y - 31, 696, 62);
      this.type(this.b.last.title, x, y, 30, hot);
      this.star(x - 199, y, 10, col);
      this.star(x + 199, y, 10, col);
      c.restore();
    }
    numbers(h, events=this.b.events) {
      const c = this.c, offsets = {}, heights = {};
      for (const v of events)
        heights[v.idx] = (heights[v.idx] || 0) + (v.type === 'crit' ? 77 : 41);
      for (const v of events) {
        const u = this.units[v.idx],
          count = offsets[v.idx] || 0;
        offsets[v.idx] = count + (v.type === 'crit' ? 77 : 41);
        const progress = ramp(h, count / 500, 1);
        const [sx, sy] = this.project(u.x, u.mid);
        const x = max(105, min(W - 105, sx)),
          y = max((this.wide ? 105 : 139) + heights[v.idx], min(this.H - 196, sy - 44 - 53 * ease(progress))) - count;
        const big = v.type === 'crit',
          color =
            { ice: '#8ffaff', flare: '#ffb244', good: '#7affb7', blue: '#86f2ff', strong: '#ffea89', burn: '#ff914b', crit: '#ffe04c' }[
              v.type
            ] || '#fffcea';
        c.save();
        c.globalAlpha = env(progress, 0, 0.07, 0.81, 1);
        c.translate(x, y);
        const scale = 1 + 0.32 * env(progress, 0, 0.08, 0.1, 0.32);
        c.scale(scale, scale);
        if (big) this.type('คริติคอล', 0, -40, 21, '#ffde78', 'center', 700, undefined, 4);
        this.type(v.text, 0, 0, v.text.length > 6 ? 28 : big ? 54 : 42, color, 'center', 800, undefined, 5);
        c.restore();
      }
    }
    bolt(x, y, X, Y, p, width) {
      const [dark, col, hot] = this.tone,
        span = this.ult ? 0.52 : 0.34;
      const arc = min(134, abs(X - x) * 0.19);
      const point = (s, n) => [
        mix(x, X, s),
        mix(y, Y, s) - sin(s * PI) * arc + sin(PI * s) * sin(12 * s + n * 2.2) * n * 9,
      ];
      for (let k = 0; k < (this.arcane ? 3 : 1); k++) {
        for (let j = 1; j <= 16; j++) {
          let q = max(0, p - span * (1 - j / 16)),
            a = point(max(0, q - span / 16), k),
            b = point(q, k);
          let s = ((j / 16) * width) / (k + 1);
          this.line(...a, ...b, dark, s * 17, 0.68);
          this.line(...a, ...b, col, s * 9, 0.86);
          this.line(...a, ...b, hot, s * 3.3, 0.98);
          if (j % 4 === 0) this.light(...b, 32 * s, col, 0.31);
        }
      }
      const end = point(p, 0);
      this.light(...end, width * 77, col, 0.65);
      this.star(...end, width * 32, hot, 1, p * 4);
    }
    slash(x, y, t, angle) {
      if (t >= 1) return;
      const c = this.c,
        [base, col, hot] = this.tone;
      c.save();
      c.translate(x, y);
      for (let k = 0; k < (this.ult ? 3 : 1); k++) {
        c.rotate((k ? 1.45 : angle) * this.dir);
        c.save();
        c.scale(this.dir * (this.ult ? 1.63 : 1.04), 1);
        c.globalAlpha = env(t, 0, 0.12, 0.36, 1);
        const right = -172 + ease(t * 2) * 342;
        for (let [color, w, opacity] of [
          [base, 64, 0.32],
          [col, 32, 0.8],
          [hot, 14, 0.98],
        ]) {
          c.fillStyle = color;
          c.save();
          c.globalAlpha *= opacity;
          c.beginPath();
          c.moveTo(-170, 59);
          c.quadraticCurveTo(-50, -65 - w, right, -45);
          c.quadraticCurveTo(-45, -66, -170, 59);
          c.fill();
          c.restore();
        }
        c.restore();
      }
      c.restore();
    }
    explode(x, y, h, s) {
      const c = this.c,
        [base, col, hot] = this.tone;
      const st = 1 - h,
        travel = ease(h),
        r = 78 + 243 * s;
      this.light(x, y, r * 1.25, base, 0.73 * st ** 2);
      this.light(x, y, r * 0.76, hot, 0.73 * st ** 4);
      this.light(x, y, r * 1.82, col, 0.77 * st * st, 0.048);
      this.star(x, y, st ** 4 * r * 0.69, hot, 0.79, 0.25);
      for (let j = 0; j < 3; j++) {
        const rr = travel * r * (0.45 + 0.24 * j);
        this.ring(x, y, rr, col, 7 * st, 0.51 * st, 1 - j * 0.19);
        this.ring(x, y, rr, hot, 2 * st, 0.86 * st, 1 - j * 0.19);
      }
      for (let i = 0; i < 14 + round(59 * s); i++) {
        const a = noise(i) * T,
          d = r * (0.37 + 0.92 * noise(i + 79)) * travel;
        const X = x + cos(a) * d,
          Y = y + sin(a) * d * 0.83 + 160 * h * h;
        const l = (4 + 33 * noise(i - 34)) * st;
        this.line(X, Y, X - l * cos(a), Y - l * sin(a) + 4 * h, col, 0.9 + 3.6 * noise(i + 2), st);
        if (i % 3 === 0) {
          this.star(X, Y, 2 + l * 0.26, hot, st, a);
          this.light(X, Y, l, col, 0.7 * st);
        }
      }
    }
    blessing(u, q, h) {
      const c = this.c,
        [base, col, hot] = this.tone,
        p = env(q, 0.24, 0.56, 0.74, 1);
      if (!p) return;
      this.light(u.x, u.mid, 136, base, 0.39 * p, 1.36);
      for (let i = 0; i < 10; i++) {
        const z = (noise(i * 7) + q * 1.3) % 1,
          x = u.x + sin(i * 21) * 88,
          y = u.y - z * 219;
        this.star(x, y, (8 + 3 * cos(i + q)) * p, hot, 0.95 * p);
        this.line(x, y, x, y + 32, col, 1.6, 0.55 * p);
      }
      if (this.guard || this.a.id === 3 || this.a.id === 11 || this.a.id === 8) {
        c.save();
        c.globalAlpha = p;
        let g = c.createRadialGradient(u.x, u.mid, 22, u.x, u.mid, 108);
        g.addColorStop(0, '#84ffff00');
        g.addColorStop(0.91, base + '45');
        g.addColorStop(1, hot + 'af');
        c.fillStyle = g;
        c.beginPath();
        c.arc(u.x, u.mid, 108, 0, T);
        c.fill();
        this.ring(u.x, u.mid, 108, hot, 3, 0.88);
        c.restore();
      }
    }
    // Each ultimate paints a different elemental phenomenon in the scene, behind the combatants.
    signature(q, p, h) {
      const c = this.c,
        n = this.a.id < 12 ? this.a.id : [3, 4, 5, 11, 10, 2, 1, 0, 8, 3, 0, 5, 6, 3][this.a.id - 12],
        [base, col, hot] = this.tone;
      const x = this.tx,
        y = this.ty - 58,
        open = env(q, 0.03, 0.27, 0.65, 0.97);
      if (!open) return;
      c.save();
      c.globalAlpha = open;
      const r = (129 + 76 * this.big) * open;
      const beams = (count, angle = 0) => {
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        for (let j = 0; j < count; j++) {
          c.rotate(T / count);
          const k = 300 + 470 * noise(j + 18);
          c.fillStyle = j % 2 ? hot + '37' : col + '31';
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(k, -6 - 27 * noise(j));
          c.lineTo(k, 13 + 21 * noise(j * 3));
          c.closePath();
          c.fill();
        }
        c.restore();
      };
      const petal = (X, Y, angle, l, w, glow = hot) => {
        c.save();
        c.translate(X, Y);
        c.rotate(angle);
        let g = c.createLinearGradient(0, 0, l, 0);
        g.addColorStop(0, base + '22');
        g.addColorStop(0.64, col + 'ab');
        g.addColorStop(1, glow);
        c.fillStyle = g;
        c.strokeStyle = glow + 'ba';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(l * 0.54, -w, l, 0);
        c.quadraticCurveTo(l * 0.45, w, 0, 0);
        c.fill();
        c.stroke();
        c.restore();
      };
      const lightning = (X, Y) => {
        let ox = X - 100,
          oy = Y - 610;
        for (let i = 1; i <= 15; i++) {
          const t = i / 15,
            nx = X - 100 * (1 - t) + (noise(i + Math.floor(20 * q)) - 0.5) * 73 * (1 - t),
            ny = Y - (1 - t) * 610;
          this.line(ox, oy, nx, ny, base, 20, 0.42);
          this.line(ox, oy, nx, ny, col, 9, 0.82);
          this.line(ox, oy, nx, ny, hot, 4);
          ox = nx;
          oy = ny;
        }
      };
      switch (n) {
        case 0:
        case 9: {
          const solar = n === 0,
            X = solar ? x - 186 * (1 - p) : x,
            Y = y - (solar ? 156 : 90) * (1 - p),
            R = (solar ? 129 : 162) * open * (1 - 0.67 * smooth(q, 0.4, 0.58));
          this.light(X, Y, 402, base, 0.92);
          beams(32, q * 0.6);
          c.save();
          c.translate(X, Y);
          for (let j = 0; j < 23; j++) {
            c.rotate(T / 23);
            c.beginPath();
            c.moveTo(R, 0);
            c.bezierCurveTo(R * 1.45, R * 0.5, R * 1.78, -R * 0.24, R * 1.82, R * 0.72);
            c.strokeStyle = j % 3 === 0 ? hot : col;
            c.lineWidth = 1 + noise(j) * 5;
            c.globalAlpha = open * (0.23 + 0.48 * noise(j));
            c.stroke();
          }
          c.restore();
          c.beginPath();
          c.arc(X, Y, R, 0, T);
          c.fillStyle = solar ? '#ffb231' : '#100623';
          c.fill();
          this.ring(X, Y, R, col, 15, 0.56);
          this.ring(X, Y, R, hot, 4, 0.92);
          if (solar) this.light(X, Y, R * 1.5, hot, 0.98);
          for (let i = 0; i < 7; i++) {
            const a = q * 6 + i * 5.12;
            this.star(X + cos(a) * R, Y + sin(a) * R, 12 + 20 * noise(i), hot);
          }
          this.light(X, Y, 430, col, 0.68, 0.027);
          if (!solar && p > 0.8) this.slash(x, y + 45, ramp(q, 0.42, 0.73), -0.85);
          break;
        }
        case 1:
        case 7:
        case 11: {
          const wave = 1 - smooth(q, 0.5, 0.91);
          for (let j = 0; j < 7; j++) {
            const cy = y + 142 + 12 * j;
            const waveLeft = x - 820;
            c.beginPath();
            c.moveTo(waveLeft, cy + 180);
            for (let i = 0; i <= 55; i++) {
              const a = i / 55,
                xx = waveLeft + 1610 * a;
              const crest = pow(abs(sin(a * 6 - 3.1 * q + j * 0.13)), 4);
              const yy =
                cy - (67 + 165 * crest + 74 * sin(9 * a + q * 14) + 27 * cos(i * 1.7)) * wave * sin(a * PI);
              c.lineTo(xx, yy);
            }
            c.strokeStyle = j % 2 ? hot + 'dd' : col;
            c.lineWidth = 3;
            c.stroke();
            c.lineTo(x + 790, cy + 180);
            c.closePath();
            const sea = c.createLinearGradient(x, cy - 246, x, cy + 120);
            sea.addColorStop(0, hot + '88');
            sea.addColorStop(0.38, col + '47');
            sea.addColorStop(0.74, base + '34');
            sea.addColorStop(1, base + '00');
            c.fillStyle = sea;
            c.fill();
          }
          if (n === 1)
            for (let j = 0; j < 16; j++) {
              const xx = x + sin(9 * j) * 318,
                yy = y + 148 + 48 * cos(j);
              petal(xx, yy, -1.59 + 0.51 * sin(j), r * (0.68 + noise(j) * 0.99), 32 + noise(j + 83) * 31);
            }
          if (n === 7 && q > 0.29) for (const u of this.targets) lightning(u.x, u.mid);
          if (n === 11) {
            for (let i = 68; i >= 0; i--) {
              const s = p - i * 0.009;
              const X = mix(this.hero.x, x, s),
                Y = mix(this.hero.mid, y, s) - sin(s * PI) * 179 + cos(s * PI * 3) * 76;
              this.light(X, Y, 77 - i * 0.7, col, 0.33);
              this.ring(X, Y, 41 - i * 0.43, hot, 2, 0.71, 0.8);
              if (i % 3 === 0) petal(X, Y, -2.1, 86 - i, 22);
            }
            this.light(x, y, 245, hot, 0.52);
          }
          this.motes(q, 54, x, y, 670, 590);
          break;
        }
        case 2:
        case 8:
        case 10: {
          const centre = n === 2 ? y + 50 : y + 14;
          beams(n === 8 ? 48 : 21, q * 0.53);
          this.light(x, centre, 390, base, 0.69);
          if (n === 2) {
            for (let j = 0; j < 3; j++)
              for (let i = 0; i < 9; i++) {
                const a = (i * T) / 9 + j * 0.42 + q * (j % 2 ? 0.45 : -0.62);
                petal(x, centre, a, r * (1.33 - j * 0.29), 114 - 21 * j);
              }
            for (let i = 0; i < 36; i++)
              petal(
                x + cos(i * 7.4 + q) * 388,
                centre + sin(i + q * 2.4) * 260,
                i + q * 8,
                12 + noise(i) * 43,
                12,
                '#ffefb9',
              );
          } else {
            const yy = centre + sin(q * 5) * 40;
            for (const dir of [-1, 1]) {
              c.save();
              c.translate(x, yy);
              c.scale(dir, 1);
              for (let j = 0; j < 3; j++)
                for (let i = 0; i < 12; i++) {
                  const a = i / 12;
                  const len = (395 - 83 * a - j * 64) * open;
                  const angle = -0.69 + a * 0.98 + 0.24 * sin(6 * q) - j * 0.035;
                  petal(0, -21 * j, angle, len, 72 - j * 7, n === 8 ? '#ffffff' : '#ffe065');
                }
              c.restore();
            }
            this.sigil(x, yy - 66, r * 0.44, q, 0.94, 0.91, 8);
            if (n === 10)
              for (let i = 0; i < 9; i++) petal(x, yy, 1.6 + sin(i * 2.7) * 0.73, 228 + noise(i) * 137, 43);
          }
          this.light(x, centre, 134, hot, 0.55);
          this.motes(q, 75, x, centre, 880, 614);
          break;
        }
        case 3: {
          this.sigil(x, y, r * 1.47, -q * 0.81, 0.99, 1, 12);
          for (const u of this.targets) {
            if (q > 0.25) lightning(u.x, u.mid);
            this.light(u.x, u.mid, 85, col, 0.69, 4.9);
          }
          break;
        }
        case 4:
        case 5:
        case 6: {
          const vortex = n === 4;
          if (vortex) {
            c.save();
            c.translate(x, y);
            c.rotate(-q * 4);
            c.beginPath();
            c.arc(0, 0, 143, 0, T);
            c.fillStyle = '#15052a';
            c.fill();
            c.restore();
            this.sigil(x, y, r, q, 0.76, 1, 8);
          }
          for (let i = 0; i < 12; i++) {
            const z = (q * 1.2 + i / 12) % 1;
            const X = x + (n === 6 ? sin(i + q * 8) * 167 : 0),
              Y = vortex ? y : y + (z - 0.5) * 349;
            const R = (vortex ? z * 380 : n === 5 ? 285 * (1 - z) + 55 : 213) * open;
            c.save();
            c.translate(X, Y);
            c.rotate(vortex ? 0.41 : n === 6 ? i * 0.89 : 0.19);
            c.scale(1, vortex ? 0.9 : 0.27);
            c.rotate(q * 11 + i * 3);
            for (let k = 0; k < 3; k++) {
              c.beginPath();
              c.arc(0, 0, R + 0.1, 0, PI * 1.61);
              c.lineWidth = [29, 12, 3][k];
              c.strokeStyle = [base + '78', col + 'b0', hot][k];
              c.stroke();
            }
            this.star(R, 0, 36, hot);
            c.restore();
          }
          this.motes(q * 2, 49, x, y, 756, 530);
          break;
        }
      }
      c.restore();
    }
  }
  return Painter;
})();
