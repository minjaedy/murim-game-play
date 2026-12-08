// Dedicated, isolated preview entry used by the admin's animation room.
(()=>{
 'use strict';
 const params=new URLSearchParams(location.search),scene=params.get('scene');
 if(!scene)return;
 const embed=params.get('embed')==='1';
 if(embed){
  const css=document.createElement('style');
  css.textContent='html,body{margin:0!important;background:#080b10!important;min-width:0!important}body>header,main>.intro,.admin-bar,aside,.collection,footer,.stage-top,.stage-bottom{display:none!important}main,.workspace,.stage-wrap{padding:0!important;margin:0!important;border:0!important;display:block!important;width:100%!important;max-width:none!important;border-radius:0!important}.stage-wrap{height:100dvh!important;min-height:0!important}#stage{width:100%!important;height:100%!important;object-fit:contain!important}#caption{top:8%!important;bottom:auto!important;pointer-events:none}';
  document.head.append(css);
 }
 const start=()=>{
  if(!window.designReady){setTimeout(start,40);return;}
  // Appearance is passed as numeric values only; this preview keeps its own save.
  for(const key of ['robe','robeStar','weapon','weaponStar','head']){
   const value=Number(params.get(key));if(params.has(key)&&Number.isInteger(value))state[key]=clamp(value,key==='head'?1:0,key==='head'?5:key.endsWith('Star')?3:9);
  }
  if(['black','brown','crimson','silver','white'].includes(params.get('hairColor')))state.hairColor=params.get('hairColor');
  state.moving=true;
  if(scene==='rebirth')playRebirthScene();
  else if(scene==='beast'){
   const kind=params.get('kind'),index=Number(params.get('index'));
   if(['hunt','absorb','ability'].includes(kind)&&Number.isInteger(index)&&index>=0&&index<=3)window.playBeastScene(kind,index);
  }else if(scene==='art'||scene==='combo'){
   const id=Number(params.get('id'));if(Number.isInteger(id))playArt(id);
  }
  window.sceneEntryReady=true;
 };
 start();
})();
