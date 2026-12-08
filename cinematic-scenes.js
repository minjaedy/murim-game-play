'use strict';
function playRebirthScene(){state.moving=true;queue=[{art:{id:300,name:'환골탈태',type:'경지',fx:'rebirth'},duration:6.2}];nextEffect();}
window.playBeastScene=(kind,index)=>{state.moving=true;queue=[{art:{id:400+index,name:['현무','기린','청룡','봉황'][index],type:'신수',fx:'beast',kind,index},duration:kind==='hunt'?7.5:5.2}];nextEffect();};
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
 cinematicBackdrop();const t=effect.t;
 if(effect.art.fx==='rebirth'){
  const rise=ease((t-.6)/1.6)*(1-ease((t-4.7)/1.2)),lift=rise*48;
  g.fillStyle=`rgba(0,0,0,${.48-rise*.2})`;g.beginPath();g.ellipse(450,650,100-rise*20,13,0,0,Math.PI*2);g.fill();
  if(t>1){for(let j=0;j<3;j++)softRing(450,650-j*90*rise,70+j*33+Math.sin(t*2+j)*6,j===2?'#a9d8e3':'#822a43',rise*.6);}
  outfit(g,state.robe,state.robeStar,state.head,450,650-lift,455,t*.65,Math.sin(t*1.4)*.13,null);
  if(t>1.6&&t<4.2){const q=clamp((t-1.6)/2.6);for(let j=0;j<9;j++){const theta=j*2.4+t*.8;fx(5,450+Math.cos(theta)*(45+q*150),400+Math.sin(theta)*170,100+q*100,170,theta,envelope(q)*.27);} }
  if(t>3.3){const q=clamp((t-3.3)/2.4);auraOrb(450,415,90+q*130,'#c9e5ed',envelope(q)*.28);softRing(450,650,60+ease(q)*330,'#d3ebef',envelope(q));for(let j=0;j<45;j++){const a=j*2.399,r=30+((t*35+j*11)%190);g.fillStyle=`rgba(224,242,244,${envelope(q)*.7})`;g.fillRect(450+Math.cos(a)*r,610-((t*70+j*23)%370),1.6,3);}}
  $('#caption').textContent=t<1.5?'깨달음':t<4.5?'환골탈태':'경지 돌파';$('#caption').style.opacity=envelope(t/6.2);
 }else{
  const {index,kind}=effect.art,colors=['#3ba7bd','#e2c58a','#768aee','#e35941'],color=colors[index],beast=trim(tile('beasts',4,1,index));
  const heroX=kind==='absorb'?340:265,phase=(t%3.6),attack=kind==='hunt'&&phase>1.4&&phase<2.3,charge=attack?Math.sin((phase-1.4)/.9*Math.PI):0;
  let bx=650-charge*145,by=620-(index>1?40+Math.sin(t*2)*16:Math.abs(Math.sin(t*3))*5),size=index===0?300:330;
  g.fillStyle='#0008';g.beginPath();g.ellipse(heroX,650,90,12,0,0,Math.PI*2);g.fill();
  const dodge=attack?Math.sin(charge*Math.PI)*-28:0;
  outfit(g,state.robe,state.robeStar,state.head,heroX+dodge,650,385,t,charge*.2,kind==='absorb'?null:state.weapon,state.weaponStar);
  if(beast){g.save();let alpha=1;if(kind==='absorb')alpha=1-ease((t-1.5)/2.5);else if(kind==='ability')alpha=envelope(t/5.2)*.65;g.globalAlpha=alpha;const w=size*beast.width/beast.height;g.translate(bx,by);g.rotate(index>1?Math.sin(t*2)*.035:charge*.05);g.drawImage(beast,-w/2,-size,w,size);g.restore();}
  if(kind==='hunt'){
   if(phase<1.4){softRing(heroX,645,40+phase*25,color,phase*.55);auraOrb(bx,by-130,50,color,phase*.3);}
   if(attack){const hit=ease((phase-1.4)/.9);if(index===0){softRing(bx,635,50+hit*220,color,Math.sin(hit*Math.PI));fx(2,heroX,540,210,220,0,Math.sin(hit*Math.PI)*.6);}if(index===1){fx(3,bx,450,300,170,-.2,Math.sin(hit*Math.PI)*.8);}if(index===2){for(let j=0;j<4;j++){g.strokeStyle=color;g.lineWidth=3;g.beginPath();g.moveTo(heroX-50+j*40,180);g.lineTo(heroX-20+j*35,330);g.lineTo(heroX-45+j*40,420);g.lineTo(heroX+j*25,630);g.stroke();}}if(index===3){fx(5,heroX+80,480,350,350,t,Math.sin(hit*Math.PI));fx(2,heroX,580,300,240,0,Math.sin(hit*Math.PI)*.6);}}
   if(phase>2.4){const q=(phase-2.4)/1.2;fx(0,480+ease(q)*120,450,380,240,-.7,envelope(q));}
  }else if(kind==='absorb'){
   const q=clamp((t-.6)/3.8);for(let j=0;j<38;j++){const u=(q+j/38)%1,x=bx+(heroX-bx)*ease(u),y=400+Math.sin(u*Math.PI*3+j)*65*(1-u);auraOrb(x,y,4+u*4,color,envelope(q)*.7);}auraOrb(heroX,455,70,color,envelope(q)*.4);softRing(heroX,650,40+q*120,color,envelope(q));
  }else{
   const q=clamp((t-.5)/3.5);if(index===0){softRing(heroX,500,120,color,envelope(q));auraOrb(heroX,470,140,color,envelope(q)*.22);}else if(index===1){for(let j=0;j<4;j++)softRing(heroX,640-j*60,70+j*12,color,envelope(q)*.6);}else if(index===2){drawControlledSwords({art:{fx:'flying'},duration:5.2},t);fx(3,600,420,400,330,-.3,envelope(q));}else{fx(5,heroX,440,440,470,t*.4,envelope(q)*.8);fx(2,620,470,300,350,0,envelope(q));}
  }
 }
 return true;
}
