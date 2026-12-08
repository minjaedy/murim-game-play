'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)};
const realms=['삼류','이류','일류','절정','초절정','화경','현경','생사경','자연경','공허경','여의경'];
const tiers=[
 ['해진 적삼','이름 없는 거지','낡은 단검','갈색 삼베','saturate(.3) hue-rotate(20deg) brightness(.75)'],
 ['청야 수련복','뒷골목의 생존자','녹슨 철검','먹빛 남색','hue-rotate(190deg) saturate(.5)'],
 ['월백 검객복','강호의 신출내기','정련 철검','회백색','saturate(.05) brightness(1.65)'],
 ['청람 무복','혈로를 연 검객','청강도','짙은 청록','hue-rotate(150deg) saturate(.6)'],
 ['자운 장포','마도의 계승자','묵영도','먹빛 자주','hue-rotate(290deg) saturate(.45) brightness(.8)'],
 ['혈월 종사포','한 길을 연 종사','흑월도','깊은 자홍','hue-rotate(335deg) saturate(.6) brightness(.8)'],
 ['설영 도포','천마신교의 소교주','흑린도','차가운 회백','saturate(.05) brightness(1.7)'],
 ['홍련 교주포','천마신교 교주','혈룡도','진홍과 검정','none'],
 ['흑룡 제왕포','무림의 지배자','천흑도','홍흑 용문','none'],
 ['천마 흑룡포','유아독존','천마검','진홍·흑룡·검은 망토','none']
];
const chapters=[
 ['낙양 뒷골목','비 오는 밤, 한 끼','객잔 뒤에서 버려진 밥을 주워 먹던 소년은 죽어가는 노인에게서 한 장의 심법을 받는다. 살아남으라는 말 한마디. 그것이 무학의 첫 구결이었다.'],
 ['폐사와 죽림','숨을 다스리는 법','글을 몰라 그림대로 숨을 쉰 소년의 단전에 처음으로 열기가 맺힌다. 산적에게 빼앗긴 작은 보따리를 되찾는 싸움이 첫 강호행이 된다.'],
 ['청운 나루','이름을 묻는 자들','품삯을 받고 호송하던 길에 정파 무인의 비리를 목격한다. 옳다는 말과 옳은 행동이 다름을 배운다. 소년은 처음으로 칼을 사람 앞에 세운다.'],
 ['흑풍채','피로 열린 길','산채를 쓰러뜨리고 노인의 비급이 천마신교의 실전된 무학임을 알게 된다. 도망칠 것인가, 그 이름을 짊어질 것인가. 그는 스스로 마도의 길을 고른다.'],
 ['십만대산','마도의 시험','신교의 문은 혈통이 아닌 실력으로 열린다. 생사동의 시험에서 첫 세 초식을 잇자 흩어졌던 구결이 하나의 연환식으로 맞물린다.'],
 ['천마동','종사의 벽','힘을 탐할수록 심마는 자신의 목소리로 말을 건다. 복수가 아닌 자신의 뜻을 세웠을 때, 마기가 검강으로 응결된다. 비급의 주인이 바뀌는 순간이다.'],
 ['신교 총단','계승의 이름','분열된 장로들의 시련을 돌파한 그는 소교주로 인정받는다. 교도들은 복종보다 먼저 묻는다. 어떤 강호를 만들 것인가.'],
 ['천마전','교주의 자리','선대의 허물을 이어받지 않겠다는 선언과 함께 교주위에 오른다. 흑룡 문양은 권위의 장식이 아니라 자신이 책임질 사람들의 이름이다.'],
 ['무림맹','정사대전','정파와 사파가 천마신교를 둘러싼다. 그가 꺾으려는 것은 모든 사람이 아니라, 힘없는 자를 짓밟는 질서다. 승부마다 하나의 문파가 새로운 맹약에 이름을 올린다.'],
 ['천하의 정상','유아독존','마지막 맹주를 꺾은 뒤 그는 왕좌 위에 앉지 않는다. 거지가 몸을 웅크리던 객잔에 다시 들러 밥값을 낸다. 이제 그 누구도 그의 한 끼를 빼앗을 수 없다.']
];
// Unlock ordering is an authored game-world rule, not a universal wuxia canon.
const arts=[
 ['절명일도','검법',0,'slash','물러서지 않는 첫 칼. 기교보다 살아남으려는 의지가 앞선다.'],
 ['흑풍삼절','검법',1,'triple','발목, 허리, 가슴으로 이어지는 세 번의 끊어 베기.'],
 ['혈영보','마공',1,'dash','몸을 낮춰 상대의 시야 바깥으로 파고드는 보법.'],
 ['천마일섬','검법',2,'draw','호흡을 숨겼다가 한 번에 뽑아 베는 발도식.'],
 ['혈영연참','검법',2,'triple','첫 상처에 마기를 남기고 서로 다른 궤도로 다시 벤다.'],
 ['쇄맥지','마공',3,'seal','손끝의 마기로 혈도를 눌러 다음 초식의 틈을 만든다.'],
 ['파천마장','마공',3,'palm','응축한 마기를 장심으로 밀어내는 묵직한 장법.'],
 ['흑월참','검법',4,'moon','휘어진 검강이 초승달처럼 적의 측면을 가른다.'],
 ['마룡출해','마공',4,'vortex','낮게 회전한 마기가 전방으로 솟구치는 파공식.'],
 ['천마검강','검법',5,'beam','흩어지던 검기가 단단한 검강으로 응결된다.'],
 ['홍련마염','마공',5,'flame','적에게 새긴 마기를 붉은 불꽃처럼 발화한다.'],
 ['암영만검','검법',6,'rain','의지로 부리는 검들이 하늘에 펼쳐졌다가 차례로 쇄도한다.'],
 ['천마군림','마공',6,'pressure','마기의 영역을 펼쳐 상대의 기세를 눌러 버린다.'],
 ['무형검','검법',7,'invisible','칼의 형상이 사라지고 베인 흔적만 뒤늦게 드러난다.'],
 ['생사역류','마공',7,'pulse','순환을 거슬러 모은 내공을 한순간에 되돌려 터뜨린다.'],
 ['천마심검','검법',8,'mind','검을 휘두르지 않는다. 시선이 닿은 곳에 의지가 꽂힌다.'],
 ['공허단천','검법',9,'rift','공간에 검은 틈을 열어 그 사이의 모든 기세를 끊는다.'],
 ['유아독존','마공',10,'ultimate','검, 몸, 의지의 구별이 사라진 뒤 내리는 마지막 한 수.'],
 ['기검성형','검법',5,'spiritblades','응축한 검기로 여러 자루의 기검을 빚어낸다.'],
 ['이기어검','검법',6,'flying','손을 떠난 검을 의지로 조종해 사방에서 적을 압박한다.']
].map((a,i)=>({id:i,name:a[0],type:a[1],realm:a[2],fx:a[3],desc:a[4]}));
const minds=[
 ['잔명호흡',0,'흩어진 호흡을 잇는다. 기초 체력과 회복의 바탕.'],['흑수심법',1,'차갑고 깊게 내공을 쌓아 기초 공격력을 보강한다.'],['천마심결',2,'마기의 흐름을 다스려 검법의 위력을 높인다.'],['혈해심경',3,'긴 싸움에서도 내공이 끊기지 않도록 한다.'],['흑룡진경',5,'환골탈태 이후 단단해진 육체와 검강을 지탱한다.'],['군림심법',6,'기세를 하나의 영역으로 펼치는 심법.'],['생사현공',7,'소모와 회복의 경계를 넘는다.'],['자연귀일공',8,'자연의 기운을 받아 심검의 기반을 완성한다.'],['공허무극공',9,'형태 없는 힘을 붙잡아 공간검에 실어 보낸다.'],['여의천마경',10,'정해진 구결마저 넘어 자신의 뜻으로 무학을 완성한다.']
].map((m,i)=>({id:100+i,name:m[0],realm:m[1],type:'심법',fx:'meditate',desc:m[2]}));
const combos=[
 {id:200,name:'혈천붕괴',realm:3,type:'연환식',fx:'combo',order:[3,4,6],desc:'일섬으로 기세를 끊고, 연참으로 혈인을 새긴 뒤 마장으로 한꺼번에 터뜨린다.'},
 {id:201,name:'흑룡승천',realm:5,type:'연환식',fx:'dragon',order:[7,8,9],desc:'달을 그리듯 모은 검기가 용의 흐름을 이루고, 마지막 검강이 위로 솟구친다.'},
 {id:202,name:'무간검옥',realm:7,type:'연환식',fx:'prison',order:[12,11,13],desc:'군림으로 가둔 공간에 어검을 세우고, 마지막 무형검으로 결계를 닫는다.'},
 {id:203,name:'천하귀일',realm:10,type:'연환식',fx:'final',order:[15,16,17],desc:'의지가 표적을 정하고 공간이 갈라진 뒤, 모든 마기가 한 점으로 돌아온다.'},
 {id:204,name:'혈영난무',realm:2,type:'연환식',fx:'shadowdance',order:[2,1,4],hits:7,first:.42,interval:.1,desc:'잔영 사이로 일곱 겹의 참격이 교차한다.'},
 {id:205,name:'홍련겁화',realm:5,type:'연환식',fx:'inferno',order:[5,8,10],hits:4,first:.65,interval:.18,desc:'혈인에 잠든 마룡의 숨결을 깨워 홍련의 불기둥을 세운다.'},
 {id:206,name:'천마어검진',realm:6,type:'연환식',fx:'swordstorm',order:[18,19,11],hits:9,first:.52,interval:.11,desc:'기검과 흑도가 궤도를 겹치며 아홉 차례의 검진을 완성한다.'},
 {id:207,name:'생사무극',realm:8,type:'연환식',fx:'eclipse',order:[14,13,15],hits:3,first:.82,interval:.2,desc:'생사 두 기운이 맞물리고 심검이 그 중심을 가른다.'}
];
const allArts=[...arts,...minds,...combos];
let state={robe:9,robeStar:3,weapon:9,weaponStar:3,head:1,hairColor:'black',tab:'look',moving:true};
try{const stored=JSON.parse(localStorage.getItem('cheonma_design_review_v1'));if(stored)Object.assign(state,stored);}catch{}
for(const k of ['robe','weapon'])state[k]=clamp(Number(state[k])||0,0,9);
for(const k of ['robeStar','weaponStar'])state[k]=clamp(Number(state[k])||0,0,3);
state.head=[1,2,3,4,5].includes(state.head)?state.head:1;
state.hairColor=['black','brown','crimson','silver','white'].includes(state.hairColor)?state.hairColor:'black';state.moving=true;
const images={},tiles={}, assetUrls={bg:'assets/monastery.webp',warriors:'assets/warriors.webp',parts:'assets/parts.webp',fx:'assets/fx-atlas-v2.webp',capes:'assets/capes.webp',katana:'assets/katana.webp',edges:'assets/edge-weapons.webp',final:'assets/slim-final.webp',heroHead:'assets/hero-head-v2.webp',hairStyles:'assets/hair-styles-v2.webp',beasts:'assets/beasts-v1.webp'};
assetUrls.signatures='assets/martial-signatures-v1.png';
assetUrls.spiritMaterials='assets/spirit-materials-v1.webp';
for(const letter of ['a','b','c'])assetUrls['battlefields'+letter.toUpperCase()]=`assets/battlefields-${letter}-v1.webp`;
for(let i=1;i<=4;i++){assetUrls['robe'+i]=`assets/varied-${i}.webp`;assetUrls['fixed'+i]=`assets/robe-${i}.webp`;}
function loadImage(key,url){return new Promise(resolve=>{const im=new Image();im.onload=()=>{images[key]=im;resolve()};im.onerror=()=>{console.warn('asset unavailable',url);resolve()};im.src=(window.DESIGN_ASSETS||{})[url]||url;});}
function tile(key,cols,rows,index,section=null){const cache=[key,cols,rows,index,section].join(':');if(tiles[cache])return tiles[cache];const im=images[key];if(!im)return null;const cw=im.width/cols,ch=im.height/rows;let x=(index%cols)*cw,y=Math.floor(index/cols)*ch,w=cw,h=ch;if(section==='blade'){x+=cw*.63;w=cw*.37;}const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);c.getContext('2d').drawImage(im,x,y,w,h,0,0,c.width,c.height);tiles[cache]=c;return c;}
function trim(c){if(!c)return null;if(c.trimmed)return c.trimmed;const g=c.getContext('2d'),{data}=g.getImageData(0,0,c.width,c.height);let x0=c.width,y0=c.height,x1=0,y1=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){if(data[(y*c.width+x)*4+3]>90){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}}if(x1<x0)return c;c.trimmed=document.createElement('canvas');c.trimmed.width=x1-x0+1;c.trimmed.height=y1-y0+1;c.trimmed.getContext('2d').drawImage(c,x0,y0,x1-x0+1,y1-y0+1,0,0,c.trimmed.width,c.trimmed.height);return c.trimmed;}
function weaponImage(tier,star){
 const im=tier===9&&images.final?trim(tile('final',4,1,star)):tier<3?trim(tile('edges',4,4,star*4+tier)):trim(tile('katana',10,4,star*10+tier,'blade'));
 if(im&&!im.gripMount){
  const data=im.getContext('2d').getImageData(0,0,im.width,im.height).data;let best={width:0,y:im.height*.68,x:im.width*.5};
  for(let y=Math.floor(im.height*.48);y<im.height*.84;y++){
   let count=0,sum=0;for(let x=0;x<im.width;x++)if(data[(y*im.width+x)*4+3]>150){count++;sum+=x;}
   if(count>best.width)best={width:count,y,x:sum/count};
  }
  const length=tier===0?.28:tier===1?.42:.47+tier*.007;
  // Grip just below the guard, not at 90% of the entire image (the pommel).
  im.gripMount={x:best.x/im.width,y:Math.min(.91,best.y/im.height+.029/length),guard:best.y/im.height};
 }
 return im;
}
function restoreMissingHands(source,tier,star){
 if((star!==2&&!(star===1&&(tier===5||tier===7)))||tier>=9||source.handsRestored)return;
 source.handsRestored=true;
 const donor=tile('robe4',5,2,tier);if(!donor)return;
 if(!donor.neckFree?.skinOverlay){const scratch=document.createElement('canvas');scratch.width=256;scratch.height=384;outfit(scratch.getContext('2d'),tier,3,1,128,380,300,0,0,null,3);}
 const skin=donor.neckFree?.skinOverlay;if(!skin)return;
 const pixels=skin.getContext('2d').getImageData(0,0,skin.width,skin.height).data;
 const cg=source.getContext('2d'),body=cg.getImageData(0,0,source.width,source.height).data;
 const wide=tier===5||tier===7;
 source.restoredHands=[];
 for(const side of [-1,1]){
  let minX=skin.width,minY=skin.height,maxX=-1,maxY=-1;
  for(let y=Math.floor(skin.height*.42);y<skin.height*.57;y++)for(let x=0;x<skin.width;x++){
   if((side<0?x>skin.width*.49:x<skin.width*.57)||pixels[(y*skin.width+x)*4+3]<100)continue;
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  if(maxX<minX)continue;
  const row=Math.floor(source.height*(wide?.47:.417)),lo=Math.floor(source.width*(side<0?.10:.58)),hi=Math.floor(source.width*(side<0?.48:.96)),runs=[];
  for(let x=lo;x<hi;){if(body[(row*source.width+x)*4+3]<180){x++;continue;}const start=x;while(x<hi&&body[(row*source.width+x)*4+3]>=180)x++;if(x-start>3)runs.push([start,x-1]);}
  const run=side<0?runs[0]:runs[runs.length-1];
  const wristX=(run?(run[0]+run[1])/2:source.width*(side<0?.30:.78))+(wide&&side>0?source.width*.07:0);
  let wristY=source.height*.442;
  if(!wide&&run){let y=row;while(y<source.height*.53&&body[(y*source.width+Math.round(wristX))*4+3]>140)y++;wristY=y-source.height*.008;}
  const sw=maxX-minX+1,sh=maxY-minY+1,dw=sw/skin.width*source.width,dh=sh/skin.height*source.height;
  cg.save();cg.globalCompositeOperation=wide?'source-over':'destination-over';cg.drawImage(skin,minX,minY,sw,sh,wristX-dw/2,wristY,dw,dh);cg.restore();
  source.restoredHands.push({side,x:wristX/source.width,y:wristY/source.height});
 }
}
function outfit(g,tier,star,head,x,y,h,t=0,attack=0,weaponTier=null,weaponStar=star){
  const source=tile(tier===9?'fixed'+(star+1):'robe'+(star+1),5,2,tier);if(!source)return;
  restoreMissingHands(source,tier,star);
  if(source.feetBottom===undefined){
   const footPixels=source.getContext('2d').getImageData(0,0,source.width,source.height).data;
   const count=source.width*source.height,seen=new Uint8Array(count),queue=new Int32Array(count);let largest=0;
   source.feetBottom=1;
   // Ignore detached atlas flecks: only the principal connected body defines
   // the floor, otherwise a few pixels from the next row can make feet float.
   for(let seed=0;seed<count;seed++){
    if(seen[seed]||footPixels[seed*4+3]<=140)continue;
    let read=0,write=1,bottom=0;queue[0]=seed;seen[seed]=1;
    while(read<write){const p=queue[read++],row=Math.floor(p/source.width),col=p%source.width;bottom=Math.max(bottom,row);
     for(const n of [row>0?p-source.width:-1,row<source.height-1?p+source.width:-1,col>0?p-1:-1,col<source.width-1?p+1:-1])if(n>=0&&!seen[n]&&footPixels[n*4+3]>140){seen[n]=1;queue[write++]=n;}
    }
    if(write>largest){largest=write;source.feetBottom=(bottom+1)/source.height;}
   }
  }
  if(!source.neckFree){
   const nc=document.createElement('canvas');nc.width=source.width;nc.height=source.height;const ng=nc.getContext('2d');ng.drawImage(source,0,0);
   ng.clearRect(0,Math.ceil(source.feetBottom*nc.height)+2,nc.width,nc.height);
   const ap=ng.getImageData(0,0,nc.width,Math.ceil(nc.height*.12)).data;let top=nc.height,left=nc.width,right=0;
   for(let yy=0;yy<nc.height*.12;yy++)for(let xx=Math.floor(nc.width*.3);xx<nc.width*.75;xx++)if(ap[(yy*nc.width+xx)*4+3]>180){top=Math.min(top,yy);if(yy<top+nc.height*.025){left=Math.min(left,xx);right=Math.max(right,xx);}}
   const dx=(left+right)/2/nc.width-.485,dy=top/nc.height-.02;nc.neckAnchor=[dx,dy];
   ng.globalCompositeOperation='destination-out';ng.beginPath();for(const [i,p]of [[.425,0],[.575,0],[.56,.053],[.535,.081],[.475,.057],[.43,.038]].entries()){const xx=(p[0]+dx)*nc.width,yy=(p[1]+dy)*nc.height;i?ng.lineTo(xx,yy):ng.moveTo(xx,yy);}ng.closePath();ng.fill();source.neckFree=nc;
  }
  const im=source.neckFree;
  const w=h*.6,feetOffset=h*(1-source.feetBottom);
  // Keep exposed skin neutral while recolouring the cloth. Cache a soft skin mask
  // per source tile so the animation never scans image pixels each frame.
  if(!im.skinOverlay){
   const skin=document.createElement('canvas');skin.width=im.width;skin.height=im.height;
   const sg=skin.getContext('2d');sg.drawImage(im,0,0);const pixels=sg.getImageData(0,0,skin.width,skin.height),d=pixels.data;
   const candidates=new Uint8Array(skin.width*skin.height),seen=new Uint8Array(candidates.length),queue=new Int32Array(candidates.length),hands=[];
   // Dragon embroidery is warm too. Locate connected, bright skin in the
   // anatomical hand regions before deriving the hilt anchor or skin overlay.
   for(let py=Math.floor(skin.height*.25);py<skin.height*.60;py++)for(let px=0;px<skin.width;px++){
    const at=py*skin.width+px,k=at*4,r=d[k],gr=d[k+1],b=d[k+2],u=px/skin.width;
    if(u>.12&&u<.88&&Math.abs(u-.5)>.09&&d[k+3]>180&&r>125&&gr>92&&b>70&&gr/r>.73&&b/r>.57&&r-gr>5&&gr-b>3&&r-b>13&&r-b<85)candidates[at]=1;
   }
   for(let seed=0;seed<candidates.length;seed++){
    if(!candidates[seed]||seen[seed])continue;
    let read=0,write=1,minX=skin.width,maxX=0,minY=skin.height,maxY=0;const points=[];queue[0]=seed;seen[seed]=1;
    while(read<write){const at=queue[read++],py=Math.floor(at/skin.width),px=at%skin.width;points.push([px,py]);minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);
     for(const n of [px>0?at-1:-1,px<skin.width-1?at+1:-1,py>0?at-skin.width:-1,py<skin.height-1?at+skin.width:-1])if(n>=0&&candidates[n]&&!seen[n]){seen[n]=1;queue[write++]=n;}
    }
    if(points.length>8&&maxY-minY>skin.height*.014)hands.push({points,minX,maxX,minY,maxY});
   }
   const hand=hands.filter(a=>(a.minX+a.maxX)/2<skin.width*.45&&a.maxY>skin.height*.42).sort((a,b)=>b.points.length-a.points.length)[0];
   if(hand){const lower=hand.points.filter(p=>p[1]>hand.maxY-skin.height*.035);im.skinGrip=[lower.reduce((s,p)=>s+p[0],0)/lower.length/skin.width,lower.reduce((s,p)=>s+p[1],0)/lower.length/skin.height];}
   for(let py=0;py<skin.height;py++)for(let px=0;px<skin.width;px++){
    const k=(py*skin.width+px)*4,r=d[k],gr=d[k+1],b=d[k+2],u=px/skin.width,v=py/skin.height;
    const exposed=hands.some(a=>px>a.minX-3&&px<a.maxX+4&&py>a.minY-3&&py<a.maxY+4);
    const flesh=r>70&&r>=gr*.98&&gr>=b*.98&&r-gr<55&&gr-b<42&&r>b*1.025&&(r-b)/Math.max(1,r)<.40;
    if(!exposed||!flesh)d[k+3]=0;
   }
   sg.putImageData(pixels,0,0);im.skinOverlay=skin;
  }
  g.save();g.translate(x,y);g.rotate(attack*.035);g.translate(0,feetOffset);
 if(tier===9&&images.capes){
  // The painted hems cross the nominal grid boundaries. Use their actual
  // silhouettes while retaining the original shoulder registration.
  const cape=images.capes,bounds=[[40,466],[520,914],[918,1464],[1474,2034]][star],unit=cape.width/2048;
  const sx=bounds[0]*unit,sw=(bounds[1]-bounds[0])*unit,cw=cape.width/4;
  g.save();g.translate(-h*.03,-h*.9);g.rotate(Math.sin(t*1.2)*.015-attack*.02);
  g.drawImage(cape,sx,0,sw,cape.height,-h*.5+(sx-star*cw)/cw*h*.55,0,sw/cw*h*.55,h*(.66+star*.08));g.restore();
 }
 g.save();g.filter=tiers[tier][4];for(let strip=0;strip<24;strip++){const v=strip/24,sway=Math.sin(t*2.1+v*3)*Math.max(0,v-.42)*h*.006;g.drawImage(im,0,im.height*v,im.width,im.height/24,-w*.5+sway,-h+v*h,w,h/24+.3);}g.restore();
  const hd=tile('hairStyles',5,1,Math.max(0,Math.min(4,head-1)));
  if(hd){
   const color=state.hairColor||'black';hd.colorVariants=hd.colorVariants||{};let portrait=hd.colorVariants[color];
   if(!portrait){portrait=document.createElement('canvas');portrait.width=hd.width;portrait.height=hd.height;const pg=portrait.getContext('2d');pg.drawImage(hd,0,0);
    if(color!=='black'){const pp=pg.getImageData(0,0,portrait.width,portrait.height),pd=pp.data;
     for(let py=0;py<portrait.height;py++)for(let px=0;px<portrait.width;px++){
      const k=(py*portrait.width+px)*4,r=pd[k],gr=pd[k+1],b=pd[k+2],u=px/portrait.width,v=py/portrait.height;
      const eyes=v>.405&&v<.535&&u>.34&&u<.88;
      const hair=pd[k+3]>0&&!eyes&&Math.max(r,gr,b)-Math.min(r,gr,b)<35&&r-gr<20&&b>r*.77;
      if(!hair)continue;const l=r*.2126+gr*.7152+b*.0722;let rgb;
      if(color==='brown')rgb=[l*.86+38,l*.68+15,l*.50+6];
      else if(color==='crimson')rgb=[l*.85+55,l*.38+8,l*.43+17];
      else if(color==='silver'){const z=48+l*1.05;rgb=[z*.94,z*.98,z*1.04];}
      else {const z=85+l*.98;rgb=[z*1.02,z*1.01,z];}
      for(let j=0;j<3;j++)pd[k+j]=Math.min(255,rgb[j]);
     }pg.putImageData(pp,0,0);
    }hd.colorVariants[color]=portrait;
   }
   // Retain atlas registration: hairstyle volume never changes face scale.
   const hh=h*.25,hw=hh*hd.width/hd.height,hx=-hw*.56-h*.009+im.neckAnchor[0]*w,hy=-h*1.129+im.neckAnchor[1]*h;
   g.drawImage(portrait,hx,hy,hw,hh);
   g.save();g.filter=tiers[tier][4];g.drawImage(im,0,0,im.width,im.height*.17,-w*.5,-h,w,h*.17);g.restore();
   const eyeX=hx+hw*.635,eyeY=hy+hh*.475;
   if(weaponTier!==null&&typeof drawEyeAura==='function')drawEyeAura(g,eyeX,eyeY,h,t);
  }
  if(weaponTier!==null){const sword=weaponImage(weaponTier,weaponStar);if(sword){const len=h*(weaponTier===0?.28:weaponTier===1?.42:.47+weaponTier*.007),sw=len*sword.width/sword.height,grip=im.skinGrip,mount=sword.gripMount;g.save();g.translate(grip?(grip[0]-.5)*w:-h*.16,grip?(grip[1]-1)*h-h*.014:-h*.504);g.rotate(-2.42+Math.max(0,Math.min(1,attack))*.18);
   if(weaponTier>=3){g.shadowColor='rgba(204,218,220,.75)';g.shadowBlur=Math.max(.5,h*.0015);}
   g.drawImage(sword,-sw*(mount?.x??.5),-len*(mount?.y??.74),sw,len);g.restore();}}
  for(let strip=0;strip<24;strip++){const v=strip/24,sway=Math.sin(t*2.1+v*3)*Math.max(0,v-.42)*h*.006;g.drawImage(im.skinOverlay,0,im.height*v,im.width,im.height/24,-w*.5+sway,-h+v*h,w,h/24+.3);}
 g.restore();
}
const canvas=$('#stage'),g=canvas.getContext('2d');let clock=0,last=performance.now(),effect=null,queue=[],effectHistory=[];
function fx(index,x,y,w,h,rot=0,alpha=1){const im=tile('fx',3,2,index);if(!im)return;g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=clamp(alpha);g.drawImage(im,-w/2,-h/2,w,h);g.restore();}
function envelope(p){return Math.sin(clamp(p)*Math.PI)**1.1;}
function drawEyeAura(ctx,x,y,h,time){
 if(!effect||effect.art.type==='심법'||effect.art.fx==='rebirth')return;
 const powerful=['ultimate','combo','dragon','prison','final','pressure','mind','rift'].includes(effect.art.fx);
 const phase=effect.t,gate=envelope(clamp((phase-.12)/(powerful?2.8:1.5)));
 if(gate<.01)return;
 ctx.save();
 for(const side of [-1,1]){
  const ex=x+side*h*.018,ey=y;
  ctx.fillStyle=`rgba(195,12,27,${gate*.95})`;ctx.beginPath();ctx.ellipse(ex,ey,h*.0045,h*.0027,-side*.1,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=`rgba(255,135,106,${gate*.8})`;ctx.beginPath();ctx.arc(ex,ey,h*.0013,0,Math.PI*2);ctx.fill();
 }
 const cornerX=x+h*.027,cornerY=y-h*.001;
 for(let i=0;i<24;i++){
  const q=(phase*.48+i/24)%1,px=cornerX+h*(q*.21)+Math.sin(q*8+phase*2)*h*.007*q,py=cornerY-h*(q*.08)+Math.sin(q*10-phase*3)*h*.013*q;
  const radius=h*(.003+q*.022),a=(1-q)*gate*.62;
  const smoke=ctx.createRadialGradient(px,py,0,px,py,radius);smoke.addColorStop(0,`rgba(9,2,7,${a})`);smoke.addColorStop(.5,`rgba(50,3,16,${a*.8})`);smoke.addColorStop(1,'rgba(10,0,4,0)');
  ctx.fillStyle=smoke;ctx.fillRect(px-radius,py-radius,radius*2,radius*2);
 }
 for(let i=0;i<3;i++){
  ctx.strokeStyle=`rgba(185,23,39,${gate*(.35-i*.07)})`;ctx.lineWidth=h*(.0018-i*.0003);ctx.beginPath();ctx.moveTo(cornerX,cornerY);
  ctx.bezierCurveTo(cornerX+h*.06,cornerY+h*(.012+Math.sin(time*3+i)*.009),cornerX+h*.10,cornerY-h*.075,cornerX+h*(.18+i*.012),cornerY-h*.05);ctx.stroke();
 }
 ctx.restore();
}
function drawEffect(a,t){const x=560,y=420,p=t/a.duration,col=a.art.fx;const strong=['ultimate','combo','dragon','prison','final'].includes(col);
 if(typeof drawControlledSwords==='function'&&drawControlledSwords(a,t))return;
 if(t<.55)fx(5,350,420,200+t*80,220,-t*.5,envelope(t/.7)*.65);
 if(col==='meditate'){for(let j=0;j<3;j++)fx(4,420,560-j*90,300+j*50,100,Math.sin(t+j)*.05,envelope(p)*.45);fx(5,420,400,330,430,t*.25,envelope(p)*.55);return;}
 if(['slash','draw','triple','moon','dash','beam','invisible'].includes(col)){
  const count=col==='triple'?3:col==='beam'?2:1;for(let j=0;j<count;j++){const q=(t-.4-j*.22)/.85;if(q<0||q>1)continue;const xx=330+ease(q)*310,rr=col==='moon'?-.6:j%2?.8:-.65;fx(j%2,xx,420-j*15,410,260,rr+q*.55,envelope(q));if(q>.35)fx(2,630,415,170,170,0,envelope((q-.35)/.65)*.7);}
 }
 if(['seal','palm','pulse','pressure','vortex','flame'].includes(col)){
  const q=clamp((t-.5)/1.6);fx(col==='palm'?4:5,620,460,280+q*210,160+q*160,t*.35,envelope(q));for(let j=0;j<3;j++){const z=(t-.8-j*.13)/.7;if(z>0&&z<1)fx(2,600+Math.sin(j*2)*55,430+Math.cos(j*2)*40,180+z*180,160+z*180,j,envelope(z)*.8);}
 }
 if(['rain','prison'].includes(col)){for(let j=0;j<12;j++){const q=(t-.5-(j%6)*.16)/.52;if(q>0&&q<1){const sx=380+(j*71%340),xx=sx+(620-sx)*ease(q),yy=170+ease(q)*330;fx(3,xx,yy,130,220,-.35,envelope(q)*.85);if(q>.7)fx(2,xx,510,100,110,0,envelope((q-.7)/.3)*.6);}}}
 if(['mind','rift','ultimate','combo','dragon','final','prison'].includes(col)){
  const q=clamp((t-.5)/2.0);fx(5,620,415,370+q*100,400+q*100,-q*1.2,envelope(q)*.85);
  const n=col==='mind'?3:5;for(let j=0;j<n;j++){const z=(t-.65-j*.12)/.9;if(z>0&&z<1)fx(j%2,620+Math.sin(j*2)*35,410,360+z*80,230,j*1.24+z*.3,envelope(z)*(strong?.8:.55));}
  if(t>1.3){const z=(t-1.3)/1.1;fx(2,620,420,150+ease(z)*330,150+ease(z)*330,0,envelope(z)*.9);fx(4,620,530,300+ease(z)*230,130+ease(z)*80,0,envelope(z)*.55);}
 }
}
function drawStage(){if(typeof renderCinematicScene==='function'&&renderCinematicScene())return;g.clearRect(0,0,900,850);if(images.bg){g.save();g.globalAlpha=.18;g.drawImage(images.bg,-140,-10,1180,850);g.restore();}const bg=g.createRadialGradient(450,390,50,450,390,600);bg.addColorStop(0,'rgba(30,32,37,.05)');bg.addColorStop(1,'rgba(7,11,14,.95)');g.fillStyle=bg;g.fillRect(0,0,900,850);
 g.save();g.strokeStyle='#bcd2da09';g.lineWidth=.6;for(let j=0;j<34;j++){const x=(j*97-clock*18+1800)%900,y=(j*57+clock*130)%700;g.beginPath();g.moveTo(x,y);g.lineTo(x-5,y+22);g.stroke();}g.restore();
 const fighting=effect&&effect.art.type!=='심법';let act=0,xx=fighting?295:450;
 if(effect){const t=effect.t;if(!['mind','rift','meditate','ultimate'].includes(effect.art.fx)){act=Math.sin(clamp((t-.25)/1.1)*Math.PI);xx+=Math.sin(clamp((t-.25)/1.7)*Math.PI)*50;}}
 g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.ellipse(xx,650,125,17,0,0,Math.PI*2);g.fill();
 if(fighting){g.save();g.globalAlpha=.35;g.translate(665,0);g.scale(-1,1);outfit(g,3,1,1,0,650,340,clock,0,null);g.restore();}
 outfit(g,state.robe,state.robeStar,state.head,xx,650,fighting?385:455,clock,act,effect&&['flying','spiritblades','rain'].includes(effect.art.fx)?null:state.weapon,state.weaponStar);
 if(effect)drawEffect(effect,effect.t);
 if(!effect){g.fillStyle='#8e766130';for(let j=0;j<14;j++){const y=640-(clock*17+j*41)%470,x=450+Math.sin(clock*.3+j*2.3)*130;g.fillRect(x,y,1,1);}}
}
function playArt(id){const art=allArts.find(a=>a.id===id);if(!art)return;if(art.type==='연환식'){queue=[...art.order.map(i=>({art:arts[i],duration:2.3})),{art,duration:3.4}];}else queue=[{art,duration:art.type==='심법'?3.7:2.8}];nextEffect();}
function nextEffect(){effect=queue.shift()||null;if(effect){effect.t=0;effectHistory.push(effect.art.id);$('#caption').textContent=(effect.art.type==='연환식'?'연환식 완성 · ':'')+effect.art.name;$('#caption').style.opacity=1;}else $('#caption').style.opacity=0;}
function frame(now){const dt=Math.max(0,Math.min(.04,(now-last)/1000));last=Math.max(last,now);if(state.moving){clock+=dt;if(effect){effect.t+=dt;if(effect.t>effect.duration)nextEffect();}}drawStage();requestAnimationFrame(frame);}
function persist(){try{localStorage.setItem('cheonma_design_review_v1',JSON.stringify(state));}catch{}}
function refreshSelection(){const r=tiers[state.robe];$('#outfitName').textContent=r[0]+' · '+(state.robeStar+1)+'성';$('#role').textContent=r[1];$('#stageRealm').textContent=state.robe===9?'여의경 · 유아독존':realms[state.robe];$('#equippedLabel').textContent=tiers[state.weapon][2]+' '+(state.weaponStar+1)+'성 · '+r[3];$$('#robeCards .gear').forEach((b,i)=>b.classList.toggle('selected',i===state.robe));$$('#weaponCards .gear').forEach((b,i)=>b.classList.toggle('selected',i===state.weapon));$$('#heads button').forEach(b=>{const selected=+b.dataset.head===state.head;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});$$('#hairColors button').forEach(b=>{const selected=b.dataset.hairColor===state.hairColor;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});persist();}
function buildGearCards(){for(const type of ['robe','weapon']){const root=$('#'+type+'Cards');root.innerHTML=tiers.map((r,i)=>`<button class="gear" data-tier="${i}"><canvas width="240" height="220"></canvas><div class="name"><small>${String(i+1).padStart(2,'0')} 등급 · ${state[type+'Star']+1}성</small><strong>${r[type==='robe'?0:2]}</strong><em>${type==='robe'?r[3]:i<3?'생존의 무기':i===9?'흑도 · 용 문양':'긴 외날 · 작은 코등이'}</em></div></button>`).join('');root.querySelectorAll('button').forEach((b,i)=>{const c=b.querySelector('canvas'),cg=c.getContext('2d');if(type==='robe')outfit(cg,i,state.robeStar,state.head,120,218,178,0,0,null);else{const im=weaponImage(i,state.weaponStar);if(im){const h=i===0?110:190,w=h*im.width/im.height;cg.drawImage(im,(240-w)/2,(220-h)/2,w,h);}}b.onclick=()=>{state[type]=i;effect=null;queue=[];refreshSelection();};});}refreshSelection();}
function buildLineup(){$('#lineup').innerHTML=tiers.map((r,i)=>`<div class="line-item"><canvas width="180" height="270"></canvas><small>${i+1}등급 · ${state.robeStar+1}성</small><span>${r[0]}</span></div>`).join('');$$('#lineup canvas').forEach((c,i)=>outfit(c.getContext('2d'),i,state.robeStar,state.head,90,255,215,0,0,null));}
function buildArts(category='all'){$('#artCards').innerHTML=allArts.filter(a=>category==='all'||a.type===category).map(a=>`<article class="art"><div><small>${a.type} · ${realms[a.realm]} 자동 해금</small><h3>${a.name}</h3><p>${a.desc}</p>${a.order?`<p class="order">${a.order.map(i=>arts[i].name).join(' → ')}</p>`:''}</div><button data-art="${a.id}">${a.type==='연환식'?'연계 재생':'연출 보기'}</button></article>`).join('');$$('[data-art]').forEach(b=>b.onclick=()=>playArt(+b.dataset.art));}
function tab(name){state.tab=name;$$('.tab-panel').forEach(e=>e.hidden=e.id!==name);$$('nav button').forEach(e=>e.classList.toggle('active',e.dataset.tab===name));$('aside').scrollTop=0;persist();}
async function init(){await Promise.all(Object.entries(assetUrls).map(([k,v])=>loadImage(k,v)));$('#heads').innerHTML=[[1,'높은 묶음'],[2,'푼 장발'],[3,'반묶음'],[4,'낮은 묶음'],[5,'짧은 머리']].map(([n,s])=>`<button data-head="${n}">${s}</button>`).join('');$('#hairColors').innerHTML=[['black','흑색'],['brown','갈색'],['crimson','적색'],['silver','은색'],['white','백색']].map(([color,label])=>`<button data-hair-color="${color}" aria-label="머리색 ${label}"><i aria-hidden="true"></i>${label}</button>`).join('');$$('[data-hair-color]').forEach(b=>b.onclick=()=>{state.hairColor=b.dataset.hairColor;buildGearCards();buildLineup();});$$('[data-head]').forEach(b=>b.onclick=()=>{state.head=+b.dataset.head;buildGearCards();buildLineup();});$$('nav button').forEach(b=>b.onclick=()=>tab(b.dataset.tab));$$('[data-star]').forEach(b=>b.onclick=()=>{const group=b.closest('[data-target]');state[group.dataset.target+'Star']=+b.dataset.star;group.querySelectorAll('button').forEach(e=>e.classList.toggle('active',e===b));buildGearCards();buildLineup();});$$('.star-picker').forEach(group=>group.querySelectorAll('button').forEach(b=>b.classList.toggle('active',+b.dataset.star===state[group.dataset.target+'Star'])));$$('[data-category]').forEach(b=>b.onclick=()=>{$$('[data-category]').forEach(e=>e.classList.toggle('active',e===b));buildArts(b.dataset.category);});$('#storyCards').innerHTML=chapters.map((c,i)=>`<article class="chapter"><small>제 ${i+1}장 · ${c[0]} · ${tiers[i][1]}</small><h3>${c[1]}</h3><p>${c[2]}</p></article>`).join('');$('#attackBtn').onclick=()=>playArt(3);$('#spinBtn').onclick=()=>{$('.stage-wrap').classList.toggle('zoom');$('#spinBtn').textContent=$('.stage-wrap').classList.contains('zoom')?'전체 보기':'확대 보기';};$('#motionBtn').onclick=()=>{state.moving=!state.moving;$('#motionBtn').textContent=state.moving?'동작 멈춤':'동작 재생';};buildGearCards();buildLineup();buildArts();tab(['look','weapon','arts','story'].includes(state.tab)?state.tab:'look');window.designReady=true;requestAnimationFrame(frame);}
if(location.pathname.includes('admin')){const bar=document.createElement('div');bar.className='admin-bar';bar.innerHTML='<b>관리자 디자인 확인</b><span>모든 의복·무기·무공 개방 · 소모 재화 없음</span><button id="testAll">전 무공 순차 재생</button>';$('main').prepend(bar);bar.querySelector('button').onclick=()=>{queue=arts.map(art=>({art,duration:2.8}));nextEffect();};}
init();
window.designDebug={getState:()=>({...state}),getEffect:()=>effect?{name:effect.art.name,time:effect.t}:null,getHistory:()=>effectHistory,playArt,select:(robe,weapon,star=3)=>{state.robe=robe;state.weapon=weapon;state.robeStar=state.weaponStar=star;buildGearCards();buildLineup();},data:{tiers,arts,minds,combos,chapters},assets:images};
