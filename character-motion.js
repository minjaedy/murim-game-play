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

  // The atlas points upward. Positive rotation therefore brings the tip
  // toward the opponent (+x before the actor's facing transform). The old
  // -2.42 guard pointed its tip backward and needed an entire turn to recover.
  const LOW_GUARD=2.03;
  function neutral(){return {torso:0,hip:0,crouch:0,lx:.015,ly:-.014,rx:0,ry:0,sword:LOW_GUARD,neck:0,cloth:0,stance:.08,lBend:1,rBend:1,stepLift:0,backLift:0,twist:0,gesture:0,handAngle:PI,support:0};}
  function poseBlend(a,b,t){const p={};for(const k of Object.keys(a))p[k]=mix(a[k],b[k],t);return p;}
  function poseKeys(keys,t){
    for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){
      const a=keys[i-1],b=keys[i],u=clamp((t-a[0])/Math.max(.001,b[0]-a[0]));
      return poseBlend(a[1],b[1],b[2]==='strike'?u*u:b[2]==='settle'?1-Math.pow(1-u,3):smooth(u));
    }
    return keys[keys.length-1][1];
  }
  function descriptor(a){
    // Spell ownership stays with its own sequence. A beast ability can pose
    // the actor between martial sequences without overwriting their timeline.
    const m=a.martialMotion||a.spiritMotion;
    if(m&&Number.isFinite(m.elapsed)&&Number.isFinite(m.first))return {...m,duration:Math.max(m.duration||1,m.lastHit+.12)};
    if(a.anim==='attack'){
      const duration=Math.max(.12,a.animDur||.34);
      return {fx:'slash',elapsed:a.animT||0,first:duration*.52,lastHit:duration*.52,duration,hits:1,interval:0,basic:true,realm:typeof realmIndex==='function'?realmIndex():0};
    }
    return null;
  }
  function actionPose(m){
    const basicForms=['dash','slash','triple','draw','moon','beam','invisible','rift','mind','rift','final'];
    const base=neutral(),fx=m.basic?basicForms[clamp(Math.floor(m.realm||0),0,10)]:(m.fx||'slash');
    const pose=o=>({...base,...o});
    // Anatomical hand targets are relative to the photographed wrists. Each
    // technique has a load, a contact and a follow-through, with the hips and
    // planted feet supplying the movement before the shoulder and wrist.
    const cut={
      wind:pose({torso:-.10,hip:-.028,crouch:.045,lx:-.045,ly:-.37,rx:-.03,ry:-.16,sword:-.30,lBend:-1,neck:.045,cloth:-.35,stance:.65,stepLift:.025,twist:-.25,gesture:3,handAngle:1.35}),
      hit:pose({torso:.25,hip:.045,crouch:.05,lx:.29,ly:-.23,rx:-.025,ry:-.17,sword:1.38,neck:-.11,cloth:.9,stance:1.35,twist:.3,gesture:3,handAngle:1.7}),
      follow:pose({torso:.18,hip:.035,crouch:.045,lx:.19,ly:-.025,rx:-.015,ry:-.11,sword:2.38,neck:-.09,cloth:.65,stance:1.15,twist:.24,gesture:3,handAngle:2})
    };
    const palm={
      wind:pose({torso:-.105,hip:-.03,crouch:.05,lx:-.02,ly:-.02,rx:-.10,ry:-.23,sword:2.28,neck:.045,cloth:-.28,stance:.65,twist:-.28,gesture:1,handAngle:-.28}),
      hit:pose({torso:.22,hip:.052,crouch:.052,lx:.01,ly:.01,rx:.245,ry:-.33,sword:2.40,neck:-.1,cloth:.9,stance:1.6,twist:.35,gesture:1,handAngle:-.08}),
      follow:pose({torso:.12,hip:.036,crouch:.043,lx:.015,ly:.01,rx:.18,ry:-.28,sword:2.25,neck:-.05,cloth:.58,stance:1.2,twist:.2,gesture:1,handAngle:.05})
    };
    let {wind,hit,follow}=cut;
    let alternate=null,rebound=null;
    switch(fx){
      case 'triple': case 'shadowdance': {
        const crossed=fx==='shadowdance'||m.id===4||(m.id==null&&m.first/m.duration>.292);
        wind={...cut.wind,torso:crossed?-.18:-.08,crouch:crossed?.072:.035,sword:crossed?.42:-.36,ly:crossed?-.23:-.35};
        hit={...cut.hit,torso:crossed?.29:.21,crouch:crossed?.065:.045,sword:crossed?1.73:1.25,lx:crossed?.26:.31};
        alternate={...hit,torso:-.075,hip:-.008,lx:.15,ly:-.37,sword:.42,neck:.04,twist:-.26,cloth:-.65,stance:1.1};
        follow={...cut.follow,torso:.23,sword:2.56,stance:1.35};break;
      }
      case 'dash':
        wind=pose({torso:.27,hip:-.035,crouch:.11,lx:-.09,ly:-.06,rx:.08,ry:-.20,sword:1.97,neck:-.11,cloth:-.4,stance:.65,stepLift:.045,gesture:3,handAngle:1.3,twist:-.2});
        hit=pose({torso:.39,hip:.075,crouch:.075,lx:.27,ly:-.19,rx:-.06,ry:-.13,sword:1.47,neck:-.19,cloth:1.25,stance:1.95,backLift:.017,gesture:3,handAngle:1.9,twist:.32});
        follow={...cut.follow,torso:.25,crouch:.06,stance:1.7,sword:2.15};break;
      case 'draw':
        wind=pose({torso:-.15,hip:-.035,crouch:.075,lx:-.04,ly:-.055,rx:-.14,ry:-.09,sword:1.96,neck:.06,cloth:-.4,stance:.85,twist:-.48,gesture:3,handAngle:1.5});
        hit=pose({torso:.29,hip:.06,crouch:.06,lx:.31,ly:-.20,rx:-.12,ry:-.11,sword:1.57,neck:-.13,cloth:1.1,stance:1.85,twist:.48,gesture:3,handAngle:1.7});
        follow={...cut.follow,lx:.26,ly:-.16,sword:1.80,torso:.20,twist:.36,stance:1.6};break;
      case 'seal':
        wind={...palm.wind,rx:-.07,ry:-.28,gesture:2,handAngle:.12,stance:.45,crouch:.025};
        hit={...palm.hit,torso:.14,rx:.26,ry:-.30,gesture:2,handAngle:1.36,stance:1.15,crouch:.035};
        alternate={...hit,ry:-.40,torso:.08,handAngle:1.15};
        follow={...palm.follow,gesture:2,handAngle:1.3,rx:.15,ry:-.27};break;
      case 'palm': ({wind,hit,follow}=palm);break;
      case 'moon':
        wind={...cut.wind,torso:.10,crouch:.085,lx:.08,ly:.025,sword:2.73,stance:1.1,lBend:1,twist:-.33};
        hit={...cut.hit,torso:-.12,crouch:.012,lx:.22,ly:-.38,sword:.55,stance:1.45,neck:.05,twist:.33};
        alternate={...cut.hit,torso:.23,lx:.29,ly:-.21,sword:1.98};
        follow={...cut.follow,sword:2.55,torso:.18};break;
      case 'vortex': case 'dragon':
        wind={...palm.wind,rx:.025,ry:-.03,crouch:.095,handAngle:2.3,stance:1.05};
        hit={...palm.hit,torso:-.075,rx:.17,ry:-.48,crouch:.012,handAngle:.25,neck:.055,stance:1.35,twist:.30};
        alternate={...hit,rx:.27,ry:-.29,torso:.14,handAngle:1.15,crouch:.038};
        follow={...palm.follow,rx:.16,ry:-.37,handAngle:.9,torso:.045};break;
      case 'beam':
        wind={...cut.wind,lx:.04,ly:-.20,sword:.99,support:1,crouch:.05,torso:-.13,twist:-.3};
        hit={...cut.hit,lx:.34,ly:-.25,sword:1.53,support:1,stance:1.9,torso:.28,twist:.28};
        follow={...cut.hit,lx:.28,ly:-.24,sword:1.57,support:1,stance:1.55,torso:.17,cloth:.55};break;
      case 'flame': case 'inferno':
        wind={...palm.wind,rx:-.06,ry:-.07,handAngle:2.9,crouch:.085,torso:.045};
        hit={...palm.hit,rx:.14,ry:-.29,handAngle:1.05,torso:.055,crouch:.018,stance:1.3,twist:.12};
        alternate={...hit,rx:.20,ry:-.40,handAngle:.45,torso:-.055,cloth:-.25};
        follow={...palm.follow,rx:.18,ry:-.17,handAngle:2.8,torso:.12,stance:1.4};break;
      case 'pressure': case 'prison':
        wind={...palm.wind,rx:.025,ry:-.58,handAngle:-.5,crouch:.008,torso:-.09,stance:.9};
        hit={...palm.hit,rx:.19,ry:-.21,handAngle:2.75,crouch:.10,torso:.19,stance:1.75};
        alternate={...hit,ry:-.30,crouch:.055,torso:.10,handAngle:2.55};
        follow={...hit,rx:.12,ry:-.12,crouch:.055,torso:.10,cloth:.55};break;
      case 'invisible':
        wind={...cut.wind,lx:.06,ly:-.19,sword:.65,torso:-.025,crouch:.015,stance:.35,lBend:1,gesture:2,rx:-.03,ry:-.27,handAngle:.25};
        hit={...cut.hit,lx:.24,ly:-.23,sword:1.52,torso:.075,crouch:.015,stance:.65,gesture:2,rx:-.03,ry:-.27,handAngle:.4};
        alternate={...hit,lx:.14,ly:-.31,sword:.75,torso:-.035,twist:-.22};
        follow={...cut.follow,torso:.045,stance:.55,lx:.10,ly:-.07,sword:2.12};break;
      case 'pulse': case 'eclipse':
        wind={...palm.wind,rx:-.16,ry:-.21,handAngle:1.6,crouch:.085,torso:.045,twist:-.22,gesture:3};
        hit={...palm.hit,rx:.20,ry:-.26,handAngle:1.2,torso:.05,crouch:.018,stance:1.65};
        alternate={...hit,torso:.24,hip:.06,rx:.28,ry:-.34,handAngle:.08,crouch:.06,cloth:1.1};
        follow={...palm.follow,torso:.08,rx:.14,ry:-.24};break;
      case 'mind':
        wind={...palm.wind,torso:-.025,crouch:.01,rx:-.095,ry:-.46,gesture:2,handAngle:-.12,stance:.4,twist:-.08};
        hit={...palm.hit,torso:.025,crouch:.012,rx:.17,ry:-.36,gesture:2,handAngle:1.34,stance:.65,twist:.10,cloth:.45};
        follow={...hit,rx:.12,ry:-.34,torso:.015,cloth:.2};break;
      case 'rift':
        wind={...cut.wind,torso:-.18,ly:-.43,lx:-.035,sword:-.42,stance:.95,crouch:.06,twist:-.42};
        hit={...cut.hit,torso:.30,lx:.28,ly:-.18,sword:2.10,stance:1.85,crouch:.09,twist:.46};
        alternate={...cut.hit,torso:-.13,lx:.22,ly:-.40,sword:.60,stance:1.65,crouch:.018,twist:-.35,cloth:-.7};
        follow={...cut.follow,lx:.19,ly:-.10,sword:2.33,stance:1.4};break;
      case 'rain': case 'spiritblades': case 'flying': case 'swordstorm': {
        const overhead=fx==='rain'||fx==='swordstorm',forming=fx==='spiritblades';
        wind=pose({torso:overhead?-.09:-.045,crouch:forming?.055:.025,lx:.06,ly:forming?-.19:-.12,rx:-.07,ry:overhead?-.52:-.27,sword:1.45,neck:overhead?.055:.02,cloth:-.22,stance:.65,twist:-.18,gesture:2,handAngle:overhead?-.25:.05});
        hit=pose({torso:overhead?.16:.085,crouch:overhead?.045:.018,lx:forming?.18:.07,ly:forming?-.33:-.21,rx:forming?.16:.26,ry:overhead?-.30:forming?-.38:-.32,sword:1.70,neck:-.055,cloth:.65,stance:overhead?1.4:1,twist:.24,gesture:2,handAngle:overhead?1.95:1.25});
        alternate={...hit,rx:hit.rx-.10,ry:hit.ry-.10,torso:hit.torso-.09,handAngle:hit.handAngle-.45,lx:hit.lx+.04,ly:hit.ly+.05,twist:-.08};
        follow={...hit,rx:.12,ry:-.22,lx:.03,ly:-.10,sword:1.9,torso:.035,cloth:.3,stance:.7};break;
      }
      case 'ultimate': case 'final':
        wind={...palm.wind,torso:-.13,rx:.035,ry:-.52,lx:-.04,ly:-.17,sword:.30,neck:.06,crouch:.045,stance:1.1,handAngle:.1,twist:-.2};
        hit={...palm.hit,torso:.25,rx:.25,ry:-.35,lx:.07,ly:-.08,sword:2.16,crouch:.07,stance:1.85,handAngle:.12,cloth:1.25,twist:.38};
        alternate={...hit,rx:.20,ry:-.29,torso:.12,handAngle:.5,crouch:.05};
        follow={...palm.follow,rx:.22,ry:-.26,torso:.10,stance:1.45,cloth:.6};break;
      case 'combo':
        wind={...palm.wind,torso:-.13,crouch:.10,ry:-.17,gesture:3,handAngle:1.45};
        hit={...palm.hit,torso:.28,rx:.28,ry:-.30,crouch:.065,stance:1.85};
        alternate={...hit,rx:.18,ry:-.38,torso:.08,crouch:.025,handAngle:.65};
        follow={...palm.follow,torso:.16,stance:1.4};break;
      case 'spirit-turtle':
        wind={...palm.wind,torso:.13,crouch:.12,rx:-.11,ry:-.25,handAngle:-.15,lx:.08,ly:-.10,sword:1.35,stance:1.3,twist:-.25};
        hit={...palm.hit,torso:.27,crouch:.085,rx:.25,ry:-.23,handAngle:.05,stance:1.95,lx:.09,ly:-.11,sword:1.88};
        follow={...palm.follow,torso:.10,crouch:.065,rx:.15,ry:-.22,stance:1.45};break;
      case 'spirit-qilin':
        wind={...palm.wind,torso:-.04,crouch:.06,rx:-.13,ry:-.22,handAngle:1.35,lx:.08,ly:-.11,sword:.8,stance:.8,twist:-.06};
        hit={...palm.hit,torso:-.065,crouch:.012,rx:.20,ry:-.36,handAngle:.35,lx:-.11,ly:-.17,sword:.62,stance:1.3,neck:.04,twist:.06};
        follow={...hit,rx:.15,ry:-.29,lx:-.06,ly:-.10,sword:1.72,torso:.02,cloth:.4};break;
      case 'spirit-dragon':
        wind={...cut.wind,lx:-.015,ly:-.34,sword:.12,rx:.03,ry:-.45,gesture:2,handAngle:.22,crouch:.045,stance:.85};
        hit={...cut.hit,lx:.29,ly:-.23,sword:1.45,rx:.17,ry:-.37,gesture:2,handAngle:1.4,stance:1.7,twist:.35};
        follow={...cut.follow,lx:.20,ly:-.17,sword:1.87,rx:.13,ry:-.26,gesture:2,handAngle:1.5,stance:1.2};break;
      case 'spirit-phoenix':
        wind={...palm.wind,torso:.10,crouch:.11,rx:.04,ry:-.04,handAngle:2.6,lx:.02,ly:.01,sword:2.35,stance:1.1};
        hit={...palm.hit,torso:-.12,crouch:.005,rx:.15,ry:-.55,handAngle:.10,lx:-.11,ly:-.17,sword:.74,neck:.06,stance:1.4,cloth:1.1,twist:.16};
        follow={...hit,torso:-.025,rx:.20,ry:-.39,handAngle:.7,lx:-.05,ly:-.09,sword:1.74,cloth:.6};break;
    }
    // Finishers extend their parent technique into a second, recognisable
    // body phrase instead of replaying the same palm animation at a new size.
    if(fx==='dragon'){
      wind={...wind,lx:-.03,ly:-.25,sword:.43,torso:-.13};
      hit={...hit,lx:.22,ly:-.34,sword:.95,rx:.20,ry:-.49,torso:-.12,neck:.06,cloth:1.1};
      alternate={...alternate,lx:.28,ly:-.20,sword:1.88,torso:.26,crouch:.07,stance:1.8};
      follow={...follow,lx:.15,ly:-.11,sword:2.08};
    }else if(fx==='inferno'){
      wind={...wind,crouch:.135,stance:1.2,lx:.06,ly:-.04,sword:2.4};
      hit={...hit,torso:-.10,lx:-.09,ly:-.23,sword:.63,rx:.22,ry:-.45,handAngle:.30,stance:1.7,neck:.05,cloth:1.15};
      alternate={...hit,torso:.08,rx:.27,ry:-.30,handAngle:1.15,lx:-.04,ly:-.16,sword:.88,crouch:.045};
    }else if(fx==='prison'){
      wind={...wind,lx:-.04,ly:-.31,sword:.12,rx:.08,ry:-.46,gesture:2,handAngle:.25};
      hit={...hit,lx:.03,ly:-.25,sword:.32,rx:.17,ry:-.26,gesture:2,handAngle:2.75,crouch:.075,stance:1.4};
      alternate={...hit,rx:.22,ry:-.35,handAngle:2.5,torso:.045};
    }else if(fx==='swordstorm'){
      wind={...wind,lx:.15,ly:-.25,rx:-.07,ry:-.37,handAngle:.20,torso:-.08};
      hit={...hit,lx:-.07,ly:-.27,rx:.24,ry:-.37,torso:.075,crouch:.02,stance:1.5,handAngle:1.2};
      alternate={...hit,lx:.08,ly:-.38,rx:.12,ry:-.45,handAngle:.6,torso:-.08,twist:-.28};
    }else if(fx==='eclipse'){
      wind={...wind,lx:.13,ly:-.23,sword:.52,rx:-.12,ry:-.32,gesture:2,handAngle:.3,crouch:.085};
      hit={...hit,lx:.28,ly:-.23,sword:1.5,rx:.12,ry:-.37,gesture:2,handAngle:1.2,torso:.18,twist:.34};
      alternate={...hit,lx:.08,ly:-.32,sword:.57,rx:.25,ry:-.28,handAngle:1.35,torso:-.06,twist:-.28};
    }else if(fx==='final'){
      wind={...cut.wind,lx:.06,ly:-.38,sword:.10,support:1,stance:1.2,torso:-.18,crouch:.07,twist:-.3};
      hit={...cut.hit,lx:.32,ly:-.23,sword:1.48,support:1,stance:2.1,torso:.31,crouch:.09,cloth:1.4,twist:.4};
      follow={...cut.follow,lx:.19,ly:-.07,sword:2.43,support:1,stance:1.8,torso:.23,crouch:.075,cloth:1};
    }
    if(m.basic){
      // Short ordinary cuts have less travel than committed named techniques.
      const amount=.48+Math.min(10,m.realm||0)*.025;
      wind=poseBlend(base,wind,amount);hit=poseBlend(base,hit,amount+.12);follow=poseBlend(base,follow,amount);
      if(m.realm===0){wind.sword=1.90;hit.sword=1.50;follow.sword=2.07;}
      else if(!['mind','moon','beam','invisible'].includes(fx)){wind.sword=.24;hit.sword=1.48;follow.sword=2.27;}
    }
    const first=Math.max(.04,m.first),last=Math.max(first,m.lastHit||first),end=Math.max(last+.12,m.duration||last+.7);
    const load=poseBlend(base,wind,.45);load.hip=wind.hip;load.crouch=wind.crouch*.8;
    const keys=fx==='spirit-turtle'&&first>1
      ?[[0,base],[.18,load],[.46,wind],[Math.max(.5,first-.22),wind],[first,hit,'strike']]
      :[[0,base],[first*.30,load],[first*.73,wind],[first,hit,'strike']];
    const count=Math.max(1,m.hits||1),interval=Math.max(.04,m.interval||.2);
    for(let i=1;i<count;i++){
      const at=first+i*interval;if(at>last+.001)break;
      const next=i%2&&alternate?alternate:hit;
      const reset=rebound||poseBlend(next,wind,.28);
      keys.push([at-interval*.52,reset,'settle'],[at,next,'strike']);
    }
    keys.push([Math.min(end-.055,last+Math.min(.15,(end-last)*.24)),follow,'settle']);
    // Recover through the front low guard, never through a reversed wrist or
    // an additional 360-degree spin. Weight returns before the cloth settles.
    keys.push([last+(end-last)*.68,{...poseBlend(follow,base,.72),sword:mix(follow.sword,LOW_GUARD,.8),cloth:follow.cloth*.35}]);
    keys.push([end,base]);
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
    const skinSamples=[],faceSamples=[],rightPhotoPixels=g.createImageData(c.width,c.height);
    for(let yy=0;yy<c.height;yy++)for(let xx=0;xx<c.width;xx++){
      const q=point(xx/h+LEFT,yy/h+TOP),k=(yy*c.width+xx)*4;
      if(Math.abs(q.x-rightGrip.x)<.050&&q.y>rightGrip.y-.041&&q.y<rightGrip.y+.065){
        const removed=smooth((q.y-(rightGrip.y-.038))/.014);
        for(let channel=0;channel<3;channel++)rightPhotoPixels.data[k+channel]=partPixels[2].data[k+channel];
        rightPhotoPixels.data[k+3]=partPixels[2].data[k+3]*removed;
        partPixels[2].data[k+3]*=1-removed;
      }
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
    const rightPhoto=document.createElement('canvas');rightPhoto.width=c.width;rightPhoto.height=c.height;rightPhoto.getContext('2d').putImageData(rightPhotoPixels,0,0);
    const cols=18,rows=31,vertices=[],cells=[],partCells=[[],[],[],[]];
    for(let iy=0;iy<=rows;iy++)for(let ix=0;ix<=cols;ix++)vertices.push(point(mix(LEFT,RIGHT,ix/cols),mix(TOP,BOTTOM,iy/rows)));
    for(let iy=0;iy<rows;iy++)for(let ix=0;ix<cols;ix++){
      const sx=Math.floor(ix*c.width/cols),ex=Math.ceil((ix+1)*c.width/cols),sy=Math.floor(iy*c.height/rows),ey=Math.ceil((iy+1)*c.height/rows);
      const occupied=[false,false,false,false],all=[...partPixels,hp];
      for(let y=sy;y<ey;y+=2)for(let x=sx;x<ex;x+=2){for(let part=0;part<4;part++)if(all[part].data[(y*c.width+x)*4+3]>5)occupied[part]=true;if(rightPhotoPixels.data[(y*c.width+x)*4+3]>5)occupied[2]=true;}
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
    const data={key,c:body,leftArm,rightArm,hand,rightPhoto,grip,vertices,source,cells,partCells,eye,leftShoulder,leftElbow,rightShoulder,rightElbow,rightGrip,skinTone,footY};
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
    let targetRight=point(rightHand.x+p.rx,rightHand.y+p.ry);
    if(p.support>.001){
      const behind=point(armL.hand.x-Math.sin(p.sword)*.050,armL.hand.y+Math.cos(p.sword)*.050);
      targetRight=point(mix(targetRight.x,behind.x,p.support),mix(targetRight.y,behind.y,p.support));
    }
    const armR=limb(rightShoulder,rightElbow,rightHand,targetRight,p.rBend);
    const feet=[{x:grip.x+.025,y:0,dx:running?stride*.075:-p.stance*.034,dy:running?-Math.max(0,Math.cos(phase))*.046:-p.backLift-cache.footY[0]*clamp(p.stance/.65)},
      {x:grip.x+.19,y:0,dx:running?-stride*.075:p.stance*.067,dy:running?-Math.max(0,-Math.cos(phase))*.046:-p.stepLift-cache.footY[1]*clamp(p.stance/.65)}];
    const torso=q=>{
      const upper=smooth((-.20-q.y)/.36),r=around(q,pelvis,p.torso);
      return point(mix(q.x,r.x,upper)+p.hip*smooth((-.18-q.y)/.29)+(p.twist*.038-(q.x-center)*Math.abs(p.twist)*.17)*upper,mix(q.y,r.y,upper)+p.crouch*smooth((-.18-q.y)/.25));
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
        v.x+=(Math.sin(t*2.6+(q.y+1.1)*15)*.003-p.cloth*.022)*edge;
      }
      if(q.y>-.63&&q.y<-.075){
        const hem=Math.sin(clamp((q.y+.63)/.555)*PI),outer=smooth((Math.abs(q.x-center)-.065)/.13);
        v.x+=(Math.sin(t*3.1+q.y*11)*.0035-p.cloth*.038)*hem*outer;
      }
      return v;
    };
    const leftMap=q=>torso(armL.map(q)),rightMap=q=>torso(armR.map(q));
    // Grip is evaluated through exactly the same skinning field as the hand.
    return {map,leftMap,rightMap,grip:leftMap(grip),wrist:leftMap(point(grip.x,grip.y-.038)),rightHand:rightMap(rightHand),rightWrist:rightMap(point(rightHand.x,rightHand.y-.038)),feet:feet.map((f,i)=>map(point(f.x,cache.footY[i]))),pelvis:map(pelvis),sword:p.sword,gesture:p.gesture,handAngle:mix(p.handAngle,p.sword,p.support),support:p.support,elbows:[torso(armL.elbow),torso(armR.elbow)]};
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
    const mapper=part===1||part===3?rig.leftMap:part===2||part===4?rig.rightMap:rig.map;
    const dest=cache.vertices.map(p=>{const q=mapper(p);return point(q.x*h,q.y*h);});
    const image=part===1?cache.leftArm:part===2?cache.rightArm:part===3?cache.hand:part===4?cache.rightPhoto:cache.c;
    for(const indices of cache.partCells[part===4?2:part])triangle(g,image,indices.map(i=>cache.source[i]),indices.map(i=>dest[i]));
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

  function drawFreeHand(g,cache,rig,h,{left=false,gesture=rig.gesture,angle=rig.handAngle,alpha=1}={}){
    const hand=left?rig.grip:rig.rightHand,wrist=left?rig.wrist:rig.rightWrist,tone=cache.skinTone;
    const rgb=(light,opacity=1)=>`rgba(${tone.map(v=>Math.round(clamp(v+light,0,255))).join(',')},${opacity})`;
    const states=[[.025,.031,.028,.021],[.040,.047,.044,.034],[.045,.049,.013,.010],[.011,.012,.010,.008]];
    const value=clamp(gesture,0,3),i=Math.floor(value),j=Math.min(3,i+1),k=value-i,lengths=states[i].map((v,n)=>mix(v,states[j][n],k));
    g.save();g.globalAlpha*=alpha;g.scale(h,h);
    const bridge=g.createLinearGradient(wrist.x,wrist.y,hand.x,hand.y);bridge.addColorStop(0,rgb(-25));bridge.addColorStop(.6,rgb(-2));bridge.addColorStop(1,rgb(-15));
    g.strokeStyle=bridge;g.lineWidth=.024;g.lineCap='round';g.beginPath();g.moveTo(wrist.x,wrist.y);g.lineTo(hand.x,hand.y);g.stroke();
    g.translate(hand.x,hand.y);g.rotate(angle);
    const palm=g.createLinearGradient(-.024,0,.024,0);palm.addColorStop(0,rgb(-28));palm.addColorStop(.45,rgb(6));palm.addColorStop(1,rgb(-17));
    g.fillStyle=palm;g.beginPath();g.moveTo(-.011,.024);g.bezierCurveTo(-.020,.012,-.020,-.006,-.013,-.015);g.quadraticCurveTo(.003,-.022,.017,-.010);g.lineTo(.016,.009);g.quadraticCurveTo(.011,.025,-.011,.024);g.fill();
    for(let n=0;n<4;n++){
      const x=-.013+n*.0086,len=lengths[n],splay=gesture<1.5?(.5-Math.abs(n-1.5))*.003:0;
      const finger=g.createLinearGradient(x-.004,-.012,x+.005,-.012-len);finger.addColorStop(0,rgb(-10));finger.addColorStop(.48,rgb(6));finger.addColorStop(1,rgb(-2));
      g.strokeStyle=finger;g.lineWidth=n===3?.0071:.0082;g.beginPath();g.moveTo(x,-.008);g.quadraticCurveTo(x+splay,-.014-len*.5,x+splay,-.012-len);g.stroke();
      g.strokeStyle=rgb(-43,.32);g.lineWidth=.0011;g.beginPath();g.moveTo(x-.0025,-.012-len*.40);g.lineTo(x+.0025,-.012-len*.40);g.stroke();
    }
    g.strokeStyle=rgb(0);g.lineWidth=.009;g.beginPath();g.moveTo(-.011,.012);g.quadraticCurveTo(-.026,.007,-.027,-.008);g.stroke();
    g.strokeStyle=rgb(-45,.26);g.lineWidth=.0012;g.beginPath();g.moveTo(-.010,.005);g.quadraticCurveTo(-.002,-.003,.010,.001);g.stroke();
    const source=left?cache.hand:cache.rightPhoto,anchor=left?cache.grip:cache.rightGrip;
    g.save();g.beginPath();g.ellipse(0,.003,.018,.021,0,0,PI*2);g.clip();g.globalCompositeOperation='soft-light';g.globalAlpha*=.28;
    g.drawImage(source,(anchor.x-.034-LEFT)*CACHE_HEIGHT,(anchor.y-.035-TOP)*CACHE_HEIGHT,.068*CACHE_HEIGHT,.070*CACHE_HEIGHT,-.025,-.029,.050,.056);g.restore();g.restore();
  }

  function renderPose(g,api,look,sample,x,y,h,f,time,hideWeapon=false,alpha=1,silhouette=false,flash=false){
    const cache=buildCache(api,look),rig=skin(cache,sample,time);
    g.save();g.globalAlpha*=alpha;g.translate(x,y);g.scale(f,1);
    if(silhouette)g.filter='brightness(.35)';else if(flash)g.filter='brightness(1.2)';
    const control=sample.m&&['rain','spiritblades','flying','swordstorm'].includes(sample.m.fx);
    const bladeAlpha=hideWeapon?0:control?Math.max(1-smooth((sample.m.elapsed-.04)/.18),smooth((sample.m.elapsed-(sample.m.duration-.23))/.23)):1;
    drawMesh(g,cache,rig,h,0);drawMesh(g,cache,rig,h,2);drawMesh(g,cache,rig,h,1);
    if(control&&bladeAlpha<.99)drawFreeHand(g,cache,rig,h,{left:true,gesture:2,angle:1.0,alpha:1-bladeAlpha});
    g.save();g.globalAlpha*=control?bladeAlpha:1;drawGrip(g,cache,rig,h,false);g.restore();
    drawBlade(g,api,look,rig,h,bladeAlpha);
    g.save();g.globalAlpha*=control?bladeAlpha:1;drawGrip(g,cache,rig,h,true);g.restore();
    const handAlpha=smooth(Math.max(rig.gesture,rig.support)*2);
    if(handAlpha<.999){g.save();g.globalAlpha*=1-handAlpha;drawMesh(g,cache,rig,h,4);g.restore();}
    if(handAlpha>.001)drawFreeHand(g,cache,rig,h,{gesture:mix(rig.gesture,3,rig.support),alpha:handAlpha});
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
    version:2,
    frame:actor=>actor?(lastFrames.get(actor)||null):lastFrame,
    // Pure pose access is useful to compare anticipation/contact/recovery
    // without changing player state or advancing combat timers.
    sample:(actor,time)=>samplePose(actor,time),
    drawPreview(g,look,options={}){
      const api=window.gameArt;if(!ready(api))return false;
      const {x=0,y=0,h=300,time=0,fx,id,elapsed=0,first=.65,lastHit=first,duration=2.8,hits=1,interval=.2,hideWeapon=false,facing=1}=options;
      const actor={anim:fx?'cast':'idle',animT:elapsed,busy:!!fx,ph:0,hurtT:0,martialMotion:fx?{fx,id,elapsed,first,lastHit,duration,hits,interval}:null};
      const size=h*(window.artDirection?.settings?.().characterScale||1);
      renderPose(g,api,look,fx==='rebirth'?rebirthSample(elapsed/duration):samplePose(actor,time),x,y,size,facing,time,hideWeapon||fx==='rebirth');return true;
    },
    clearCache:()=>caches.clear(),
    landmarks(look){
      const api=window.gameArt;if(!ready(api))return null;const c=buildCache(api,look);
      return {grip:{...c.grip},rightHand:{...c.rightGrip},leftShoulder:{...c.leftShoulder},rightShoulder:{...c.rightShoulder},eye:c.eye?{...c.eye}:null};
    },
    poseLandmarks(look,actor,time=0){
      const api=window.gameArt;if(!ready(api))return null;const c=buildCache(api,look),sample=samplePose(actor,time),rig=skin(c,sample,time);
      return {pose:sample.p,grip:rig.grip,wrist:rig.wrist,rightHand:rig.rightHand,rightWrist:rig.rightWrist,elbows:rig.elbows,feet:rig.feet,bladeDirection:{x:Math.sin(rig.sword),y:-Math.cos(rig.sword)}};
    },
    stats:()=>({cachedLooks:caches.size,last:lastFrame})
  });
})();
