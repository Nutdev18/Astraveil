// Leon · shield wall and royal gate. Sample every transform from the movie clock.
const lionFilm = (() => {
  const {sin,cos,PI,abs,min,max,floor}=Math, T=PI*2;
  const gold='#ffce55', pearl='#fff7cf', cyan='#72dcff', navy='#091b45';
  const frac=x=>x-floor(x), noise=i=>frac(sin(i*38.27+1.34)*7261.13);
  const part=(t,a=0,b=1)=>min(1,max(0,(t-a)/(b-a)));
  function ease(t,a=0,b=1){const q=part(t,a,b);return q*q*(3-2*q)}
  function sound(p,t,gate){
    const s=p.snd;
    if(!s.mix)return;
    const at=(u,fn)=>s.at('leon'+u,t>=u,fn);
    const impact=(d=0)=>{
      s.glide(170,32,d,.78,.44);
      s.glide(920,102,d,.22,.085,'triangle');
      [587,901,1382,2475].forEach((f,i)=>s.glide(f,f*.98,d,.93-i*.14,.043));
    };
    const horns=(f,l)=>{
      for(let i=1;i<6;i++)s.glide(f*i*.96,f*i,0,l,.14/i,'triangle');
      s.glide(f*.49,f*.5,0,l,.22);
    };
    at(0,()=>{s.wind(1.75,true);horns(110,1.9);impact()});
    if(gate){
      at(.113,()=>{impact();s.chord(110);s.wind(1.3)});
      at(.203,()=>{for(let i=0;i<11;i++)impact(i*.093);s.wind(1.4,true)});
      at(.31,()=>{s.glide(49,285,0,1.4,.25,'triangle');s.wind(1.5)});
      at(.435,()=>{horns(146.83,2);s.wind(1.65,true);impact()});
      at(.558,()=>{
        for(let i=0;i<9;i++)s.glide(106+i*4,34+i,i*.032,1.98,.052,'sawtooth');
        s.wind(1.88,true);impact();s.chord(73.4);
      });
      at(.698,()=>{horns(220,1.7);s.chord(146.83);s.wind(1.2)});
    }else{
      at(.104,()=>{s.wind(1.02);impact();impact(.2);impact(.39)});
      at(.266,()=>{horns(164.81,1.8);impact();s.wind(1.27,true)});
      at(.49,()=>{for(let j=0;j<5;j++)impact(.091*j);s.wind(.94)});
    }
    at(gate?.786:.65,()=>{s.chord(146.83);s.wind(.81);horns(293.66,1.55)});
    at(gate?.858:.774,()=>{impact();s.wind(.63,true);s.chord(220)});
  }
  function shot(p,id,z=1,x=.5,y=.5){
    const i=texture(id);
    if(!i.naturalWidth)return;
    const k=max(1440/i.naturalWidth,p.H/i.naturalHeight)*(p.cfg.camera?z:1);
    const w=i.naturalWidth*k,h=i.naturalHeight*k;
    p.c.drawImage(i,(1440-w)*x,(p.H-h)*y,w,h);
  }
  function title(p,v,x,y){
    const c=p.c;
    c.save();
    c.globalAlpha=ease(v,0,.16)*(1-ease(v,.89,1));
    c.translate(x,y+29*(1-ease(v,0,.24)));
    const g=c.createLinearGradient(-348,0,348,0);
    ['#020d2500','#031636ed','#020d25f9','#031636ed','#020d2500'].forEach((s,i)=>g.addColorStop(i/4,s));
    c.fillStyle=g;c.fillRect(-348,-77,696,150);
    for(const side of [-1,1]){
      p.line(side*16,53,side*252*ease(v,0,.3),53,gold,2);
      p.star(side*220,-39,8,gold);
    }
    p.star(0,53,15,pearl,1,PI*.25);
    p.type('เลออน  ·  ราชสีห์พิทักษ์นคร',0,-39,24,gold);
    p.type(p.b.last.title,0,9,57,pearl,'center',800,undefined,2);
    c.restore();
  }
  function crest(p,x,y,r,angle,opacity){
    if(r<1||opacity<=0)return;
    const c=p.c;
    c.save();c.globalAlpha*=opacity;
    c.translate(x,y);c.scale(r,r);
    // Gilt rim, folded facets, sapphire and the central star.
    const gradient=c.createLinearGradient(-.68,0,.68,0);
    ['#a56a18',pearl,gold,'#a76617',pearl].forEach((v,i)=>gradient.addColorStop(i/4,v));
    const poly=(points,col)=>{
      c.beginPath();
      for(const [u,v] of points){
        const z=1+u*sin(angle)*.28;
        c.lineTo((u*cos(angle)+.12*abs(u)*sin(angle))/z,v/z);
      }
      c.closePath();c.fillStyle=col;c.fill();
    };
    const outline=[[0,-1],[.73,-.66],[.64,.27],[.45,.61],[0,1],[-.45,.61],[-.64,.27],[-.73,-.66]];
    for(const [k,col] of [[1,gradient],[.93,navy],[.88,gradient],[.85,'#125599']])
      poly(outline.map(([a,b])=>[a*k,b*k]),col);
    for(const d of [-1,1]){
      poly([[0,-.84],[d*.61,-.56],[0,.84]],d>0?'#11295b':'#2586c2');
      poly([[0,.43],[d*.55,-.4],[d*.35,-.36],[0,-.12]],gradient);
      poly([[0,.52],[d*.49,-.1],[d*.37,-.07],[0,.24]],gold);
    }
    poly([[0,-.76],[.19,-.16],[0,.76],[-.19,-.16]],gradient);
    poly([[0,-.4],[.12,-.16],[0,.12],[-.12,-.16]],'#0050c1');
    c.restore();p.light(x,y-.15*r,r*.53,cyan,.43*opacity);
    p.star(x,y-.15*r,r*.19,pearl,opacity);
  }
  function sparks(p,x,y,v,n,spread){
    if(v<=0||v>=1)return;
    for(let i=0;i<(p.cfg.full?n:n*.33);i++){
      const a=noise(i)*T,s=spread*(.15+.95*noise(i+201));
      const X=x+s*v*cos(a), Y=y+s*v*sin(a)+spread*.37*v*v;
      p.line(X,Y,X-s*cos(a)*.065,Y-s*sin(a)*.065, i%4?gold:cyan,1+noise(i+67)*5,1-v);
      if(i%8===0)p.star(X,Y,12*(1-v),pearl,1-v,a+v);
    }
  }
  function volley(p,v,x){
    const {c,H}=p;
    for(let i=0;i<(p.cfg.full?40:14);i++){
      const a=noise(i+67)*.58+.01;
      const time=.28+.65*noise(i);
      const q=(v-time)/.36, y=H*(.24+.53*noise(i+13)), end=x+noise(i+42)*125;
      if(q>0){if(q<.55)sparks(p,end,y,q/.55,8,136);continue}
      const X=end-q*840, Y=y+q*a*840;
      if(X>1560)continue;
      c.save();c.translate(X,Y);c.rotate(-Math.atan(a));
      p.line(0,0,395,0,'#ffa757',2,.75);
      p.line(0,0,150,0,'#141126',7);
      p.line(0,-3,151,-3,'#c1b8ed',1.4);
      c.fillStyle='#17182b';c.strokeStyle=pearl;c.lineWidth=1;
      c.beginPath();c.moveTo(0,0);c.lineTo(38,-10);c.lineTo(31,0);c.lineTo(38,10);c.closePath();c.fill();c.stroke();
      c.restore();
    }
  }
  function muster(p,v){
    const {c,H}=p;
    c.save();
    p.lens(641,H*.49,1.16+.19*ease(v),p.cfg.shake?3*sin(v*PI):0);
    p.ink(navy,.72);
    const y=H*.727;
    p.sigil(517,y,244,v,.74,.24,8);
    p.sprite({...p.hero,w:345,h:H*.486},517,y,30*sin(PI*part(v,0,.31)));
    for(const j of [-2,2,-1,1,0]){
      const q=ease(v,.12+.072*abs(j),.43+.073*abs(j));
      crest(p,731+56*abs(j),H*(.49+.091*j)+100*(1-q),H*(.139-.016*abs(j))*q,1.52-q*.87,q*.95);
    }
    p.light(770,H*.5,78,gold,sin(PI*v),4);
    volley(p,v,712);
    c.restore();
  }
  function gateScene(p,v){
    const {c,H}=p;
    const open=ease(v,.62,.99),release=ease(v,.28,.65),y=H*.51;
    p.ink(pearl);
    for(const sign of [-1,1]){
      c.save();
      c.translate(sign*open*755,0);
      c.beginPath();c.rect(sign<0?0:720,0,720,H);c.clip();
      shot(p,'lionGate',1+.23*ease(v));
      c.restore();
    }
    p.ink(navy,.22*(1-open));
    for(let i=0;i<(p.cfg.full?180:65);i++){
      const Y=H*frac(noise(i)+v*(2.8+noise(i+21)));
      const X=noise(i+129)*1580-Y*.21;
      p.line(X,Y,X-6,Y+28,cyan,1+noise(i),.3*(1-open));
    }
    // Interlocked chains unspool in opposite directions as the gatekeeper turns the key.
    for(const side of [-1,1])for(const dir of [-1,1]){
      c.save();c.translate(720,y);
      c.rotate(dir*.327);
      for(let j=0;j<26;j++){
        const x=side*(j*34+release*950),Y=sin(j*.38+v*33)*release*34;
        p.ring(x,Y,23,'#160e20',13,1,j%2?.52:.235);
        p.ring(x,Y-1,23,'#b78131',8,1,j%2?.52:.235);
        p.ring(x,Y-2,23,pearl,2,1,j%2?.52:.235);
      }
      c.restore();
    }
    const radius=H*(.19+.04*ease(v,0,.38))*(1-ease(v,.48,.65));
    if(radius>1){
      p.light(720,y,radius*2,gold,.54);
      p.sigil(720,y,radius*1.28,v*1.9,.96,1,12);
      crest(p,720,y,radius*.94,PI*2*ease(v,.19,.55),1);
    }
    sparks(p,720,y,part(v,.28,.75),122,731);
    p.light(720,y,30+open*550,pearl,ease(v,.47,.82),8);
    p.line(720,0,720,H,pearl,3+open*31,ease(v,.42,.67));
  }
  function roar(p,v){
    const {c,H}=p;
    const shock=ease(v,.27,.72);
    c.save();
    if(p.cfg.shake)c.translate(sin(v*183)*7*sin(shock*PI),cos(v*144)*6*sin(shock*PI));
    shot(p,'lionTitan',1.52-.52*ease(v,0,.77),.5,.215);
    p.veil(.52);
    const y=H*.36;
    for(let j=0;j<3;j++){
      const q=part(v,.254+j*.096,.671+j*.096);
      if(q<=0||q>=1)continue;
      const r=42+911*q*q;
      p.ring(720,y,r,pearl,11*(1-q),.8*(1-q),.81);
      p.ring(720,y,r*1.12,gold,3,1-q,.81);
      p.light(720,y,r*.87,gold,.3*(1-q));
    }
    for(let j=0;j<(p.cfg.full?94:32);j++){
      const q=frac(v*1.38+noise(j)),a=noise(j+43)*T;
      const r=174+852*q*q;
      const x=720+cos(a)*r,Y=y+sin(a)*r*.69;
      p.line(x,Y,x+cos(a)*r*.21,Y+sin(a)*r*.15,j%4?gold:cyan,2+5*q,sin(q*PI)*.66);
      if(j%4===0)p.star(x,Y,18*q,pearl,1-q,a);
    }
    c.restore();
    if(v>.43)title(p,part(v,.43,1),720,H*.737);
  }
  function returnToField(p,v,gate){
    const {c,H}=p;
    c.save();
    const blast=part(v,.22,.66), wave=sin(PI*blast);
    p.lens(720,H*.5,1+.048*(1-ease(v)),wave*8);
    const m=c.getTransform();
    p.project=(x,y)=>[(m.a*x+m.c*y+m.e)*1440/p.canvas.width,(m.b*x+m.d*y+m.f)*H/p.canvas.height];
    p.ink(navy,.76*(1-ease(v,.46,1)));
    for(const u of p.order){
      if(!u.hp)continue;
      const x=u.x,y=u.mid;
      if(!u.foe){
        p.sigil(x,u.y,107,v,.91*(1-v),.25,8);
        p.sprite(u,x,u.y);
        crest(p,x+65,y,u.h*.49,.6+.46*(1-v),ease(v,0,.16)*(1-ease(v,.55,.87)));
      } else {
        const q=part(v,.27+x/12500,.82+x/12500);
        const force=sin(PI*q);
        p.sprite(u,x+force*25,u.y,22*force,1,force);
        if(gate){
          p.light(x,y,110,cyan,force*.8,6);
          p.line(x,0,x,u.y,pearl,34*force,force);
          p.ring(x,u.y,174*q,gold,7,force,.26);
        }
        sparks(p,x,y,q,36,211);
      }
    }
    if(wave>0){
      const x=657+913*blast;
      p.light(x,H*.5,186,gold,wave,3);
      p.ring(x,H*.51,91,pearl,7,wave,3.43);
      p.ring(x,H*.51,106,cyan,3,wave,3.08);
      p.light(x,H*.52,33,pearl,wave,14);
    }
    c.restore();
    p.numbers(part(v,.39,1));
  }
  return (p,t)=>{
    p.now=t;
    const gate=p.b.last.k===4,H=p.H;
    sound(p,t,gate);
    if(gate){
      if(t<.115){
        const u=t/.115;
        shot(p,'lionFace',1.14+.54*ease(u),.5,.236);
        p.veil(.57);
        const pulse=sin(PI*ease(u,.33,1));
        p.light(720,H*.356,565,gold,pulse*.79,.028);
        p.motes(t,63);
      }else if(t<.433)gateScene(p,part(t,.115,.433));
      else if(t<.785)roar(p,part(t,.433,.785));
      else returnToField(p,part(t,.785,1),true);
    }else if(t<.264)muster(p,t/.264);
    else if(t<.65){
      const v=part(t,.264,.65);
      shot(p,'lionCut',1.21-.21*ease(v),.35,.44);
      p.veil(.44);
      volley(p,v,1025);
      p.light(1130,H*.47,305,gold,.35*sin(v*PI));
      p.motes(v,88);
      title(p,v,417,H*.747);
    }else returnToField(p,part(t,.65,1),false);
    for(const q of gate?[.115,.433,.785]:[.264,.65])
      p.ink(pearl,(p.cfg.full?.85:.29)*ease(1-abs(t-q)/.021));
    p.bars(ease(t,0,.036)*(1-ease(t,.925,1)));
  };
})();
