'use strict';
// Shared, visual-only spirit renderer. The same atlas and articulated poses are
// used by actual hunts, absorption, and the isolated animation room.
(()=>{
 if(window.beastVisual)return;
 const cap=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=cap(v);return v*v*(3-2*v);},mix=(a,b,p)=>a+(b-a)*p,TAU=Math.PI*2;
 const palette=[['#81d5d2','#c2f4ef'],['#dfb76a','#fff1b5'],['#4aa9e1','#c5f0ff'],['#df5138','#ffce84']],cache=new WeakMap();
 function settings(){return window.artDirection?.settings?.()||{};}
 function rgba(hex,alpha){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${cap(alpha)})`;}
 function glow(g,x,y,r,color,alpha=1){if(r<=0||alpha<=0)return;const fill=g.createRadialGradient(x,y,0,x,y,r);fill.addColorStop(0,rgba(color,alpha));fill.addColorStop(.3,rgba(color,alpha*.46));fill.addColorStop(1,rgba(color,0));g.fillStyle=fill;g.fillRect(x-r,y-r,r*2,r*2);}
 // Cached, irregular pigment clouds give the effects a filled silhouette. No
 // wire circles are used as a substitute for water, fire, dust, or spirit mass.
 const vaporCache=new Map(),hash=n=>{const v=Math.sin(n*127.17+19.73)*43758.5453;return v-Math.floor(v);};
 function material(g,index,x,y,w,h,p=0,alpha=1,angle=0,flip=1){
  const source=window.gameArt?.spiritFx?.(index)||(typeof tile==='function'?tile('spiritMaterials',2,2,index):null);if(!source||w<=0||h<=0||alpha<=0)return false;
  g.save();g.globalAlpha*=cap(alpha);g.translate(x,y);g.rotate(angle);g.scale(flip,1);
  // Fine strip deformation preserves painted detail while the edge breathes,
  // stretches, and tears with the release. Atlas tiles stay editable in admin.
  const rows=18;for(let j=0;j<rows;j++){const q=j/rows,sy=q*source.height,sh=source.height/rows,sway=Math.sin(q*8-p*9)*w*.016*Math.sin(q*Math.PI),stretch=1+Math.sin(p*5+q*6)*.018;g.drawImage(source,0,sy,source.width,sh,-w*.5*stretch+sway,-h*.5+q*h,w*stretch,h/rows+.8);}g.restore();return true;
 }
 function vapor(color){
  if(vaporCache.has(color))return vaporCache.get(color);const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d');
  for(let j=0;j<38;j++){const a=hash(j+2)*TAU,r=Math.sqrt(hash(j+51))*48,x=80+Math.cos(a)*r,y=80+Math.sin(a)*r*.75,size=18+hash(j+82)*25,gr=g.createRadialGradient(x-size*.17,y-size*.20,0,x,y,size);gr.addColorStop(0,rgba(color,.17+hash(j+7)*.14));gr.addColorStop(.48,rgba(color,.12));gr.addColorStop(1,rgba(color,0));g.fillStyle=gr;g.fillRect(x-size,y-size,size*2,size*2);}
  vaporCache.set(color,c);return c;
 }
 function plume(g,x,y,w,h,color,alpha=1,angle=0){if(w<=0||h<=0||alpha<=0)return;g.save();g.globalAlpha*=cap(alpha);g.translate(x,y);g.rotate(angle);g.drawImage(vapor(color),-w*.5,-h*.5,w,h);g.restore();}
 function shard(g,x,y,w,h,color,angle=0,alpha=1){
  if(w<=0||h<=0||alpha<=0)return;g.save();g.globalAlpha*=cap(alpha);g.translate(x,y);g.rotate(angle);const gr=g.createLinearGradient(-w,0,w,0);gr.addColorStop(0,'#12282f');gr.addColorStop(.44,color);gr.addColorStop(.55,'#e3ffff');gr.addColorStop(1,rgba(color,.45));g.fillStyle=gr;g.beginPath();g.moveTo(0,-h);g.lineTo(w*.48,-h*.15);g.lineTo(w*.30,h*.22);g.lineTo(-w*.45,h*.12);g.closePath();g.fill();g.fillStyle=rgba('#efffff',.42);g.beginPath();g.moveTo(0,-h);g.lineTo(0,h*.14);g.lineTo(-w*.45,h*.12);g.closePath();g.fill();g.restore();
 }
 function dust(g,x,y,r,p,color='#a29175',alpha=1){
  p=cap(p);if(p<=0||p>=1)return;const fade=Math.sin(p*Math.PI)*alpha;
  for(let j=0;j<11;j++){const a=j*2.399,reach=r*(.18+p*(.52+hash(j+3)*.45)),xx=x+Math.cos(a)*reach,yy=y+Math.sin(a)*reach*.16-r*Math.sin(p*Math.PI)*(.025+hash(j+7)*.07);plume(g,xx,yy,r*(.24+p*.30),r*(.10+p*.14),j%3?color:'#192129',fade*(j%3?.64:.40),a*.11);}
  for(let j=0;j<13;j++){const a=j*2.399+.2,d=r*(.12+p*.76),xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d*.16-Math.sin(p*Math.PI)*r*(.04+hash(j)*.16);g.save();g.globalAlpha*=fade*.7;g.translate(xx,yy);g.rotate(a+p*4);g.fillStyle=j%3?'#344047':'#7f8b8a';g.beginPath();g.moveTo(-r*.009,-r*.007);g.lineTo(r*.013,-r*.004);g.lineTo(r*.008,r*.010);g.lineTo(-r*.008,r*.005);g.closePath();g.fill();g.restore();}
 }
 function flare(g,x,y,r,p,color,bright){
  p=cap(p);if(p<=0||p>=1)return;const fade=Math.sin(p*Math.PI);glow(g,x,y,r*.85,bright,fade*.24);
  for(let j=0;j<9;j++){const a=j*2.399,reach=r*(.12+p*.56);plume(g,x+Math.cos(a)*reach,y+Math.sin(a)*reach*.65,r*(.36+p*.25),r*(.28+p*.3),j%3?color:'#17242b',fade*(j%3?.80:.48),a);}
  for(let j=0;j<22;j++){const a=j*2.399+.4,radius=r*p*(.35+hash(j+17)*.78),s=r*(.006+hash(j+11)*.013)*(1-p*.5);g.fillStyle=rgba(j%4?bright:color,fade*.86);g.beginPath();g.ellipse(x+Math.cos(a)*radius,y+Math.sin(a)*radius*.67+r*p*p*.22,s,s*(.5+hash(j+2)),a,0,TAU);g.fill();}
 }
 function flame(g,x,y,w,h,color,bright,bend=0,alpha=1){
  if(alpha<=0||w<=0||h<=0)return;g.save();g.globalAlpha*=cap(alpha);g.translate(x,y);const gr=g.createLinearGradient(0,0,bend,-h);gr.addColorStop(0,rgba(color,.08));gr.addColorStop(.22,rgba(color,.84));gr.addColorStop(.65,bright);gr.addColorStop(1,rgba(color,0));g.fillStyle=gr;g.beginPath();g.moveTo(-w*.52,0);g.bezierCurveTo(-w*.85,-h*.33,bend-w*.23,-h*.57,bend,-h);g.bezierCurveTo(bend+w*.08,-h*.40,w*.70,-h*.39,w*.42,0);g.closePath();g.fill();g.fillStyle=rgba(bright,.63);g.beginPath();g.moveTo(-w*.15,-h*.05);g.bezierCurveTo(-w*.30,-h*.22,bend*.5-w*.06,-h*.42,bend*.65,-h*.65);g.bezierCurveTo(bend*.4+w*.15,-h*.30,w*.18,-h*.14,w*.10,-h*.06);g.closePath();g.fill();g.restore();
 }
 function water(g,x,tx,y,h,p,alpha=1){
  if(p<=0||alpha<=0)return;const front=mix(x,tx,smooth(p)),direction=tx>x?1:-1,width=Math.max(h*.20,Math.abs(front-x)),wave=h*(.10+.12*Math.sin(p*Math.PI));g.save();g.globalAlpha*=cap(alpha);g.translate(front,y);g.scale(direction,1);const gr=g.createLinearGradient(0,-wave*1.7,0,12);gr.addColorStop(0,'#d5fff8');gr.addColorStop(.16,'#8ed8d3');gr.addColorStop(.40,'#286e79');gr.addColorStop(1,'#112f3d');g.fillStyle=gr;g.beginPath();g.moveTo(-width,4);g.bezierCurveTo(-width*.66,-wave*.5,-wave*.9,-wave*.45,-wave*.38,-wave*.92);g.bezierCurveTo(wave*.20,-wave*1.55,wave*.53,-wave*1.15,wave*.24,-wave*.65);g.bezierCurveTo(wave*.18,-wave*1.06,-wave*.08,-wave*.93,-wave*.09,-wave*.58);g.bezierCurveTo(wave*.22,-wave*.3,wave*.30,-wave*.08,wave*.4,7);g.closePath();g.fill();
  for(let j=0;j<8;j++){const q=j/7,xx=-width*q+Math.sin(j*2.3+p*10)*h*.02,yy=-wave*(.18+Math.sin(q*Math.PI)*.28),s=h*(.014+hash(j)*.016);g.fillStyle=rgba('#cafffa',.55-q*.34);g.beginPath();g.ellipse(xx,yy,s*1.9,s*.52,-.16,0,TAU);g.fill();}g.restore();plume(g,front,y-wave*.7,h*.28,h*.23,'#b8e7e1',alpha*.56,-direction*.35);
 }
 function prepare(atlas,index){
  if(!atlas?.complete||!atlas.naturalWidth)return null;let group=cache.get(atlas);const signature=[atlas.currentSrc||atlas.src,atlas.naturalWidth,atlas.naturalHeight].join(':');
  if(!group||group.signature!==signature){group={signature,tiles:[]};cache.set(atlas,group);}if(group.tiles[index])return group.tiles[index];
  const cw=Math.floor(atlas.naturalWidth/4),ch=atlas.naturalHeight,raw=document.createElement('canvas');raw.width=cw;raw.height=ch;const rg=raw.getContext('2d',{willReadFrequently:true});rg.drawImage(atlas,index*atlas.naturalWidth/4,0,atlas.naturalWidth/4,ch,0,0,cw,ch);
  let x0=0,y0=0,x1=cw-1,y1=ch-1,px=null;
  try{px=rg.getImageData(0,0,cw,ch);x0=cw;y0=ch;x1=0;y1=0;for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const at=(y*cw+x)*4;if(px.data[at+3]>70){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}else if(px.data[at+3]<12)px.data[at+3]=0;}rg.putImageData(px,0,0);}catch{}
  if(x1<=x0||y1<=y0){x0=0;y0=0;x1=cw-1;y1=ch-1;}
  const sprite=document.createElement('canvas');sprite.width=x1-x0+1;sprite.height=y1-y0+1;sprite.getContext('2d').drawImage(raw,x0,y0,sprite.width,sprite.height,0,0,sprite.width,sprite.height);
  const columns=15,rows=22,vertices=[],cells=[];for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++)vertices.push({x:x/columns,y:y/rows});
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
   let visible=!px;if(px){const xa=Math.max(0,Math.floor(x/columns*sprite.width)+x0-2),xb=Math.min(cw-1,Math.ceil((x+1)/columns*sprite.width)+x0+2),ya=Math.max(0,Math.floor(y/rows*sprite.height)+y0-2),yb=Math.min(ch-1,Math.ceil((y+1)/rows*sprite.height)+y0+2);for(let yy=ya;yy<=yb&&!visible;yy+=2)for(let xx=xa;xx<=xb;xx+=2)if(px.data[(yy*cw+xx)*4+3]>12){visible=true;break;}}
   if(visible){const a=y*(columns+1)+x,b=a+1,c=a+columns+1,d=c+1;cells.push([a,b,d],[a,d,c]);}
  }
  const layer=document.createElement('canvas'),ratio=sprite.width/sprite.height;layer.width=Math.ceil(ratio*512+210);layer.height=730;
  const eyes=[[[.105,.43],[.46,.25]],[[.18,.22]],[[.18,.16]],[[.70,.19]]][index].map(([x,y])=>({x:(x*cw-x0)/sprite.width,y:(y*ch-y0)/sprite.height}));
  return group.tiles[index]={sprite,ratio,vertices,cells,layer,eyes,source:{x:x0,y:y0,width:sprite.width,height:sprite.height}};
 }
 function turn(p,ox,oy,a,w=1){const x=p.x-ox,y=p.y-oy;return {x:p.x+(ox+x*Math.cos(a)-y*Math.sin(a)-p.x)*w,y:p.y+(oy+x*Math.sin(a)+y*Math.cos(a)-p.y)*w};}
 function motion(index,time,phase,phaseT){
  const windup=phase==='telegraph'?smooth(phaseT/[1.35,.95,1.25,1.25][index]):0,release=phase==='strike'?Math.sin(cap(phaseT/.60)*Math.PI):0,recover=phase==='recover'?1-smooth(phaseT/[1.1,.75,.9,1.0][index]):0;
  return {windup,release,recover,lean:[.035,.08,.10,.10][index]*windup+[-.065,-.14,-.10,-.20][index]*release+[.025,.025,.03,-.035][index]*recover,lift:[0,.025,.035,.065][index]*windup+[0,.025,.018,.025][index]*release,settle:phase==='strike'?Math.sin(cap((phaseT-.18)/.42)*Math.PI):0};
 }
 function pose(index,q,time,phase,phaseT){
  const m=motion(index,time,phase,phaseT);let p={...q};const tell=m.windup,hit=m.release,recover=m.recover,run=phase==='approach'?1:0,breath=Math.sin(time*1.8),stride=Math.sin(time*(index===0?3.2:5.6));
  const root=1-smooth((q.y-.72)/.28);p.x+=(q.x-.48)*breath*.012*root;p.y+=breath*.008*root;
  if(index===0){
   p.y+=tell*.055*root-hit*.045*root+recover*.015*root;p.x+=tell*.025*root-hit*.070*root;
   const head=(1-smooth((q.x-.27)/.15))*smooth((q.y-.20)/.15)*(1-smooth((q.y-.63)/.16));p=turn(p,.32,.55,-tell*.20+hit*.31+Math.sin(time*2.3)*.018,head);
   const snake=(1-smooth((q.y-.27)/.22))*smooth((q.x-.26)/.22);p.x+=snake*(Math.sin(time*2.1+q.y*5)*.022+tell*.045-hit*.075);p.y+=snake*(Math.sin(time*2.1)*.016-tell*.025+hit*.035);
   const foot=smooth((q.y-.76)/.20),side=Math.sin(q.x*13+time*3.2);p.x+=foot*(side*.030*run+(q.x<.4?-.035:.018)*hit);p.y-=foot*(Math.max(0,side)*.035*run+tell*.02*(q.x<.4?1:0));
  }else if(index===1){
   const head=1-smooth((q.y-.29)/.19);p=turn(p,.48,.41,tell*.20-hit*.34+Math.sin(time*1.7)*.018,head);p.x+=tell*.03*root-hit*.095*root;p.y+=tell*.015*root-hit*.025*root;
   const leg=smooth((q.y-.56)/.40),side=q.x<.46?1:-1,swing=Math.sin(time*5.6+side*1.4);p.x+=leg*(swing*.050*run+(q.x<.46?-.10:.065)*hit+tell*(q.x<.46?.065:-.018));p.y-=leg*(Math.max(0,swing)*.065*run+(q.x<.46?1:.35)*tell*.08+hit*.035);
   const mane=smooth((q.x-.60)/.25)*(1-smooth((q.y-.72)/.2));p.x+=(Math.sin(time*3.4+q.y*8)*.025+hit*.075-tell*.02)*mane;
  }else if(index===2){
   p.x+=Math.sin(q.y*TAU*1.3-time*2.0)*(.018+q.y*.04)*(1+tell*.8);p.y+=Math.cos(q.x*6+time*1.6)*.017;
   p=turn(p,.47,.31,tell*.18-hit*.31,(1-smooth((q.y-.24)/.2)));p.x+=(tell*.055-hit*.13)*(1-smooth((q.y-.38)/.4));
   const tail=smooth((q.y-.55)/.42);p.x+=(Math.sin(time*3.1-q.y*9)*.052+Math.sin(q.y*7)*tell*.06-hit*.035)*tail;
  }else{
   const wing=smooth((Math.abs(q.x-.5)-.10)/.32)*(1-smooth((q.y-.52)/.17)),flap=Math.sin(time*(phase==='approach'?5.4:3.4));
   p.x+=(q.x-.5)*(flap*.22+tell*.11-hit*.36)*wing;p.y-=(flap*.065+tell*.075-hit*.15)*wing;p.y+=tell*.01-hit*.07;
   const tail=smooth((q.y-.52)/.45);p.x+=(Math.sin(time*2.7-q.y*8)*.046+hit*.055)*tail;p.y+=(Math.sin(time*2.1+q.x*5)*.021+hit*.05)*tail;
   p=turn(p,.53,.33,Math.sin(time*1.7)*.025-hit*.21+tell*.08,1-smooth((q.y-.25)/.14));
  }
  if(phase==='fallen'){
   const body=1-smooth((q.y-.66)/.31);p.y+=body*(index===1?.10:.055);
   if(index<2){const head=index===0?(1-smooth((q.x-.26)/.16))*(1-smooth((q.y-.60)/.18)):1-smooth((q.y-.31)/.18);p=turn(p,index===0?.31:.47,index===0?.55:.41,index===0?-.12:-.17,head);const knees=smooth((q.y-.55)/.18)*(1-smooth((q.y-.84)/.15));p.x+=(q.x<.48?.025:-.025)*knees;}
   else if(index===2){p.x+=Math.sin(q.y*6.2)*.025;}
   else {const wing=smooth((Math.abs(q.x-.5)-.10)/.32)*(1-smooth((q.y-.52)/.17));p.x-=(q.x-.5)*wing*.18;p.y+=wing*.07;}
  }
  return p;
 }
 function triangle(g,image,source,dest){
  const [a,b,c]=source,[A,B,C]=dest,det=(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y);if(Math.abs(det)<1e-8)return;
  const aa=((B.x-A.x)*(c.y-a.y)-(C.x-A.x)*(b.y-a.y))/det,ab=((C.x-A.x)*(b.x-a.x)-(B.x-A.x)*(c.x-a.x))/det,ba=((B.y-A.y)*(c.y-a.y)-(C.y-A.y)*(b.y-a.y))/det,bb=((C.y-A.y)*(b.x-a.x)-(B.y-A.y)*(c.x-a.x))/det;
  const cx=(A.x+B.x+C.x)/3,cy=(A.y+B.y+C.y)/3,expand=p=>{const dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy)||1;return {x:p.x+dx/d*.28,y:p.y+dy/d*.28};},clip=[A,B,C].map(expand);
  g.save();g.beginPath();g.moveTo(clip[0].x,clip[0].y);g.lineTo(clip[1].x,clip[1].y);g.lineTo(clip[2].x,clip[2].y);g.closePath();g.clip();g.transform(aa,ba,ab,bb,A.x-aa*a.x-ab*a.y,A.y-ba*a.x-bb*a.y);g.drawImage(image,0,0);g.restore();
 }
 function draw(g,atlas,index,o={}){
  const tile=prepare(atlas,index);if(!tile)return false;const cfg=settings(),scale=cap(Number(cfg.beastScale)||1,.25,2.5),time=(o.time||0)*(Number(cfg.effectSpeed)||1),phase=o.phase||'idle',phaseT=o.phaseT||0;
  const height=(o.height||360)*scale,x=o.x||0,ground=o.ground||0,m=motion(index,time,phase,phaseT),attack=m.release,depth=1+attack*.055,hover=(index>1&&phase!=='fallen'?Math.sin(time*1.8+index)*height*.014:0)-m.lift*height;
  const layer=tile.layer,cg=layer.getContext('2d'),ox=layer.width*.5,oy=630;cg.clearRect(0,0,layer.width,layer.height);
  const destinations=tile.vertices.map(q=>{const p=pose(index,q,time,phase,phaseT);return {x:ox+(p.x-.5)*tile.ratio*512,y:oy+(p.y-1)*512};}),sources=tile.vertices.map(q=>({x:q.x*tile.sprite.width,y:q.y*tile.sprite.height}));
  for(const ids of tile.cells)triangle(cg,tile.sprite,ids.map(i=>sources[i]),ids.map(i=>destinations[i]));
  cg.globalCompositeOperation='source-atop';const shade=cg.createLinearGradient(0,0,layer.width,0);shade.addColorStop(0,'rgba(1,7,15,.22)');shade.addColorStop(.36,'rgba(2,7,12,0)');shade.addColorStop(.78,'rgba(2,7,12,.10)');shade.addColorStop(1,'rgba(1,4,12,.47)');cg.fillStyle=shade;cg.fillRect(0,0,layer.width,layer.height);
  const light=cg.createRadialGradient(ox-95,160,20,ox-95,160,400);light.addColorStop(0,rgba(palette[index][1],.09+attack*.06));light.addColorStop(1,rgba(palette[index][1],0));cg.fillStyle=light;cg.fillRect(0,0,layer.width,layer.height);cg.globalCompositeOperation='source-over';
  for(const eye of tile.eyes){const p=pose(index,eye,time,phase,phaseT);glow(cg,ox+(p.x-.5)*tile.ratio*512,oy+(p.y-1)*512,5+attack*4,palette[index][1],.65);}
  g.save();g.globalAlpha*=cap(o.alpha??1);const spread=height*tile.ratio*.37;g.save();g.translate(x,ground+3);g.scale(1,.18);const shadow=g.createRadialGradient(0,0,0,0,0,Math.max(4,spread));shadow.addColorStop(0,'rgba(0,0,0,.62)');shadow.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=shadow;g.beginPath();g.arc(0,0,Math.max(4,spread),0,TAU);g.fill();g.restore();
  glow(g,x,ground-height*.45,height*.6,palette[index][0],.045+attack*.035);g.translate(x,ground+hover);g.scale((o.facing===1?-1:1)*(index===3?-1:1)*depth,depth);g.rotate((o.rotation||0)+m.lean*.40);if(o.flash)g.filter='brightness(1.3)';g.drawImage(layer,-ox/512*height,-oy/512*height,layer.width/512*height,layer.height/512*height);g.restore();
  if(phase==='strike'&&index<2)dust(g,x-height*.12,ground+3,height*.55,cap((phaseT-.13)/.55),index?'#baa67c':'#4d777b',.48);
  return {height:height*depth,width:height*tile.ratio*depth,ground,phase,triangles:tile.cells.length,motion:m};
 }
 function absorb(g,o){
  const index=o.index||0,p=cap(o.progress),back=o.layer==='back',color=palette[index][0],bright=palette[index][1],x=o.x,ground=o.ground,height=o.height||250,cy=ground-height*.62-(o.lift||0),sourceX=o.sourceX??x+height,sourceY=o.sourceY??ground-height*.50,fade=Math.min(1,p*10,(1-p)*9),transfer=smooth((p-.22)/.48),collapse=smooth((p-.66)/.16),spin=p*TAU*2.2;
  g.save();const cfg=settings(),effectScale=cap(Number(cfg.effectScale)||1,.25,2.5);g.translate(x,ground);g.scale(effectScale,effectScale);g.translate(-x,-ground);g.globalAlpha*=fade*(Number(cfg.effectBrightness)||1);
  if(back){glow(g,x,cy,height*.75,color,.16*transfer);plume(g,x,cy,height*.72,height*1.20,color,transfer*.48,Math.sin(spin)*.12);plume(g,x,ground+5,height*.88,height*.19,'#111c25',transfer*.85);}
  if(p<.34&&!back){const q=smooth((p-.04)/.26),sy=sourceY-height*.30*q;plume(g,sourceX,sy,height*.25,height*.31,color,.92,-spin*.3);glow(g,sourceX,sy,height*(.07+.012*Math.sin(p*55)),bright,.64);for(let j=0;j<8;j++){const a=j*2.399,r=height*(.04+.10*(1-q));shard(g,sourceX+Math.cos(a)*r,sy+Math.sin(a)*r,height*.022,height*.045,color,a+spin,.68);}}
  // Packed mist and solid soul fragments travel from the defeated beast into
  // the body. Each fragment has a real curved path, depth, and trailing mass.
  if(p>.16&&p<.86)for(let j=0;j<18;j++){
   const offset=j/18,cycle=(p-.16)*2.9+offset*.9,u=cap(cycle),angle=spin+offset*TAU,z=Math.sin(angle);if((z<0)!==back)continue;
   const inward=smooth((p-.58)/.23),orbit=height*(.30*(1-collapse)+.02),hx=x+Math.cos(angle)*orbit,hy=cy+(offset-.5)*height*.55*(1-collapse),travel=smooth(u),px=mix(sourceX,hx,travel),py=mix(sourceY-height*.24,hy,travel)-Math.sin(travel*Math.PI)*height*(.22+offset*.2),depth=.78+z*.20,tailAngle=Math.atan2(hy-sourceY,hx-sourceX),alpha=Math.sin(cap((p-.16)/.72)*Math.PI);
   plume(g,px,py,height*(.13-inward*.055)*depth,height*(.09-inward*.03)*depth,color,alpha*.62,tailAngle+angle*.12);if(j%3===0)shard(g,px,py,height*.014*depth,height*.025*depth,bright,angle,alpha*.8);glow(g,px,py,height*.013*depth,bright,alpha*.34);
  }
  if(!back&&p>.20&&p<.78){const q=smooth((p-.20)/.58),px=mix(sourceX,x,q),py=mix(sourceY-height*.25,cy,q)-Math.sin(q*Math.PI)*height*.30,angle=Math.atan2(cy-sourceY,x-sourceX);material(g,index,px,py,height*(.52-q*.30),height*(.34-q*.19),p*9,Math.sin(q*Math.PI)*.78,angle);}
  if(!back&&p>.66){const q=cap((p-.66)/.25);plume(g,x,cy,height*(.26*(1-q)+.06),height*(.34*(1-q)+.10),color,1-q);glow(g,x,cy,height*(.07+.10*Math.sin(q*Math.PI)),bright,(1-q)*.65);if(q>.42)flare(g,x,cy,height*.44,cap((q-.42)/.58),color,bright);}
  if(!back&&p>.80){const q=cap((p-.80)/.19);dust(g,x,ground+4,height*1.1,q,color,.76);for(let j=0;j<9;j++){const a=j*2.399,xx=x+Math.cos(a)*height*q*.48,yy=cy+Math.sin(a)*height*q*.42;plume(g,xx,yy,height*.15,height*.17,bright,(1-q)*.22,a);}}
  g.restore();
 }
 function ritualPose(progress){const p=cap(progress),rise=smooth((p-.16)/.20),descent=smooth((p-.72)/.16),crouch=smooth(p/.12)*(1-smooth((p-.14)/.08))*.065+Math.sin(cap((p-.87)/.11)*Math.PI)*.035;return {lift:rise*(1-descent)*.20,crouch,torso:-.035*(1-rise)+.018*rise,arms:rise*(1-descent),landing:smooth((p-.85)/.10)};}
 function rebirth(g,o){
  const p=cap(o.progress),x=o.x,ground=o.ground,h=o.height||260,back=o.layer==='back',pose=ritualPose(p),cy=ground-h*(.58+pose.lift),fade=Math.min(1,p*9,(1-p)*9),white='#d2ecf3',red='#bd354a';
  g.save();const cfg=settings(),effectScale=cap(Number(cfg.effectScale)||1,.25,2.5);g.translate(x,ground);g.scale(effectScale,effectScale);g.translate(-x,-ground);g.globalAlpha*=fade*(Number(cfg.effectBrightness)||1);
  if(back){glow(g,x,cy,h*.8,p<.55?red:white,.11);for(let j=0;j<5;j++){const a=p*5+j*2.1;plume(g,x+Math.sin(a)*h*.16,cy+(j-2)*h*.19,h*.50,h*.48,p<.55?'#481b2d':'#8fbbca',pose.arms*.45,a*.08);}plume(g,x,ground+2,h*.95,h*.17,'#171d25',pose.arms*.8);}
  else{
   const shed=Math.sin(cap((p-.24)/.43)*Math.PI);for(let i=0;i<32;i++){const a=i*2.399+p*1.8,q=cap((p-.24-i%5*.012)/.43),rr=h*(.08+q*.58),px=x+Math.cos(a)*rr,py=cy+(i%7-3)*h*.07-q*h*.35;g.save();g.translate(px,py);g.rotate(a+q*4);g.fillStyle=rgba(i%3?'#441321':red,shed*.7);g.strokeStyle=rgba('#c76871',shed*.6);g.beginPath();g.moveTo(-h*.010,-h*.026);g.lineTo(h*.014,-h*.006);g.lineTo(h*.007,h*.024);g.lineTo(-h*.006,h*.011);g.closePath();g.fill();g.stroke();g.restore();}
   if(p>.48)for(let i=0;i<45;i++){const q=(p*1.2+i/45)%1,a=i*2.399+p*3,rr=h*(.09+(1-q)*.27),px=x+Math.cos(a)*rr,py=ground-h*(.1+q*1.22+pose.lift);glow(g,px,py,h*.010,white,Math.sin(q*Math.PI)*cap((p-.48)*4)*.48);}
   if(p>.85){const q=cap((p-.85)/.13);dust(g,x,ground+4,h*1.35,q,'#a1b7bb',.9);flare(g,x,cy,h*.64,q,red,white);}
  }
  g.restore();return pose;
 }
 function bolt(g,x,y,tx,ty,color,alpha,seed=0){
  const points=[],length=Math.hypot(tx-x,ty-y),base=cap(length*.017,3,12);for(let j=0;j<=18;j++){const q=j/18,w=Math.sin(q*Math.PI);points.push([mix(x,tx,q)+(hash(j*3.1+seed*.79)-.5)*length*.10*w,mix(y,ty,Math.pow(q,.94))]);}
  g.save();g.globalAlpha*=cap(alpha);for(let layer=0;layer<2;layer++){g.fillStyle=layer?'#e9fdff':color;g.shadowColor=color;g.shadowBlur=layer?7:22;g.beginPath();for(let j=0;j<points.length;j++){const width=base*(layer?.20:1)*(1-j/points.length*.65),p=points[j];j?g.lineTo(p[0]-width,p[1]):g.moveTo(p[0]-width,p[1]);}for(let j=points.length-1;j>=0;j--){const width=base*(layer?.20:1)*(1-j/points.length*.65),p=points[j];g.lineTo(p[0]+width,p[1]);}g.closePath();g.fill();}g.shadowBlur=0;
  for(let j=0;j<3;j++){const p=points[3+j*2],side=(j+seed)%2?1:-1,w=base*.42;g.fillStyle=rgba(color,.75);g.beginPath();g.moveTo(p[0]-w,p[1]);g.lineTo(p[0]+side*length*.10,p[1]+length*.06);g.lineTo(p[0]+side*length*.04,p[1]+length*.09);g.lineTo(p[0]+side*length*.15,p[1]+length*.17);g.lineTo(p[0]+side*length*.06,p[1]+length*.085);g.lineTo(p[0]+side*length*.12,p[1]+length*.055);g.lineTo(p[0]+w,p[1]);g.closePath();g.fill();}g.restore();
 }
 function attack(g,o){
  const i=o.index||0,phase=o.phase||'telegraph',t=Math.max(0,o.phaseT||0),time=o.time||0,x=o.x,tx=o.targetX??x-170,ground=o.ground,h=o.height||320,back=o.layer==='back',color=palette[i][0],bright=palette[i][1],cfg=settings(),sc=cap(Number(cfg.effectScale)||1,.25,2.5);
  const tell=phase==='telegraph',strike=phase==='strike',recover=phase==='recover',p=cap(t/.60),strength=tell?cap(t/.8):strike?Math.sin(Math.max(.04,p)*Math.PI):recover?Math.max(0,1-t/.8)*.45:0;
  if(!strength)return;g.save();g.globalAlpha*=strength*(Number(cfg.effectBrightness)||1);g.translate(tx,ground);g.scale(sc,sc);g.translate(-tx,-ground);
  if(back){
   glow(g,x,ground-h*.53,h*.48,color,tell?.08:.13);plume(g,tx,ground+4,h*(tell?.70:.95),h*.15,'#13232b',.84);plume(g,tx,ground-6,h*(tell?.55:.85),h*.14,color,tell?.25:.45);
   if(tell){for(let j=0;j<5;j++){const a=j*2.399+time*.4;plume(g,tx+Math.cos(a)*h*.23,ground-h*.03-j%2*h*.016,h*.20,h*.10,color,.28,a*.1);}glow(g,tx,ground-4,h*.25,color,.12);}
   if(strike)dust(g,tx,ground+4,h*.88,cap((t-.13)/.48),i===3?'#6e3830':i===1?'#a69370':'#5b7c85',.86);
   if(recover)dust(g,tx,ground+4,h,cap(.35+t*.72),i===3?'#4e2c27':'#606f71',.55);
  }else if(i===0){
   if(tell){for(let j=0;j<8;j++){const a=j*2.399,xx=x+Math.cos(a)*h*.25,yy=ground-h*.14+Math.sin(a)*h*.08;shard(g,xx,yy,h*.032,h*(.05+.04*strength),color,a*.07,.6);}plume(g,x-h*.20,ground-h*.28,h*.35,h*.23,color,.40);}
   if(strike){const q=cap(t/.24),blast=cap((t-.16)/.44),dir=tx<x?-1:1,w=h*(.50+p*.24),painted=material(g,0,mix(x-h*.18,tx-dir*w*.22,smooth(q)),ground-h*.23,w,h*(.24+q*.31),time,.94,0,dir);water(g,x-h*.18,tx,ground,h,q,(painted?.20:1)*(1-p*.35));for(let j=0;j<18;j++){const a=j*2.399,range=h*(.06+blast*(.18+hash(j)*.30)),xx=tx+Math.cos(a)*range,yy=ground-h*.03-Math.sin(blast*Math.PI)*h*(.12+hash(j+7)*.28)+Math.sin(a)*range*.16;shard(g,xx,yy,h*(.015+hash(j)*.025),h*(.04+hash(j+5)*.09),j%3?color:bright,a*blast,.7*(1-blast*.65));}flare(g,tx,ground-h*.12,h*.32,blast,color,bright);}
   if(recover)plume(g,tx,ground-h*.08,h*.9,h*.22,'#9dcac8',.48,-.1);
  }else if(i===1){
   if(tell){plume(g,x-h*.22,ground-h*.75,h*.22,h*.35,color,.52,-.3);for(let j=0;j<6;j++){const q=(time*.7+j/6)%1;flame(g,x-h*.13+Math.sin(j*3.2)*h*.13,ground-h*(.18+q*.3),h*.028,h*.16,color,bright,-h*.04,.50*(1-q));}}
   if(strike){const drive=cap(t/.24),cx=mix(x-h*.14,tx,drive),dir=tx<x?-1:1,w=h*.85,painted=material(g,1,mix(x-h*.10,tx-dir*w*.28,smooth(drive)),ground-h*.32,w,h*.61,time,.88,0,dir);for(let j=0;j<8;j++){const q=j/7,xx=mix(x+h*.25,cx,q),yy=ground-h*(.22+Math.sin(q*Math.PI)*.16);plume(g,xx,yy,h*(.24-q*.10),h*.23,color,.22+q*.20,.2);if(!painted){g.save();g.translate(xx,yy);g.rotate(-Math.PI*.48);flame(g,0,0,h*.08,h*.28,color,bright,h*.06,.42+q*.20);g.restore();}}if(t>.13){bolt(g,cx-h*.02,ground-h*.50,cx-h*.10,ground-h*.04,bright,painted?.28:.72,Math.floor(t*20));flare(g,tx,ground-h*.22,h*.46,cap((t-.12)/.48),color,bright);}}
   if(recover)plume(g,tx,ground-h*.10,h*.70,h*.24,'#a08e65',.45,.12);
  }else if(i===2){
   const mx=x-h*.25,my=ground-h*.80;
   if(tell){for(let j=0;j<7;j++){const a=j*2.399+time,rr=h*.15*(1-strength*.6);plume(g,mx+Math.cos(a)*rr,my+Math.sin(a)*rr,h*.18,h*.16,j%3?color:'#d8f7ff',.44,a);}glow(g,mx,my,h*.12,bright,.30);plume(g,tx,ground-h*.83,h*.64,h*.25,'#263f62',.65);}
   if(strike){const q=cap(t/.23),endX=mix(mx,tx,smooth(q)),endY=mix(my,ground-h*.14,smooth(q)),angle=Math.atan2(endY-my,endX-mx),distance=Math.hypot(endX-mx,endY-my),painted=material(g,2,(mx+endX)*.5,(my+endY)*.5,distance+h*.25,h*(.23+q*.32),time,.92,angle);if(!painted){g.save();g.translate(mx,my);g.rotate(angle);const gr=g.createLinearGradient(0,0,distance,0);gr.addColorStop(0,rgba('#d9faff',.78));gr.addColorStop(.45,rgba(color,.63));gr.addColorStop(1,rgba('#b9faff',.10));g.fillStyle=gr;g.beginPath();g.moveTo(0,-h*.025);g.bezierCurveTo(distance*.30,-h*.025,distance*.65,-h*.14,distance,-h*.18);g.quadraticCurveTo(distance+h*.07,0,distance,h*.18);g.bezierCurveTo(distance*.65,h*.13,distance*.30,h*.025,0,h*.025);g.closePath();g.fill();g.restore();}for(let j=0;j<7;j++){const u=j/6,xx=mix(mx,endX,u),yy=mix(my,endY,u)+Math.sin(j*2.4-time*9)*h*.035;plume(g,xx,yy,h*(.13+u*.19),h*(.12+u*.18),j%3?color:'#e1faff',painted?.25:.57,angle+Math.sin(j)*.3);}if(t>.14){const pulse=.35+.65*Math.pow(Math.sin(t*42),2);for(let j=0;j<2;j++)bolt(g,tx+(j-.5)*h*.19,ground-h*(.65+j%2*.20),tx+(j-.5)*h*.13,ground-h*.04,color,pulse*(painted?.48:.75),j+Math.floor(t*18));flare(g,tx,ground-h*.10,h*.47,cap((t-.14)/.46),color,bright);}}
   if(recover)plume(g,tx,ground-h*.18,h*.82,h*.45,'#5e9caf',.58,-.2);
  }else{
   if(tell){for(let j=0;j<9;j++){const a=j*2.399,xx=x+Math.cos(a)*h*.34,yy=ground-h*(.42+Math.sin(a)*.23);flame(g,xx,yy,h*.055,h*(.16+.08*strength),color,bright,Math.sin(time*3+j)*h*.05,.58);}plume(g,x,ground-h*.5,h*.6,h*.6,'#7d271e',.48);}
   if(strike){const q=cap((t-.10)/.50),release=cap(t/.24),sx=x-h*.05,sy=ground-h*.70,ex=mix(sx,tx,smooth(release)),ey=mix(sy,ground-h*.12,smooth(release)),angle=Math.atan2(ey-sy,ex-sx),distance=Math.hypot(ex-sx,ey-sy),painted=material(g,3,(sx+ex)*.5,(sy+ey)*.5,distance+h*.25,h*(.25+release*.31),time,.98,angle);for(let j=0;j<9;j++){const off=(j-4)/4,xx=tx+off*h*(.12+q*.28),height=h*(.22+.30*(1-Math.abs(off)))*(1-q*.35);if(!painted)flame(g,xx,ground-h*.02,h*(.075+.025*Math.cos(j)),height,color,j%3?bright:'#ffe4ac',off*h*.25+Math.sin(time*5+j)*h*.04,.90);plume(g,xx,ground-height*.65,h*.19,h*.24,'#8a3028',.54,off*.3);}flare(g,tx,ground-h*.20,h*.52,cap((t-.13)/.47),color,bright);}
   if(recover){for(let j=0;j<7;j++)flame(g,tx+(j-3)*h*.085,ground,h*.05,h*(.12+.10*hash(j)),color,bright,Math.sin(time*4+j)*h*.025,.64);plume(g,tx,ground-h*.25,h*.8,h*.5,'#3f2d30',.75);}
  }
  g.restore();
 }
 function power(g,o){
  const i=o.index||0,p=cap(o.progress),x=o.x,tx=o.targetX??x+200,ground=o.ground,h=o.height||160,back=o.layer==='back',color=palette[i][0],bright=palette[i][1],fade=Math.min(1,p*9,(1-p)*7),cfg=settings(),sc=cap(Number(cfg.effectScale)||1,.25,2.5);
  g.save();g.globalAlpha*=fade*(Number(cfg.effectBrightness)||1);g.translate(x,ground);g.scale(sc,sc);g.translate(-x,-ground);
  if(back){glow(g,x,ground-h*.55,h*1.15,color,.12);plume(g,x,ground+4,h*1.25,h*.28,'#10202a',.72);plume(g,x,ground-h*.4,h*.85,h*1.3,color,.28,-.06);}
  if(i===0){
   // Curved, overlapping scales form a physical shell around the actor.
   for(let j=0;j<17;j++){const row=Math.floor(j/5),col=j%5,a=(col-2)*.46+p*.20,z=Math.cos(a);if((j%2===0)!==back)continue;const xx=x+Math.sin(a)*h*.58,yy=ground-h*(.15+row*.29),size=h*(.095+z*.026);g.save();g.globalAlpha*=.29+z*.18;g.translate(xx,yy);g.rotate((col-2)*.15);const gr=g.createLinearGradient(-size,-size,size,size);gr.addColorStop(0,'#c6fff6');gr.addColorStop(.35,'#398e98');gr.addColorStop(1,'#0a333d');g.fillStyle=gr;g.beginPath();for(let k=0;k<6;k++){const a=k*TAU/6;k?g.lineTo(Math.cos(a)*size,Math.sin(a)*size*1.18):g.moveTo(Math.cos(a)*size,Math.sin(a)*size*1.18);}g.closePath();g.fill();g.restore();}
   if(!back&&o.impact){const q=cap((p-.80)/.20),dir=tx>x?1:-1,w=h*(1.5+q*.9),painted=material(g,0,mix(x,tx-dir*w*.18,smooth(cap(q*2))),ground-h*.57,w,h*1.25,p*8,.95,0,dir);water(g,x,tx,ground,h*1.8,cap(q*2),(painted?.22:1)*(1-q*.4));dust(g,tx,ground,h*2,q,color,.8);for(let j=0;j<12;j++){const a=j*2.399;shard(g,tx+Math.cos(a)*h*q*1.1,ground-Math.sin(q*Math.PI)*h*(.25+hash(j)*.9),h*.045,h*.18,color,a*q,1-q);}flare(g,tx,ground-h*.24,h*1.1,q,color,bright);}
  }else if(i===1){
   if(back){material(g,1,x,ground-h*.56,h*1.7,h*1.36,p*7,.34,-Math.PI*.5);for(let j=0;j<5;j++){const xx=x+(j-2)*h*.14;flame(g,xx,ground,h*.12,h*(.8+.38*hash(j)),color,bright,Math.sin(p*8+j)*h*.10,.25);}}
   else for(let j=0;j<21;j++){const q=(p*1.6+j/21)%1,a=j*2.399+p*2.5,xx=x+Math.cos(a)*h*.46*(1-q*.4),yy=ground-h*q*1.35;g.save();g.translate(xx,yy);g.rotate(a);flame(g,0,0,h*.032,h*.10,color,bright,h*.025,Math.sin(q*Math.PI)*.82);g.restore();if(j%3===0)plume(g,xx,yy,h*.18,h*.20,bright,Math.sin(q*Math.PI)*.32,a);}
  }else if(i===2){
   if(back){plume(g,tx,ground-h*1.8,h*1.8,h*.52,'#244561',.84);plume(g,tx,ground-h*1.7,h*1.2,h*.35,color,.49);}
   else if(p>.20){const q=cap((p-.20)/.74),release=cap((p-.20)/.13),painted=material(g,2,tx,ground-h*.82,h*(1.5+q*1.10),h*(1.65+q*.60),p*8,Math.sin(q*Math.PI)*.92,Math.PI*.5);if(o.impact||p<.34){const pulse=(.3+.7*Math.pow(Math.sin(p*63),2))*(1-smooth((p-.70)/.20));for(let j=0;j<2;j++)bolt(g,tx+(j-.5)*h*.62,ground-h*1.85,tx+(j-.5)*h*.37,ground-h*(1-release)*1.7,color,Math.sin(q*Math.PI)*pulse*(painted?.56:.85),j+Math.floor(p*24));}if(o.impact){flare(g,tx,ground-h*.25,h*1.35,q,color,bright);dust(g,tx,ground,h*1.9,q,'#608a92',.85);for(let j=0;j<10;j++){const a=j*2.399;shard(g,tx+Math.cos(a)*h*q,ground-h*Math.sin(q*Math.PI)*(.16+hash(j)*.6),h*.045,h*.14,color,a*q,1-q);}}}
  }else if(!back){
   const q=cap((p-.20)/.74);if(p<.34){plume(g,x+h*.17,ground-h*.70,h*.40,h*.50,color,.80);glow(g,x+h*.15,ground-h*.75,h*.24,bright,.3);}
   if(o.impact){const dir=tx>x?1:-1,w=h*(2.1+q*1.05),painted=material(g,3,tx-dir*w*.15,ground-h*.67,w,h*(1.70+q*.34),p*8,.97,-dir*.12,dir);for(let j=0;j<9;j++){const off=(j-4)/4,xx=tx+off*h*(.25+q*1.15);if(!painted)flame(g,xx,ground,h*(.16+.05*hash(j)),h*(.65+(1-Math.abs(off))*.95)*(1-q*.32),color,j%2?bright:'#ffdf94',off*h*.52+Math.sin(j+p*8)*h*.12,.92);plume(g,xx,ground-h*.60,h*.45,h*.75,'#6c2824',.6,off*.12);}flare(g,tx,ground-h*.45,h*1.2,q,color,bright);dust(g,tx,ground,h*1.9,q,'#693a2e',.7);}
  }
  g.restore();
 }
 window.beastVisual=Object.freeze({draw,absorb,rebirth,ritualPose,attack,power,colors:palette,clear:atlas=>cache.delete(atlas),version:2,visualRevision:3,motion});
})();
// Design-only catalogue. Combat and absorption scenes are supplied by the stage renderer.
(() => {
  const beasts = [
    { name: '현무', realm: '생사경', power: '방어·반격', skill: '현무반천', description: '공격을 받아낸 뒤 모은 힘을 되돌린다.', color: '#78c5b0' },
    { name: '기린', realm: '생사경', power: '회복·정화', skill: '기린정명', description: '정수의 빛으로 상처와 탁기를 씻는다.', color: '#d8ba79' },
    { name: '청룡', realm: '자연경', power: '뇌격·어검', skill: '청룡뇌검', description: '번개를 두른 검으로 적을 꿰뚫는다.', color: '#78b8e0' },
    { name: '봉황', realm: '자연경', power: '화염·재생', skill: '봉황겁화', description: '불길로 적을 삼키고 생기를 되찾는다.', color: '#ec8b65' }
  ];
  window.beastReviewData = beasts;

  function mount() {
    if(!document.getElementById('stage')||!document.querySelector('aside'))return;
    if (!window.designReady) { window.setTimeout(mount, 80); return; }
    const nav = document.querySelector('nav');
    const aside = document.querySelector('aside');
    if (!nav || !aside || document.getElementById('beasts')) return;

    const navButton = document.createElement('button');
    navButton.dataset.tab = 'beasts';
    navButton.textContent = '신수 도감';
    navButton.onclick = () => window.tab('beasts');
    nav.append(navButton);

    const panel = document.createElement('section');
    panel.id = 'beasts';
    panel.className = 'tab-panel';
    panel.hidden = true;
    panel.innerHTML = `<div class="panel-head"><h2>신수 도감</h2></div>
      <p class="beast-path">토벌 → 정수 흡수 → 무공 계승</p>
      <p class="beast-note">연출 미리보기 · 실제 성장에 반영되지 않음</p>
      <div class="beast-cards">${beasts.map((beast, index) => `<article class="beast-card" style="--beast-color:${beast.color}">
        <div class="beast-art" role="img" aria-label="${beast.name} 원화" data-beast-art="${index}"></div>
        <div class="beast-info"><small>${beast.realm} · ${beast.power}</small><h3>${beast.name}</h3><strong>${beast.skill}</strong><p>${beast.description}</p>
        <div class="beast-actions"><button data-beast-scene="hunt" data-beast-index="${index}">토벌 연출</button><button data-beast-scene="absorb" data-beast-index="${index}">흡수 연출</button><button data-beast-scene="ability" data-beast-index="${index}">능력 연출</button></div></div>
      </article>`).join('')}</div><p id="beastStatus" role="status" aria-live="polite"></p>`;
    aside.append(panel);

    const assetPath = 'assets/beasts-v1.webp';
    const assetUrl = (window.DESIGN_ASSETS || {})[assetPath] || assetPath;
    const atlas = new Image();
    atlas.onload = () => panel.querySelectorAll('[data-beast-art]').forEach((art, index) => {
      art.style.backgroundImage = `url("${assetUrl}")`;
      art.style.backgroundPosition = `${index * 100 / 3}% center`;
      art.classList.add('loaded');
    });
    atlas.onerror = () => panel.querySelectorAll('[data-beast-art]').forEach((art, index) => { art.textContent = beasts[index].name; });
    atlas.src = assetUrl;

    panel.querySelectorAll('[data-beast-scene]').forEach(button => {
      button.onclick = () => {
        const status = document.getElementById('beastStatus');
        if (typeof window.playBeastScene !== 'function') {
          status.textContent = '신수 연출 준비 중';
          return;
        }
        const index = Number(button.dataset.beastIndex);
        window.playBeastScene(button.dataset.beastScene, index);
        status.textContent = beasts[index].name + ' · ' + button.textContent;
        panel.querySelectorAll('.beast-card').forEach((card, cardIndex) => card.classList.toggle('selected', cardIndex === index));
      };
    });
    window.beastReviewReady = true;
  }
  mount();
})();
