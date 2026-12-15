/* The portrait actor shares full-body clips and tap priorities with the roaming actor. */
(()=>{
 'use strict';
 const canvas=document.getElementById('mascotHero');if(!canvas||!window.MascotRenderer||!window.createMascotTapSequence)return;
 const renderer=new MascotRenderer(canvas),quiet=matchMedia('(prefers-reduced-motion: reduce)'),motions=window.MascotMotions,preferences=window.PortfolioMascotPreferences,nextMotion=()=>preferences?.pickAction(true)||null;
 let last=0,time=0,ready=false,visible=true,nextGesture=4.5+Math.random()*2,until=0,reaction=null,pointer=null,requestVersion=0,upcoming='heart';
 const photo=window.createChengziPhoto(canvas,renderer),rig=renderer.energy;
 let hold=0,petDistance=0,petX=null,petAt=0,lastPat=-5000;
 function cancelHold(){
  clearTimeout(hold);canvas.parentElement.classList.remove('framing');rig.press(false);
 }
 const overlay=()=>document.getElementById('lightbox')?.classList.contains('open'),emotional=kind=>kind==='angry'||kind==='tsundere';
 async function requestMotion(name,ambient=false){
  if(photo.open||!motions?.has(name)||!ready||!visible||overlay()||document.hidden||preferences?.isResting()||preferences?.get().home===false||(ambient&&(quiet.matches||!preferences?.ambientAllowed()||!preferences.get().actions.includes(name)))||emotional(reaction?.kind))return false;
  const ticket=++requestVersion;
  try{await renderer.ensureMotion(name,ambient?'low':'high');}catch{return false;}
  if(photo.open||ticket!==requestVersion||!visible||document.hidden||overlay()||pointer||(ambient&&quiet.matches)||emotional(reaction?.kind))return false;
  delete canvas.dataset.attention;until=0;reaction={kind:name,start:time,until:time+motions.get(name).duration};nextGesture=reaction.until+(preferences?.delay(12+Math.random()*12)||18);
  if(nextMotion&&!quiet.matches){upcoming=nextMotion();if(upcoming&&upcoming===name)upcoming=nextMotion();if(upcoming)renderer.ensureMotion(upcoming).catch(()=>{});}return true;
 }
 const taps=window.createMascotTapSequence({
  enabled:()=>!photo.open&&ready&&!document.hidden&&!overlay()&&!preferences?.isResting()&&preferences?.get().home!==false,
  onReact:count=>{rig.tap(count);rig.petted=0;renderer.ensureMotion(count===2?'proud':'heart','high').catch(()=>{});window.PortfolioMascotDialogue?.clear();requestVersion++;until=0;if(!emotional(reaction?.kind)){reaction=null;canvas.dataset.attention='true';}},
  onResolve:(kind,count)=>{
   delete canvas.dataset.attention;
   if(kind==='happy'){if(!emotional(reaction?.kind)){until=time+1.7;nextGesture=time+20;if(count===1)window.PortfolioMascotDialogue?.speak('C1',{actor:'hero'});requestMotion(count===2?'proud':'heart');}return;}
   requestVersion++;reaction={kind,start:time,until:time+(kind==='angry'?3.45:3.35)};if(kind==='tsundere')window.PortfolioMascotDialogue?.speak('C3',{actor:'hero'});else window.PortfolioMascotDialogue?.clear();
  }
 });
 const reset=()=>{cancelHold();taps.reset();requestVersion++;delete canvas.dataset.attention;pointer=null;};
 canvas.tabIndex=0;canvas.setAttribute('role','button');canvas.setAttribute('aria-label','橙子，点击比心，双击点赞，连续点击三次傲娇，五次生气，长按留影');
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||!ready||overlay()||photo.open)return;
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);
  rig.press(true);canvas.parentElement.classList.add('framing');
  hold=setTimeout(()=>{
   if(!pointer||pointer.moved||overlay()||!visible)return;
   reset();reaction=null;until=0;photo.take();
  },650);
 });
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointermove',e=>{
  if(pointer&&pointer.id===e.pointerId&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>8){
   pointer.moved=true;cancelHold();taps.reset();requestVersion++;delete canvas.dataset.attention;
  }
  if(!ready||quiet.matches||overlay()||photo.open||taps.count||reaction||preferences?.get().style==='quiet')return;
  const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,now=performance.now();
  if(x<.17*r.width||x>.83*r.width||y<r.height*.1||y>r.height*.53){petX=null;petDistance=0;return;}
  if(petX!==null&&now-petAt<160)petDistance+=Math.min(32,Math.abs(x-petX));else petDistance=0;
  petX=x;petAt=now;
  if(petDistance>r.width*.68&&now-lastPat>1600){
   lastPat=now;petDistance=0;rig.pet();nextGesture=time+8;
  }
 });
 canvas.addEventListener('pointerleave',()=>{petX=null;petDistance=0;});
 canvas.addEventListener('pointerup',e=>{
  if(!pointer||pointer.id!==e.pointerId)return;
  cancelHold();const previous=pointer;pointer=null;
  if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
  if(!previous.moved)taps.tap();else reset();
 });
 canvas.addEventListener('pointercancel',reset);canvas.addEventListener('lostpointercapture',()=>{if(pointer)reset();});canvas.addEventListener('click',e=>e.stopPropagation());canvas.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();taps.tap();}});window.addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 document.addEventListener('portfolio-contact-copied',()=>requestMotion('heart'));
 quiet.addEventListener('change',()=>{reset();reaction=null;until=0;});
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible){reset();photo.close();}}).observe(canvas);
 const resize=()=>{const rect=canvas.getBoundingClientRect();renderer.resize(rect.width,rect.height);};new ResizeObserver(resize).observe(canvas);renderer.ready.then(()=>{resize();ready=true;}).catch(()=>{});
 renderer.posterReady.then(resize).catch(()=>{});
 document.addEventListener('portfolio-mascot-preferences',()=>{reset();reaction=null;upcoming=nextMotion();nextGesture=time+(preferences?.delay(7)||7);});document.addEventListener('portfolio-mascot-rest',reset);
 if(new URLSearchParams(location.search).has('mascotDemo')){
  window.mascotHeroDemo=async name=>{await renderer.ready;if(motions?.has(name)){await renderer.ensureMotion(name);return requestMotion(name);}return false;};
 }
 function frame(now){
  requestAnimationFrame(frame);if(!last)last=now;const dt=Math.min((now-last)/1000,.06);if(now-last<(quiet.matches?80:12))return;last=now;if(!ready||photo.open||document.hidden||!visible||preferences?.isResting()||preferences?.get().home===false)return;if(overlay()){reset();return;}
  time+=dt;if(reaction&&time>=reaction.until)reaction=null;
  if(time>nextGesture&&!reaction&&!canvas.dataset.attention&&!pointer&&!rig.petted&&!quiet.matches&&preferences?.ambientAllowed()){nextGesture=time+(preferences.delay(16+Math.random()*14));if(upcoming&&preferences.get().actions.includes(upcoming))requestMotion(upcoming,true);else{upcoming=nextMotion();if(upcoming)requestMotion(upcoming,true);}}
  renderer.render({pat:rig.petted>0,face:0,speed:0,state:reaction?.kind||(canvas.dataset.attention?'attention':'idle'),stateTime:reaction?time-reaction.start:undefined,wave:!reaction&&!quiet.matches&&time<until ? .65 : 0,gaze:0,reduced:quiet.matches},dt);
 }
 requestAnimationFrame(frame);
})();
