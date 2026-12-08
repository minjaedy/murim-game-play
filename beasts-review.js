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
 function ring(g,x,y,r,color,alpha,tilt=.25){if(r<=0||alpha<=0)return;g.save();g.strokeStyle=rgba(color,alpha);g.lineWidth=1.2;g.shadowColor=color;g.shadowBlur=8;g.beginPath();g.ellipse(x,y,r,r*tilt,0,0,TAU);g.stroke();g.restore();}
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
  const layer=document.createElement('canvas'),ratio=sprite.width/sprite.height;layer.width=Math.ceil(ratio*512+110);layer.height=620;
  const eyes=[[[.105,.43],[.46,.25]],[[.18,.22]],[[.18,.16]],[[.70,.19]]][index].map(([x,y])=>({x:(x*cw-x0)/sprite.width,y:(y*ch-y0)/sprite.height}));
  return group.tiles[index]={sprite,ratio,vertices,cells,layer,eyes,source:{x:x0,y:y0,width:sprite.width,height:sprite.height}};
 }
 function turn(p,ox,oy,a,w=1){const x=p.x-ox,y=p.y-oy;return {x:p.x+(ox+x*Math.cos(a)-y*Math.sin(a)-p.x)*w,y:p.y+(oy+x*Math.sin(a)+y*Math.cos(a)-p.y)*w};}
 function pose(index,q,time,phase,phaseT){
  let p={...q};const tell=phase==='telegraph'?smooth(phaseT/1.25):0,hit=phase==='strike'?Math.sin(cap(phaseT/.6)*Math.PI):0,run=phase==='approach'?1:0,breath=Math.sin(time*1.8),stride=Math.sin(time*(index===0?3.2:5.6));
  const root=1-smooth((q.y-.72)/.28);p.x+=(q.x-.48)*breath*.012*root;p.y+=breath*.008*root;
  if(index===0){
   p.y+=tell*.045*root-hit*.025*root;p.x-=hit*.035*root;
   const head=(1-smooth((q.x-.27)/.15))*smooth((q.y-.20)/.15)*(1-smooth((q.y-.63)/.16));p=turn(p,.32,.55,-tell*.10+hit*.16+Math.sin(time*2.3)*.018,head);
   const snake=(1-smooth((q.y-.27)/.22))*smooth((q.x-.26)/.22);p.x+=snake*(Math.sin(time*2.1+q.y*5)*.016-hit*.03);p.y+=snake*Math.sin(time*2.1)*.012;
   const foot=smooth((q.y-.76)/.20),side=Math.sin(q.x*13+time*3.2);p.x+=foot*side*.018*run;p.y-=foot*Math.max(0,side)*.022*run;
  }else if(index===1){
   const head=1-smooth((q.y-.29)/.19);p=turn(p,.48,.41,-tell*.13+hit*.18+Math.sin(time*1.7)*.018,head);p.x-=hit*.055*root;p.y+=tell*.03*root;
   const leg=smooth((q.y-.56)/.40),side=q.x<.46?1:-1,swing=Math.sin(time*5.6+side*1.4);p.x+=leg*swing*.035*run;p.y-=leg*Math.max(0,swing)*.045*run;
   const mane=smooth((q.x-.60)/.25)*(1-smooth((q.y-.72)/.2));p.x+=Math.sin(time*3.4+q.y*8)*.018*mane;
  }else if(index===2){
   p.x+=Math.sin(q.y*TAU*1.3-time*2.0)*(.014+q.y*.028);p.y+=Math.cos(q.x*6+time*1.6)*.011;
   p=turn(p,.47,.31,-tell*.07+hit*.12,(1-smooth((q.y-.24)/.2)));p.x-=hit*.06*(1-smooth((q.y-.38)/.4));
   const tail=smooth((q.y-.62)/.35);p.x+=Math.sin(time*3.1-q.y*9)*.035*tail;
  }else{
   const wing=smooth((Math.abs(q.x-.5)-.10)/.32)*(1-smooth((q.y-.52)/.17)),flap=Math.sin(time*3.4);
   p.x+=(q.x-.5)*flap*.16*wing;p.y-=flap*.075*wing;p.y+=tell*.025-hit*.05;
   const tail=smooth((q.y-.52)/.45);p.x+=Math.sin(time*2.7-q.y*8)*.03*tail;p.y+=Math.sin(time*2.1+q.x*5)*.013*tail;
   p=turn(p,.53,.33,Math.sin(time*1.7)*.025-hit*.08,1-smooth((q.y-.25)/.14));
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
  const height=(o.height||360)*scale,x=o.x||0,ground=o.ground||0,attack=phase==='strike'?Math.sin(cap(phaseT/.6)*Math.PI):0,depth=1+attack*.055,hover=index>1&&phase!=='fallen'?Math.sin(time*1.8+index)*height*.014:0;
  const layer=tile.layer,cg=layer.getContext('2d'),ox=layer.width*.5,oy=550;cg.clearRect(0,0,layer.width,layer.height);
  const destinations=tile.vertices.map(q=>{const p=pose(index,q,time,phase,phaseT);return {x:ox+(p.x-.5)*tile.ratio*512,y:oy+(p.y-1)*512};}),sources=tile.vertices.map(q=>({x:q.x*tile.sprite.width,y:q.y*tile.sprite.height}));
  for(const ids of tile.cells)triangle(cg,tile.sprite,ids.map(i=>sources[i]),ids.map(i=>destinations[i]));
  cg.globalCompositeOperation='source-atop';const shade=cg.createLinearGradient(0,0,layer.width,0);shade.addColorStop(0,'rgba(1,7,15,.22)');shade.addColorStop(.36,'rgba(2,7,12,0)');shade.addColorStop(.78,'rgba(2,7,12,.10)');shade.addColorStop(1,'rgba(1,4,12,.47)');cg.fillStyle=shade;cg.fillRect(0,0,layer.width,layer.height);
  const light=cg.createRadialGradient(ox-95,160,20,ox-95,160,400);light.addColorStop(0,rgba(palette[index][1],.09+attack*.06));light.addColorStop(1,rgba(palette[index][1],0));cg.fillStyle=light;cg.fillRect(0,0,layer.width,layer.height);cg.globalCompositeOperation='source-over';
  for(const eye of tile.eyes){const p=pose(index,eye,time,phase,phaseT);glow(cg,ox+(p.x-.5)*tile.ratio*512,oy+(p.y-1)*512,5+attack*4,palette[index][1],.65);}
  g.save();g.globalAlpha*=cap(o.alpha??1);const spread=height*tile.ratio*.37;g.save();g.translate(x,ground+3);g.scale(1,.18);const shadow=g.createRadialGradient(0,0,0,0,0,Math.max(4,spread));shadow.addColorStop(0,'rgba(0,0,0,.62)');shadow.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=shadow;g.beginPath();g.arc(0,0,Math.max(4,spread),0,TAU);g.fill();g.restore();
  glow(g,x,ground-height*.45,height*.6,palette[index][0],.045+attack*.035);g.translate(x,ground+hover);g.scale((o.facing===1?-1:1)*depth,depth);g.rotate(o.rotation||0);if(o.flash)g.filter='brightness(1.3)';g.drawImage(layer,-ox/512*height,-oy/512*height,layer.width/512*height,layer.height/512*height);g.restore();
  if(phase==='strike'){const p=cap((phaseT-.16)/.5);ring(g,x,ground+3,height*(.22+p*.65),palette[index][0],Math.sin(p*Math.PI)*.7,.16);}
  return {height:height*depth,width:height*tile.ratio*depth,ground,phase,triangles:tile.cells.length};
 }
 function symbol(g,index,x,y,r,angle,alpha){
  g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha*=cap(alpha);g.strokeStyle=rgba(palette[index][1],.75);const fill=g.createLinearGradient(-r,-r,r,r);fill.addColorStop(0,rgba(palette[index][1],.55));fill.addColorStop(.38,rgba(palette[index][0],.32));fill.addColorStop(1,rgba(palette[index][0],.06));g.fillStyle=fill;g.lineWidth=.8;
  if(index===0){g.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6;i?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();g.stroke();g.strokeStyle=rgba(palette[0][1],.22);for(let i=0;i<3;i++){const a=i*TAU/3;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*r,Math.sin(a)*r);g.stroke();}}
  else if(index===1){for(let side of [-1,1]){g.beginPath();g.moveTo(0,r);g.quadraticCurveTo(side*r*.8,0,0,-r);g.quadraticCurveTo(side*r*.2,0,0,r);g.fill();g.stroke();}}
  else if(index===2){g.beginPath();g.moveTo(-r,-r*.4);g.lineTo(-r*.25,-r*.15);g.lineTo(-r*.1,-r);g.lineTo(r*.85,r*.2);g.lineTo(r*.1,r*.1);g.lineTo(r*.3,r);g.stroke();}
  else {g.shadowColor=palette[3][0];g.shadowBlur=r*.30;g.beginPath();g.moveTo(0,r);g.bezierCurveTo(-r*.9,-r*.1,-r*.4,-r,0,-r*1.4);g.bezierCurveTo(r*.8,-r*.7,r*.7,r*.4,0,r);g.fill();g.stroke();g.shadowBlur=0;g.beginPath();g.moveTo(0,r*.7);g.quadraticCurveTo(-r*.13,-r*.1,0,-r);g.stroke();}
  g.restore();
 }
 function absorb(g,o){
  const index=o.index||0,p=cap(o.progress),back=o.layer==='back',color=palette[index][0],bright=palette[index][1],x=o.x,ground=o.ground,height=o.height||250,cy=ground-height*.62-(o.lift||0),sourceX=o.sourceX??x+height,sourceY=o.sourceY??ground-height*.50,fade=Math.min(1,p*10,(1-p)*9),transfer=smooth((p-.22)/.48),collapse=smooth((p-.66)/.16),r=height*(.40*(1-collapse)+.025),spin=p*TAU*3.4;
  g.save();const cfg=settings(),effectScale=cap(Number(cfg.effectScale)||1,.25,2.5);g.translate(x,ground);g.scale(effectScale,effectScale);g.translate(-x,-ground);g.globalAlpha*=fade*(Number(cfg.effectBrightness)||1);
  if(back){glow(g,x,cy,height*.65,color,.12*transfer);ring(g,x,ground+2,height*(.35+.22*transfer),color,.42*transfer,.20);}
  if(p<.34&&!back){const q=smooth((p-.08)/.23),sx=sourceX,sy=sourceY-height*.30*q;glow(g,sx,sy,height*(.08+.025*Math.sin(p*65)),bright,.85);symbol(g,index,sx,sy,height*.035,p*4,.9);for(let i=0;i<8;i++){const a=i*TAU/8+p*3;g.strokeStyle=rgba(color,.45*q);g.beginPath();g.moveTo(sourceX+Math.cos(a)*height*.19,sourceY+Math.sin(a)*height*.15);g.quadraticCurveTo(sx+Math.cos(a)*height*.08,sy+height*.06,sx,sy);g.stroke();}}
  if(p>.18&&p<.88)for(let i=0;i<24;i++){
   const offset=i/24,angle=spin+offset*TAU,z=Math.sin(angle),isBack=z<0;if(isBack!==back)continue;
   const depth=.72+z*.22,u=cap((p-.18-offset*.045)/.22),travel=smooth(u),hx=x+Math.cos(angle)*r,hy=cy+Math.sin(angle)*height*.22*(1-collapse)+(offset-.5)*height*.66*(1-collapse),px=mix(sourceX,hx,travel),py=mix(sourceY-height*.24,hy,travel);
   g.strokeStyle=rgba(color,.31+Math.max(0,z)*.22);g.lineWidth=(1.6+z*.5)*depth;g.shadowColor=color;g.shadowBlur=5;g.beginPath();for(let n=0;n<18;n++){const a=angle-n*.065,rr=r*(1+n*.016),xx=mix(sourceX,x+Math.cos(a)*rr,travel),yy=mix(sourceY-height*.24,cy+Math.sin(a)*height*.22*(1-collapse)+(offset-.5)*height*.66*(1-collapse),travel);n?g.lineTo(xx,yy):g.moveTo(xx,yy);}g.stroke();g.shadowBlur=0;
   glow(g,px,py,height*.021*depth,bright,.60);if(i%3===0)symbol(g,index,px,py,height*.018*depth,angle,.8);
  }
  if(!back&&p>.67){const q=cap((p-.67)/.23);glow(g,x,cy,height*(.08+.15*Math.sin(q*Math.PI)),bright,(1-q)*.8);symbol(g,index,x,cy,height*(.05+.06*q),-.2,Math.sin(q*Math.PI)*.95);for(let i=0;i<3;i++){const wave=cap((p-.79-i*.035)/.18);if(wave>0&&wave<1)ring(g,x,ground+2,height*(.12+wave*(1.5+i*.15)),i?color:bright,(1-wave)*.8,.18);}}
  g.restore();
 }
 function ritualPose(progress){const p=cap(progress),rise=smooth((p-.16)/.20),descent=smooth((p-.72)/.16),crouch=smooth(p/.12)*(1-smooth((p-.14)/.08))*.065+Math.sin(cap((p-.87)/.11)*Math.PI)*.035;return {lift:rise*(1-descent)*.20,crouch,torso:-.035*(1-rise)+.018*rise,arms:rise*(1-descent),landing:smooth((p-.85)/.10)};}
 function rebirth(g,o){
  const p=cap(o.progress),x=o.x,ground=o.ground,h=o.height||260,back=o.layer==='back',pose=ritualPose(p),cy=ground-h*(.58+pose.lift),fade=Math.min(1,p*9,(1-p)*9),white='#d2ecf3',red='#bd354a';
  g.save();const cfg=settings(),effectScale=cap(Number(cfg.effectScale)||1,.25,2.5);g.translate(x,ground);g.scale(effectScale,effectScale);g.translate(-x,-ground);g.globalAlpha*=fade*(Number(cfg.effectBrightness)||1);
  if(back){glow(g,x,cy,h*.8,p<.55?red:white,.11);for(let j=0;j<3;j++){const a=p*5+j*2.1,rr=h*(.23+j*.08);g.save();g.translate(x,cy+(j-1)*h*.23);g.rotate(Math.sin(a)*.15);ring(g,0,0,rr,p<.55?red:white,pose.arms*.42,.32);g.restore();}ring(g,x,ground,h*.40,white,.4*pose.arms,.18);}
  else{
   const shed=Math.sin(cap((p-.24)/.43)*Math.PI);for(let i=0;i<32;i++){const a=i*2.399+p*1.8,q=cap((p-.24-i%5*.012)/.43),rr=h*(.08+q*.58),px=x+Math.cos(a)*rr,py=cy+(i%7-3)*h*.07-q*h*.35;g.save();g.translate(px,py);g.rotate(a+q*4);g.fillStyle=rgba(i%3?'#441321':red,shed*.7);g.strokeStyle=rgba('#c76871',shed*.6);g.beginPath();g.moveTo(-h*.010,-h*.026);g.lineTo(h*.014,-h*.006);g.lineTo(h*.007,h*.024);g.lineTo(-h*.006,h*.011);g.closePath();g.fill();g.stroke();g.restore();}
   if(p>.48)for(let i=0;i<45;i++){const q=(p*1.2+i/45)%1,a=i*2.399+p*3,rr=h*(.09+(1-q)*.27),px=x+Math.cos(a)*rr,py=ground-h*(.1+q*1.22+pose.lift);glow(g,px,py,h*.010,white,Math.sin(q*Math.PI)*cap((p-.48)*4)*.48);}
   if(p>.85){const q=cap((p-.85)/.13);ring(g,x,ground+2,h*(.12+q*1.8),white,(1-q)*.9,.16);ring(g,x,ground+4,h*(.08+q*1.45),red,(1-q)*.45,.17);for(let i=0;i<24;i++){const a=i*2.399,rr=h*q*.9;g.fillStyle=rgba('#d2c3b3',(1-q)*.45);g.beginPath();g.ellipse(x+Math.cos(a)*rr,ground+Math.sin(a)*rr*.16-h*Math.sin(q*Math.PI)*.035,h*.011,h*.004,a,0,TAU);g.fill();}}
  }
  g.restore();return pose;
 }
 function bolt(g,x,y,tx,ty,color,alpha,seed=0){
  const points=[];for(let i=0;i<=12;i++){const q=i/12,w=Math.sin(q*Math.PI);points.push([mix(x,tx,q)+Math.sin(i*3.71+seed)*22*w,mix(y,ty,q)]);}
  g.save();g.globalAlpha*=alpha;g.lineJoin='round';g.lineCap='round';g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.shadowBlur=18;g.shadowColor=color;g.strokeStyle=rgba(color,.28);g.lineWidth=8;g.stroke();g.strokeStyle=color;g.lineWidth=2.3;g.stroke();g.shadowBlur=0;g.strokeStyle='#eefaff';g.lineWidth=.8;g.stroke();g.strokeStyle=rgba(color,.5);g.lineWidth=.7;for(let j=0;j<3;j++){const at=3+j*3,p=points[at],side=(j+seed)%2?1:-1;g.beginPath();g.moveTo(...p);g.lineTo(p[0]+side*(24+j*9),p[1]+28);g.lineTo(p[0]+side*(10+j*12),p[1]+38);g.lineTo(p[0]+side*(43+j*8),p[1]+65);g.stroke();}g.restore();
 }
 function attack(g,o){
  const i=o.index||0,phase=o.phase||'telegraph',t=Math.max(0,o.phaseT||0),time=o.time||0,x=o.x,tx=o.targetX??x-170,ground=o.ground,h=o.height||320,back=o.layer==='back',color=palette[i][0],bright=palette[i][1],cfg=settings(),sc=cap(Number(cfg.effectScale)||1,.25,2.5);
  const tell=phase==='telegraph',strike=phase==='strike',p=cap(t/.60),strength=tell?cap(t/.8):strike?Math.sin(p*Math.PI):Math.max(0,1-t/.8)*.35;
  if(!strength)return;g.save();g.globalAlpha*=strength*(Number(cfg.effectBrightness)||1);g.translate(tx,ground);g.scale(sc,sc);g.translate(-tx,-ground);
  if(back){
   glow(g,x,ground-h*.53,h*.48,color,tell?.08:.11);for(let j=0;j<3;j++)ring(g,tx,ground+3,h*(.18+j*.07)*(strike?1+p*1.8:1),j?color:bright,.42/(j+1),.18);
   if(tell){for(let j=0;j<12;j++){const a=j*TAU/12+time*.25;symbol(g,i,tx+Math.cos(a)*h*.28,ground+Math.sin(a)*h*.050,h*.013,a,.65);}}
  }else if(i===0){
   for(let j=0;j<13;j++){const a=j*2.399,r=h*(tell?.27:.14+p*.72),xx=(tell?x:tx)+Math.cos(a)*r,yy=ground-h*.40+Math.sin(a)*r*.68;symbol(g,0,xx,yy,h*(tell?.055:.018+(1-p)*.033),a+time*.2,.48);}
   if(strike){ring(g,tx,ground,h*(.13+p*.75),bright,.8*(1-p),.16);for(let j=0;j<20;j++){const a=j*2.399;g.strokeStyle=rgba(bright,(1-p)*.45);g.beginPath();g.moveTo(tx+Math.cos(a)*p*h*.22,ground+Math.sin(a)*p*h*.035);g.lineTo(tx+Math.cos(a)*p*h*.65,ground+Math.sin(a)*p*h*.09);g.stroke();}}
  }else if(i===1){
   const center=strike?mix(x,tx,p):x;for(let j=0;j<14;j++){const u=(time*.5+j/14)%1,xx=center+h*(.15+u*.6),yy=ground-h*(.18+j%5*.10);g.strokeStyle=rgba(color,.20);g.lineWidth=1+j%3;g.beginPath();g.moveTo(center-h*.13,yy);g.quadraticCurveTo(xx,yy-h*.08,xx+h*.12,yy+h*.025);g.stroke();symbol(g,1,xx,yy,h*.015,-.6,u*.5);}
   if(strike){glow(g,tx,ground-h*.3,h*.28,bright,.16);ring(g,tx,ground,h*(.2+p*.65),bright,.75,.21);}
  }else if(i===2){
   if(tell){for(let j=0;j<4;j++){const a=j*1.6+time*2;g.strokeStyle=rgba(color,.32);g.beginPath();g.ellipse(tx,ground-h*.85,h*(.12+j*.025),h*.07,a,0,TAU);g.stroke();}}
   else if(strike){for(let j=0;j<5;j++)bolt(g,tx+(j-2)*h*.14,ground-h*1.28,tx+(j-2)*h*.075,ground-4,color,.70,j+Math.floor(t*16));glow(g,tx,ground-h*.02,h*.35,bright,.18);}
  }else{
   for(let j=0;j<18;j++){const u=(time*.3+j/18)%1,a=j*2.399,xx=(strike?tx:x)+Math.cos(a)*h*(.14+u*.42),yy=ground-h*(strike?u*.82:.3+u*.55);symbol(g,3,xx,yy,h*(.018+u*.016),-.25+a*.10,(1-u)*.75);}
   if(strike)for(let j=0;j<9;j++){const xx=tx+(j-4)*h*.075,rr=h*(.16+.12*Math.sin(j*2.4)),yy=ground-h*.015;g.save();g.translate(xx,yy);g.scale(.55,1);glow(g,0,-rr*.55,rr,color,.23);symbol(g,3,0,-rr*.48,rr*.55,Math.sin(j)*.12,.34);g.restore();}
  }
  g.restore();
 }
 function power(g,o){
  const i=o.index||0,p=cap(o.progress),x=o.x,tx=o.targetX??x+200,ground=o.ground,h=o.height||160,back=o.layer==='back',color=palette[i][0],bright=palette[i][1],fade=Math.min(1,p*9,(1-p)*7),cfg=settings(),sc=cap(Number(cfg.effectScale)||1,.25,2.5);
  g.save();g.globalAlpha*=fade*(Number(cfg.effectBrightness)||1);g.translate(x,ground);g.scale(sc,sc);g.translate(-x,-ground);
  if(back){glow(g,x,ground-h*.55,h*1.25,color,.12);for(let j=0;j<3;j++)ring(g,x,ground+2,h*(.48+j*.18),color,.45/(j+1),.20);}
  if(i===0){if(!back){for(let j=0;j<18;j++){const a=j*2.399+p*1.2,z=Math.sin(a),xx=x+Math.cos(a)*h*.55,yy=ground-h*.58+Math.sin(a)*h*.69;symbol(g,0,xx,yy,h*.095,a,.28+Math.max(0,z)*.18);}if(o.impact){const q=cap((p-.80)/.20);ring(g,tx,ground,h*(.3+q*2.1),bright,(1-q)*.9,.18);}}}
  else if(i===1){if(!back){for(let j=0;j<28;j++){const q=(p*1.9+j/28)%1,a=j*2.399+p*4,xx=x+Math.cos(a)*h*.38*(1-q*.4),yy=ground-h*q*1.32;symbol(g,1,xx,yy,h*.028,a,Math.sin(q*Math.PI)*.8);}for(let j=0;j<3;j++)ring(g,x,ground-h*((p+j/3)%1.2),h*.44,bright,.34,.22);}}
  else if(i===2){if(!back&&p>.24){const q=cap((p-.24)/.65);for(let j=0;j<6;j++)bolt(g,tx+(j-2.5)*h*.25,ground-h*2.6,tx+(j-2.5)*h*.16,ground,color,Math.sin(q*Math.PI)*.8,j+Math.floor(p*22));ring(g,tx,ground,h*(.2+q*1.6),bright,(1-q)*.7,.19);}}
  else if(!back){const q=cap((p-.20)/.72);for(let j=0;j<30;j++){const a=j*2.399+p*2.5,r=h*(.22+q*1.25),xx=tx+Math.cos(a)*r,yy=ground-h*.5+Math.sin(a)*r*.65;symbol(g,3,xx,yy,h*(.025+.035*(1-q)),a+Math.PI*.5,Math.sin(q*Math.PI)*.7);}glow(g,tx,ground-h*.45,h*.7,color,Math.sin(q*Math.PI)*.17);ring(g,tx,ground,h*(.3+q*1.6),bright,(1-q)*.6,.18);}
  g.restore();
 }
 window.beastVisual=Object.freeze({draw,absorb,rebirth,ritualPose,attack,power,colors:palette,clear:atlas=>cache.delete(atlas),version:2});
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
