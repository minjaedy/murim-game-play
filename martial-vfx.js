// Shared material effects. Gameplay owns timing, damage and targets.
(()=>{
 'use strict';
 const PI=Math.PI,TAU=PI*2,C='#d72b49',HOT='#ffe6bc',INK='#110913';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
 const pulse=(t,d=.75)=>t<0||t>d?0:Math.pow(Math.sin(t/d*PI),.65);
 const rnd=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
 let calls=0,last=null;const clouds=new Map();
 function polygon(g,p,color,alpha=1){if(p.length<3||alpha<=0)return;g.save();g.globalAlpha*=alpha;g.fillStyle=color;g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i]);g.closePath();g.fill();g.restore();}
 function glow(g,x,y,r,color,alpha=1){if(r<=0||alpha<=0)return;g.save();g.globalAlpha*=alpha;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,color);q.addColorStop(1,color+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.restore();}
 function stamp(g,image,x,y,w,h,angle=0,alpha=1){if(!image||alpha<=0||w<=0||h<=0)return;g.save();g.globalAlpha*=alpha;g.translate(x,y);g.rotate(angle);g.drawImage(image,-w/2,-h/2,w,h);g.restore();}
 // Cached turbulent volumes, not outlined circles or additive diagrams.
 function cloud(color){
  if(clouds.has(color))return clouds.get(color);const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');
  for(let i=0;i<38;i++){const a=rnd(i+91)*TAU,r=Math.sqrt(rnd(i+8))*55,x=96+Math.cos(a)*r,y=96+Math.sin(a)*r,s=17+rnd(i+54)*32,q=g.createRadialGradient(x-s*.16,y-s*.22,0,x,y,s);q.addColorStop(0,color+'a8');q.addColorStop(.4,color+'65');q.addColorStop(1,color+'00');g.fillStyle=q;g.fillRect(x-s,y-s,s*2,s*2);}
  clouds.set(color,c);return c;
 }
 function smoke(g,x,y,size,t,alpha=1,color=INK,ratio=.8){stamp(g,cloud(color),x,y,size,size*ratio,t*.14,alpha);}
 function plume(g,x,y,w,h,t,alpha=1,color=INK){for(let i=0;i<6;i++){const u=i/5,sw=Math.sin(t*3+i*2.2)*w*.07;smoke(g,x+sw,y-h*u,w*(1-u*.62),t+i,alpha*(1-u*.45),color,.8);}}
 function debris(g,x,y,age,scale=1,count=15,color='#4c3440'){
  if(age<0||age>1.05)return;const p=age/1.05;
  for(let i=0;i<count;i++){const a=rnd(i+9)*TAU,v=(35+rnd(i+42)*115)*scale,xx=x+Math.cos(a)*v*p,yy=y+Math.sin(a)*v*p+70*p*p,sz=(2+rnd(i+37)*5)*scale*(1-p*.5);g.save();g.translate(xx,yy);g.rotate(i+age*(i%2?3:-3));polygon(g,[[-sz,-sz*.5],[sz*.3,-sz],[sz,sz*.4],[-sz*.5,sz]],color,1-p);polygon(g,[[-sz,-sz*.5],[sz*.3,-sz],[0,0]],i%3?C:HOT,(1-p)*.7);g.restore();}
 }
 function embers(g,x,y,age,count=15,scale=1){
  if(age<0||age>1)return;for(let i=0;i<count;i++){const a=rnd(i+7)*TAU,r=(25+rnd(i+40)*115)*age*scale,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r-age*age*22,sz=(1+rnd(i+2)*2.2)*(1-age);glow(g,xx,yy,sz*3,C,.55*(1-age));polygon(g,[[xx-sz,yy],[xx,yy-sz*1.8],[xx+sz,yy],[xx,yy+sz]],i%3?HOT:C,1-age);}
 }
 function ground(g,x,age,size=120){
  const p=pulse(age,1.05);if(!p)return;const r=size*(.2+ease(age/.8));
  for(let i=0;i<9;i++){const a=i/9*TAU;smoke(g,x+Math.cos(a)*r,Math.sin(a)*r*.17-3,r*.65,age+i,p*.55,i%3?INK:'#733344',.35);}
  debris(g,x,-5,age,size/110,14);glow(g,x,-3,size*.55,C,p*.12);
 }
 function impact(g,x,y,age,atlas,scale=1){
  const p=pulse(age,.84);if(!p)return;smoke(g,x,y-8-age*20,140*scale*(.4+ease(age/.55)),age,p*.85);stamp(g,atlas?.(2),x,y,180*scale,160*scale,age*.4,p*.60);glow(g,x,y,52*scale,HOT,Math.max(0,1-age/.14)*.65);embers(g,x,y,age,15,scale);debris(g,x,y,age,scale,11);
 }
 function specter(g,image,x,y,size,alpha,t,kind){
  if(!image||alpha<=0)return;g.save();g.globalAlpha*=alpha;g.translate(x,y);const n=22;
  for(let i=0;i<n;i++){const u=(i+.5)/n,sw=Math.sin(t*4.5+u*6)*(kind==='dragon'?15:kind==='fire'?7:1.4)*Math.sin(u*PI),w=1+Math.sin(t*5-u*8)*.025;g.drawImage(image,0,image.height*i/n,image.width,image.height/n,-size/2*w+sw,-size/2+size*i/n,size*w,size/n+.55);}g.restore();
 }
 function crescent(g,x,y,r,angle,span,age,alpha,atlas,variant=0){
  if(alpha<=0)return;g.save();g.translate(x,y);g.rotate(angle);g.scale(1,.72);const outer=[],inner=[],width=r*(variant===2?.36:.25),start=-span/2;
  for(let i=0;i<=38;i++){const u=i/38,a=start+span*u,bulge=Math.pow(Math.sin(u*PI),.7),jitter=Math.sin(i*2.2+age*15)*2.3*bulge;outer.push([Math.cos(a)*(r+jitter),Math.sin(a)*(r+jitter)]);inner.push([Math.cos(a)*(r-width*bulge),Math.sin(a)*(r-width*bulge)]);}
  const grad=g.createRadialGradient(0,0,r*.6,0,0,r*1.04);grad.addColorStop(0,INK+'00');grad.addColorStop(.36,INK);grad.addColorStop(.7,'#85182e');grad.addColorStop(.93,C);grad.addColorStop(1,HOT);polygon(g,[...outer,...inner.reverse()],grad,alpha*.2);g.restore();
  stamp(g,atlas?.(variant%2),x,y,r*2.8,r*2.5,angle+.6,alpha*.9);for(let i=0;i<5;i++){const a=angle-span*.46+i*span*.2;smoke(g,x+Math.cos(a)*r*.82,y+Math.sin(a)*r*.58,r*.65,age+i,alpha*.25);}
 }
 function lance(g,x,y,length,width,angle,t,alpha,atlas,color=C){
  if(alpha<=0||length<=0)return;g.save();g.translate(x,y);g.rotate(angle);const q=g.createLinearGradient(0,0,length,0);q.addColorStop(0,INK+'00');q.addColorStop(.2,INK);q.addColorStop(.55,'#92243c');q.addColorStop(.83,color);q.addColorStop(1,HOT);
  const top=[],bottom=[];for(let i=0;i<=24;i++){const u=i/24,w=Math.sin(u*PI)*width*(.55+.12*Math.sin(u*18-t*8));top.push([u*length,-w]);bottom.push([u*length,w*.67]);}polygon(g,[...top,...bottom.reverse()],q,alpha);polygon(g,[[length*.3,0],[length*.83,-width*.13],[length,0],[length*.74,width*.11]],HOT,alpha*.75);
  for(let i=0;i<5;i++)smoke(g,length*(.16+i*.14),Math.sin(t*7+i)*width*.18,width*(2.8-i*.3),t+i,alpha*.7,i%3?INK:'#682239',.75);stamp(g,atlas?.(3),length*.68,0,width*5.4,width*5.4,-PI/4,alpha*.33);g.restore();
 }
 function tear(g,x,y,length,angle,age,alpha,atlas){
  if(alpha<=0)return;g.save();g.translate(x,y);g.rotate(angle);const left=[],right=[];
  for(let i=0;i<=24;i++){const u=i/24,w=Math.pow(Math.sin(u*PI),.6)*(14+Math.sin(i*1.7+age*9)*7)*(1+ease(age/.3));left.push([(u-.5)*length,-w]);right.push([(u-.5)*length,w*.7]);}
  const q=g.createLinearGradient(0,-35,0,30);q.addColorStop(0,C);q.addColorStop(.2,'#390b22');q.addColorStop(.45,'#03040b');q.addColorStop(.72,'#100618');q.addColorStop(1,'#e55572');polygon(g,[...left,...right.reverse()],q,alpha);for(let i=0;i<6;i++)smoke(g,(i/5-.5)*length,0,60,age+i,alpha*.46);g.restore();debris(g,x,y,age,1.2,18,'#2b2335');stamp(g,atlas?.(5),x,y,length*.9,length*.9,angle,alpha*.3);
 }
 function orbitMatter(g,x,y,r,t,alpha=1,light=false){
  for(let i=0;i<12;i++){const a=i/12*TAU+t*(light?-1.8:1.4),z=Math.sin(a),size=(35+i%3*8)*(1+z*.15);smoke(g,x+Math.cos(a)*r,y+z*r*.65,size,t+i,alpha*(.55+z*.2),light?'#b49799':INK,.75);if(i%3===0)glow(g,x+Math.cos(a)*r,y+z*r*.65,14,C,alpha*.4);}
 }
 function swords(g,art,t,first,lastHit,duration,sx,tx,blade,atlas){
  if(!blade)return;const rain=art.fx==='rain',storm=art.fx==='swordstorm',spirit=art.fx==='spiritblades',n=storm?16:rain?12:spirit?6:8,start=Math.max(.12,first-.30),tail=Math.max(.35,duration-lastHit),list=[];
  for(let i=0;i<n;i++){const a=i/n*TAU-.7+t*.42,z=Math.sin(a),ox=sx+Math.cos(a)*(storm?128:94),oy=-150+z*43-(rain?75:0),delay=i/n*Math.max(.12,lastHit-first),go=ease((t-start-delay)/.34),back=ease((t-lastHit-delay*.18)/tail),travel=go*(1-back),bend=Math.sin(travel*PI)*(i%2?36:-36),ex=tx+(i%3-1)*15,ey=-90+(i%4-1.5)*18,x=ox+(ex-ox)*travel,y=oy+(ey-oy)*travel+bend,angle=travel>.05?Math.atan2(ey-oy+bend*.4,ex-ox)+PI/2:a+PI/2;list.push({i,z,x,y,angle,size:(storm?126:rain?100:124)*(1+z*.16),alpha:(.72+z*.18)*ease(t/.2),travel,ox,oy,ex,ey});}
  list.sort((a,b)=>a.z-b.z);
  for(const b of list){if(b.travel>.02)for(let j=5;j>=1;j--){const q=clamp(b.travel-j*.035),xx=b.ox+(b.ex-b.ox)*q,yy=b.oy+(b.ey-b.oy)*q+Math.sin(q*PI)*(b.i%2?36:-36);smoke(g,xx,yy,22+j*5,t+j,b.alpha*(.20-j*.023),j%3?INK:'#a32542');}
   g.save();g.globalAlpha*=b.alpha;g.translate(b.x,b.y);g.rotate(b.angle);g.shadowColor=spirit?'#f476a3':C;g.shadowBlur=9;const w=b.size*blade.width/blade.height;g.drawImage(blade,-w/2,-b.size*.70,w,b.size);g.restore();if(b.travel>.9)impact(g,b.ex,b.ey,t-first-b.i/n*Math.max(.12,lastHit-first),atlas,.49);
  }if(storm){const p=pulse(t-first,1.5);orbitMatter(g,tx,-100,100,t,p);ground(g,tx,t-first,175);}
 }
 function basicStrike(g,r,t,first,duration,sx,tx,atlas,special){
  r=clamp(Math.floor(r||0),0,10);const age=t-first,p=pulse(age+.065,Math.max(.2,duration*.75));if(!p)return;const y=-84,R=30+r*6.5;
  if(r<5){if(r<2){g.save();g.filter='saturate(.1)';crescent(g,tx,y,R,-.6+age*4,1.9,age,p*.7,atlas,0);g.restore();}else for(let j=0;j<(r===3?2:1);j++)crescent(g,tx,y,R,-.7+j*1.6+age*4,1.9,age,p*.8,atlas,j);}
  else if(r===5)lance(g,sx-8,y,tx-sx+95,20,.01,t,p,atlas);
  else if(r===6){for(let j=0;j<3;j++)crescent(g,tx,y,45+j*16,-.8+j*.6,2.1,age,p*(.7-j*.13),atlas,j);ground(g,tx,age+.02,70);}
  else if(r===7){for(let j=0;j<2;j++)tear(g,tx,y,110,j*1.1-.6,age+.05,p*.6,atlas);}
  else if(r===8){specter(g,special?.(3),tx,y-22,205,p*.8,t,'sword');orbitMatter(g,tx,y,38,t,p*.5,true);}
  else if(r===9)tear(g,tx,y,210,-.8,age+.06,p,atlas);
  else{crescent(g,tx,y,100,-.6,3.6,age,p*.7,atlas,2);specter(g,special?.(3),tx,y-18,215,p*.85,t,'sword');ground(g,tx,age+.03,108);}
  if(r>=2)impact(g,tx,y,age+.025,atlas,.23+r*.025);else debris(g,tx,y,age+.025,.4,6,'#657078');
 }
 function draw(g,art,t,options={}){
  if(!art||t<0)return false;const cfg=window.artDirection?.settings?.()||{},duration=Math.max(.1,options.duration||art.duration||2.8);t*=cfg.effectSpeed||1;if(t>duration)return true;
  const first=Number.isFinite(art.first)?art.first:duration*.39,hits=art.hits||1,interval=art.interval||.18,lastHit=first+(hits-1)*interval,combo=art.id>=200,kind=art.fx,scale=(options.scale||1)*(cfg.effectScale||1),floor=options.floor??450;
  const mid=((options.x??300)+(options.tx??640))/2,sx=((options.x??300)-mid)/scale,tx=((options.tx??640)-mid)/scale,fade=art.basic?Math.min(ease(t/.04),1-ease((t-(duration-.10))/.10)):Math.min(ease(t/.12),1-ease((t-(duration-.27))/.27)),alpha=(options.alpha??1)*fade,age=t-first;
  const atlas=options.atlas||window.gameArt?.fx,special=options.special||window.gameArt?.special,blade=options.weapon||window.gameArt?.weapon?.(9,3);if(!alpha)return true;calls++;last={id:art.id,fx:kind,t};
  g.save();g.translate(mid,floor);g.scale(scale,scale);g.globalAlpha*=alpha;g.globalCompositeOperation='source-over';g.filter=(cfg.effectBrightness||1)===1?'none':`brightness(${cfg.effectBrightness})`;
  if(art.basic){basicStrike(g,art.realm,t,first,duration,sx,tx,atlas,special);g.restore();return true;}
  if(t<first){const q=t/first;smoke(g,sx,-90,40+q*52,t,q*.30);glow(g,sx,-90,25+q*20,C,q*.2);}
  if(['rain','spiritblades','flying','swordstorm'].includes(kind))swords(g,art,t,first,lastHit,duration,sx,tx,blade,atlas);
  else if(['slash','triple','shadowdance'].includes(kind)){
   const count=kind==='shadowdance'?7:kind==='triple'?3:1;for(let j=0;j<count;j++){const at=age-j*(kind==='shadowdance'?.1:interval),p=pulse(at+.11,.55),angle=art.id===4?(j%2?1.1:-.9):-.7+j*.65;crescent(g,tx+(j%2?15:-18),-102,kind==='shadowdance'?126:101,angle+at*1.1,kind==='slash'?2.3:2,at,p,atlas,j%2);impact(g,tx,-95,at,atlas,.48);}
  }else if(kind==='draw'||kind==='beam'){
   const p=pulse(age+.1,kind==='beam'?.82:.56),q=ease((age+.08)/.16),len=(tx-sx+110)*q;lance(g,sx-18,-92,len,kind==='beam'?43:22,kind==='draw'?-.035:0,t,p,atlas);impact(g,tx,-92,age,atlas,kind==='beam'?1.1:.68);if(kind==='beam')ground(g,tx,age+.08,135);
  }else if(kind==='dash'){
   const p=pulse(age+.2,.8),q=ease((age+.2)/.4);for(let i=0;i<7;i++){const u=i/6;smoke(g,sx+(tx-sx)*u,-55+Math.sin(u*PI)*15,72,t+i,p*(.2+u*.3),i%3?INK:'#8a193c',.6);}crescent(g,sx+(tx-sx)*q,-90,85,-1.1+q,1.9,age,p,atlas);ground(g,sx,age+.15,75);impact(g,tx,-90,age,atlas,.7);
  }else if(kind==='moon'){
   const p=pulse(age+.18,1.02),q=ease((age+.18)/.48);crescent(g,sx+(tx-sx)*q,-110,95+q*55,-.7+t*.42,4.5,age,p,atlas,2);ground(g,tx,age+.1,125);impact(g,tx,-90,age,atlas,.75);
  }else if(kind==='invisible'){
   for(let j=0;j<3;j++){const at=age-j*interval,p=pulse(at+.07,.6);g.save();g.filter='saturate(.13) brightness(1.3)';tear(g,tx,-98,235,j*1.05-.75,at,p*.75,atlas);g.restore();impact(g,tx,-98,at+.08,atlas,.6);}
  }else if(kind==='seal'){
   for(let i=0;i<3;i++){const at=age-i*.12,p=pulse(at+.1,.65),q=ease((at+.1)/.18),ex=tx+(i-1)*22,ey=-125+(i%2)*38,x=sx+(ex-sx)*q,y=-95+(ey+95)*q;smoke(g,x,y,44,t+i,p,'#3b0b24');glow(g,x,y,17,HOT,p*.5);stamp(g,atlas?.(2),ex,ey,90,90,t,pulse(at,.5)*.8);debris(g,ex,ey,at,.4,7);}
  }else if(kind==='palm'){
   const p=pulse(age+.17,.95),q=ease((age+.17)/.34),x=sx+(tx-sx)*q;specter(g,special?.(0),x,-114,240+q*65,p,t,'palm');smoke(g,x-35,-100,175,t,p*.6);ground(g,tx,age+.05,145);impact(g,tx,-90,age,atlas,.9);
  }else if(kind==='vortex'||kind==='dragon'){
   const p=pulse(age+.22,combo?1.55:1.15),rise=Math.max(0,age)*(combo?45:25);plume(g,tx,0,190,230+rise,t,p*.65);specter(g,special?.(1),tx,-150-rise,combo?430:340,p,t,'dragon');stamp(g,atlas?.(5),tx,-105,300,330,-t*.4,p*.35);ground(g,tx,age+.1,combo?195:125);
  }else if(kind==='flame'||kind==='inferno'){
   const large=kind==='inferno',p=pulse(age+.18,large?1.65:1.18);plume(g,tx,-12,large?215:140,large?240:140,t,p*.8,'#3c1020');specter(g,special?.(2),tx,large?-140:-100,large?440:285,p,t,'fire');ground(g,tx,age+.05,large?200:120);embers(g,tx,-95,Math.max(0,age)%.85,30,large?1.8:1.1);
  }else if(kind==='pressure'){
   const p=pulse(age+.18,1.2),q=ease((age+.18)/.4);for(let i=0;i<5;i++){const x=tx+(i-2)*44,y=-280+q*205-i%2*45;plume(g,x,y,80,130,t+i,p*.7);stamp(g,atlas?.(3),x,y-40,150,210,PI/4,p*.45);}ground(g,tx,age+.08,210);impact(g,tx,-18,age,atlas,1.15);
  }else if(kind==='pulse'||kind==='eclipse'){
   const large=kind==='eclipse',p=pulse(age+.2,large?1.55:1.05),r=large?105:65;orbitMatter(g,tx,-105,r,t,p);orbitMatter(g,tx,-105,r*.73,-t,p*.65,true);stamp(g,atlas?.(5),tx,-105,r*2.8,r*2.8,t*.75,p*.67);smoke(g,tx,-105,r*1.35,t,p*.85);ground(g,tx,age+.16,large?180:110);impact(g,tx,-105,age+.2,atlas,large?1.2:.8);
  }else if(kind==='mind'){
   const p=pulse(age+.3,1.25);plume(g,tx,-10,90,270,t,p*.7);specter(g,special?.(3),tx,-160,355,p,t,'sword');ground(g,tx,age,135);impact(g,tx,-85,age,atlas,.8);
  }else if(kind==='rift'){
   for(let i=0;i<2;i++){const at=age-i*interval,p=pulse(at+.13,.95);tear(g,tx,-110,340,i?-.85:.85,at,p,atlas);ground(g,tx,at+.1,120);}
  }else if(kind==='prison'){
   const p=pulse(age+.3,1.55),q=ease((age+.3)/1.2),r=155*(1-q*.65);for(let i=0;i<10;i++){const a=i/10*TAU+t*.1,x=tx+Math.cos(a)*r,y=-120+Math.sin(a)*r*.7;if(blade)stamp(g,blade,x,y,110*blade.width/blade.height,110,a-PI/2,p);smoke(g,x,y,62,t+i,p*.45);}orbitMatter(g,tx,-120,120*(1-q*.3),t,p*.9);ground(g,tx,age+.1,175);impact(g,tx,-115,age+.3,atlas,1.25);
  }else if(kind==='combo'){
   for(let i=0;i<3;i++){const at=age-i*interval,p=pulse(at+.15,.8),x=tx+(i-1)*55;plume(g,x,-10,120,150+(i%2)*60,t+i,p*.7,'#431021');impact(g,x,-85-(i%2)*45,at,atlas,1.1);}ground(g,tx,age+.06,195);
  }else if(kind==='ultimate'||kind==='final'){
   const p=pulse(age+.5,1.65),r=kind==='final'?145:115,implode=1-ease((age+.5)/.65);orbitMatter(g,tx,-125,r*(.4+implode),t*1.3,p);smoke(g,tx,-125,r*1.5,t,p);stamp(g,atlas?.(5),tx,-125,r*2.5,r*2.5,-t*.8,p*.7);for(let i=0;i<8;i++){const a=i/8*TAU+t*.3,rr=r*(1.6*implode+.2);smoke(g,tx+Math.cos(a)*rr,-125+Math.sin(a)*rr,62,t+i,p*.65,i%3?INK:'#7c1b32');}
   if(kind==='final')specter(g,special?.(3),tx,-160,475,pulse(age+.12,1.2),t,'sword');else if(age>=0)for(let i=0;i<3;i++)crescent(g,tx,-120,85+i*28,i*TAU/3+age*1.2,2.7,age,pulse(age-i*.08,1),atlas,i%2);ground(g,tx,age+.03,245);impact(g,tx,-120,age,atlas,1.7);
  }
  g.restore();return true;
 }
 window.martialVfx=Object.freeze({draw,stats:()=>({calls,last,materialVersion:2,cloudTextures:clouds.size})});
})();
