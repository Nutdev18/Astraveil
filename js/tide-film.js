// Selene's score and effects share the existing skippable, normalized battle clock.
const tideFilm = (() => {
  const { sin, cos, PI, abs, max, min } = Math;
  const cyan = '#64faff', gold = '#ffe7a1', sea = '#157aff';
  const ramp = (t,a=0,b=1) => min(1,max(0,(t-a)/(b-a)));
  const smooth = (t,a,b) => { const v=ramp(t,a,b); return v*v*(3-2*v); };
  const frac = x => x-Math.floor(x);
  const rand = i => frac(7137*sin(i*91.7+13));
  function score(p,t,deep,hit) {
    const a=p.snd;
    if (!a.mix) return;
    const cue=(at,fn)=>a.at('tide'+at,t>=at,fn);
    cue(0,()=>{a.wind(.84);a.glide(98,196,0,1.1,.19);});
    cue(.12,()=>{
      const notes=deep?[294,440,587,659,880,1175,1318]:[659,988,1318,988,784,659];
      notes.forEach((n,i)=>{
        a.glide(n*1.006,n,i*.108,1.35,.105);
        a.glide(n*2,n*2,i*.108,.41,.028,'triangle');
      });
    });
    if(deep) {
      cue(.32,()=>{a.wind(1.42,true);a.glide(180,39,0,1.3,.22);});
      cue(.49,()=>{
        a.chord(146.83);
        [1,2,3].forEach(k=>{
          a.glide(92*k,211*k,0,.94,.15/k);
          a.glide(211*k,118*k,.88,1.64,.18/k);
        });
      });
    } else cue(.47,()=>{a.chord(329.6);a.wind(1.1);});
    cue(hit-.07,()=>a.wind(.85));
    cue(hit,()=>{
      a.wind(1,true);a.glide(155,30,0,.93,.36);
      a.chord(deep?196:246.94);
      for(let i=0;i<8;i++) a.glide(1570+i*183,870+i*114,i*.035,.55,.03);
    });
  }
  function bubbles(p,t) {
    const {c,H}=p;
    for(let i=0;i<(p.cfg.full?97:28);i++){
      const v=frac(rand(i)+t*(1+rand(i+5)*3)), r=2+13*rand(i+17)**4;
      const x=rand(i+37)*1500-30+sin(9*v+i)*27,y=H*(1-v);
      const alpha=sin(PI*v)*.74;
      if(r<4) p.star(x,y,r*2,cyan,alpha,t*6);
      else {
        p.ring(x,y,r,cyan,1.4,alpha);
        p.light(x-r*.45,y-r*.59,r*.67,'#ffffff',alpha);
        p.line(x-r*.53,y+r*.65,x+r*.19,y+r*.79,cyan,1,alpha);
      }
    }
  }
  // A helix projected down the camera axis. The nearer arcs accelerate past the lens.
  function dive(p,v) {
    const {c,H}=p;
    p.ink('#021134');
    c.save();
    c.translate(720,H*.48);
    if(p.cfg.camera)c.rotate(-v*1.9);
    c.globalCompositeOperation='lighter';
    for(let i=0;i<(p.cfg.full?245:85);i++){
      const z=frac(rand(i)+v*1.4);
      const d=54/(1.04-z), a=i*2.4+z*4, w=d*(.64+rand(i+1)*.57);
      c.beginPath();
      c.ellipse(0,0,w,w*.91,a,0,.12+rand(i+3)*.93);
      c.lineWidth=1+w*.024*rand(i+7);
      c.strokeStyle=i%9?cyan:gold;
      c.globalAlpha=(.14+rand(i+9)*.61)*sin(z*PI);
      c.stroke();
      p.star(w*cos(a),w*sin(a),d*.048,'#ffffff');
    }
    c.restore();
    p.light(720,H*.48,440,sea,.88);
    p.light(720,H*.48,116+1040*v**6,cyan);
    p.light(720,H*.48,1200*v**9,'#ffffff');
  }
  function tableau(p,v,whale) {
    const {c,H}=p, im=texture(whale?'tideWhale':'tideHarp');
    const motion=p.cfg.camera?smooth(v,0,1):.5;
    if(im.naturalWidth){
      const scale=max(1440/im.naturalWidth,H/im.naturalHeight)*(whale?1.12-.12*motion:1+.12*motion);
      const w=im.naturalWidth*scale,h=im.naturalHeight*scale;
      c.drawImage(im,(1440-w)*(whale ? .64+.28*motion : .31),(H-h)*(whale ? .03 : .19),w,h);
    }
    p.veil(.54);
    if(whale){
      for(let i=0;i<11;i++){
        const x=200+i*117+55*sin(i+v*4);
        p.light(x,H*.23,34+rand(i)*34,cyan,.16,14);
      }
      for(let i=0;i<4;i++){
        const q=frac(v*1.4+i*.25);
        p.ring(905,H*.37,800*q,cyan,3, .55*sin(q*PI),.68);
      }
    } else {
      for(let j=0;j<7;j++){
        const q=ramp(v,j*.077,j*.077+.41), x=750+j*39;
        p.light(x,H*.47,24,gold,sin(q*PI)*.56,13);
        p.star(x,H*(.7-q*.51),54*sin(q*PI),gold,.98,q);
      }
      const y=H*.735, x=1020;
      p.light(x,y,542,'#112b58',.5,.23);
      c.save();
      c.globalAlpha=smooth(v,0,.23);
      const fade=c.createLinearGradient(615,0,1410,0);
      fade.addColorStop(0,'#02133100');fade.addColorStop(.4,'#021331ec');fade.addColorStop(.8,'#021331e0');fade.addColorStop(1,'#02133100');
      c.fillStyle=fade;c.fillRect(615,y-74,795,144);
      p.line(720,y+62,1320,y+62,gold,1.5);
      p.star(1020,y+62,14,gold);
      p.type('เซลีน   ✦   ราชินีแห่งนครบาดาล',x,y-37,24,gold);
      p.type(p.b.last.title,x,y+15,53,'#efffff');
      c.restore();
    }
  }
  function ice(p,x,y,size,angle,alpha){
    const c=p.c;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);c.globalAlpha*=alpha;
    const facet=(color,...points)=>{
      c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();c.fillStyle=color;c.fill();
    };
    facet('#1658ac',0,0,-.16,-.7,0,-1,.16,-.7);
    facet('#8bfaff',0,-1,.16,-.7,.04,-.56);
    facet('#eefaff',0,-1,.04,-.56,-.16,-.7);
    facet('#45c7ff',0,0,.04,-.56,.16,-.7);
    facet('#a4f9ff',0,0,-.16,-.7,-.085,-.64);
    c.restore();
  }
  function field(p,t,deep,hit) {
    const {c,H,hero}=p, intro=t<.12;
    const q=ramp(t,hit,1), charge=smooth(t,deep?.72:.45,hit);
    const fade=1-smooth(q,.1,1), recoil=sin(PI*Math.sqrt(q));
    c.save();
    p.lens(intro?hero.x:p.tx,intro?hero.mid:p.ty,intro?1+smooth(t,0,.12)*1.34:1+(deep?.09:.36)*fade,12*recoil*fade, intro?-.043*t/.12:0);
    const m=c.getTransform();
    p.project=(x,y)=>[(m.a*x+m.c*y+m.e)*1440/p.canvas.width,(m.b*x+m.d*y+m.f)*H/p.canvas.height];
    p.ink('#03153e',.69*fade);
    for (const u of p.order){
      if(!u.hp)continue;
      const victim=p.b.last.targets.includes(u.idx);
      if(intro){
        if(u===hero){
          p.sigil(u.x,u.y,165,t*7,.98,.32,8);
          p.light(u.x,u.mid,145,cyan,.73,1.4);
        }
        p.sprite(u,u.x,u.y,u===hero?26*t/.12:0);
        continue;
      }
      if(victim || deep) p.sigil(u.x,u.y,92+charge*53,t*5,fade,.26,8);
      p.sprite(u,u.x+(victim?recoil*32:0),u.y,victim?recoil*46:0,1,recoil);
      if(!victim){
        if(deep && q>0){
          p.light(u.x,u.mid,86,'#3fffc5',recoil,2.2);
          p.ring(u.x,u.y-176*q,72,'#afffe6',3,recoil,.28);
        }
        continue;
      }
      if(deep){
        const d=H*(1-charge);
        p.light(u.x,u.y-d-170,93,cyan,fade,4.8);
        p.light(u.x,u.y-d-170,28,'#ffffff',fade,8);
        p.ring(u.x,u.y-d,103,cyan,6,fade,.32);
      }else{
        p.light(u.x,u.mid,94,cyan,.38*charge*fade,1.85);
        for(let i=-2;i<=2;i++){
          const v=smooth(charge,abs(i)*.13,1);
          ice(p,u.x+i*19,u.y+13,(235-abs(i)*32)*v,i*.22,(i===0?.38:.67)*(1-smooth(q,0,.14)));
        }
        p.star(u.x,u.y-235*charge,48*charge,cyan,fade,t*4);
      }
      if(q>0){
        p.explode(u.x,u.mid,q,.75);
        for(let i=0;i<(p.cfg.full?19:6);i++){
          const vx=(rand(i)-.5)*470,vy=210+rand(i+11)*550;
          const x=u.x+vx*q, y=u.mid-vy*q+610*q*q;
          if(deep){
            p.ring(x,y,3+rand(i)*9,cyan,2,fade);
            p.star(x,y,12,gold,fade);
          } else ice(p,x,y,18+rand(i+23)*60,i+q*9,fade);
        }
      }
    }
    c.restore();
    if(!intro && deep){
      const front=H*(charge*1.6-.56);
      for(let j=0;j<5;j++){
        c.beginPath();
        for(let x=0;x<=1450;x+=8)c.lineTo(x,front+sin(x*.012+t*32+j*.48)*39+sin(x*.031-t*50)*13+j*13);
        c.strokeStyle=j%2?'#c6ffff':'#46dfff';c.lineWidth=2+j;c.stroke();
      }
    }
    if(q>0)p.numbers(q);
  }
  return (p,t)=>{
    p.now=t;
    const deep=p.b.last.k===4, hit=deep?.818:.716;
    score(p,t,deep,hit);
    if(t<.12) field(p,t,deep,hit);
    else if(t<(deep?.32:.45))tableau(p,ramp(t,.12,deep?.32:.45),false);
    else if(deep && t<.49)dive(p,ramp(t,.32,.49));
    else if(deep && t<.72)tableau(p,ramp(t,.49,.72),true);
    else field(p,t,deep,hit);
    if(t<hit)bubbles(p,t);
    for(const cut of deep?[.12,.32,.49,.72,hit]:[.12,.45,hit]){
      p.ink('#ceffff',(p.cfg.full?.8:.26)*smooth(1-abs(t-cut)/.025,0,1));
    }
    p.bars(smooth(t,0,.06)*(1-smooth(t,.9,1)));
  };
})();
