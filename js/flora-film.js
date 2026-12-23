// Fia. All motion follows the battle clock, including the branching tree and wing beats.
const floraFilm = (() => {
  const { sin, cos, PI, min, max, abs, pow } = Math;
  const tau = 2 * PI, gold = '#ffda68', mint = '#60ffba', cream = '#fffbd2';
  const frac = v => v - Math.floor(v);
  const rand = i => frac(3742.52 * sin(i * 17.317 + 37));
  const part = (t, a = 0, b = 1) => max(0, min(1, (t - a) / (b - a)));
  function ease(t, a = 0, b = 1) {
    const v = part(t, a, b);
    return v * v * (3 - 2 * v);
  }
  function score(p, t, tree) {
    const a = p.snd;
    if (!a.mix) return;
    const cue = (at, f) => a.at('garden' + at, t >= at, f);
    function bells(notes, gap) {
      notes.forEach((n, i) => {
        a.glide(n * 1.002, n, gap * i, 1.48, .091);
        a.glide(n * 2.01, n * 2, gap * i, .64, .028);
      });
    }
    cue(0, () => { a.wind(.88); bells(tree ? [330, 494, 740] : [523, 659, 784, 1046], .145); });
    if (tree) {
      cue(.158, () => { a.wind(1.25, true); a.glide(1175, 147, 0, 1.53, .082); });
      cue(.307, () => { a.glide(98, 31, 0, 1.6, .36); a.wind(.9, true); a.chord(82.4); });
      cue(.376, () => {
        a.wind(2.3);
        [1, 1.5, 2, 3].forEach((n, i) => a.glide(55*n, 110*n, .1*i, 2.1, .115, 'triangle'));
        bells([247,330,370,494,659,740,988,1318], .17);
      });
      cue(.593, () => { a.chord(164.8); a.chord(246.94); a.wind(1.45); bells([659,988,1318,1976],.16); });
    } else {
      cue(.215, () => { a.chord(261.63); a.wind(1.1); });
      cue(.415, () => { bells([1046,880,784,659,523,659,880,1046,1318],.126); a.wind(1.6); });
    }
    cue(tree ? .799 : .71, () => {
      a.chord(tree ? 196 : 174.61);
      bells([392,494,587,784,1175],.09);
      a.wind(.9);
    });
  }

  function artShot(p, id, zoom, ax = .5, ay = .5) {
    const im = texture(id);
    if (!im.naturalWidth) return;
    const k = max(1440 / im.naturalWidth, p.H / im.naturalHeight) * (p.cfg.camera ? zoom : 1);
    const w = im.naturalWidth * k, h = im.naturalHeight * k;
    p.c.drawImage(im, (1440-w)*ax, (p.H-h)*ay, w, h);
  }
  function title(p, x, y, v) {
    const c = p.c;
    c.save();
    c.globalAlpha = ease(v,0,.18) * (1-ease(v,.86,1));
    const shade = c.createLinearGradient(x-380,0,x+380,0);
    shade.addColorStop(0,'#06192700');
    shade.addColorStop(.32,'#061927ef');
    shade.addColorStop(.68,'#061927ef');
    shade.addColorStop(1,'#06192700');
    c.fillStyle = shade;
    c.fillRect(x-380,y-79,760,151);
    for (const side of [-1,1]) {
      p.line(x+side*18,y+57,x+side*272,y+57,gold,1.6);
      p.star(x+side*270,y+57,6,gold);
    }
    p.star(x,y+57,14,cream,1,v);
    p.type('ฟีอา   ✦   เทพีแห่งพฤกษานิรันดร์',x,y-39,24,gold);
    p.type(p.b.last.title,x,y+12,53,cream,'center',800,undefined,3);
    c.restore();
  }

  // A two-lobed wing pivots around its root. Large wings also carry veins and ocelli.
  function butterfly(p,x,y,size,angle,beat,alpha,large=false) {
    if (alpha < .01 || size < 1) return;
    const c = p.c;
    p.light(x,y,1.65*size,gold,alpha*.46);
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.globalAlpha *= alpha;
    c.scale(size,size);
    const spread = large ? beat : .16 + .84*abs(cos(beat));
    for (const side of [-1,1]) {
      c.save();
      c.scale(side*spread,1);
      c.beginPath();
      c.moveTo(0,.15);
      c.bezierCurveTo(.06,-.42,.74,-.97,1,-.84);
      c.bezierCurveTo(.94,-.47,.86,-.08,.47,0);
      c.bezierCurveTo(.84,.02,.63,.55,.4,.67);
      c.quadraticCurveTo(.12,.63,0,.15);
      const g = large ? c.createLinearGradient(0,-.8,.36,.6) : null;
      if (large) {
        g.addColorStop(0,'#fff9a8');
        g.addColorStop(.32,'#62ffa6');
        g.addColorStop(.57,'#0ba890');
        g.addColorStop(1,'#eaff96');
      }
      c.fillStyle = g || (side===1 ? gold : cream);
      c.fill();
      c.strokeStyle = cream;
      c.lineWidth = large ? .009 : .045;
      c.stroke();
      if (large) {
        c.clip();
        for (let i=0;i<=13;i++) {
          c.beginPath();
          c.moveTo(0,.1);
          c.quadraticCurveTo(.28,.06-.04*i,1.07,.96-i*.154);
          c.strokeStyle = '#ffffb5b0';
          c.lineWidth = .005;
          c.stroke();
        }
        for (let i=0;i<10;i++) {
          c.beginPath();
          c.ellipse(.41+i*.05,-.44-i*.036,.018,.043,.57,0,tau);
          c.fillStyle = cream;
          c.fill();
        }
      }
      c.restore();
    }
    c.restore();
  }
  function swarm(p,t,v,home) {
    const n = p.cfg.full ? 152 : 42;
    for (let i=0;i<n;i++) {
      const a = i*2.4 + t*(4+rand(i)*5);
      const radius = 50+rand(13+i)*710;
      const z = 1.3+.55*cos(a);
      const u = home[i%home.length];
      const arrive = ease(v, .12+rand(i+20)*.27,.9);
      const x = 720 + radius*cos(a)*z;
      const y = p.H*(.2+.61*rand(i+72)) + 120*sin(a*1.3);
      butterfly(p, x+(u.x+sin(a)*74-x)*arrive, y+(u.mid+cos(a)*90-y)*arrive,
        (4+rand(i+9)**4*23)*z, .58*sin(a), t*91+i, (1-ease(v,.72,1))*.92);
    }
  }
  function ascent(p,v) {
    const {c,H,hero} = p;
    const q = ease(v), y = H*(.78-.28*q);
    const night = c.createLinearGradient(0,0,0,H);
    night.addColorStop(0,'#070e31');
    night.addColorStop(.6,'#103c54');
    night.addColorStop(1,'#1c8067');
    p.ink(night);
    p.motes(v,114);
    p.sigil(720,H*.78,410*q,v*.52,.9,.24,9);
    p.light(720,y,510,mint,.7);
    butterfly(p,720,y, min(401,H*.44)*ease(v,0,.58),0,.1+.9*ease(v,.08,.85),1,true);
    const h = min(300,H*.36);
    p.sprite({...hero,h,w:h},720,y+h*.5,0,1,.2,false);
    p.light(720,y,480,gold,ease(v,.77,1),.13);
    for(let i=0;i<28;i++) {
      const a=i*2.4+v*3;
      butterfly(p,720+cos(a)*(125+v*440),H*(1-frac(rand(i)+.72*v)),6+13*rand(i),sin(a),i+v*21,q);
    }
  }
  function seed(p,x,y,v) {
    const c = p.c;
    p.light(x,y,162,gold,.83);
    p.light(x,y,81,mint,.9);
    c.save();
    c.translate(x,y);
    c.rotate(.31+sin(v*5)*.35);
    c.beginPath();
    c.moveTo(0,-31);
    c.bezierCurveTo(-32,5,-14,22,0,22);
    c.bezierCurveTo(19,22,28,6,0,-31);
    const gem = c.createLinearGradient(-15,0,15,0);
    gem.addColorStop(0,'#15746b');gem.addColorStop(.54,'#adff73');gem.addColorStop(1,'#168344');
    c.fillStyle=gem;c.fill();c.lineWidth=3;c.strokeStyle=cream;c.stroke();
    p.line(0,-16,0,17,gold,2);
    c.restore();
    p.star(x-11,y-6,18,cream,1,v*5);
  }
  // Tapered branching paths advance in parent-before-child order. Camera recedes as the crown grows.
  function growth(p,v) {
    const {c,H} = p;
    const scale=H/810 * (p.cfg.camera ? 1.07-.21*ease(v,0,1.4) : .9);
    c.save();
    c.translate(720,H*.745);
    c.scale(scale,scale);
    const rotate = p.cfg.camera ? .19*(1-v) : 0;
    function branch(x,y,len,angle,depth,index,start) {
      const q = ease(v,start,start+.29);
      if(q<=0) return;
      const bend = (rand(index)-.5)*.85;
      const dx = sin(angle+bend)*len, dy = -cos(angle+bend)*len;
      const X=x+q*dx+sin(PI*q)*len*bend, Y=y+q*dy;
      const w = len*.16, tip=w*(depth ? .7 : .15)*q;
      const curl = (index%2 ? 1 : -1)*len*.26*q;
      const cx = x+q*dx*.25+curl, cy = y+q*dy*.48;
      c.beginPath();c.moveTo(x-w,y);
      c.bezierCurveTo(cx-w*.75,cy,X-curl*.44-w*.78,Y-q*dy*.22,X-tip,Y);
      c.quadraticCurveTo(X,Y-tip,X+tip,Y);
      c.bezierCurveTo(X-curl*.44+w*.78,Y-q*dy*.22,cx+w*.75,cy,x+w,y);
      c.quadraticCurveTo(x,y+w*.7,x-w,y);
      const bark=c.createLinearGradient(x-w,y,x+w,y);
      bark.addColorStop(0,'#996838');bark.addColorStop(.38,'#ffeaa0');bark.addColorStop(.64,'#c87b28');bark.addColorStop(1,'#fff4ba');
      c.fillStyle=bark;c.fill();
      c.strokeStyle=gold;c.lineWidth=1.6;c.stroke();
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(cx,cy,X-curl*.44,Y-q*dy*.22,X,Y);
      c.strokeStyle=cream;c.lineWidth=w*.16;c.stroke();
      if (depth<5 && q>.12) {
        for (let j=0;j<6;j++) {
          const a=angle+j*2.4, r=(12+rand(index+j)*28)*q;
          c.save(); c.translate(X,Y);c.rotate(a);
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.67,-r*.46,r,0);
          c.quadraticCurveTo(r*.44,r*.55,0,0);
          c.fillStyle=j%2?'#4ed886':'#c8ff6d';c.fill();
          p.line(0,0,r*.81,0,cream,1,.7);c.restore();
        }
      }
      if(depth>0 && q>.96) {
        const tilt=.39+.39*rand(index+38);
        for(const side of [-1,1])
          branch(x+dx,y+dy,len*(.68+.16*rand(index+side)),angle+side*tilt,depth-1,index*2+(side>0),start+.26);
      } else {
        p.light(X,Y,34+len*.36,gold,.76);
        p.star(X,Y,8+len*.054,cream,.92,index+v);
        if(!depth) {
          c.beginPath();
          c.ellipse(X,Y,35*q,13*q,angle+.25,0,tau);
          c.fillStyle=index%2?'#c8ff8b':'#48dc8f';c.fill();
        }
      }
    }
    c.lineCap='round';
    for(let i=0;i<18;i++){
      const side=i%2?1:-1, x=side*(160+rand(i)*760)*ease(v,0,.79);
      c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(x*.28,-58,x*.4,35,x,(rand(i+4)-.26)*187);
      c.lineWidth=1+rand(i+12)*6;c.strokeStyle=i%3?gold:mint;c.stroke();
    }
    for(let i=-1;i<=1;i++) branch(0,0,182+i*12,i*.19+rotate,5,12+i,abs(i)*.07);
    c.restore();
  }
  function valley(p,v) {
    const {c,H}=p;
    const drop = part(v,0,.28), y=H*(.09+.65*drop*drop);
    const z=1+.33*(1-ease(v,.25,.79));
    artShot(p,'floraDusk',z,.5,.74);
    p.veil(.57);
    if (v < .28) {
      for(let i=1;i<26;i++) {
        const k=max(0,drop-i*.011);
        p.light(720+sin(k*6)*50,H*(.09+.65*k*k),24-i*.83,gold,1-i/26);
      }
      seed(p,720+50*sin(drop*tau),y,v);
    } else {
      const u = part(v,.28,.61);
      p.ring(720,H*.745,1210*ease(u,0,.72),mint,9,1-u,.22);
      p.light(720,H*.745,350,gold,1-u,.31);
      if(v<.63) growth(p,u*1.83);
      const reveal = ease(v,.49,.63);
      if (reveal) {
        c.save();c.globalAlpha=reveal;
        artShot(p,'floraDawn',1+.38*(1-ease(v,.55,.78)),.5,.69);
        c.restore();
        p.light(720,H*.48,1020,cream,sin(reveal*PI));
        p.light(720,H*.46,960,gold,.75*sin(reveal*PI),.13);
      }
      if(v>.685) {
        const lift=ease(v,.685,.763);
        c.save();c.globalAlpha=lift;
        artShot(p,'skyTree',1+.48*(1-ease(v,.686,.97)),.5,.48);
        c.restore();
        p.ink(cream,.82*sin(PI*lift));
        p.light(720,H*.13,560,gold,.39*lift,.38);
        for(let i=0;i<26;i++) {
          const q=frac(rand(i)+v*2.7);
          const x=720+(rand(i+13)-.5)*720;
          p.line(x,H*(.7+.27*q),x,H*(.702+.27*q+rand(i)*.049),'#efffff',1.7,.65*lift*sin(PI*q));
        }
        p.veil(.26*lift);
      }
      if(v>.56) {
        for(let i=0;i<(p.cfg.full?125:40);i++) {
          const k=frac(rand(i)+(v-.7)*1.7),x=1440*rand(i+49)+sin(i+k*4)*83;
          c.save();c.translate(x,H*(1-k));c.rotate(k*8+i);
          c.fillStyle=i%3===0?'#ffb8dc':cream;
          c.globalAlpha=sin(PI*k)*reveal;
          c.beginPath();c.ellipse(0,0,4+10*rand(i+5),3,i,0,tau);c.fill();c.restore();
        }
        title(p,720,H*.757,part(v,.73,1));
      }
    }
    p.motes(v,64);
  }

  function homecoming(p,v,tree,team) {
    const {c,H}=p;
    const power=sin(PI*v);
    c.save();
    p.lens(720,H*.5,1+.12*(1-v),0);
    const m=c.getTransform();
    p.project=(x,y)=>[(m.a*x+m.c*y+m.e)*1440/p.canvas.width,(m.b*x+m.d*y+m.f)*H/p.canvas.height];
    p.ink('#031d29',.68*(1-v));
    for(const u of p.order) {
      const returned=!u.hp && p.b.units[u.idx].hp>0;
      if(!u.hp && !returned)continue;
      if(!u.foe) {
        const life=returned?gold:mint;
        p.sigil(u.x,u.y,118+24*power,v*1.6,power,.29,6);
        p.light(u.x,u.mid,81,life,.88*power,4.8);
        p.ring(u.x,u.y-174*v,85,cream,3,power,.29);
        for(let j=0;j<11;j++) {
          const a=j*tau/11+v;
          p.star(u.x+cos(a)*98,u.y+sin(a)*30-135*v,11,life,power,v);
        }
      }
      p.sprite(u,u.x,u.y,returned?40*(1-v):0,returned?ease(v,.11,.55):1,u.foe?0:.55*power);
      if(tree && !u.foe && p.b.units[u.idx].lifeSeed && v<.82) {
        c.save();c.globalAlpha=power;seed(p,u.x,u.y-u.h-42+v*80,v);c.restore();
      }
    }
    if(!tree) swarm(p,p.now,v,team);
    c.restore();
    p.numbers(part(v,.23,1));
  }
  return (p,t)=>{
    p.now=t;
    const tree=p.b.last.k===4;
    const team=p.units.filter(u=>!u.foe && p.b.units[u.idx].hp>0);
    score(p,t,tree);
    if(tree) {
      if(t<.155){
        const q=t/.155;
        artShot(p,'floraFace',1.23-.23*ease(q),.54,.21);
        p.veil(.65);
        seed(p,318+q*365,p.H*(.64-.23*ease(q)),q);
        p.motes(q,71);
      } else if(t<.795) valley(p,part(t,.155,.795));
      else homecoming(p,part(t,.795,1),true,team);
    } else if(t<.238) ascent(p,t/.238);
    else if(t<.637) {
      const v=part(t,.238,.637);
      artShot(p,'floraCut',1.16-.16*ease(v),.28,.31);
      p.veil(.42);
      p.motes(v,104);
      swarm(p,t,0,team);
      title(p,1006,p.H*.74,v);
    } else homecoming(p,part(t,.637,1),false,team);
    for (const cut of tree?[.155,.335,.795]:[.238,.637])
      p.ink(cream,(p.cfg.full?.86:.31)*ease(1-abs(t-cut)/.024));
    p.bars(ease(t,0,.04)*(1-ease(t,.916,1)));
  };
})();
