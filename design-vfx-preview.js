// Use the combat renderer in the animation room, with the same hit/pose timing.
(()=>{
 const timing=[[.48,1,0],[.43,3,.19],[.5,1,0],[.66,1,0],[.47,3,.2],[.62,2,.21],[.78,1,0],[.65,2,.22],[.62,4,.15],[.76,1,0],[.58,4,.18],[.57,8,.09],[.75,3,.22],[.73,3,.25],[.76,2,.32],[1.03,1,0],[.83,2,.3],[.9,5,.13],[.58,6,.11],[.62,6,.13]];
 const comboTiming=[[.56,3,.15],[.58,4,.16],[.6,6,.13],[1.02,1,0],[.42,7,.1],[.65,4,.18],[.52,9,.11],[.82,3,.2]];
 window.previewArtTiming=(art,duration=2.8)=>{
  const data=timing[art?.id]||comboTiming[(art?.id||0)-200];if(!data)return null;
  const [first,hits,interval]=data,actual=art.id>=200?2:first+(hits-1)*interval+.7,k=duration/actual;
  return {...art,first:first*k,hits,interval:interval*k,duration};
 };
 const prior=drawEffect;
 drawEffect=function(a,t){
  const art=window.previewArtTiming(a.art,a.duration);
  if(!art||!window.martialVfx)return prior(a,t);
  return window.martialVfx.draw(g,art,t,{x:330,tx:620,floor:650,duration:a.duration,scale:1.65,atlas:i=>tile('fx',3,2,i),special:i=>tile('signatures',2,2,i),weapon:weaponImage(state.weapon,state.weaponStar)});
 };
})();
