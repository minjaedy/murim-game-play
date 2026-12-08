import * as THREE from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { createFighter } from './actor.js';
import { buildArena, createEffects } from './arena.js';

const $ = selector => document.querySelector(selector);
const canvas = $('#battle3d');
const loading = $('#loading');
const actions = {
  slash: {duration:1.1, first:.55, last:.70, damage:19, reach:2.5, name:'천마일섬'},
  thrust:{duration:1.0, first:.46, last:.62, damage:23, reach:2.8, name:'멸혼검'},
  dodge: {duration:.85, first:.08, last:.70, damage:0, name:'혈영보'},
  guard: {duration:1.1, first:0, last:.95, damage:0, name:'철벽세'},
  hit: {duration:.30, first:0, last:.12, damage:0, name:'피격'},
  dead:{duration:1.2, first:0, last:1.2, damage:0, name:'쓰러짐'}
};
const phaseNames = {idle:'대기',windup:'준비',active:'발동',recovery:'회수'};
let renderer, scene, camera, controls, arena, effects, hero, enemy;
let time=0,lastT=null,dt=0,frame=0,auto=false,enemyEnabled=false,ended=false,autoNext=1.3,enemyNext=1.8;
let hitLog=[],lastEvent='검법을 선택해 동작을 확인하세요',cameraClose=false,shake=0,comboStep=0,enemyStep=0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = {speed:1};
let viewer=null;
let cameraMobile=null;

