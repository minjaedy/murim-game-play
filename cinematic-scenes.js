'use strict';
function playRebirthScene(){state.moving=true;queue=[{art:{id:300,name:'환골탈태',type:'경지',fx:'rebirth'},duration:6.2}];nextEffect();}
window.playBeastScene=(kind,index)=>{state.moving=true;queue=[{art:{id:400+index,name:['현무','기린','청룡','봉황'][index],type:'신수',fx:'beast',kind,index},duration:kind==='hunt'?7.8:kind==='absorb'?7.4:5.8}];nextEffect();};
const rebirthButton=document.createElement('button');rebirthButton.textContent='환골탈태';rebirthButton.id='rebirthPreview';rebirthButton.onclick=playRebirthScene;document.querySelector('.stage-actions').appendChild(rebirthButton);
function cinematicBackdrop(){g.clearRect(0,0,900,850);if(images.bg){g.globalAlpha=.24;g.drawImage(images.bg,-140,-10,1180,850);g.globalAlpha=1;}const fade=g.createRadialGradient(450,410,40,450,410,560);fade.addColorStop(0,'#14161b30');fade.addColorStop(1,'#07090df5');g.fillStyle=fade;g.fillRect(0,0,900,850);}
function softRing(x,y,r,color,alpha=1){g.save();g.globalAlpha=alpha;g.strokeStyle=color;g.lineWidth=2;g.shadowColor=color;g.shadowBlur=18;g.beginPath();g.ellipse(x,y,r,r*.28,0,0,Math.PI*2);g.stroke();g.restore();}
function auraOrb(x,y,r,color,alpha){g.save();g.globalAlpha=clamp(alpha);const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(.35,color+'88');grad.addColorStop(1,color+'00');g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);g.restore();}
function drawControlledSwords(a,t){
 if(!['flying','spiritblades','rain'].includes(a.art.fx))return false;
 const n=a.art.fx==='rain'?12:a.art.fx==='spiritblades'?7:5,blade=weaponImage(state.weapon,state.weaponStar);if(!blade)return true;
 for(let i=0;i<n;i++){
  const delay=i*.045,release=clamp((t-.95-delay)/.60),returning=clamp((t-1.8-delay)/.7),ang=i/n*Math.PI*2+t*.7;
  const startX=330+Math.cos(ang)*130,startY=365+Math.sin(ang)*95;
  const x=startX+(650-startX)*ease(release)*(1-ease(returning)),y=startY+(415-startY)*ease(release)*(1-ease(returning));
  const angle=Math.atan2(415-startY,650-startX)+Math.PI/2,alpha=envelope(clamp(t/a.duration));
  g.save();g.globalAlpha=alpha;g.strokeStyle=a.art.fx==='spiritblades'?'#dc879d':'#9a719d';g.lineWidth=2;g.beginPath();g.moveTo(startX,startY);g.quadraticCurveTo((startX+x)/2,Math.min(startY,y)-35,x,y);g.stroke();g.translate(x,y);g.rotate(angle);g.shadowColor=a.art.fx==='spiritblades'?'#ff536d':'#b28cff';g.shadowBlur=15;const len=115,w=len*blade.width/blade.height;g.drawImage(blade,-w/2,-len*.65,w,len);g.restore();
  if(release>.8&&returning<.1)fx(2,650,415,130,140,i,.5*alpha);
 }
 return true;
}
function renderCinematicScene(){
 if(!effect||!['rebirth','beast'].includes(effect.art.fx))return false;
 cinematicBackdrop();const t=effect.t,p=clamp(t/effect.duration),visual=window.beastVisual,ground=680,characterScale=window.artDirection?.settings?.().characterScale||1,look={robe:state.robe,robeStar:state.robeStar,head:state.head,hairColor:state.hairColor,weapon:state.weapon,weaponStar:state.weaponStar};
 const hero=(x,y,h,options={})=>{g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.ellipse(x,ground+3,h*characterScale*.25,10,0,0,Math.PI*2);g.fill();if(window.characterMotion?.drawPreview)characterMotion.drawPreview(g,look,{x,y,h,time:t,...options});else outfit(g,state.robe,state.robeStar,state.head,x,y,h,t,0,options.hideWeapon?null:state.weapon,state.weaponStar);};
 g.fillStyle='#090e15';g.beginPath();g.moveTo(0,ground-25);g.lineTo(900,ground-25);g.lineTo(900,850);g.lineTo(0,850);g.fill();g.strokeStyle='#8994a510';for(let j=0;j<14;j++){g.beginPath();g.moveTo(450+(j-6.5)*45,ground-25);g.lineTo(450+(j-6.5)*145,850);g.stroke();}
 if(effect.art.fx==='rebirth'){
  const h=380,visualHeight=h*characterScale,r=visual?.ritualPose(p)||{lift:Math.sin(p*Math.PI)*.12},opts={progress:p,x:450,ground,height:visualHeight};
  visual?.rebirth(g,{...opts,layer:'back'});hero(450,ground-r.lift*visualHeight,h,{fx:'rebirth',elapsed:t,duration:effect.duration,hideWeapon:true});visual?.rebirth(g,{...opts,layer:'front'});
  $('#caption').textContent=p<.16?'깨달음':p<.72?'환골탈태':p<.88?'탈각':'경지 돌파';$('#caption').style.opacity=envelope(p);return true;
 }
 const {index,kind}=effect.art,color=visual?.colors[index][0]||'#afcbd3',heroX=kind==='absorb'?280:220,heroHeight=kind==='absorb'?300:200,beastHeight=[490,520,540,540][index];
 const drawBeast=(options)=>{if(visual)return visual.draw(g,images.beasts,index,{height:beastHeight,time:t,...options});const im=trim(tile('beasts',4,1,index));if(!im)return;g.save();g.globalAlpha=options.alpha??1;g.drawImage(im,options.x-beastHeight*im.width/im.height/2,options.ground-beastHeight,beastHeight*im.width/im.height,beastHeight);g.restore();};
 if(kind==='hunt'){
  const local=t%3.9,phase=local<.55?'approach':local<1.7?'telegraph':local<2.3?'strike':'recover',pt=phase==='approach'?local:phase==='telegraph'?local-.55:phase==='strike'?local-1.7:local-2.3;
  const approach=ease(local/.55),charge=phase==='strike'?Math.sin(clamp(pt/.6)*Math.PI*.5):phase==='recover'?1-ease(pt/.9):0,bx=670-approach*45-charge*130,lift=index>1?ease((local-.55)/1.15)*(1-ease((local-2.3)/.8))*35:0;
  const options={index,phase,phaseT:pt,time:t,x:bx,targetX:heroX,ground,height:beastHeight};visual?.attack(g,{...options,layer:'back'});
  drawBeast({x:bx,ground:ground-lift,phase,phaseT:pt});
  const counter=phase==='recover'?clamp((pt-.08)/1.30):0,defend=phase==='strike'?Math.sin(clamp(pt/.6)*Math.PI):0;
  hero(heroX-defend*20+Math.sin(counter*Math.PI)*35,ground,heroHeight,{fx:counter>0?'slash':undefined,elapsed:counter*1.3,first:.58,lastHit:.58,duration:1.3,hideWeapon:false});
  visual?.attack(g,{...options,layer:'front'});
  if(counter>.30&&counter<.75){const q=clamp((counter-.30)/.45);fx(0,420+ease(q)*190,ground-170,330,240,-.6,envelope(q)*.72);}
  $('#caption').textContent=phase==='telegraph'?'전조':phase==='strike'?['현무 빙해','기린 뇌광돌진','청룡 폭뢰숨결','봉황 화염강하'][index]:phase==='recover'?'반격':'';
 }else if(kind==='absorb'){
  const sourceX=695,sourceY=ground-190,fade=1-ease((p-.16)/.30);if(fade>0)drawBeast({x:sourceX,ground,height:beastHeight*.9,time:t*.3,phase:'fallen',phaseT:1.1,alpha:fade*.73});
  const q=clamp((p-.15)/.85),pose=visual?.ritualPose(q)||{lift:0},lift=pose.lift*heroHeight*characterScale*.35,opts={index,progress:p,x:heroX,ground,height:heroHeight*characterScale,sourceX,sourceY,lift};visual?.absorb(g,{...opts,layer:'back'});
  hero(heroX,ground-lift,heroHeight,{fx:'rebirth',elapsed:q,duration:1,hideWeapon:true});visual?.absorb(g,{...opts,layer:'front'});
  $('#caption').textContent=p<.24?'정수 분리':p<.66?'영맥 순환':p<.84?'정수 흡수':'각인';
 }else{
  const impact=p>(index===0?.80:.32),opts={index,progress:p,time:t,x:heroX,targetX:650,ground,height:heroHeight*characterScale},spiritPhase=p<.28?'telegraph':p<.65?'strike':'recover',spiritT=spiritPhase==='telegraph'?p/.28:spiritPhase==='strike'?(p-.28)/.37*.6:(p-.65)/.35;
  drawBeast({x:heroX+120,ground:ground-10,height:beastHeight*.88,phase:spiritPhase,phaseT:spiritT,alpha:envelope(p)*.24});visual?.power(g,{...opts,layer:'back',impact});
  hero(heroX,ground,heroHeight,{fx:['spirit-turtle','spirit-qilin','spirit-dragon','spirit-phoenix'][index],elapsed:t,first:effect.duration*(index===0?.80:.32),lastHit:effect.duration*(index===0?.80:.32),duration:effect.duration,hideWeapon:index!==2});visual?.power(g,{...opts,layer:'front',impact});
  $('#caption').textContent=['현무 수호반격','기린 정화','청룡 뇌격','봉황 홍염'][index];
 }
 $('#caption').style.opacity=envelope(p);return true;
}
