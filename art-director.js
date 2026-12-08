// Administrator artwork and presentation controls. Combat saves are untouched.
(() => {
  'use strict';
  if (window.artDirection) return;
  const FIELDS = Object.freeze({
    characterScale: {label:'캐릭터 크기',min:.6,max:1.6},
    weaponScale: {label:'무기 크기',min:.5,max:1.8},
    beastScale: {label:'영물 크기',min:.5,max:2},
    effectScale: {label:'이펙트 크기',min:.4,max:2.2},
    effectSpeed: {label:'이펙트 속도',min:.35,max:2},
    effectBrightness: {label:'이펙트 밝기',min:.3,max:2}
  });
  const DEFAULTS = Object.freeze(Object.fromEntries(Object.keys(FIELDS).map(key=>[key,1])));
  const ADMIN = window.GAME_ADMIN===true || /(?:^|\/)design-admin\.html$/i.test(location.pathname);
  const SETTINGS_KEY='cheonma_art_direction_settings_v1', SIGNAL_KEY='cheonma_art_direction_assets_v1';
  const DB_NAME='cheonma_art_direction_v1', STORE='assets', BUS='cheonma-art-direction-v1';
  const MAX_IMAGE=16*1024*1024, MAX_BUNDLE=128*1024*1024;
  let values=DEFAULTS, initialized=false, dialog=null, selected='', busy=false, database=null;
  let entries=[], applied=new Map(), overrides=new Map(), priorPause=null, ownsPause=false;
  let channel=null, initPromise=null, refreshQueue=Promise.resolve(), mirrorFrame=0;
  const instance=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  function normalized(input={}) {
    const out={};for(const [key,range]of Object.entries(FIELDS)){
      const n=Number(input?.[key]);out[key]=Number.isFinite(n)?Math.min(range.max,Math.max(range.min,n)):1;
    }return Object.freeze(out);
  }
  function notify(){window.dispatchEvent(new CustomEvent('artdirectionchange',{detail:{settings:values}}));}
  function status(message,error=false){const el=dialog?.querySelector('[data-ad-status]');if(el){el.textContent=message;el.dataset.error=String(error);}}
  function errorText(error){return error?.name==='QuotaExceededError'?'브라우저 저장 공간이 부족합니다. 다른 원화를 복원한 뒤 다시 시도해 주세요.':error?.message||'설정을 적용하지 못했습니다.';}
  function storeSettings(){localStorage.setItem(SETTINGS_KEY,JSON.stringify(values));}
  function syncSliders(){if(!dialog)return;for(const key of Object.keys(FIELDS)){const input=dialog.querySelector(`[data-ad-setting="${key}"]`),out=dialog.querySelector(`[data-ad-value="${key}"]`);if(input)input.value=values[key];if(out)out.textContent=values[key].toFixed(2)+'×';}}
  function setSetting(key,value){
    if(!ADMIN||!FIELDS[key]||!Number.isFinite(Number(value)))return false;
    values=normalized({...values,[key]:Number(value)});try{storeSettings();}catch(error){status(errorText(error),true);}
    syncSliders();notify();publish({kind:'settings',settings:values});return true;
  }
  function resetSettings(){if(!ADMIN)return false;values=DEFAULTS;try{storeSettings();}catch(error){status(errorText(error),true);}syncSliders();notify();publish({kind:'settings',settings:values});return true;}
  function openDatabase(){
    if(database)return Promise.resolve(database);
    return new Promise((resolve,reject)=>{const request=indexedDB.open(DB_NAME,1);
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:'key'});};
      request.onerror=()=>reject(new Error('원화 저장 공간을 열 수 없습니다. 브라우저의 사이트 저장 권한을 확인해 주세요.'));
      request.onblocked=()=>reject(new Error('다른 게임 창을 닫고 원화 저장을 다시 시도해 주세요.'));
      request.onsuccess=()=>{database=request.result;database.onversionchange=()=>{database.close();database=null;};resolve(database);};
    });
  }
  async function allStored(){const db=await openDatabase();return new Promise((resolve,reject)=>{const request=db.transaction(STORE,'readonly').objectStore(STORE).getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
  async function writeStored(key,dataURL){const db=await openDatabase();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);if(dataURL===null)store.delete(key);else store.put({key,dataURL});tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('원화 저장이 취소되었습니다.'));});}
  async function decoded(dataURL){
    if(typeof dataURL!=='string'||!/^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/=\r\n]+$/.test(dataURL))throw new Error('PNG, JPG, WebP 이미지 파일만 사용할 수 있습니다.');
    const payload=dataURL.slice(dataURL.indexOf(',')+1).replace(/\s/g,'');
    if(Math.ceil(payload.length*3/4)>MAX_IMAGE+2)throw new Error('원화 파일은 16MB 이하로 선택해 주세요.');
    const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('이미지를 읽을 수 없습니다. 다른 이미지 파일을 선택해 주세요.'));image.src=dataURL;});
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth>10000||image.naturalHeight>10000||image.naturalWidth*image.naturalHeight>40000000)throw new Error('원화는 가로·세로 10,000픽셀 이하, 총 4천만 픽셀 이하로 선택해 주세요.');
    return {width:image.naturalWidth,height:image.naturalHeight};
  }
  async function readImage(file){if(!file||file.size>MAX_IMAGE)throw new Error('원화 파일은 16MB 이하로 선택해 주세요.');if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('PNG, JPG, WebP 이미지 파일만 사용할 수 있습니다.');
    return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('파일을 읽을 수 없습니다.'));reader.readAsDataURL(file);});}
  async function applyAsset(key,dataURL){
    if(!entries.some(entry=>entry.key===key))throw new Error('이 원화 항목은 현재 게임에서 사용할 수 없습니다.');
    if(dataURL!==null)await decoded(dataURL);
    if(applied.get(key)===(dataURL??undefined))return;
    const result=await window.gameArt.replaceAsset(key,dataURL);if(result===false)throw new Error('원화를 적용하지 못했습니다.');
    if(dataURL===null)applied.delete(key);else applied.set(key,dataURL);
  }
  async function replace(key,dataURL){
    if(!ADMIN)return false;await initialize();const old=overrides.get(key)??null;
    await applyAsset(key,dataURL);
    try{await writeStored(key,dataURL);}catch(error){await applyAsset(key,old);throw error;}
    if(dataURL===null)overrides.delete(key);else overrides.set(key,dataURL);
    refreshAssets();notify();publish({kind:'assets',key,dataURL});return true;
  }
  async function reloadAssets(){
    const rows=await allStored(),next=new Map(rows.filter(row=>entries.some(e=>e.key===row.key)&&typeof row.dataURL==='string').map(row=>[row.key,row.dataURL]));
    for(const key of new Set([...applied.keys(),...next.keys()]))await applyAsset(key,next.get(key)??null);
    overrides=next;refreshAssets();notify();
  }
  function background(task){refreshQueue=refreshQueue.then(task).catch(error=>status(errorText(error),true));return refreshQueue;}
  function safeMessage(event){
    if(event.origin!==location.origin)return false;
    return (window.parent!==window&&event.source===window.parent)||[...document.querySelectorAll('iframe')].some(frame=>frame.contentWindow===event.source);
  }
  function postNearby(message,skip=null){
    const target=location.origin==='null'?'*':location.origin;
    if(window.parent!==window&&window.parent!==skip)window.parent.postMessage(message,target);
    for(const frame of document.querySelectorAll('iframe'))if(frame.contentWindow&&frame.contentWindow!==skip)frame.contentWindow.postMessage(message,target);
  }
  function publish(payload){
    if(!ADMIN)return;const message={bus:BUS,source:instance,...payload};channel?.postMessage(message);postNearby(message);
    if(payload.kind==='assets'||payload.kind==='reset-assets')try{localStorage.setItem(SIGNAL_KEY,instance+':'+Date.now());}catch{}
  }
  async function receive(message){
    if(!message||message.bus!==BUS||message.source===instance)return;
    if(message.kind==='settings'){values=normalized(message.settings);try{storeSettings();}catch{}syncSliders();notify();return;}
    await initialize();
    if(message.kind==='assets'){
      if(typeof message.key!=='string')return;await applyAsset(message.key,message.dataURL??null);await writeStored(message.key,message.dataURL??null);
      if(message.dataURL===null)overrides.delete(message.key);else overrides.set(message.key,message.dataURL);refreshAssets();notify();
    }else if(message.kind==='reset-assets'){for(const key of new Set([...applied.keys(),...overrides.keys()])){await applyAsset(key,null);await writeStored(key,null);}overrides.clear();refreshAssets();notify();}
    else if(message.kind==='snapshot'){
      values=normalized(message.settings);try{storeSettings();}catch{}
      const rows=Array.isArray(message.assets)?message.assets:[];
      const received=new Map(rows.filter(row=>row&&entries.some(e=>e.key===row.key)).map(row=>[row.key,row.dataURL]));
      for(const key of new Set([...overrides.keys(),...received.keys()])){const url=received.get(key)??null;await applyAsset(key,url);await writeStored(key,url);}
      overrides=received;
      syncSliders();refreshAssets();notify();
    }
  }
  function installSync(){
    if(typeof BroadcastChannel==='function'){channel=new BroadcastChannel(BUS);channel.onmessage=event=>background(()=>receive(event.data));}
    window.addEventListener('storage',event=>{if(event.key===SETTINGS_KEY){try{values=normalized(JSON.parse(event.newValue||'{}'));syncSliders();notify();}catch{}}
      else if(event.key===SIGNAL_KEY)background(async()=>{await initialize();await reloadAssets();});});
    window.addEventListener('message',event=>{if(!safeMessage(event)||event.data?.bus!==BUS)return;
      if(event.data.kind==='request'){initialize().then(()=>event.source.postMessage({bus:BUS,source:instance,kind:'snapshot',settings:values,assets:[...overrides].map(([key,dataURL])=>({key,dataURL}))},location.origin==='null'?'*':location.origin)).catch(error=>status(errorText(error),true));}
      else background(()=>receive(event.data));});
  }
  function canvasSource(){return document.querySelector('#c')||document.querySelector('#stage');}
  function mirror(){
    if(!dialog?.open)return;const source=canvasSource(),canvas=dialog.querySelector('[data-ad-mirror]'),g=canvas.getContext('2d');
    g.fillStyle='#090b10';g.fillRect(0,0,canvas.width,canvas.height);
    if(source?.width&&source?.height){const scale=Math.min(canvas.width/source.width,canvas.height/source.height),w=source.width*scale,h=source.height*scale;try{g.drawImage(source,(canvas.width-w)/2,(canvas.height-h)/2,w,h);}catch{}}
    mirrorFrame=requestAnimationFrame(mirror);
  }
  function refreshAssets(){
    if(!dialog||!initialized)return;entries=window.gameArt.assetEntries();if(!entries.some(e=>e.key===selected))selected=entries[0]?.key||'';
    const select=dialog.querySelector('[data-ad-assets]');select.replaceChildren();for(const entry of entries){const option=document.createElement('option');option.value=entry.key;option.textContent=entry.label+(overrides.has(entry.key)?' · 변경됨':'');select.append(option);}select.value=selected;
    const entry=entries.find(e=>e.key===selected),image=dialog.querySelector('[data-ad-preview]');if(entry){image.src=overrides.get(selected)||entry.url;image.alt=entry.label;dialog.querySelector('[data-ad-dimensions]').textContent=entry.width+' × '+entry.height;}
    dialog.querySelector('[data-ad-restore]').disabled=busy||!overrides.has(selected);
  }
  function setBusy(value){busy=value;if(!dialog)return;dialog.querySelectorAll('[data-ad-mutation]').forEach(el=>el.disabled=value);if(!value)refreshAssets();}
  async function action(task,success){if(busy)return;setBusy(true);status('적용 중…');try{await task();status(success);}catch(error){status(errorText(error),true);}finally{setBusy(false);}}
  async function restoreAll(){if(!ADMIN)return false;await initialize();for(const key of [...overrides.keys()]){await applyAsset(key,null);await writeStored(key,null);}overrides.clear();refreshAssets();notify();publish({kind:'reset-assets'});return true;}
  async function exportConfig(){await initialize();return {format:'cheonma-art-direction',version:1,settings:{...values},assets:[...overrides].map(([key,dataURL])=>({key,dataURL}))};}
  async function importConfig(config){
    if(!ADMIN)return false;await initialize();if(!config||config.format!=='cheonma-art-direction'||config.version!==1||!config.settings||typeof config.settings!=='object'||!Array.isArray(config.assets))throw new Error('이 게임에서 내보낸 원화·연출 설정 파일을 선택해 주세요.');
    if(config.assets.length>entries.length)throw new Error('설정 파일의 원화 목록이 올바르지 않습니다.');const next=new Map();
    for(const row of config.assets){if(!row||!entries.some(e=>e.key===row.key)||next.has(row.key))throw new Error('설정 파일의 원화 목록이 올바르지 않습니다.');await decoded(row.dataURL);next.set(row.key,row.dataURL);}
    const old=new Map(overrides),changed=new Set([...old.keys(),...next.keys()]);
    try{for(const key of changed){const url=next.get(key)??null;await applyAsset(key,url);await writeStored(key,url);}}
    catch(error){for(const key of changed){const url=old.get(key)??null;try{await applyAsset(key,url);await writeStored(key,url);}catch{}}throw error;}
    overrides=next;values=normalized(config.settings);storeSettings();syncSliders();refreshAssets();notify();publish({kind:'snapshot',settings:values,assets:[...overrides].map(([key,dataURL])=>({key,dataURL}))});return true;
  }
  function mount(){
    if(dialog||!document.body)return;const style=document.createElement('style');style.id='artDirectorStyles';
    style.textContent=`#artDirectionDialog{box-sizing:border-box;width:min(920px,94vw);max-width:94vw;max-height:92vh;padding:20px;background:#111018;color:#eee6e9;border:1px solid #8d5169;border-radius:14px;overflow:auto}#artDirectionDialog::backdrop{background:#08060bc9}#artDirectionDialog *{box-sizing:border-box}#artDirectionDialog header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;height:auto;min-height:0;padding:0;border:0;background:none;flex-wrap:nowrap}#artDirectionDialog h2{font-size:19px;margin:0}#artDirectionDialog h3{font-size:14px;margin:0 0 12px}#artDirectionDialog button,#artDirectionDialog select,#artDirectionDialog input[type=file]{font:inherit;font-size:12px;color:#ece3e6;background:#211821;border:1px solid #714154;border-radius:6px;padding:9px;max-width:100%;min-height:40px}#artDirectionDialog button{cursor:pointer}#artDirectionDialog button:disabled{opacity:.45;cursor:default}#artDirectionDialog button:focus-visible,#artDirectionDialog input:focus-visible,#artDirectionDialog select:focus-visible{outline:2px solid #e7a4b7;outline-offset:2px}.ad-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px}.ad-section{min-width:0;padding:14px;background:#ffffff04;border:1px solid #ffffff12;border-radius:10px}.ad-control{display:grid;grid-template-columns:1fr auto;gap:5px;margin:0 0 15px}.ad-control label{font-size:12px}.ad-control output{font-size:12px;color:#e8a1b6}.ad-control input{grid-column:1/-1;width:100%;accent-color:#d56a8e;min-width:0}.ad-toolbar{display:flex;flex-wrap:wrap;gap:7px;margin-top:11px}.ad-toolbar>*{flex:1 1 auto}.ad-preview{width:100%;height:180px;object-fit:contain;display:block;margin:10px 0;background:repeating-conic-gradient(#20202a 0% 25%,#171720 0% 50%) 50%/20px 20px;border-radius:7px}.ad-assets{width:100%}.ad-size{font-size:11px;color:#ab9ba6;min-height:15px}.ad-file{display:block;width:100%;margin-top:10px}#artDirectionDialog [data-ad-status]{font-size:12px;min-height:20px;margin:14px 0 0;color:#dfb2c2;overflow-wrap:anywhere}#artDirectionDialog [data-ad-status][data-error=true]{color:#ffadad}.ad-mirror{display:block;width:100%;height:200px;object-fit:contain;background:#090b10;border-radius:8px;margin:14px 0 0}.ad-mirror-label{font-size:11px;color:#ac9da9;margin:12px 0 0}.ad-footer{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}#artDirectionBtn{white-space:normal}.stage-actions:has(#artDirectionBtn){flex-wrap:wrap}@media(max-width:620px){#artDirectionDialog{padding:14px}.ad-grid{grid-template-columns:1fr}.ad-section{padding:12px}.ad-preview{height:150px}.ad-mirror{height:160px}.ad-footer button{flex:1 1 40%}.ad-control{margin-bottom:12px}}`;
    document.head.append(style);dialog=document.createElement('dialog');dialog.id='artDirectionDialog';dialog.setAttribute('aria-label','원화 · 연출');
    dialog.innerHTML=`<header><h2>원화 · 연출</h2><button type="button" data-ad-close>닫기</button></header><div class="ad-grid"><section class="ad-section"><h3>연출 조절</h3>${Object.entries(FIELDS).map(([key,f])=>`<div class="ad-control"><label for="ad-${key}">${f.label}</label><output data-ad-value="${key}">1.00×</output><input id="ad-${key}" data-ad-setting="${key}" type="range" min="${f.min}" max="${f.max}" step=".01" value="1"></div>`).join('')}<button type="button" data-ad-settings-reset>연출 기본값</button></section><section class="ad-section"><h3>원화 교체</h3><select class="ad-assets" data-ad-assets aria-label="원화 항목"></select><img class="ad-preview" data-ad-preview alt="선택한 원화"><div class="ad-size" data-ad-dimensions></div><input class="ad-file" data-ad-upload data-ad-mutation type="file" accept="image/png,image/jpeg,image/webp" aria-label="교체할 원화 파일"><div class="ad-toolbar"><button type="button" data-ad-restore data-ad-mutation>선택 원화 복원</button><button type="button" data-ad-restore-all data-ad-mutation>모든 원화 복원</button></div></section></div><p class="ad-mirror-label">현재 장면</p><canvas class="ad-mirror" data-ad-mirror width="900" height="320" aria-label="현재 게임 장면"></canvas><div class="ad-footer"><button type="button" data-ad-export>설정 내보내기</button><button type="button" data-ad-import data-ad-mutation>설정 가져오기</button><input hidden type="file" accept="application/json,.json" data-ad-import-file></div><p data-ad-status role="status"></p>`;
    document.body.append(dialog);dialog.querySelector('[data-ad-close]').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{cancelAnimationFrame(mirrorFrame);if(ownsPause){try{if(typeof paused==='boolean'&&!document.querySelector('dialog[open]'))paused=priorPause;}catch{}ownsPause=false;}if(typeof refreshUI==='function')refreshUI();});
    dialog.querySelectorAll('[data-ad-setting]').forEach(input=>input.addEventListener('input',()=>setSetting(input.dataset.adSetting,input.value)));
    dialog.querySelector('[data-ad-settings-reset]').onclick=()=>{resetSettings();status('연출을 기본값으로 복원했습니다.');};
    dialog.querySelector('[data-ad-assets]').onchange=event=>{selected=event.target.value;refreshAssets();};
    dialog.querySelector('[data-ad-upload]').onchange=event=>{const file=event.target.files?.[0],key=selected;if(file)action(async()=>replace(key,await readImage(file)),'원화를 적용하고 저장했습니다.');event.target.value='';};
    dialog.querySelector('[data-ad-restore]').onclick=()=>action(()=>replace(selected,null),'선택한 원화를 복원했습니다.');
    dialog.querySelector('[data-ad-restore-all]').onclick=()=>action(restoreAll,'모든 원화를 복원했습니다.');
    dialog.querySelector('[data-ad-export]').onclick=()=>action(async()=>{const config=await exportConfig(),url=URL.createObjectURL(new Blob([JSON.stringify(config)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='천마-원화-연출.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'설정 파일을 내보냈습니다.');
    dialog.querySelector('[data-ad-import]').onclick=()=>dialog.querySelector('[data-ad-import-file]').click();
    dialog.querySelector('[data-ad-import-file]').onchange=event=>{const file=event.target.files?.[0];if(file)action(async()=>{if(file.size>MAX_BUNDLE)throw new Error('설정 파일은 128MB 이하로 선택해 주세요.');let parsed;try{parsed=JSON.parse(await file.text());}catch{throw new Error('설정 파일을 읽을 수 없습니다.');}await importConfig(parsed);},'원화와 연출 설정을 가져왔습니다.');event.target.value='';};
    if(!new URLSearchParams(location.search).has('embed')){const button=document.createElement('button');button.id='artDirectionBtn';button.type='button';button.innerHTML=(window.gameIcons?.markup?.('menu','admin')||'')+'원화 · 연출';button.onclick=()=>open().catch(error=>status(errorText(error),true));(document.querySelector('.topbar nav')||document.querySelector('.stage-actions')||document.querySelector('body > header nav')||document.body).append(button);window.gameIcons?.hydrate?.(button);}
    syncSliders();refreshAssets();
  }
  async function open(){
    if(!ADMIN)return false;mount();if(dialog.open)return true;if(document.querySelector('dialog[open]'))return false;
    try{if(typeof realmRitual!=='undefined'&&realmRitual)return false;if(typeof paused==='boolean'){priorPause=paused;paused=true;ownsPause=true;}}catch{}
    dialog.showModal();syncSliders();status(initialized?'':'원화를 불러오는 중…');mirror();try{await initialize();refreshAssets();status('');}catch(error){status(errorText(error),true);}return true;
  }
  function initialize(){
    if(!ADMIN)return Promise.resolve(false);if(initPromise)return initPromise;
    initPromise=(async()=>{while(!window.gameArt?.ready?.()||typeof window.gameArt.assetEntries!=='function'||typeof window.gameArt.replaceAsset!=='function')await new Promise(resolve=>setTimeout(resolve,80));
      entries=window.gameArt.assetEntries();await reloadAssets();initialized=true;refreshAssets();notify();postNearby({bus:BUS,source:instance,kind:'request'});return true;
    })().catch(error=>{initPromise=null;throw error;});return initPromise;
  }
  window.artDirection=Object.freeze({version:1,admin:ADMIN,fields:FIELDS,settings:()=>values,ready:()=>initialized,open,set:setSetting,resetSettings,replace,restore:key=>replace(key,null),restoreAll,exportConfig,importConfig,initialize});
  if(!ADMIN)return;
  try{values=normalized(JSON.parse(localStorage.getItem(SETTINGS_KEY)||'{}'));}catch{values=DEFAULTS;}
  installSync();
  const start=()=>{mount();initialize().catch(error=>status(errorText(error),true));};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