const v = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const ease = x => { x=THREE.MathUtils.clamp(x,0,1); return x*x*(3-2*x); };
function fighterState(rig,id,x,yaw){
  rig.root.position.set(x,0,0);rig.root.rotation.y=yaw;scene.add(rig.root);
  return {id,rig,hp:100,action:'idle',actionTime:0,hasHit:false,home:v(x,0,0),hitFlash:0};
}
function phase(f){
  if(f.action==='idle')return 'idle';
  const a=actions[f.action];
  return f.actionTime<a.first?'windup':f.actionTime<=a.last?'active':'recovery';
}
function begin(f,name){
  if(ended||f.hp<=0||!actions[name])return false;
  const cancellable = ['guard','dodge'].includes(name)&&phase(f)==='windup';
  if(f.action!=='idle'&&!cancellable)return false;
  f.action=name;f.actionTime=0;f.hasHit=false;
  if(f===hero)lastEvent=actions[name].name;
  return true;
}
function act(name){return begin(hero,name);}
function setAuto(on){
  auto=Boolean(on);enemyEnabled=auto;
  $('#enemyAI').checked=enemyEnabled;
  autoNext=time+.65;enemyNext=time+1.25;
  $('#autoCombat').setAttribute('aria-pressed',String(auto));
  $('#autoCombat').innerHTML=`<span class="play-icon">${auto?'Ⅱ':'▶'}</span> ${auto?'대련 중지':'자동 대련'}`;
  return auto;
}
function reset(){
  time=0;dt=0;lastT=null;ended=false;hitLog=[];comboStep=enemyStep=0;shake=0;setAuto(false);
  for(const f of [hero,enemy]){f.hp=100;f.action='idle';f.actionTime=0;f.hasHit=false;f.hitFlash=0;f.rig.root.position.copy(f.home);f.rig.update({time:0,action:'idle',actionTime:0});}
  // Dispose active FX so a reset never replays an old impact on a fresh duel.
  effects.dispose();effects=createEffects(scene);
  $('#result').hidden=true;lastEvent='검법을 선택해 동작을 확인하세요';renderHUD();
}
function finish(){
  if(ended)return;
  ended=true;auto=false;enemyEnabled=false;$('#enemyAI').checked=false;
  $('#autoCombat').setAttribute('aria-pressed','false');$('#autoCombat').innerHTML='<span class="play-icon">▶</span> 자동 대련';
  $('#resultText').textContent=hero.hp>0?'승리':'패배';
  // Let the fall complete before the result overlay appears.
}
function impact(source,target){
  const attack=actions[source.action];
  const direction=target.rig.root.position.clone().sub(source.rig.root.position).normalize();
  const origin=source.rig.root.position.clone().add(v(0,1.12,0)).addScaledVector(direction,.55);
  if(source.action==='thrust')effects.thrust({origin,direction});
  else effects.slash({origin,direction,power:source===hero?1.15:.85,color:source===hero?0xee4538:0xc3d4e4});
  let damage=attack.damage*(source===enemy?.68:1),outcome='hit';
  const targetPhase=phase(target);
  if(source.rig.root.position.distanceTo(target.rig.root.position)>attack.reach){damage=0;outcome='miss';}
  else if(target.action==='dodge'&&targetPhase==='active'){damage=0;outcome='dodged';}
  else if(target.action==='guard'&&targetPhase==='active'){damage*=.15;outcome='guarded';}
  const before=target.hp;target.hp=Math.max(0,target.hp-damage);damage=before-target.hp;
  hitLog.push({source:source.id,target:target.id,action:source.action,at:time,phase:phase(source),damage,outcome});
  if(hitLog.length>128)hitLog.shift();
  if(damage>0){
    target.hitFlash=.25;shake=reducedMotion?0:.12;
    effects.burst({origin:target.rig.root.position.clone().add(v(0,1.08,0)),color:outcome==='guarded'?0xc1dae7:0xef6650,power:outcome==='guarded'?.45:.8});
    if(target.hp<=0){target.action='dead';target.actionTime=0;finish();}
    else if(outcome==='hit' && (target.action==='idle'||targetPhase==='windup')){target.action='hit';target.actionTime=0;target.hasHit=true;}
  }
  lastEvent=outcome==='dodged'?'혈영보 · 회피':outcome==='guarded'?'철벽세 · 방어':outcome==='miss'?'검격이 빗나갔다':`${actions[source.action]?.name||'검격'} · ${Math.round(damage)}`;
}
function updateFighter(f,target,delta){
  f.hitFlash=Math.max(0,f.hitFlash-delta);
  if(f.action!=='idle'){
    f.actionTime+=delta;
    const a=actions[f.action];
    if(a.damage>0&&!f.hasHit&&f.actionTime>=a.first&&f.actionTime<=a.last&&!ended){f.hasHit=true;impact(f,target);}
    if(f.actionTime>=a.duration&&f.action!=='dead'){f.action='idle';f.actionTime=0;f.hasHit=false;}
  }
  const a=actions[f.action],t=f.actionTime;
  let advance=0;
  if(f.action==='slash')advance=.32*ease(t/.38)*(1-ease((t-.62)/.48));
  if(f.action==='thrust')advance=.5*ease(t/.34)*(1-ease((t-.58)/.42));
  if(f.action==='dodge')advance=-.8*Math.sin(Math.PI*ease(t/.85));
  if(f.action==='hit')advance=-.08*Math.sin(Math.PI*THREE.MathUtils.clamp(t/.3,0,1));
  f.rig.root.position.copy(f.home).add(v((f===hero?1:-1)*advance,0,0));
  f.rig.update({time,action:f.action,actionTime:t,duration:a?.duration||1,move:advance,hit:f.hitFlash});
}
function update(delta){
  time+=delta;
  if(!ended){
    if(auto&&hero.action==='idle'&&time>=autoNext){
      const defensive=enemy.action!=='idle'&&phase(enemy)==='windup';
      const name=defensive&&comboStep%3===2?'dodge':['slash','thrust','guard','slash','thrust'][comboStep%5];
      begin(hero,name);comboStep++;autoNext=time+1.28;
    }
    if(enemyEnabled&&enemy.action==='idle'&&time>=enemyNext){begin(enemy,enemyStep++%2?'thrust':'slash');enemyNext=time+2.15;}
  }
  updateFighter(hero,enemy,delta);updateFighter(enemy,hero,delta);
  if(ended&&Math.max(hero.action==='dead'?hero.actionTime:0,enemy.action==='dead'?enemy.actionTime:0)>1.15)$('#result').hidden=false;
  arena.update(delta,time);effects.update(delta,time);shake=Math.max(0,shake-delta);
  renderHUD();
}
function renderHUD(){
  for(const f of [hero,enemy]){
    $(`#${f.id}Hp`).textContent=String(Math.ceil(f.hp));$(`#${f.id}HpBar`).style.width=f.hp+'%';
    $(`#${f.id}State`).textContent=f.hp<=0?'패배':f.action==='idle'?'대기':`${actions[f.action].name} · ${phaseNames[phase(f)]}`;
  }
  for(const b of document.querySelectorAll('[data-action]')){
    const name=b.dataset.action;b.classList.toggle('active',hero.action===name);
    b.disabled=ended||(hero.action!=='idle'&&!(['guard','dodge'].includes(name)&&phase(hero)==='windup'));
  }
  $('#eventText').textContent=lastEvent;
}
function cameraHome(){
  const mobile=innerWidth<600;
  cameraMobile=mobile;
  camera.position.set(mobile?4.7:3.4,mobile?3.0:2.6,mobile?6.2:5.5);
  controls.target.set(0,.88,0);controls.minDistance=2.4;controls.maxDistance=13;controls.update();
  cameraClose=false;$('#closeCamera').setAttribute('aria-pressed','false');$('#cameraLabel').textContent='자유 시점';
}
function resize(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
  if(cameraMobile!==(innerWidth<600))cameraHome();
}
function state(){
  const hm=hero.rig.metrics(),em=enemy.rig.metrics();
  const actor=f=>({hp:f.hp,action:f.action,actionTime:f.actionTime,phase:phase(f),position:f.rig.root.position.toArray()});
  return {time,dt,frame,auto,enemyAI:enemyEnabled,ended,hero:actor(hero),enemy:actor(enemy),hitLog:hitLog.map(e=>({...e})),finiteTransforms:hm.finiteTransforms&&em.finiteTransforms,swordAttachedToHand:hm.swordAttachedToHand&&em.swordAttachedToHand,render:{frames:frame,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,webgl:renderer.getContext() instanceof WebGL2RenderingContext}};
}
function tick(timestamp){
  const monotonic=lastT===null?timestamp:Math.max(lastT,timestamp);
  dt=lastT===null?0:Math.max(0,Math.min(.05,(monotonic-lastT)/1000));lastT=monotonic;
  if(document.hidden||$('#modelDialog').open)dt=0;
  update(dt*clock.speed);controls.update();
  // A bounded target offset produces an impact accent without changing the orbit input.
  const offset=shake>0?Math.sin(time*110)*shake*.05:0;camera.position.y+=offset;
  renderer.render(scene,camera);camera.position.y-=offset;
  if(viewer&&$('#modelDialog').open){viewer.controls.update();viewer.mixer?.update(Math.min(.05,viewer.clock.getDelta()));viewer.renderer.render(viewer.scene,viewer.camera);}
  frame++;requestAnimationFrame(tick);
}
function setupInput(){
  for(const button of document.querySelectorAll('[data-action]'))button.addEventListener('click',()=>act(button.dataset.action));
  $('#autoCombat').addEventListener('click',()=>{if(ended)reset();setAuto(!auto);});
  $('#enemyAI').addEventListener('change',e=>{enemyEnabled=e.target.checked;enemyNext=time+.8;});
  $('#resetScene').addEventListener('click',reset);$('#resultReset').addEventListener('click',reset);
  $('#resetCamera').addEventListener('click',cameraHome);
  $('#closeCamera').addEventListener('click',()=>{
    if(cameraClose){cameraHome();return;}
    cameraClose=true;camera.position.set(1.1,1.75,2.5);controls.target.set(-.55,1.05,0);controls.update();
    $('#closeCamera').setAttribute('aria-pressed','true');$('#cameraLabel').textContent='근접 시점';
  });
  addEventListener('keydown',event=>{
    if(event.repeat||event.ctrlKey||event.metaKey||event.altKey||$('#modelDialog').open||['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;
    const name=({'1':'slash','2':'thrust','3':'dodge','4':'guard'})[event.key];
    if(name){event.preventDefault();act(name);}
  });
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{lastT=null;});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();loading.hidden=false;loading.classList.add('error');loading.textContent='그래픽 연결이 중단됐습니다. 페이지를 새로고침해 주세요.';});
  $('#modelOpen').addEventListener('click',()=>{$('#modelDialog').showModal();initViewer();});
  $('#modelDialog').addEventListener('close',()=>{lastT=null;});
  $('#modelFile').addEventListener('change',loadModel);
}
function fitViewerModel(){
  if(!viewer?.model)return;
  const bounds=new THREE.Box3().setFromObject(viewer.model);
  const sphere=bounds.getBoundingSphere(new THREE.Sphere());
  const vertical=THREE.MathUtils.degToRad(viewer.camera.fov/2);
  const horizontal=Math.atan(Math.tan(vertical)*viewer.camera.aspect);
  const distance=sphere.radius*1.15/Math.sin(Math.min(vertical,horizontal));
  const direction=v(2.4,.6,3).normalize();
  viewer.controls.target.copy(sphere.center);
  viewer.camera.position.copy(sphere.center).addScaledVector(direction,distance);
  viewer.camera.near=Math.max(.001,sphere.radius*.005);
  viewer.camera.far=distance*3+sphere.radius*2;
  viewer.camera.updateProjectionMatrix();
  viewer.controls.minDistance=sphere.radius*1.3;
  viewer.controls.maxDistance=distance*3;
  viewer.controls.update();
}
function initViewer(){
  if(viewer)return;
  const viewScene=new THREE.Scene();viewScene.add(new THREE.HemisphereLight(0xd6e8ff,0x4c342c,3));
  const key=new THREE.DirectionalLight(0xffe5cd,3);key.position.set(3,4,3);viewScene.add(key);
  const fill=new THREE.DirectionalLight(0x8fbaf5,2);fill.position.set(-3,2,-1);viewScene.add(fill);
  const viewCamera=new THREE.PerspectiveCamera(35,1,.01,100);viewCamera.position.set(3,1.6,3);
  const viewRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true});viewRenderer.setPixelRatio(Math.min(devicePixelRatio,1.5));viewRenderer.toneMapping=THREE.ACESFilmicToneMapping;
  $('#modelViewport').append(viewRenderer.domElement);
  const viewControls=new OrbitControls(viewCamera,viewRenderer.domElement);viewControls.target.set(0,.8,0);viewControls.enableDamping=true;viewControls.update();
  viewer={scene:viewScene,camera:viewCamera,renderer:viewRenderer,controls:viewControls,model:null,mixer:null,clock:new THREE.Clock()};
  new ResizeObserver(()=>{
    const el=$('#modelViewport');if(!el.clientWidth||!el.clientHeight)return;
    viewRenderer.setSize(el.clientWidth,el.clientHeight);
    viewCamera.aspect=el.clientWidth/el.clientHeight;viewCamera.updateProjectionMatrix();
    fitViewerModel();
  }).observe($('#modelViewport'));
}
async function loadModel(){
  const file=$('#modelFile').files[0];if(!file)return;
  const status=$('#modelStatus');if(!file.name.toLowerCase().endsWith('.glb')||file.size>100*1024*1024){status.textContent='100MB 이하의 GLB 파일을 선택해 주세요.';return;}
  status.textContent='모델을 읽는 중…';
  try{
    const {GLTFLoader}=await import('./vendor/GLTFLoader.js');
    // This is a local inspection path, not an upload. Block external URIs in uploaded GLB files.
    const manager=new THREE.LoadingManager();manager.setURLModifier(url=>{if(!/^(data:|blob:)/.test(url))throw new Error('텍스처가 포함된 단일 GLB 파일이 필요합니다.');return url;});
    const model=await new GLTFLoader(manager).parseAsync(await file.arrayBuffer(),'');
    const bounds=new THREE.Box3().setFromObject(model.scene),size=bounds.getSize(v());
    if(!Number.isFinite(size.length())||size.length()===0)throw new Error('표시할 수 있는 메시가 없습니다.');
    if(viewer.model){viewer.scene.remove(viewer.model);viewer.model.traverse(obj=>{obj.geometry?.dispose();const mats=Array.isArray(obj.material)?obj.material:[obj.material];for(const mat of mats)if(mat){for(const value of Object.values(mat))if(value?.isTexture)value.dispose();mat.dispose();}});}
    const scale=1.85/Math.max(size.x,size.y,size.z);model.scene.scale.setScalar(scale);bounds.setFromObject(model.scene);
    const center=bounds.getCenter(v());model.scene.position.sub(v(center.x,bounds.min.y,center.z));viewer.scene.add(model.scene);viewer.model=model.scene;
    viewer.mixer=new THREE.AnimationMixer(model.scene);let skinned=0;model.scene.traverse(obj=>{if(obj.isSkinnedMesh)skinned++;});
    status.textContent=`${file.name} · ${skinned?'관절 모델':'정적 모델'} · 애니메이션 ${model.animations.length}개${model.animations.length?'':' · 전투 동작은 별도 제작이 필요합니다.'}`;
    const select=$('#modelClip');select.replaceChildren();$('#clipControl').hidden=!model.animations.length;
    for(const [i,clip]of model.animations.entries()){const option=document.createElement('option');option.value=String(i);option.textContent=clip.name||`동작 ${i+1}`;select.append(option);}
    const play=()=>{viewer.mixer.stopAllAction();if(model.animations[Number(select.value)])viewer.mixer.clipAction(model.animations[Number(select.value)]).play();};select.onchange=play;play();viewer.clock.getDelta();
    fitViewerModel();
  }catch(error){status.textContent=`모델을 열 수 없습니다. ${error.message}`;}
}
try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<600?1.5:2));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(40,1,.05,120);
  controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.065;controls.maxPolarAngle=Math.PI/2-.07;controls.minPolarAngle=.35;controls.enablePan=false;
  arena=buildArena(scene);effects=createEffects(scene);
  hero=fighterState(createFighter(), 'hero',-.95,Math.PI/2);enemy=fighterState(createFighter({enemy:true}),'enemy',.95,-Math.PI/2);
  setupInput();cameraHome();resize();reset();
  window.murim3D={ready:true,state,act,reset,setAuto,version:1};
  loading.hidden=true;requestAnimationFrame(tick);
}catch(error){loading.classList.add('error');loading.textContent=`3D 연무장을 열지 못했습니다. WebGL 2를 지원하는 최신 브라우저로 실행해 주세요. (${error.message})`;console.error(error);}
