// Shared painted/geometry effects for live combat and the animation room.
// This renderer never changes combat, targets, damage or cooldowns.
(()=>{
 'use strict';
 const PI=Math.PI,TAU=PI*2,C='#f04465',HOT='#fff0d7',INK='#110710';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
 const pulse=(t,d=.65)=>t<0||t>d?0:Math.sin(t/d*PI);
 const rnd=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
 let calls=0,last=null;
 function path(g,points,width,color,alpha=1){
  if(points.length<2||alpha<=0)return;g.save();g.globalAlpha*=alpha;g.lineCap='round';g.lineJoin='round';g.strokeStyle=color;g.lineWidth=width;
  if(width>3){
   if(points.length===2){const [a,b]=points;points=Array.from({length:22},(_,i)=>[a[0]+(b[0]-a[0])*i/21,a[1]+(b[1]-a[1])*i/21]);}
   const left=[],right=[];for(let i=0;i<points.length;i++){const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)],angle=Math.atan2(next[1]-prev[1],next[0]-prev[0])+PI/2,w=width*.5*Math.pow(Math.max(0,Math.sin(i/(points.length-1)*PI)),.65);left.push([points[i][0]+Math.cos(angle)*w,points[i][1]+Math.sin(angle)*w]);right.push([points[i][0]-Math.cos(angle)*w,points[i][1]-Math.sin(angle)*w]);}
   g.fillStyle=color;g.beginPath();g.moveTo(...left[0]);for(const p of left)g.lineTo(...p);for(const p of right.reverse())g.lineTo(...p);g.closePath();g.fill();
  }else{g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);g.stroke();}g.restore();
 }
 function glow(g,x,y,r,color,alpha=1){if(r<=0||alpha<=0)return;g.save();g.globalAlpha*=alpha;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,color);q.addColorStop(1,color+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.restore();}
 function ring(g,x,y,r,ry,angle,color,alpha=1){g.save();g.globalAlpha*=alpha*.75;g.translate(x,y);g.rotate(angle);g.strokeStyle=color;g.lineWidth=.9;g.beginPath();g.ellipse(0,0,Math.max(.1,r),Math.max(.1,ry),0,0,TAU);g.stroke();g.restore();}
 function painted(g,image,x,y,size,angle,alpha){if(!image||alpha<=0)return;g.save();g.globalAlpha*=alpha;g.translate(x,y);g.rotate(angle);g.drawImage(image,-size/2,-size/2,size,size);g.restore();}
 function specter(g,image,x,y,size,alpha,time,kind){
  if(!image||alpha<=0)return;g.save();g.globalAlpha*=alpha;g.translate(x,y);
  const n=20;for(let i=0;i<n;i++){const u=(i+.5)/n,sway=Math.sin(time*3.4+u*5)*(kind==='dragon'?9:kind==='fire'?4:1.2)*Math.sin(u*PI),pulse=1+Math.sin(time*4-u*7)*.014;
   g.drawImage(image,0,image.height*i/n,image.width,image.height/n,-size/2*pulse+sway,-size/2+size*i/n,size*pulse,size/n+.5);
  }g.restore();
 }
 function arc(g,x,y,r,angle,span,alpha,thin=false,atlas){
  const points=[];for(let i=0;i<=38;i++){const a=angle-span/2+i/38*span;points.push([x+Math.cos(a)*r,y+Math.sin(a)*r*.68]);}
  if(atlas)painted(g,atlas(angle>0?1:0),x,y,r*2.7,angle+.6,alpha*.65);
  path(g,points,thin?6:13,INK,alpha*.32);path(g,points,thin?2:4,C,alpha*.7);path(g,points,.7,HOT,alpha*.92);
 }
 function sparks(g,x,y,age,count=16,color=HOT){
  for(let i=0;i<count;i++){const a=rnd(i+5)*TAU,d=30+rnd(i+19)*130,p=clamp(age/.7);if(age<0||age>.7)continue;const x1=x+Math.cos(a)*d*p,y1=y+Math.sin(a)*d*p+p*p*24;path(g,[[x1,y1],[x1-Math.cos(a)*(4+18*(1-p)),y1-Math.sin(a)*(4+18*(1-p))]],.6+rnd(i)*1.5,color,1-p);}
 }
 function impact(g,x,y,age,atlas,scale=1){const p=pulse(age,.72);if(!p)return;painted(g,atlas?.(2),x,y,190*scale,age*1.2,p*.66);glow(g,x,y,55*scale,C,p*.4);sparks(g,x,y,age,18);}
 function seal(g,x,y,r,t,alpha){
  ring(g,x,y,r,r,.0,C,alpha);ring(g,x,y,r*.76,r*.76,0,HOT,alpha*.55);
  const pts=[];for(let i=0;i<=6;i++){const a=i/6*TAU+t*.3;pts.push([x+Math.cos(a)*r*.68,y+Math.sin(a)*r*.68]);}path(g,pts,2,C,alpha);
  for(let i=0;i<8;i++){const a=i/8*TAU+t*.2;path(g,[[x+Math.cos(a)*r*.83,y+Math.sin(a)*r*.83],[x+Math.cos(a)*r,y+Math.sin(a)*r]],2,HOT,alpha*.7);}
 }
 function palm(g,x,y,s,alpha){
  g.save();g.translate(x,y);g.scale(s,s);g.globalAlpha*=alpha;g.fillStyle='#220c1ce8';g.strokeStyle=C;g.lineWidth=2.2;
  g.beginPath();g.moveTo(-20,45);g.bezierCurveTo(-48,15,-58,-8,-44,-12);g.lineTo(-27,7);
  for(let i=0;i<4;i++){const a=-26+i*17,top=-45-(i===1?18:i===2?14:0);g.lineTo(a,top);g.quadraticCurveTo(a+7,top-15,a+13,top);g.lineTo(a+13,-2);}
  g.bezierCurveTo(46,26,28,39,25,45);g.closePath();g.fill();g.stroke();path(g,[[-18,14],[0,24],[20,13]],1,HOT,.7);g.restore();
 }
 function dragon(g,x,y,t,alpha){
  const points=[];for(let i=0;i<=60;i++){const u=i/60;points.push([x+Math.sin(u*TAU*1.1+t*1.7)*(45+u*42),y+92-u*270]);}
  path(g,points,30,INK,alpha*.85);path(g,points,13,C,alpha);path(g,points,2.4,HOT,alpha*.7);
  for(let i=8;i<55;i+=4){const [px,py]=points[i];path(g,[[px-9,py+8],[px-20,py-1],[px-6,py-4]],2,C,alpha);}
  const tip=points[60];path(g,[[tip[0]-24,tip[1]+18],[tip[0],tip[1]],[tip[0]+13,tip[1]+14],[tip[0]+33,tip[1]+9]],4,HOT,alpha);
 }
 function flames(g,x,floor,t,alpha,large=false){
  for(let i=0;i<7;i++){const seed=rnd(i+36),xx=x+(i-3)*(large?30:20),h=(70+seed*95)*(large?1.6:1),q=(t*.9+seed)%1;
   const pts=[];for(let j=0;j<=18;j++){const u=j/18;pts.push([xx+Math.sin(u*6-t*6+seed*5)*(5+u*18),floor-h*u]);}
   path(g,pts,20*(1-q)+4,INK,alpha*.7);path(g,pts,9*(1-q)+2,i%2?C:'#ff815c',alpha*(1-q*.6));path(g,pts,1.2,HOT,alpha*.7);
  }
 }
 function swords(g,art,t,first,lastHit,duration,sx,tx,blade,alpha,atlas){
  if(!blade)return;const rain=art.fx==='rain',storm=art.fx==='swordstorm',spirit=art.fx==='spiritblades';
  const n=storm?16:rain?12:spirit?6:8,releaseStart=Math.max(.12,first-.30),tail=Math.max(.35,duration-lastHit);
  const list=[];for(let i=0;i<n;i++){
   const a=i/n*TAU-.7+t*.42,z=Math.sin(a),startX=sx+Math.cos(a)*(storm?128:94),startY=-150+z*43-(rain?75:0);
   const delay=i/n*Math.max(.12,lastHit-first),go=ease((t-releaseStart-delay)/.34),back=ease((t-lastHit-delay*.18)/tail);
   const journey=go*(1-back),bend=Math.sin(journey*PI)*(i%2?36:-36),endX=tx+(i%3-1)*15,endY=-90+(i%4-1.5)*18;
   const x=startX+(endX-startX)*journey,y=startY+(endY-startY)*journey+bend;
   const direction=journey>.05?Math.atan2(endY-startY+bend*.4,endX-startX)+PI/2:a+PI/2;
   const size=(storm?110:rain?91:116)*(1+z*.16),opacity=alpha*(.70+z*.18)*ease(t/.2);
   list.push({z,x,y,direction,size,opacity,startX,startY,endX,endY,journey,i});
  }
  list.sort((a,b)=>a.z-b.z);
  ring(g,sx,-135,105,37,t*.12,C,alpha*.45);
  for(const b of list){
   const tail=[];for(let j=0;j<=18;j++){const q=clamp(b.journey-j/18*.24);tail.push([b.startX+(b.endX-b.startX)*q,b.startY+(b.endY-b.startY)*q+Math.sin(q*PI)*(b.i%2?36:-36)]);}
   g.save();g.globalAlpha*=b.opacity*.18;g.fillStyle=INK;g.beginPath();g.ellipse(b.x,0,b.size*.32,4,0,0,TAU);g.fill();g.restore();
   if(b.journey>.02){painted(g,atlas?.(3),b.x,b.y,90,b.direction-.8,b.opacity*.3);path(g,tail,17,INK,b.opacity*.6);path(g,tail,5,spirit?'#e991ac':C,b.opacity*.8);path(g,tail,1.2,HOT,b.opacity);}
   g.save();g.globalAlpha*=b.opacity;g.translate(b.x,b.y);g.rotate(b.direction);g.shadowColor=C;g.shadowBlur=8;const w=b.size*blade.width/blade.height;g.drawImage(blade,-w/2,-b.size*.70,w,b.size);g.shadowBlur=0;g.strokeStyle=HOT;g.lineWidth=.65;g.beginPath();g.moveTo(-w*.13,-b.size*.60);g.lineTo(-w*.07,-b.size*.20);g.stroke();g.restore();
   if(b.journey>.9)impact(g,b.endX,b.endY,(t-first-b.i/n*Math.max(.12,lastHit-first)),atlas,.54);
  }
 }
 function basicStrike(g,realm,t,first,duration,sx,tx,atlas,special){
  const r=clamp(Math.floor(realm||0),0,10),age=t-first,p=pulse(age+.065,Math.max(.20,duration*.75));if(!p)return;
  const x=tx,y=-84,R=28+r*6.5,red=r<2?'#c4cbd4':C;
  if(r<5){
   const count=r===3?2:1;for(let j=0;j<count;j++){const a=-.65+j*1.6+age*4;
    if(r>=2)painted(g,atlas?.(j%2),x,y,R*2.65,a+.6,p*(.32+r*.045));
    const pts=[];for(let i=0;i<=26;i++){const angle=a-.8+i/26*1.6;pts.push([x+Math.cos(angle)*R,y+Math.sin(angle)*R*.65]);}
    path(g,pts,r<2?1.1:3,red,p*.8);path(g,pts,.6,HOT,p*.8);
   }
  }else if(r===5){path(g,[[sx-4,-85],[x+86,-85]],12,INK,p*.6);path(g,[[sx-4,-85],[x+86,-85]],4,C,p);path(g,[[sx-4,-85],[x+86,-85]],.75,HOT,p);painted(g,atlas?.(3),x,-85,135,-.78,p*.45);}
  else if(r===6){for(let j=0;j<3;j++){const a=-.8+j*.55;arc(g,x,y,48+j*17,a,1.9,p*(.8-j*.18),true,atlas);}ring(g,x,0,69,13,0,C,p*.5);}
  else if(r===7){for(let j=0;j<3;j++){const a=j*1.1-.7,d=65+j*8;path(g,[[x-Math.cos(a)*d,y-Math.sin(a)*d],[x+Math.cos(a)*d,y+Math.sin(a)*d]],.75,j===1?HOT:'#bf7388',p*.9);}painted(g,atlas?.(2),x,y,85,.3,p*.35);}
  else if(r===8){specter(g,special?.(3),x,y-20,180,p*.7,t*1.5,'sword');ring(g,x,y,42,42,0,C,p*.42);}
  else if(r===9){const points=[];for(let i=0;i<12;i++)points.push([x+(i-5.5)*12+(rnd(i)-.5)*9,y+(i-5.5)*14]);path(g,points,15,INK,p);path(g,points,3,C,p);path(g,points,.7,HOT,p*.8);painted(g,atlas?.(5),x,y,160,-.6,p*.3);}
  else{painted(g,atlas?.(0),x,y,250,-.5,p*.65);painted(g,atlas?.(1),x,y,215,.7,p*.45);specter(g,special?.(3),x,y-18,205,p*.65,t,'sword');ring(g,x,0,92+age*95,17+age*18,0,C,p*.6);}
  sparks(g,x,y,age+.025,r<2?6:10+r,r<2?'#b5bec6':HOT);
  if(r>=2)painted(g,atlas?.(2),x,y,35+r*5,age,p*.25);
 }
 function draw(g,art,t,options={}){
  if(!art||t<0)return false;const cfg=window.artDirection?.settings?.()||{};
  const duration=Math.max(.1,options.duration||art.duration||2.8),speed=cfg.effectSpeed||1;
  t*=speed;if(t>duration)return true;
  const first=Number.isFinite(art.first)?art.first:duration*.39,hits=art.hits||1,interval=art.interval||.18,lastHit=first+(hits-1)*interval;
  const combo=art.id>=200,kind=art.fx,scale=(options.scale||1)*(cfg.effectScale||1),floor=options.floor??450;
  const mid=((options.x??300)+(options.tx??640))/2,sx=((options.x??300)-mid)/scale,tx=((options.tx??640)-mid)/scale;
  const fade=art.basic?Math.min(ease(t/.04),1-ease((t-(duration-.10))/.10)):Math.min(ease(t/.12),1-ease((t-(duration-.27))/.27)),alpha=(options.alpha??1)*fade,age=t-first;
  const atlas=options.atlas||window.gameArt?.fx,special=options.special||window.gameArt?.special,blade=options.weapon||window.gameArt?.weapon?.(9,3);
  if(!alpha)return true;calls++;last={id:art.id,fx:kind,t};
  g.save();g.translate(mid,floor);g.scale(scale,scale);g.globalAlpha*=alpha;g.globalCompositeOperation='source-over';g.filter=`brightness(${cfg.effectBrightness||1})`;
  if(art.basic){basicStrike(g,art.realm,t,first,duration,sx,tx,atlas,special);g.restore();return true;}
  if(t<first){const q=t/first;glow(g,sx,-90,30+q*38,C,q*.22);ring(g,sx,0,20+q*46,5+q*10,t,C,q*.45);}
  if(['rain','spiritblades','flying','swordstorm'].includes(kind)){
   swords(g,art,t,first,lastHit,duration,sx,tx,blade,1,atlas);
   if(kind==='swordstorm'){seal(g,tx,-100,125,t,pulse(age,1.3)*.65);ring(g,tx,0,180,45,t*.2,C,pulse(age,1.4));}
  }else if(['slash','draw','triple','moon','dash','beam','invisible','shadowdance'].includes(kind)){
   if(kind==='draw'||kind==='beam'){
    const p=pulse(age+.11,.62),end=tx+110;path(g,[[sx-20,-91],[end,-91]],kind==='beam'?38:18,INK,p);
    path(g,[[sx-20,-91],[end,-91]],kind==='beam'?15:5,C,p);path(g,[[sx-20,-91],[end,-91]],kind==='beam'?3:1.4,HOT,p);
    if(kind==='beam')for(let j=0;j<3;j++)ring(g,tx-50+j*50,-90,16+j*7,35+j*9,0,C,p*.6);
   }else if(kind==='dash'){
    const p=pulse(age+.22,.8);for(let i=0;i<5;i++)arc(g,sx+(tx-sx)*i/4,-95,60+i*12,-.5,.9,p*(i+1)/5,true);
    path(g,[[sx-60,-25],[tx+45,-35]],5,C,p);painted(g,atlas?.(3),tx,-100,220,-.6,p*.6);
   }else if(kind==='moon'){
    const p=pulse(age+.18,.95),r=75+ease((age+.18)/.8)*85;g.save();g.globalAlpha*=p*.58;g.fillStyle=INK;g.beginPath();g.ellipse(tx,-105,r,r*.8,0,0,TAU);g.fill();g.restore();arc(g,tx,-105,r,-.3+t*.5,4.6,p);
   }else{
    const count=kind==='shadowdance'?7:kind==='triple'?3:kind==='invisible'?3:1;
    for(let j=0;j<count;j++){const at=age-j*(kind==='shadowdance'?.1:interval),p=pulse(at+.12,.54),angle=kind==='invisible'?j*1.06-.7:art.id===4?(j%2?1.0:-.9):-.7+j*.65;
     if(kind==='invisible')path(g,[[tx-130*Math.cos(angle),-95-100*Math.sin(angle)],[tx+130*Math.cos(angle),-95+100*Math.sin(angle)]],1.8,HOT,p);
     else arc(g,tx+(j%2?15:-18),-102,kind==='shadowdance'?124:99,angle+at*.8,kind==='slash'?2.1:1.8,p,false,atlas);
    }
   }
   impact(g,tx,-95,age,atlas,kind==='beam'?1.15:.72);
  }else if(kind==='seal'){
   for(let i=0;i<3;i++){const p=pulse(age-i*.12,.9);seal(g,tx+(i-1)*32,-115+(i%2)*40,23,t,p);path(g,[[sx,-90],[tx+(i-1)*32,-115+(i%2)*40]],1.5,C,p);}
  }else if(kind==='palm'){
   const p=pulse(age+.15,.8),q=ease((age+.15)/.35);if(special?.(0))specter(g,special(0),sx+(tx-sx)*q,-112,230+q*65,p,t,'palm');else palm(g,sx+(tx-sx)*q,-100,1.15+q*.7,p);for(let i=0;i<3;i++)ring(g,tx,-85,22+(age-i*.1)*95,45+(age-i*.1)*45,0,C,pulse(age-i*.1,.7));impact(g,tx,-85,age,atlas,.7);
  }else if(kind==='vortex'||kind==='dragon'){
   const p=pulse(age+.22,combo?1.5:1.1);if(special?.(1))specter(g,special(1),tx,-145-(combo?Math.max(0,age)*28:0),combo?410:330,p*.95,t,'dragon');else dragon(g,tx,-70,t,p);for(let i=0;i<3;i++)ring(g,tx,-5-i*62,70+i*13,19,t*.2,C,p*.4);painted(g,atlas?.(5),tx,-140,310,-t*.35,p*.2);
  }else if(kind==='flame'||kind==='inferno'){
   const p=pulse(age+.18,kind==='inferno'?1.6:1.15);if(special?.(2))specter(g,special(2),tx,-95-(kind==='inferno'?35:0),kind==='inferno'?420:280,p,t,'fire');else flames(g,tx,0,t,p,kind==='inferno');ring(g,tx,0,110+p*50,27+p*10,t*.3,C,p);sparks(g,tx,-70,Math.max(0,age)% .7,35,'#ffc88a');painted(g,atlas?.(5),tx,-105,280,t*.3,p*.2);
  }else if(kind==='pressure'){
   const p=pulse(age+.15,1.1);for(let i=0;i<4;i++){const y=-250+i*50+ease((age+.15)/.7)*100;ring(g,tx,y,100-i*12,24-i*3,0,C,p*(1-i*.12));}seal(g,tx,-110,85,t,p*.7);impact(g,tx,-12,age+.14,atlas,1.3);
  }else if(kind==='pulse'||kind==='eclipse'){
   const p=pulse(age+.2,kind==='eclipse'?1.5:1.0),r=kind==='eclipse'?118:68;
   for(let i=0;i<2;i++){const a=t*2+i*PI,x=tx+Math.cos(a)*r*.45,y=-105+Math.sin(a)*r*.45;glow(g,x,y,r,i?C:'#e0cdda',p*.65);arc(g,tx,-105,r,a,2.8,p,true);}ring(g,tx,-105,r,r,t*.2,C,p);impact(g,tx,-105,age+.1,atlas,1.1);
  }else if(kind==='mind'){
   const p=pulse(age+.3,1.2),r=30+ease((age+.3)/.8)*110;seal(g,tx,-100,r,t,p*.28);if(special?.(3))specter(g,special(3),tx,-155,340,p*.9,t,'sword');else{path(g,[[tx,-295],[tx,-20]],30,INK,p);path(g,[[tx,-295],[tx,-20]],9,C,p);}impact(g,tx,-90,age,atlas,.8);
  }else if(kind==='rift'){
   for(let i=0;i<2;i++){const p=pulse(age-i*interval+.14,.9),points=[];for(let j=0;j<=12;j++)points.push([tx+(j-6)*15+(rnd(j+i*17)-.5)*18,-95+(j-6)*(i?18:-18)]);path(g,points,22,INK,p);path(g,points,5,C,p);path(g,points,1.4,HOT,p);}
  }else if(kind==='prison'){
   const p=pulse(age+.3,1.5);for(let i=0;i<12;i++){const a=i/12*TAU+t*.12,r=135*(1-ease((age+.3)/1.4)*.6);path(g,[[tx+Math.cos(a)*r,-120+Math.sin(a)*r],[tx+Math.cos(a)*(r+45),-120+Math.sin(a)*(r+45)]],11,INK,p);path(g,[[tx+Math.cos(a)*r,-120+Math.sin(a)*r],[tx+Math.cos(a)*(r+45),-120+Math.sin(a)*(r+45)]],3,C,p);}seal(g,tx,-120,130,t,p*.6);impact(g,tx,-120,age+.35,atlas,1.35);
  }else if(kind==='combo'){
   for(let i=0;i<3;i++){const at=age-i*interval,p=pulse(at+.15,.7);seal(g,tx+(i-1)*60,-85-(i%2)*45,46,t,p);impact(g,tx+(i-1)*60,-85-(i%2)*45,at,atlas,1.2);}ring(g,tx,0,90+Math.max(0,age)*130,25+Math.max(0,age)*25,0,C,pulse(age,1.1));
  }else if(kind==='ultimate'||kind==='final'){
   const p=pulse(age+.5,1.55),r=kind==='final'?130:95,charge=1-ease((age+.5)/.65);glow(g,tx,-120,r*1.4,C,p*.5);
   g.save();g.globalAlpha*=p;g.fillStyle=INK;g.beginPath();g.arc(tx,-120,r*(.35+charge*.65),0,TAU);g.fill();g.restore();
   for(let i=0;i<20;i++){const a=i/20*TAU+t*.15,far=r+charge*180;path(g,[[tx+Math.cos(a)*far,-120+Math.sin(a)*far],[tx+Math.cos(a)*r*.2,-120+Math.sin(a)*r*.2]],i%3?1:3,i%2?C:HOT,p*.65);}
   if(kind==='final'){if(special?.(3))specter(g,special(3),tx,-150,460,pulse(age+.12,1.15),t,'sword');else{path(g,[[tx,-350],[tx,15]],42,INK,pulse(age,.85));path(g,[[tx,-350],[tx,15]],13,C,pulse(age,.85));}}
   impact(g,tx,-120,age,atlas,1.8);ring(g,tx,0,80+Math.max(0,age)*220,25+Math.max(0,age)*50,0,C,pulse(age,1.2));
  }
  g.restore();return true;
 }
 window.martialVfx=Object.freeze({draw,stats:()=>({calls,last})});
})();
