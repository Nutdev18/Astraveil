// Luna's music and clockwork run on the same timeline as the skip and speed controls.
const lunaFilm = (() => {
  const {PI,cos,sin,abs,floor,max,min,pow}=Math, tau=2*PI;
  const pale='#fff8e3',pink='#ef98ff', ice='#63faff', deep='#10092e', gold='#ffdb87';
  const frac=x=>x-floor(x),rand=i=>frac(sin(71*i+17.31)*3167.37);
  const part=(x,a=0,b=1)=>min(1,max(0,(x-a)/(b-a)));
  const ease=(x,a=0,b=1)=>{let u=part(x,a,b);return u*u*(3-2*u)};
  function music(p,t,reprise){
    const s=p.snd;
    if(!s.mix)return;
    const cue=(v,fn)=>s.at('luna'+v,t>=v,fn);
    const bell=(f,d=0,n=1)=>{
      for(const [k,a,l] of [[1,.155,1.86],[2.01,.062,1.11],[3.03,.024,.77],[4.18,.017,.39]])
        s.glide(f*k*1.005,f*k,d,l,a*n);
    };
    const phrase=(notes,step)=>notes.forEach((f,i)=>bell(f,i*step,.76));
    const bass=f=>{s.glide(f*2,f,0,1.4,.21,'triangle');s.glide(f*1.5,f*1.5,0,1.74,.09)};
    const melody=[494,587.33,740,880,1174.66,988,740,659.25];
    if(reprise){
      cue(0,()=>{s.wind(1.2,true);bell(247);bass(61.74)});
      [.125,.178,.231,.284,.337].forEach((v,i)=>cue(v,()=>{
        s.glide(i%2?1920:1318,182,0,.084,.103,'triangle');
        s.glide(180,61,0,.29,.17);
      }));
      cue(.166,()=>{s.chord(123.47);s.wind(1.66,true)});
      cue(.38,()=>{bell(987.77);s.glide(980,50,0,1,.17)});
      cue(.427,()=>{phrase(melody.slice().reverse(),.148);s.wind(1.5);s.glide(91,730,0,1.46,.144,'triangle')});
      cue(.594,()=>{s.wind(1.42,true);bass(55);s.chord(147);bell(1480)});
      cue(.69,()=>{phrase([440,659,880,1318,1480],.14);bass(73.42)});
    }else{
      cue(0,()=>{s.wind(1.12);bass(73.42)});
      [.06,.113,.166,.219,.272].forEach((v,i)=>cue(v,()=>bell(melody[i])));
      cue(.296,()=>{s.chord(146.83);bass(61.74);s.wind(1.5)});
      cue(.375,()=>phrase(melody,.161));
      cue(.57,()=>{s.chord(196);bell(1760);s.wind(.75)});
    }
    cue(reprise?.796:.665,()=>{bass(73.42);s.chord(293.66);phrase([587,740,880,1175],.11);s.wind(.93)});
  }
  function plate(p,key,zoom=1,x=.5,y=.5){
    const i=texture(key);
    if(!i.naturalWidth)return;
    const z=max(1440/i.naturalWidth,p.H/i.naturalHeight)*(p.cfg.camera?zoom:1);
    const w=z*i.naturalWidth,h=z*i.naturalHeight;
    p.c.drawImage(i,(1440-w)*x,(p.H-h)*y,w,h);
  }
  function caption(p,v,x,y){
    const c=p.c;
    c.save(); c.translate(x,y);c.globalAlpha=ease(v,0,.17)*(1-ease(v,.87,1));
    const g=c.createLinearGradient(-388,0,388,0);
    ['#10042f00','#150837cc','#18072bf7','#140f39d5','#1b0e3800'].forEach((k,i)=>g.addColorStop(i*.25,k));
    c.fillStyle=g;c.fillRect(-388,-82,776,158);
    p.type('ลูน่า    ✦    ผู้บรรเลงจันทรกาล',0,-41,25,gold);
    p.type(p.b.last.title,0,12,56,pale,'center',800,undefined,3);
    for(const d of [-1,1]){
      p.line(d*17,56,d*247*ease(v,0,.28),56,gold,1.7);
      p.star(d*209,-41,8,ice,.92,v);
    }
    p.star(0,56,13,pale,1,PI/4);
    c.restore();
  }
  function note(p,x,y,r,angle,color,alpha){
    const c=p.c;
    c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
    c.scale(r,r);c.fillStyle=color;
    c.beginPath();c.ellipse(0,0,.49,.32,-.38,0,tau);c.fill();
    c.beginPath();c.moveTo(.3,0);c.lineTo(.3,-1.95);
    c.bezierCurveTo(.49,-1.48,1.35,-1.52,1.09,-.67);
    c.quadraticCurveTo(.94,-1.22,.45,-1.22);c.lineTo(.45,0);c.fill();c.restore();
  }
  // Bend a staff in depth and carry the notes around it in front and behind Luna.
  function staff(p,v,front,low=false){
    const {c,H}=p;
    function point(q,j){
      const a=q*tau+v*3.2;
      const z=1+sin(a)*.21;
      return [720+cos(a)*655*z,H*(low?.72:.52)+H*(sin(a)*.152+.126*sin(a*2+v*5))+j*11*z,z];
    }
    c.save();
    for(let j=-2;j<=2;j++){
      c.beginPath();
      let drawing=false;
      for(let k=0;k<=112;k++){
        const [x,y,z]=point(k/112,j);
        if((z>1)!==front){drawing=false;continue}
        if(!drawing)c.moveTo(x,y);else c.lineTo(x,y);
        drawing=true;
      }
      c.lineWidth=j===0?2.6:1.1;c.strokeStyle=j===0?ice:pale;c.globalAlpha=front?.78:.4;c.stroke();
    }
    c.globalAlpha=1;
    for(let i=0;i<27;i++){
      const [x,y,z]=point(i/27,(i%5)-2);
      if((z>1)!==front)continue;
      const color=i%3===0?ice:i%3===1?gold:pink;
      p.light(x,y,33*z,color,.55);
      note(p,x,y,15*z,.18+.24*sin(i+v*6),color,front?1:.69);
    }
    c.restore();
  }
  function chime(p,x,y,r,v){
    const c=p.c;
    c.save();c.translate(x,y);c.rotate(.39*cos(v));
    c.scale(r,r);
    const g=c.createLinearGradient(-1,0,1,0);
    ['#9b563a','#ffde76','#fff8d8','#f4a43e','#87483c','#ffeeba'].forEach((k,i)=>g.addColorStop(i/5,k));
    c.fillStyle=g;c.strokeStyle=pale;c.lineWidth=.034;
    c.beginPath();c.arc(0,-.81,.16,0,tau);c.stroke();
    c.beginPath();c.moveTo(-.83,.48);
    c.bezierCurveTo(-.36,.16,-.8,-.7,0,-.74);
    c.bezierCurveTo(.8,-.7,.36,.16,.83,.48);
    c.quadraticCurveTo(0,.8,-.83,.48);c.fill();c.stroke();
    c.beginPath();c.ellipse(0,.49,.84,.17,0,0,tau);c.fillStyle='#572e68';c.fill();c.stroke();
    c.beginPath();c.arc(sin(v+.84)*.31,.57,.2,0,tau);c.fillStyle=g;c.fill();c.stroke();
    c.restore();p.star(x,y,r*.45,pale,.89,.36);
  }
  function overture(p,v){
    const {H,c}=p;
    plate(p,'lunaSky',1.42+.17*ease(v));
    p.ink(deep,.73);
    p.light(720,H*.48,440,'#9950fd',.88);
    staff(p,v,false);
    const y=H*(.82-.058*ease(v));
    p.sigil(720,H*.788,287,v,.94,.23,12);
    p.sprite({...p.hero,h:H*.49,w:386},720,y,13*sin(v*7),1,.22,false);
    for(let i=0;i<5;i++){
      const a=i*PI/4, x=720-483*cos(a),Y=H*(.593-.405*sin(a));
      const beat=part(v,.176+i*.18,.43+i*.18);
      p.light(x,Y,111,gold,.31+.65*sin(PI*beat));
      p.ring(x,Y,13+139*beat,ice,3,sin(PI*beat),.65);
      chime(p,x,Y,41+17*sin(PI*beat),v*14-i*2.52);
    }
    staff(p,v,true);
    p.motes(v,81);
  }
  // Clock train: the outer chapter ring ticks forward, pauses, then unwinds.
  function dial(p,x,y,r,angle,alpha,small=false){
    const c=p.c;
    c.save();c.translate(x,y);c.globalAlpha*=alpha;
    p.ring(0,0,r,gold,small?2:4,.93);
    p.ring(0,0,r*.88,ice,1.5,.78);
    p.ring(0,0,r*.97,pale,1.5,.78);
    const steps=small?12:60;
    for(let i=0;i<steps;i++){
      const a=tau*i/steps,large=i%5===0;
      const d=r*(large?.76:.91);
      p.line(cos(a)*r*.97,sin(a)*r*.97,cos(a)*d,sin(a)*d,large?gold:pale,large?4:1.5,.86);
      if(large&&!small)p.star(cos(a)*d,sin(a)*d,8,gold,.92,a);
    }
    for(const [a,h,w,col] of [[angle/6,.55,.053,gold],[angle,.84,.032,ice]]){
      c.save();c.rotate(a);
      c.fillStyle=col;c.strokeStyle=pale;c.lineWidth=1.4;
      c.beginPath();c.moveTo(0,-r*h);c.lineTo(r*w,-r*.25);c.lineTo(r*.012,r*.14);
      c.lineTo(0,r*.23);c.lineTo(-r*.012,r*.14);c.lineTo(-r*w,-r*.25);
      c.closePath();c.fill();c.stroke();c.restore();
    }
    p.light(0,0,r*.21,pink);p.star(0,0,r*.13,pale,1,angle);
    c.restore();
  }
  function clockwork(p,v){
    const {c,H}=p;
    const tick=part(v,0,.51)*5,reverse=ease(v,.58,.98);
    const a=(floor(tick)+ease(frac(tick),.04,.25))*PI/6-2.62-reverse*tau*3;
    const z=1+.16*ease(v,0,.42)+.33*reverse;
    plate(p,'lunaClock',z,.502,.394);
    const cy=H*.394;
    p.ink(deep,.25+.33*ease(v,.4,.57)-.27*reverse);
    const r=H*.292*(p.cfg.camera?z:1);
    p.light(720,cy,r*.92,'#7636ec',.45);
    dial(p,720,cy,r,a,1);
    // Two nested rings run in opposite directions. The free crystals retrace their paths.
    const path=.52*ease(v,0,.52)-.97*reverse;
    for(let i=0;i<(p.cfg.full?80:32);i++){
      const w=rand(i+24),q=frac(rand(i+77)+path*(.52+w*.72));
      const x=1440*rand(i+5)+sin(i+q*5)*57,y=H*(q*1.46-.23);
      if(abs(x-720)<.77*r && abs(y-cy)<.79*r)continue;
      c.save();c.translate(x,y);c.rotate(i+path*4);
      const s=6+21*w;
      c.scale(s*(.4+.31*sin(path*9+i)),s);
      c.beginPath();c.moveTo(0,-1);c.lineTo(.72,.06);c.lineTo(0,1);c.lineTo(-.72,.06);c.closePath();
      c.globalAlpha=.76;c.fillStyle=i%3?ice:pink;c.fill();
      c.beginPath();c.moveTo(0,-1);c.lineTo(.72,.06);c.lineTo(0,.42);c.fillStyle=pale;c.fill();c.restore();
    }
    for(let k=0;k<2;k++){
      const base=(k?1:-1)*a*.68;
      for(let i=0;i<14;i++){
        const u=base+tau*i/14,R=r*(1.26+.16*k);
        p.star(720+cos(u)*R,cy+sin(u)*R,10, k?pink:ice,.93,u);
      }
    }
    p.light(720,cy,835,ice,.83*sin(ease(v,.49,.63)*PI),.036);
    if(v>.77){
      const q=ease(v,.77,.999);
      for(let i=0;i<52;i++){
        const u=i*2.4,R=900*q*rand(i+8);
        p.line(720+R*cos(u),cy+R*sin(u),720+R*1.51*cos(u),cy+R*1.51*sin(u),i%3?pink:ice,3,.76*q);
      }
      p.light(720,cy,920*q,pale,q);
    }
  }
  function starfall(p,v){
    const {H,c}=p;
    plate(p,'lunaSky',1+.58*(1-ease(v,0,.79)),.52,.36);
    p.veil(.4);
    // Travel through a helix of constellations in perspective.
    for(let i=0;i<(p.cfg.full?138:44);i++){
      const depth=frac(v*.83+rand(i));
      const z=1/(1.21-depth);
      const a=i*2.399+v*1.28+depth*.66;
      const r=(113+rand(i+18)*161)*z;
      const x=749+r*cos(a),y=H*.36+.56*r*sin(a);
      const op=sin(depth*PI);
      p.line(x,y,749+(r+22*z)*cos(a),H*.36+.56*(r+22*z)*sin(a),i%3?ice:gold,1+z,op*.61);
      p.star(x,y,5*z,i%2?gold:pale,op,a);
    }
    p.light(749,H*.36,106+88*sin(PI*v),pink,.75);
    p.star(749,H*.36,86,pale,.9,v);
    caption(p,v,720,H*.748);
  }
  function resolution(p,v,reprise){
    const {c,H}=p;
    c.save();
    const wave=sin(PI*v);
    p.lens(720,H*.49,1+.047*(1-ease(v)),reprise?0:3*sin(PI*part(v,.35,.62)));
    const m=c.getTransform();
    p.project=(x,y)=>[(m.a*x+m.c*y+m.e)*1440/p.canvas.width,(m.b*x+m.d*y+m.f)*H/p.canvas.height];
    p.ink(deep,(1-v)*.79);
    for(const u of p.order){
      if(!u.hp)continue;
      const impact=part(v,.18+u.x/6500,.74+u.x/6500);
      const pulse=sin(PI*impact);
      const x=u.x,y=u.mid;
      if(!u.foe){
        p.light(x,y,97,reprise?pink:ice,wave*.7,2.9);
        if(reprise&&u!==p.hero)dial(p,x,y,u.h*.75,-ease(v)*tau*1.5,wave,true);
        p.sigil(x,u.y,97,v,.91*wave,.27,8);
      }
      p.sprite(u,x+(u.foe&&!reprise?pulse*19:0),u.y,0,1,u.foe?(reprise?0:pulse):wave*.41);
      if(!u.foe || !reprise){
        for(let i=0;i<7;i++){
          const a=i*tau/7+v*3;
          const X=x+cos(a)*86,Y=y+sin(a)*34-137*v+67;
          if(reprise)p.star(X,Y,14,ice,wave,a);
          else note(p,X,Y,13,.1+cos(a)*.4,i%2?gold:pink,wave);
        }
      }
      if(u.foe&&!reprise){
        p.light(x,y,117,pink,pulse,.93);
        p.ring(x,y,148*impact,ice,6,pulse);
      }
    }
    c.restore();p.numbers(part(v,.31,1));
  }
  return (p,t)=>{
    p.now=t;
    const reprise=p.b.last.k===4,H=p.H;
    music(p,t,reprise);
    if(reprise){
      if(t<.125){
        const v=t/.125;
        plate(p,'lunaFace',1.02+.32*ease(v),.5,.236);
        p.veil(.53);
        p.motes(v,55);
        p.light(720,H*.40,566,ice,.65*sin(v*PI),.017);
      }else if(t<.59)clockwork(p,part(t,.125,.59));
      else if(t<.794)starfall(p,part(t,.59,.794));
      else resolution(p,part(t,.794,1),true);
    }else if(t<.296)overture(p,t/.296);
    else if(t<.665){
      const q=part(t,.296,.665);
      plate(p,'lunaCut',1.14-.14*ease(q),.32,.45);
      p.veil(.36);p.motes(q,64);
      staff(p,q,true,true);
      caption(p,q,999,H*.719);
    }else resolution(p,part(t,.665,1),false);
    for(const cut of reprise?[.125,.59,.794]:[.296,.665])
      p.ink(pale,(p.cfg.full?.83:.28)*ease(1-abs(t-cut)/.02));
    p.bars(ease(t,0,.04)*(1-ease(t,.918,1)));
  };
})();
