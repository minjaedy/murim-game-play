// Continuous cutout animation for the reviewed character art.
// Combat owns hit times and positions; this module only poses the visible body.
(()=>{
  if(window.characterMotion)return;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const PI=Math.PI;
  const CACHE_HEIGHT=420,LEFT=-.66,TOP=-1.25,RIGHT=.66,BOTTOM=.055;
  const caches=new Map(),lastFrames=new WeakMap();
  let lastFrame=null;
  const point=(x,y)=>({x,y});
  const sub=(a,b)=>point(a.x-b.x,a.y-b.y);
  const add=(a,b)=>point(a.x+b.x,a.y+b.y);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const rotate=(p,angle)=>point(p.x*Math.cos(angle)-p.y*Math.sin(angle),p.x*Math.sin(angle)+p.y*Math.cos(angle));
  const around=(p,origin,angle)=>add(origin,rotate(sub(p,origin),angle));
  const ready=api=>api&&(typeof api.ready==='function'?api.ready():api.ready);

  const LOW_GUARD=-2.42;
  function neutral(){return {torso:0,hip:0,crouch:0,lx:-.022,ly:0,rx:0,ry:0,sword:LOW_GUARD,neck:0,cloth:0,stance:0,lBend:1,stepLift:0};}
  function poseBlend(a,b,t){const p={};for(const k of Object.keys(a))p[k]=mix(a[k],b[k],t);return p;}
  function poseKeys(keys,t){
    for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){
      const a=keys[i-1],b=keys[i];return poseBlend(a[1],b[1],smooth((t-a[0])/Math.max(.001,b[0]-a[0])));
    }
    return keys[keys.length-1][1];
  }
  function descriptor(a){
    const m=a.martialMotion;
    if(m&&Number.isFinite(m.elapsed)&&Number.isFinite(m.first))return {...m,duration:Math.max(m.duration||1,m.lastHit+.12)};
    if(a.anim==='attack'){
      const duration=Math.max(.12,a.animDur||.34);
      return {fx:'slash',elapsed:a.animT||0,first:duration*.52,lastHit:duration*.52,duration,hits:1,interval:0,basic:true,realm:typeof realmIndex==='function'?realmIndex():0};
    }
    return null;
  }
  function actionPose(m){
    const base=neutral(),fx=m.fx||'slash';
    const isControl=['rain','spiritblades','flying','mind','rift','swordstorm'].includes(fx);
    const isPalm=['palm','seal','pulse','flame','pressure','vortex','ultimate','combo','prison','dragon','final','inferno','eclipse'].includes(fx);
    const isThrust=fx==='beam'||fx==='draw'||fx==='dash';
    let wind,hit,follow;
    if(isControl){
      wind={...base,torso:-.018,lx:-.028,ly:-.025,rx:-.015,ry:-.11,sword:-2.46,neck:-.025,cloth:-.05};
      hit={...base,torso:.036,lx:-.012,ly:-.035,rx:.065,ry:-.19,sword:-2.32,neck:.025,cloth:.3,stance:.28};
      follow={...hit,rx:.045,ry:-.17,torso:.022,sword:-2.42,cloth:.12};
    }else if(isPalm){
      wind={...base,torso:-.048,lx:-.025,ly:-.035,rx:-.035,ry:-.11,sword:-2.49,neck:-.02,cloth:-.12,stance:.25};
      hit={...base,torso:.075,hip:.014,crouch:.012,lx:-.028,ly:-.04,rx:.13,ry:-.18,sword:-2.36,neck:-.035,cloth:.5,stance:.8};
      follow={...hit,torso:.055,rx:.10,ry:-.15,cloth:.3,stance:.6};
    }else if(isThrust){
      wind={...base,torso:-.085,hip:-.024,crouch:.028,lx:-.06,ly:-.055,rx:-.035,ry:-.10,sword:.20,lBend:-.65,neck:.04,cloth:-.24,stance:.35,stepLift:.018};
      hit={...base,torso:.19,hip:.042,crouch:.039,lx:.25,ly:-.13,rx:.045,ry:-.12,sword:PI*.49,neck:-.075,cloth:.75,stance:1.65};
      follow={...hit,torso:.12,hip:.028,crouch:.026,lx:.19,ly:-.12,sword:PI*.52,cloth:.35,stance:1.2};
    }else{
      // The sword travels through a real wrist/forearm arc: lift, cut, follow,
      // recover. Angles intentionally cross pi without a discontinuous wrap.
      wind={...base,torso:-.08,hip:-.023,crouch:.027,lx:-.075,ly:-.065,rx:.012,ry:-.06,sword:.10,lBend:-.65,neck:.035,cloth:-.24,stance:.3,stepLift:.017};
      hit={...base,torso:.19,hip:.04,crouch:.036,lx:.21,ly:-.10,rx:-.025,ry:-.08,sword:1.48,neck:-.075,cloth:.78,stance:1.6};
      follow={...base,torso:.13,hip:.027,crouch:.027,lx:.17,ly:-.012,rx:-.025,ry:-.065,sword:2.56,neck:-.06,cloth:.42,stance:1.15};
    }
    if(m.basic&&m.realm>=3){const intensity=1+Math.min(10,m.realm)*.025;hit={...hit,torso:hit.torso*intensity,cloth:hit.cloth*intensity,lx:hit.lx*intensity};}
    const first=Math.max(.04,m.first),last=Math.max(first,m.lastHit||first),end=Math.max(last+.12,m.duration||last+.7);
    const keys=[[0,base],[first*.64,wind],[first,hit]];
    const count=Math.max(1,m.hits||1),interval=Math.max(.04,m.interval||.2);
    for(let i=1;i<count;i++){
      const at=first+i*interval;if(at>last+.001)break;
      const next=isControl?{...hit,rx:hit.rx+(i%2?-.028:.012),ry:hit.ry+(i%2?.035:-.012)}:
        isPalm?{...hit,rx:hit.rx-(i%2?.03:0),torso:hit.torso*(i%2?.65:1)}:
        {...hit,lx:hit.lx-(i%2?.065:0),ly:hit.ly+(i%2?-.12:.025),sword:hit.sword+(i%2?-1.12:.28),torso:hit.torso*(i%2?.55:1)};
      keys.push([at,next]);
    }
    keys.push([Math.min(end-.055,last+Math.min(.12,(end-last)*.20)),follow]);
    // Unwind without a full circle. Equivalent angle at rest keeps the blade
    // attached while its recovery takes the shortest, anatomically useful path.
    // A cut continues below the waist into the low guard. It must not rewind
    // through the forearm or spin backwards across the face during recovery.
    const rest={...base,sword:isControl||isPalm?LOW_GUARD:LOW_GUARD+PI*2};
    if(!isControl&&!isPalm)keys.push([last+(end-last)*.52,{...rest,torso:.012,lx:-.06,ly:-.008,sword:rest.sword-.10,cloth:.12}]);
    keys.push([end,rest]);
    return poseKeys(keys,Math.max(0,m.elapsed));
  }
  function samplePose(a,t){
    const m=descriptor(a),running=!m&&!a.busy&&a.anim==='run';
    let p=m?actionPose(m):neutral();
    const phase=t*(a.walk?7.3:9.4)+(a.ph||0),stride=running?Math.sin(phase):0;
    const breath=Math.sin(t*2.1+(a.ph||0));
    if(running){
      p={...p,torso:.085+Math.sin(phase*2)*.009,hip:.012,crouch:(1-Math.cos(phase*2))*.005,
        lx:stride*.047,ly:-.052-Math.cos(phase)*.009,rx:-stride*.04,ry:-.055+Math.cos(phase)*.009,
        sword:LOW_GUARD+stride*.075,neck:-.04,cloth:.25+stride*.13};
    }else if(!m){p.torso=breath*.006;p.crouch=(breath+1)*.0015;p.ly=breath*.0025;p.ry=-breath*.002;}
    if(a.hurtT>0){const hurt=clamp(a.hurtT/.2);p.torso-=hurt*.09;p.hip-=hurt*.01;p.neck-=hurt*.045;}
    return {p,m,running,phase,stride,breath};
  }

  function buildCache(api,look){
    const key=[look.robe,look.robeStar,look.head,look.hairColor].join(':');
    if(caches.has(key))return caches.get(key);
    const h=CACHE_HEIGHT,c=document.createElement('canvas');
    c.width=Math.ceil((RIGHT-LEFT)*h);c.height=Math.ceil((BOTTOM-TOP)*h);
    const g=c.getContext('2d',{willReadFrequently:true});
    api.outfit(g,look.robe,look.robeStar,look.head,-LEFT*h,-TOP*h,h,0,0,null,look.weaponStar);
    let grip=api.grip(look.robe,look.robeStar);
    const eye=typeof api.eye==='function'?api.eye(look.robe,look.robeStar,look.head):null;
    const pixels=g.getImageData(0,0,c.width,c.height);
    const hands=[];
    if(eye){
      // Red dragon embroidery passed the old warm-pixel heuristic. Detect
      // connected, bright skin only inside the two anatomical hand regions.
      const flesh=new Uint8Array(c.width*c.height),seen=new Uint8Array(flesh.length),queue=new Int32Array(flesh.length);
      const ymin=Math.max(0,Math.floor((eye.y+.33-TOP)*h)),ymax=Math.min(c.height,Math.ceil((eye.y+.65-TOP)*h));
      for(let yy=ymin;yy<ymax;yy++)for(let xx=0;xx<c.width;xx++){
        const q=point(xx/h+LEFT,yy/h+TOP);if(q.x>eye.x-.035&&q.x<eye.x+.06)continue;
        if(q.x<eye.x-.25||q.x>eye.x+.29)continue;
        const k=(yy*c.width+xx)*4,r=pixels.data[k],v=pixels.data[k+1],b=pixels.data[k+2];
        if(pixels.data[k+3]>180&&r>125&&v>92&&b>70&&v/r>.73&&b/r>.57&&r-v>5&&v-b>3&&r-b>13&&r-b<85)flesh[yy*c.width+xx]=1;
      }
      for(let seed=ymin*c.width;seed<ymax*c.width;seed++){
        if(!flesh[seed]||seen[seed])continue;
        let r=0,w=1,minY=c.height,maxY=0;queue[0]=seed;seen[seed]=1;const component=[];
        while(r<w){const at=queue[r++],yy=Math.floor(at/c.width),xx=at%c.width;component.push(point(xx/h+LEFT,yy/h+TOP));minY=Math.min(minY,yy);maxY=Math.max(maxY,yy);
          for(const ni of [xx>0?at-1:-1,xx<c.width-1?at+1:-1,yy>ymin?at-c.width:-1,yy<ymax-1?at+c.width:-1])if(ni>=0&&flesh[ni]&&!seen[ni]){seen[ni]=1;queue[w++]=ni;}
        }
        if(component.length<12||maxY-minY<h*.016)continue;
        const low=(maxY-h*.025)/h+TOP,lower=component.filter(v=>v.y>=low),x=lower.reduce((s,v)=>s+v.x,0)/lower.length,y=lower.reduce((s,v)=>s+v.y,0)/lower.length;
        hands.push({x,y,area:component.length,side:x<eye.x?'left':'right',
          bounds:{left:Math.min(...component.map(v=>v.x))-.014,right:Math.max(...component.map(v=>v.x))+.014,top:Math.min(...component.map(v=>v.y))-.014,bottom:Math.max(...component.map(v=>v.y))+.017}});
      }
      const actual=hands.filter(v=>v.side==='left').sort((a,b)=>b.area-a.area)[0];if(actual)grip=point(actual.x,actual.y-.014);
    }
    const shoulderY=eye?eye.y+.125:grip.y-.43;
    const leftShoulder=point(eye?eye.x-.11:grip.x-.01,shoulderY),leftElbow=point(grip.x-.035,mix(shoulderY,grip.y,.49));
    let rightGrip=point(grip.x+.225,grip.y+.006),rightSkin=[];
    for(let yy=Math.max(0,Math.floor((grip.y-.065-TOP)*h));yy<Math.min(c.height,(grip.y+.065-TOP)*h);yy++)
      for(let xx=Math.max(0,Math.floor((grip.x+.105-LEFT)*h));xx<Math.min(c.width,(grip.x+.31-LEFT)*h);xx++){
        const k=(yy*c.width+xx)*4,r=pixels.data[k],v=pixels.data[k+1],b=pixels.data[k+2];
        if(pixels.data[k+3]>140&&r>70&&r>=v*.98&&v>=b*.98&&r-v<55&&v-b<42&&r>b*1.025&&(r-b)/Math.max(1,r)<.4)
          rightSkin.push(point(xx/h+LEFT,yy/h+TOP));
      }
    if(rightSkin.length>5){const low=Math.max(...rightSkin.map(v=>v.y)),tips=rightSkin.filter(v=>v.y>low-.03);rightGrip=point(tips.reduce((s,v)=>s+v.x,0)/tips.length,tips.reduce((s,v)=>s+v.y,0)/tips.length);}
    const actualRight=hands.filter(v=>v.side==='right').sort((a,b)=>b.area-a.area)[0];if(actualRight)rightGrip=point(actualRight.x,actualRight.y);
    const rightShoulder=point(eye?eye.x+.11:rightGrip.x-.05,shoulderY+.005),rightElbow=point(rightGrip.x-.025,mix(shoulderY,rightGrip.y,.49));
    const body=document.createElement('canvas'),leftArm=document.createElement('canvas'),rightArm=document.createElement('canvas');
    const layers=[body,leftArm,rightArm];layers.forEach(v=>{v.width=c.width;v.height=c.height;});
    const partPixels=layers.map(v=>v.getContext('2d').createImageData(c.width,c.height));
    const leftHandBounds=hands.filter(v=>v.side==='left').sort((a,b)=>b.area-a.area)[0]?.bounds;
    const rightHandBounds=hands.filter(v=>v.side==='right').sort((a,b)=>b.area-a.area)[0]?.bounds;
    const center=(grip.x+rightGrip.x)*.5;
    // Read only the silhouette below the hands, never its colour or texture.
    // Each coat has a different width; a fixed-width body would cut a square
    // notch into the skirt when the forearm lifts away from it.
    const waistY=Math.min(c.height-1,Math.round((Math.max(leftHandBounds?.bottom||grip.y,rightHandBounds?.bottom||rightGrip.y)+.055-TOP)*h));
    const centerX=Math.round((center-LEFT)*h);let waistL=centerX,waistR=centerX;
    while(waistL>0&&pixels.data[(waistY*c.width+waistL)*4+3]>150)waistL--;
    while(waistR<c.width-1&&pixels.data[(waistY*c.width+waistR)*4+3]>150)waistR++;
    const waistLeft=clamp(waistL/h+LEFT,center-.20,center-.095),waistRight=clamp(waistR/h+LEFT,center+.095,center+.20);
    function handMask(q,bounds,padding=0){
      if(!bounds)return 0;
      const cx=(bounds.left+bounds.right)*.5,cy=(bounds.top+bounds.bottom)*.5;
      const hx=(bounds.right-bounds.left)*.5+padding,hy=(bounds.bottom-bounds.top)*.5+padding;
      const radius=Math.min(.013,hx*.45,hy*.45),dx=Math.abs(q.x-cx)-hx+radius,dy=Math.abs(q.y-cy)-hy+radius;
      const distance=Math.hypot(Math.max(0,dx),Math.max(0,dy))+Math.min(0,Math.max(dx,dy))-radius;
      return 1-smooth((distance+.002)/.006);
    }
    function armMask(q,shoulder,elbow,hand,padding=0){
      const wideSleeve=look.robe===5||look.robe===7,left=hand.x<(eye?.x||0);
      const bounds=left?leftHandBounds:rightHandBounds;
      const tip=bounds?bounds.bottom:hand.y+.025;
      const vertical=smooth((q.y-shoulder.y)/.028)*(1-smooth((q.y-(wideSleeve?hand.y+.045:tip))/.012));
      const k=clamp((q.y-shoulder.y)/Math.max(.1,hand.y-shoulder.y)),handCenter=hand.x-(hand.x<(eye?.x||0)?.012:.005);
      const x=k<.49?mix(shoulder.x,elbow.x,k/.49):mix(elbow.x,handCenter,(k-.49)/.51);
      const width=(k<.75?.051:.041)+(wideSleeve?Math.sin(clamp((k-.12)/.88)*PI*.70)*.064:0)+padding;
      const face=eye?.x||0;
      // Never classify the front of the robe as a sleeve. Near the fingertips
      // only, a small overlap lets the hand move out from in front of the belt.
      const handOverlap=smooth((q.y-(hand.y-.065))/.045)*.025;
      const inner=left?1-smooth((q.x-(face-.078+handOverlap))/.010):smooth((q.x-(face+.098-handOverlap))/.010);
      let sleeve=(1-smooth((Math.abs(q.x-x)-width+.005)/.007))*vertical*inner;
      let fingers=handMask(q,bounds,padding*.3);
      // The eraser covers the entire rounded hand mask. The detached arm keeps
      // only skin at its fingertips, rather than carrying a strip of red robe
      // along underneath them. This does not truncate the hand at a y cutoff.
      if(padding===0&&bounds){
        const at=(Math.round((q.y-TOP)*h)*c.width+Math.round((q.x-LEFT)*h))*4;
        const red=pixels.data[at],green=pixels.data[at+1],blue=pixels.data[at+2];
        const flesh=red>35&&green>25&&blue>18&&green/red>.65&&blue/red>.46&&red-green>0&&red-blue>6&&red-blue<100?1:0;
        fingers*=flesh;
        if(!wideSleeve)sleeve*=mix(1,flesh,smooth((q.y-(bounds.bottom-.045))/.025));
      }
      return Math.max(sleeve,fingers);
    }
    for(let yy=0;yy<c.height;yy++)for(let xx=0;xx<c.width;xx++){
      const k=(yy*c.width+xx)*4;if(!pixels.data[k+3])continue;
      const q=point(xx/h+LEFT,yy/h+TOP),l=armMask(q,leftShoulder,leftElbow,grip),r=armMask(q,rightShoulder,rightElbow,rightGrip);
      const el=armMask(q,leftShoulder,leftElbow,grip,.014),er=armMask(q,rightShoulder,rightElbow,rightGrip,.014);
      for(let part=0;part<3;part++){
        const amount=part===0?1-Math.max(el,er):part===1?l:r;
        for(let j=0;j<3;j++)partPixels[part].data[k+j]=pixels.data[k+j];partPixels[part].data[k+3]=pixels.data[k+3]*amount;
      }
      // A lifted sleeve reveals a dark, curved lining. Never stretch samples
      // from a robe row: those contain dragons, skin and belt decorations and
      // would turn into conspicuous horizontal strips when an arm moves.
      if((el>.015||er>.015)&&q.y>shoulderY+.025){
        const kbody=smooth((q.y-shoulderY)/Math.max(.2,Math.min(grip.y,rightGrip.y)-shoulderY));
        const waist=Math.sin(kbody*PI)*.012;
        const bodyLeft=mix((eye?.x||0)-.106,waistLeft,kbody)+waist;
        const bodyRight=mix((eye?.x||0)+.125,waistRight,kbody)-waist;
        const bodyAlpha=smooth((q.x-bodyLeft)/.016)*(1-smooth((q.x-bodyRight)/.016));
        // The final robe's cloak continues behind its left arm only. On the
        // other side the old arm silhouette must disappear completely.
        const capeAlpha=look.robe===9&&el>er&&q.x<bodyLeft?1:0;
        const removal=Math.max(el,er),original=pixels.data[k+3]/255;
        const fill=original*removal*Math.max(bodyAlpha,capeAlpha),keep=original*(1-removal),total=fill+keep;
        const fold=Math.sin((q.x-center)*91+Math.sin(q.y*8)*.8)*2.1;
        const shade=17+fold+3*smooth((q.y-shoulderY)/.35);
        const lining=[shade+2,shade-1,shade+4];
        for(let j=0;j<3;j++)partPixels[0].data[k+j]=total?(pixels.data[k+j]*keep+lining[j]*fill)/total:0;
        partPixels[0].data[k+3]=total*255;
      }
    }
    if(look.robe===5||look.robe===7){
      // Wide cuffs can leave a few disconnected cloth tips after the sleeve
      // is detached. Remove those small islands at arm height, while keeping
      // the connected coat, face, hair and every lower-body component intact.
      const bodyPixels=partPixels[0].data,seen=new Uint8Array(c.width*c.height),queue=new Int32Array(seen.length);
      for(let seed=0;seed<seen.length;seed++){
        if(seen[seed]||bodyPixels[seed*4+3]<50)continue;
        let read=0,write=1,minY=c.height,maxY=0,sumX=0;queue[0]=seed;seen[seed]=1;
        while(read<write){const at=queue[read++],yy=Math.floor(at/c.width),xx=at%c.width;minY=Math.min(minY,yy);maxY=Math.max(maxY,yy);sumX+=xx;
          for(const next of [xx>0?at-1:-1,xx<c.width-1?at+1:-1,yy>0?at-c.width:-1,yy<c.height-1?at+c.width:-1])
            if(next>=0&&!seen[next]&&bodyPixels[next*4+3]>=50){seen[next]=1;queue[write++]=next;}
        }
        const cx=sumX/write/h+LEFT;
        if(write<h*h*.0035&&minY/h+TOP>shoulderY+.04&&maxY/h+TOP<Math.max(grip.y,rightGrip.y)+.16&&Math.abs(cx-center)>.06)
          for(let i=0;i<write;i++){const at=queue[i],yy=Math.floor(at/c.width),xx=at%c.width;for(let y=Math.max(0,yy-1);y<=Math.min(c.height-1,yy+1);y++)for(let x=Math.max(0,xx-1);x<=Math.min(c.width-1,xx+1);x++)bodyPixels[(y*c.width+x)*4+3]=0;}
      }
    }
    // The source hand is relaxed. Keep its wrist but remove its open fingers
    // from the moving sleeve; a closed grip is drawn around the hilt below.
    const skinSamples=[],faceSamples=[];
    for(let yy=0;yy<c.height;yy++)for(let xx=0;xx<c.width;xx++){
      const q=point(xx/h+LEFT,yy/h+TOP),k=(yy*c.width+xx)*4;
      if(Math.abs(q.x-grip.x)>.047||q.y<grip.y-.038||q.y>grip.y+.065)continue;
      const red=pixels.data[k],green=pixels.data[k+1],blue=pixels.data[k+2];
      if(pixels.data[k+3]>150&&red>135&&green>90&&green/red>.70&&blue/red>.48&&red-green>12&&green-blue>8&&red-blue<100)
        skinSamples.push([red,green,blue]);
      partPixels[1].data[k+3]*=1-smooth((q.y-(grip.y-.035))/.014);
    }
    if(eye)for(let yy=Math.max(0,Math.floor((eye.y+.008-TOP)*h));yy<Math.min(c.height,(eye.y+.075-TOP)*h);yy++)for(let xx=Math.max(0,Math.floor((eye.x-.033-LEFT)*h));xx<Math.min(c.width,(eye.x+.035-LEFT)*h);xx++){
      const k=(yy*c.width+xx)*4,r=pixels.data[k],v=pixels.data[k+1],b=pixels.data[k+2];
      if(pixels.data[k+3]>180&&r>145&&v>103&&b>75&&v/r>.70&&b/r>.52&&r-v>9&&v-b>5&&r-b<95)faceSamples.push([r,v,b]);
    }
    const tones=skinSamples.length>14?skinSamples:faceSamples;tones.sort((a,b)=>a[0]-b[0]);
    const skinTone=tones[Math.floor(tones.length*.48)]||[181,145,124];
    layers.forEach((v,i)=>v.getContext('2d').putImageData(partPixels[i],0,0));
    const hand=document.createElement('canvas');hand.width=c.width;hand.height=c.height;
    const hd=hand.getContext('2d'),hp=hd.createImageData(c.width,c.height);
    // Only the original hand skin is put over the hilt. Sleeve/robe pixels must
    // not obscure a blade that is now in front of the torso.
    for(let yy=Math.max(0,Math.floor((grip.y-.052-TOP)*h));yy<Math.min(c.height,(grip.y+.037-TOP)*h);yy++)
      for(let xx=Math.max(0,Math.floor((grip.x-.043-LEFT)*h));xx<Math.min(c.width,(grip.x+.043-LEFT)*h);xx++){
        const k=(yy*c.width+xx)*4,r=pixels.data[k],v=pixels.data[k+1],b=pixels.data[k+2];
        if(r>70&&r>=v*.98&&v>=b*.98&&r-v<55&&v-b<42&&r>b*1.025&&(r-b)/Math.max(1,r)<.4)
          for(let j=0;j<4;j++)hp.data[k+j]=pixels.data[k+j];
      }
    hd.putImageData(hp,0,0);
    const cols=18,rows=31,vertices=[],cells=[],partCells=[[],[],[],[]];
    for(let iy=0;iy<=rows;iy++)for(let ix=0;ix<=cols;ix++)vertices.push(point(mix(LEFT,RIGHT,ix/cols),mix(TOP,BOTTOM,iy/rows)));
    for(let iy=0;iy<rows;iy++)for(let ix=0;ix<cols;ix++){
      const sx=Math.floor(ix*c.width/cols),ex=Math.ceil((ix+1)*c.width/cols),sy=Math.floor(iy*c.height/rows),ey=Math.ceil((iy+1)*c.height/rows);
      const occupied=[false,false,false,false],all=[...partPixels,hp];
      for(let y=sy;y<ey;y+=2)for(let x=sx;x<ex;x+=2)for(let part=0;part<4;part++)if(all[part].data[(y*c.width+x)*4+3]>5)occupied[part]=true;
      if(!occupied.some(Boolean))continue;
      const a=iy*(cols+1)+ix,b=a+1,d=a+cols+1,e=d+1;
      cells.push([a,b,e],[a,e,d]);for(let part=0;part<4;part++)if(occupied[part])partCells[part].push([a,b,e],[a,e,d]);
    }
    const source=vertices.map(p=>point((p.x-LEFT)*h,(p.y-TOP)*h));
    const footY=[-.08,-.08];
    for(let yy=Math.max(0,Math.floor((-.14-TOP)*h));yy<c.height;yy++)for(let xx=0;xx<c.width;xx++){
      const x=xx/h+LEFT,y=yy/h+TOP;if(pixels.data[(yy*c.width+xx)*4+3]<170)continue;
      if(x>grip.x-.035&&x<grip.x+.09)footY[0]=Math.max(footY[0],Math.min(0,y));
      if(x>center+.025&&x<center+.26)footY[1]=Math.max(footY[1],Math.min(0,y));
    }
    const data={key,c:body,leftArm,rightArm,hand,grip,vertices,source,cells,partCells,eye,leftShoulder,leftElbow,rightShoulder,rightElbow,rightGrip,skinTone,footY};
    caches.set(key,data);if(caches.size>8)caches.delete(caches.keys().next().value);
    return data;
  }

  function limb(bindShoulder,bindElbow,bindHand,targetHand,bend){
    const u=dist(bindShoulder,bindElbow),l=dist(bindElbow,bindHand),v=sub(targetHand,bindShoulder);
    const length=clamp(Math.hypot(v.x,v.y),Math.abs(u-l)+.005,u+l-.004),angle=Math.atan2(v.y,v.x);
    const c=clamp((u*u+length*length-l*l)/(2*u*length),-1,1),a=angle+bend*Math.acos(c);
    const elbow=add(bindShoulder,point(Math.cos(a)*u,Math.sin(a)*u));
    const hand=add(bindShoulder,point(Math.cos(angle)*length,Math.sin(angle)*length));
    const upperAngle=Math.atan2(elbow.y-bindShoulder.y,elbow.x-bindShoulder.x)-Math.atan2(bindElbow.y-bindShoulder.y,bindElbow.x-bindShoulder.x);
    const lowerAngle=Math.atan2(hand.y-elbow.y,hand.x-elbow.x)-Math.atan2(bindHand.y-bindElbow.y,bindHand.x-bindElbow.x);
    return {hand,elbow,map(p){
      const split=smooth((p.y-bindElbow.y+.035)/.075);
      const p1=around(p,bindShoulder,upperAngle),p2=add(elbow,rotate(sub(p,bindElbow),lowerAngle));
      return point(mix(p1.x,p2.x,split),mix(p1.y,p2.y,split));
    }};
  }
  function skin(cache,sample,t){
    const {p,running,phase,stride}=sample,grip=cache.grip;
    const center=(grip.x+cache.rightGrip.x)*.5,pelvis=point(center,-.47),{leftShoulder,leftElbow,rightShoulder,rightElbow}=cache;
    const rightHand=cache.rightGrip;
    const armL=limb(leftShoulder,leftElbow,grip,point(grip.x+p.lx,grip.y+p.ly),p.lBend);
    const armR=limb(rightShoulder,rightElbow,rightHand,point(rightHand.x+p.rx,rightHand.y+p.ry),1);
    const feet=[{x:grip.x+.025,y:0,dx:running?stride*.06:-p.stance*.022,dy:running?-Math.max(0,Math.cos(phase))*.045:0},
      {x:grip.x+.19,y:0,dx:running?-stride*.06:p.stance*.045,dy:running?-Math.max(0,-Math.cos(phase))*.045:-p.stepLift-cache.footY[1]*clamp(p.stance/.8)}];
    const torso=q=>{
      const upper=smooth((-.20-q.y)/.36),r=around(q,pelvis,p.torso);
      return point(mix(q.x,r.x,upper)+p.hip*smooth((-.18-q.y)/.29),mix(q.y,r.y,upper)+p.crouch*smooth((-.18-q.y)/.25));
    };
    const map=q=>{
      let v=torso(q);
      // Pelvis-to-ankle bending leaves one foot planted during each run half
      // cycle. Cloth at the boots inherits the same displacement, never a bob.
      if(q.y>-.47){
        // The ankle and boot translate as one piece. Knee bending ends above
        // the boot instead of stretching its width into an accordion shape.
        const leg=smooth((q.y+.47)/.27),right=smooth((q.x-center+.026)/.025),a=feet[0],b=feet[1];
        v.x+=mix(a.dx,b.dx,right)*leg;
        v.y+=mix(a.dy,b.dy,right)*leg;
        if(running)v.x+=Math.sin((q.y+.47)/.47*PI)*stride*.012*(1-right*2);
        else v.x+=Math.sin(clamp((q.y+.47)/.27)*PI)*p.crouch*mix(-.55,.65,right);
      }
      // Hair and hem lag the torso rather than pivoting the entire character.
      if(q.y<-.96){
        const head=around(v,torso(point(center,-.96)),p.neck*smooth((-.96-q.y)/.10));v=head;
        const edge=smooth((Math.abs(q.x-center)-.05)/.085);
        v.x+=(Math.sin(t*2.6+(q.y+1.1)*15)*.003-p.cloth*.011)*edge;
      }
      if(q.y>-.63&&q.y<-.075){
        const hem=Math.sin(clamp((q.y+.63)/.555)*PI),outer=smooth((Math.abs(q.x-center)-.065)/.13);
        v.x+=(Math.sin(t*3.1+q.y*11)*.0035-p.cloth*.017)*hem*outer;
      }
      return v;
    };
    const leftMap=q=>torso(armL.map(q)),rightMap=q=>torso(armR.map(q));
    // Grip is evaluated through exactly the same skinning field as the hand.
    return {map,leftMap,rightMap,grip:leftMap(grip),wrist:leftMap(point(grip.x,grip.y-.038)),rightHand:rightMap(rightHand),feet:feet.map((f,i)=>map(point(f.x,cache.footY[i]))),pelvis:map(pelvis),sword:p.sword};
  }

  function triangle(g,image,source,dest){
    const [a,b,c]=source,[A,B,C]=dest;
    const det=(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y);if(Math.abs(det)<1e-8)return;
    const aa=((B.x-A.x)*(c.y-a.y)-(C.x-A.x)*(b.y-a.y))/det;
    const ab=((C.x-A.x)*(b.x-a.x)-(B.x-A.x)*(c.x-a.x))/det;
    const ba=((B.y-A.y)*(c.y-a.y)-(C.y-A.y)*(b.y-a.y))/det;
    const bb=((C.y-A.y)*(b.x-a.x)-(B.y-A.y)*(c.x-a.x))/det;
    const cx=(A.x+B.x+C.x)/3,cy=(A.y+B.y+C.y)/3;
    const expand=p=>{const dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy)||1;return point(p.x+dx/d*.22,p.y+dy/d*.22);};
    const clip=[expand(A),expand(B),expand(C)];
    g.save();g.beginPath();g.moveTo(clip[0].x,clip[0].y);g.lineTo(clip[1].x,clip[1].y);g.lineTo(clip[2].x,clip[2].y);g.closePath();g.clip();
    g.transform(aa,ba,ab,bb,A.x-aa*a.x-ab*a.y,A.y-ba*a.x-bb*a.y);g.drawImage(image,0,0);g.restore();
  }
  function drawMesh(g,cache,rig,h,part=0){
    const mapper=part===1||part===3?rig.leftMap:part===2?rig.rightMap:rig.map;
    const dest=cache.vertices.map(p=>{const q=mapper(p);return point(q.x*h,q.y*h);});
    const image=part===1?cache.leftArm:part===2?cache.rightArm:part===3?cache.hand:cache.c;
    for(const indices of cache.partCells[part])triangle(g,image,indices.map(i=>cache.source[i]),indices.map(i=>dest[i]));
  }
  function swordLength(tier){return tier===0?.28:tier===1?.42:.47+tier*.007;}
  function drawGrip(g,cache,rig,h,front){
    const tone=cache.skinTone,rgb=(light,alpha=1)=>`rgba(${tone.map(v=>Math.round(clamp(v+light,0,255))).join(',')},${alpha})`;
    g.save();g.scale(h,h);
    if(!front){
      // The wrist stays on the forearm; only the closed fingers rotate with
      // the hilt. This small bridge avoids twisting the whole sleeve to steer
      // the blade, and puts the palm behind the handle.
      const wrist=rig.wrist,hand=rig.grip,shade=g.createLinearGradient(wrist.x,wrist.y,hand.x,hand.y);
      shade.addColorStop(0,rgb(-25));shade.addColorStop(.55,rgb(-2));shade.addColorStop(1,rgb(-18));
      g.strokeStyle=shade;g.lineCap='round';g.lineWidth=.025;g.beginPath();g.moveTo(wrist.x,wrist.y);g.lineTo(hand.x,hand.y);g.stroke();
    }
    g.translate(rig.grip.x,rig.grip.y);g.rotate(rig.sword);g.scale(.80,.85);
    if(!front){
      const palm=g.createLinearGradient(-.024,0,.024,0);palm.addColorStop(0,rgb(-45));palm.addColorStop(.48,rgb(-7));palm.addColorStop(1,rgb(-24));
      g.fillStyle=palm;g.beginPath();g.ellipse(.001,.003,.021,.028,-.15,0,PI*2);g.fill();
    }else{
      // Four curled fingers overlap the hilt on the near side. Their short
      // shadows and the opposing thumb read as a grip, rather than an open
      // hand pasted on top of a sword. Colours come from this outfit's skin.
      for(let i=0;i<4;i++){
        const y=-.021+i*.012,short=i===3?.003:0;
        const finger=g.createLinearGradient(0,y,0,y+.012);finger.addColorStop(0,rgb(-7));finger.addColorStop(.34,rgb(10-i*3));finger.addColorStop(1,rgb(-18));
        g.fillStyle=finger;g.beginPath();g.roundRect(-.021+short,y,.033-short,.012,.0055);g.fill();
        g.strokeStyle=rgb(-48,.43);g.lineWidth=.0011;g.beginPath();g.moveTo(-.012+short,y+.0105);g.quadraticCurveTo(-.003,y+.012,.005,y+.0095);g.stroke();
      }
      const thumb=g.createLinearGradient(.003,-.021,.021,.015);thumb.addColorStop(0,rgb(23));thumb.addColorStop(.55,rgb(1));thumb.addColorStop(1,rgb(-25));
      g.fillStyle=thumb;g.strokeStyle=rgb(-51,.7);g.lineWidth=.0013;
      g.beginPath();g.moveTo(.014,.019);g.bezierCurveTo(.025,.014,.025,-.005,.015,-.013);g.lineTo(.005,-.020);g.bezierCurveTo(-.001,-.023,-.006,-.017,.001,-.012);g.lineTo(.010,-.004);g.bezierCurveTo(.012,.004,.008,.012,.014,.019);g.closePath();g.fill();g.stroke();
      // Retain the photographed skin grain and small wrinkles inside the new
      // closed silhouette; the source's open-finger outline is never copied.
      g.save();g.beginPath();g.ellipse(.001,.002,.022,.027,0,0,PI*2);g.clip();
      g.globalCompositeOperation='soft-light';g.globalAlpha*=.30;
      g.drawImage(cache.hand,(cache.grip.x-.031-LEFT)*CACHE_HEIGHT,(cache.grip.y-.033-TOP)*CACHE_HEIGHT,.062*CACHE_HEIGHT,.066*CACHE_HEIGHT,-.025,-.029,.050,.060);
      g.restore();
    }
    g.restore();
  }
  function drawBlade(g,api,look,rig,h,alpha=1){
    if(alpha<.005)return;
    const sword=api.weapon(look.weapon,look.weaponStar);if(!sword)return;
    const len=h*swordLength(look.weapon)*(window.artDirection?.settings?.().weaponScale||1),w=len*sword.width/sword.height;
    g.save();g.globalAlpha*=alpha;g.translate(rig.grip.x*h,rig.grip.y*h);g.rotate(rig.sword);
    if(look.weapon>=3){g.shadowColor='rgba(215,230,237,.75)';g.shadowBlur=Math.max(.65,h*.0035);}
    const mount=sword.gripMount;
    g.drawImage(sword,-w*(mount?.x??.5),-len*(mount?.y??.74),w,len);g.restore();
  }

  function renderPose(g,api,look,sample,x,y,h,f,time,hideWeapon=false,alpha=1,silhouette=false,flash=false){
    const cache=buildCache(api,look),rig=skin(cache,sample,time);
    g.save();g.globalAlpha*=alpha;g.translate(x,y);g.scale(f,1);
    if(silhouette)g.filter='brightness(.35)';else if(flash)g.filter='brightness(1.2)';
    const control=sample.m&&['rain','spiritblades','flying','swordstorm'].includes(sample.m.fx);
    const bladeAlpha=hideWeapon?0:control?Math.max(1-smooth((sample.m.elapsed-.04)/.18),smooth((sample.m.elapsed-(sample.m.duration-.23))/.23)):1;
    drawMesh(g,cache,rig,h,0);drawMesh(g,cache,rig,h,2);drawMesh(g,cache,rig,h,1);
    drawGrip(g,cache,rig,h,false);drawBlade(g,api,look,rig,h,bladeAlpha);drawGrip(g,cache,rig,h,true);
    if(sample.m&&cache.eye&&typeof api.eyeAura==='function'){
      const eye=rig.map(cache.eye);api.eyeAura(g,eye.x*h,eye.y*h,h,time,{fx:sample.m.fx,elapsed:sample.m.elapsed});
    }
    g.restore();return {cache,rig,bladeAlpha};
  }
  function rebirthSample(progress){
    const r=window.beastVisual?.ritualPose(progress)||{crouch:0,torso:0,arms:0};
    const p={...neutral(),torso:r.torso,crouch:r.crouch,stance:.35+r.crouch*3,lx:-r.arms*.09,ly:-r.arms*.11,rx:r.arms*.10,ry:-r.arms*.15,neck:-r.torso*.4,cloth:r.arms*.7};
    return {p,m:null,running:false,phase:progress*6,stride:0,breath:0};
  }
  const previous=typeof drawRealActor==='function'?drawRealActor:null;
  if(previous)drawRealActor=function(g,a,o={},P){
    const api=window.gameArt;
    if(g!==ctx||a.sk!=='hero_sword'||!ready(api)||o.P||a.dying||a.dead)return previous.apply(this,arguments);
    const look=typeof window.appearanceState==='function'?window.appearanceState():{robe:0,robeStar:0,weapon:0,weaponStar:0,head:1,hairColor:'black'};
    const ritual=realmRitual&&a===heroes[0],h=126*a.s*(window.artDirection?.settings?.().characterScale||1);
    const sample=ritual?rebirthSample(ritualProgress()):samplePose(a,gT),ritualPose=ritual?window.beastVisual?.ritualPose(ritualProgress()):null;
    const x=a.x+(a.ox||0),y=a.gy-(a.jump||0)-(a.float||0)-(ritualPose?.lift||0)*h;
    const {cache,rig,bladeAlpha}=renderPose(g,api,look,sample,x,y,h,a.f,gT,!!ritual,(o.alpha??a.alpha)*(a.st.ghost?.75:1),o.silOnly,a.flash>0);
    const record={key:cache.key,anim:a.anim,fx:sample.m?.fx||null,elapsed:sample.m?.elapsed||0,
      x,y,h,f:a.f,grip:rig.grip,hand:rig.leftMap(cache.grip),feet:rig.feet,pelvis:rig.pelvis,bladeAlpha,
      swordAngle:rig.sword,swordLength:swordLength(look.weapon),triangles:cache.cells.length,
      renderTime:gT,running:sample.running};
    lastFrame=record;lastFrames.set(a,record);return true;
  };
  window.characterMotion=Object.freeze({
    version:1,
    frame:actor=>actor?(lastFrames.get(actor)||null):lastFrame,
    // Pure pose access is useful to compare anticipation/contact/recovery
    // without changing player state or advancing combat timers.
    sample:(actor,time)=>samplePose(actor,time),
    drawPreview(g,look,options={}){
      const api=window.gameArt;if(!ready(api))return false;
      const {x=0,y=0,h=300,time=0,fx,elapsed=0,first=.65,lastHit=first,duration=2.8,hits=1,interval=.2,hideWeapon=false}=options;
      const actor={anim:fx?'cast':'idle',animT:elapsed,busy:!!fx,ph:0,hurtT:0,martialMotion:fx?{fx,elapsed,first,lastHit,duration,hits,interval}:null};
      const size=h*(window.artDirection?.settings?.().characterScale||1);
      renderPose(g,api,look,fx==='rebirth'?rebirthSample(elapsed/duration):samplePose(actor,time),x,y,size,1,time,hideWeapon||fx==='rebirth');return true;
    },
    clearCache:()=>caches.clear(),
    landmarks(look){
      const api=window.gameArt;if(!ready(api))return null;const c=buildCache(api,look);
      return {grip:{...c.grip},rightHand:{...c.rightGrip},leftShoulder:{...c.leftShoulder},rightShoulder:{...c.rightShoulder},eye:c.eye?{...c.eye}:null};
    },
    stats:()=>({cachedLooks:caches.size,last:lastFrame})
  });
})();
