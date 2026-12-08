// Feed the same articulated character renderer to the isolated animation room.
(()=>{
 const original=outfit;
 const source=(tier,star)=>tile(tier===9?'fixed'+(star+1):'robe'+(star+1),5,2,tier);
 const prepare=(tier,star)=>{const im=source(tier,star);if(im&&!im.neckFree?.skinOverlay){const c=document.createElement('canvas');c.width=256;c.height=384;original(c.getContext('2d'),tier,star,1,128,380,300,0,0,null,star);}return im;};
 window.gameArt={
  ...window.createArtAssetControls({images,tiles,urls:assetUrls,onChange:()=>{if(window.designReady){buildGearCards();buildLineup();}}}),
  ready:()=>!!window.designReady,
  outfit:original,weapon:weaponImage,special:index=>tile('signatures',2,2,index),spiritFx:index=>tile('spiritMaterials',2,2,index),
  grip(tier,star){const im=prepare(tier,star),hand=im?.neckFree?.skinGrip,offset=1-(im?.feetBottom||1);return {x:hand?(hand[0]-.5)*.6:-.16,y:(hand?hand[1]-1:-.49)+offset};},
  eye(tier,star,head){const im=prepare(tier,star),hd=tile('hairStyles',5,1,clamp(head-1,0,4)),anchor=im?.neckFree?.neckAnchor||[0,0],offset=1-(im?.feetBottom||1),hw=hd?.width/hd?.height*.25||.15;return {x:hw*.075-.009+anchor[0]*.6,y:-1.129+anchor[1]+.25*.475+offset};},
  eyeAura:(...args)=>drawEyeAura(...args.slice(0,5))
 };
 outfit=function(cg,tier,star,head,x,y,h,time=0,attack=0,weaponTier=null,weaponStar=star){
  if(cg!==g||h<350||x===0||!window.characterMotion?.drawPreview)return original(...arguments);
  const art=effect?.art,fx=art?.fx||null,elapsed=effect?.t||0,duration=effect?.duration||2.8;
  const timing=window.previewArtTiming?.(art,duration),control=['rain','spiritblades','flying','swordstorm'].includes(fx),large=['mind','rift','ultimate','combo','dragon','prison','final','inferno','eclipse'].includes(fx);
  const first=timing?.first??duration*.39;
  const hits=timing?.hits??(control?5:fx==='triple'?3:large?3:1),interval=timing?.interval??.2;
  return window.characterMotion.drawPreview(cg,{robe:tier,robeStar:star,head,hairColor:state.hairColor,weapon:state.weapon,weaponStar},{x,y,h,time,id:art?.id,fx,elapsed,first,lastHit:first+(hits-1)*interval,duration,hits,interval,hideWeapon:weaponTier===null});
 };
})();
