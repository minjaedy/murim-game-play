// The same source-art controls are used by live combat and the animation room.
(()=>{
 'use strict';
 const labels={bg:'전장 배경',warriors:'적과 빌런 원화 · 4 × 2',parts:'캐릭터 파츠',fx:'무공 효과 원화 · 3 × 2',capes:'망토',katana:'일본도 · 10 × 4',edges:'초급 무기 · 4 × 4',final:'천마검 · 4 × 1',heroHead:'기본 얼굴',hairStyles:'머리 모양 · 5 × 1',beasts:'영수 · 4 × 1'};
 for(let i=1;i<=4;i++){labels['robe'+i]=`${i}성 의복 · 5 × 2`;labels['fixed'+i]=`${i}성 흑룡포 · 5 × 2`;}
 labels.signatures='장법 · 마룡 · 홍련 · 심검 원화 · 2 × 2';
 labels.spiritMaterials='현무 · 기린 · 청룡 · 봉황 스킬 원화 · 2 × 2';
 labels.battlefieldsA='전장 1~4장 · 2 × 2';
 labels.battlefieldsB='전장 5~8장 · 2 × 2';
 labels.battlefieldsC='전장 9~10장 · 천외봉 날씨 · 2 × 2';
 window.createArtAssetControls=function({images,tiles,urls,onChange}){
  const original={...urls},revision={value:0};
  function assetEntries(){return Object.keys(original).map(key=>({key,label:labels[key]||key,url:images[key]?.src||((window.DESIGN_ASSETS||{})[original[key]]||original[key]),width:images[key]?.naturalWidth||images[key]?.width||0,height:images[key]?.naturalHeight||images[key]?.height||0}));}
  async function replaceAsset(key,data){
   if(!Object.hasOwn(original,key))throw new Error('알 수 없는 원화입니다.');
   if(data!==null&&(typeof data!=='string'||!/^data:image\/(?:png|webp|jpeg);base64,/i.test(data)))throw new Error('PNG, WebP, JPG 원화만 사용할 수 있습니다.');
   const url=data===null?((window.DESIGN_ASSETS||{})[original[key]]||original[key]):data;
   const im=new Image();im.src=url;await im.decode();
   if(!im.naturalWidth||!im.naturalHeight||im.naturalWidth>10000||im.naturalHeight>10000||im.naturalWidth*im.naturalHeight>40000000)throw new Error('원화는 4천만 화소 이하로 선택하세요.');
   images[key]=im;for(const cached of Object.keys(tiles))delete tiles[cached];
   if(key==='bg'&&typeof monastery!=='undefined')monastery.src=url;
   if(key==='warriors'&&typeof warriorAtlas!=='undefined')warriorAtlas.src=url;
   if(key==='beasts'&&typeof beastAtlas!=='undefined')beastAtlas.src=url;
   if(key==='beasts')document.querySelectorAll('[data-beast-art]').forEach(el=>el.style.backgroundImage=`url("${url}")`);
   revision.value++;onChange?.(key);window.characterMotion?.clearCache?.();window.gameIcons?.invalidate?.();
   window.dispatchEvent(new CustomEvent('artassetchange',{detail:{key,revision:revision.value}}));
   return {key,width:im.naturalWidth,height:im.naturalHeight};
  }
  return {assetEntries,replaceAsset,assetRevision:()=>revision.value};
 };
})();
