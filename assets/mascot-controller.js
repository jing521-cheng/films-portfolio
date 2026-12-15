/* One owner for mascot movement, physics and interaction state. */
(() => {
  'use strict';
  const host = document.getElementById('spirit');
  const bodyElement = document.getElementById('spiritBody');
  if (!host || !bodyElement || !window.MascotRenderer) return;
  const canvas = bodyElement.querySelector('canvas') || document.createElement('canvas');
  canvas.className = 'mascot-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  if (!canvas.parentElement) bodyElement.appendChild(canvas);
  const renderer = new window.MascotRenderer(canvas, 'assets/mascot-chibi-atlas.webp');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hoverCapable = matchMedia('(hover: hover)');
  const motions=window.MascotMotions,preferences=window.PortfolioMascotPreferences,nextMotion=()=>preferences?.pickAction(false)||null,delay=seconds=>preferences?.delay(seconds)||seconds;
  const M = window.Matter;
  const engine = M ? M.Engine.create({ enableSleeping: true }) : null;
  if (engine) { engine.gravity.y = 1.05; engine.positionIterations = 8; }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const approach = (v, goal, speed, dt) => v + (goal - v) * (1 - Math.exp(-speed * dt));
  let width = 160, height = 260, x = 0, y = 0, vx = 0, vy = 0;
  let actor = null, walls = [], state = 'idle', stateTime = 0, elapsed = 0;
  let goal = null, nextState = null, faceGoal = 0, stride = 0, last = 0, accumulator = 0;
  let wakeAt = 12, gesture = 'look', gestureAt = 5, gestureUntil = 0;
  let drag = null, pointerCard = null, dwellTimer = null;
  let ready = false, paused = false, pausedByVisibility = false, alive = true;
  let landingStrength = 0, dropTime = 0, transitionAfterLand = 'idle';
  let revision=0,runPlan=null,pendingReaction=null;
  const pose = { face: 0, phase: 0, speed: 0, crouch: 0, wave: 0, happy: 0, peek: 0, blink: 0, landing: 0, fall: 0, drag: 0, gaze: 0, lean: 0, time: 0, float: 0 };
  let nextBlink = 2.5, blinkStart = -10;
  const floorY = () => Math.max(6, innerHeight - height - 9);
  const limits = () => ({ right: Math.max(6, innerWidth - width - 6), bottom: floorY() });
  function setState(name) { revision++;pendingReaction=null;state = name; stateTime = 0; host.dataset.state = name;if(name!=='run-stop')runPlan=null; }
  const special=name=>motions?.has(name)||['attention','tsundere','angry'].includes(name);
  async function requestMotion(name,ambient=false){
    if(!motions?.has(name)||!ready||preferences?.isResting()||preferences?.get().floating===false||(ambient&&(!preferences?.ambientAllowed()||!preferences.get().actions.includes(name)))||drag||overlayOpen()||window.portfolioMascotObscured||!['idle','happy','attention','settle'].includes(state))return false;
    const ticket=revision;
    if(!ambient&&state==='happy')pendingReaction={ticket,until:elapsed+2.8};
    try{await renderer.ensureMotion(name,ambient?'low':'high');}catch{if(pendingReaction?.ticket===ticket)pendingReaction=null;return false;}
    if(pendingReaction?.ticket===ticket)pendingReaction=null;
    if(ticket!==revision||drag||document.hidden||overlayOpen()||window.portfolioMascotObscured||(ambient&&reduced.matches))return false;
    vx=vy=0;goal=null;faceGoal=0;gestureUntil=0;staticBody();setState(name);return true;
  }
  async function startRun(targetX){
    if(!motions||reduced.matches||preferences?.isResting()||!preferences?.ambientAllowed()||!preferences.get().actions.includes('run-stop')||drag||state!=='idle'||Math.abs(y-floorY())>3)return false;
    const ticket=revision;
    try{await renderer.ensureMotion('run-stop');}catch{return false;}
    if(ticket!==revision||drag||document.hidden||overlayOpen()||window.portfolioMascotObscured)return false;
    const destination=clamp(targetX,12,limits().right-6);if(Math.abs(destination-x)<25)return false;
    runPlan={from:x,to:destination,face:Math.sign(destination-x)};goal=null;vx=vy=0;faceGoal=runPlan.face;staticBody();setState('run-stop');return true;
  }
  function writePosition() {
    const b = limits(); x = clamp(x, 6, b.right); y = clamp(y, 6, b.bottom);
    const transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
    if(writePosition.previous===transform)return;
    writePosition.previous=transform;
    host.style.transform=transform;
    host.toggleAttribute('data-near-rest',x<106 && y+height>innerHeight-80);
  }
  function staticBody() {
    if (!actor) return;
    if (!actor.isStatic) M.Body.setStatic(actor, true);
    M.Body.setPosition(actor, { x: x + width / 2, y: y + height / 2 });
  }
  function rebuildWalls() {
    if (!engine) return;
    for (const wall of walls) M.Composite.remove(engine.world, wall);
    walls = [
      M.Bodies.rectangle(innerWidth / 2, innerHeight + 41, innerWidth + 200, 100, { isStatic: true, friction: .8 }),
      M.Bodies.rectangle(-44, innerHeight / 2, 100, innerHeight + 200, { isStatic: true }),
      M.Bodies.rectangle(innerWidth + 44, innerHeight / 2, 100, innerHeight + 200, { isStatic: true }),
      M.Bodies.rectangle(innerWidth / 2, -44, innerWidth + 200, 100, { isStatic: true })
    ];
    M.Composite.add(engine.world, walls);
  }
  function resize() {
    const oldW = width, oldH = height;
    const rect = host.getBoundingClientRect();
    width = rect.width || 160; height = rect.height || 260;
    if(!drag&&['idle','sleep','happy','settle','land'].includes(state)) y=floorY();
    if (actor) {
      const wasStatic=actor.isStatic;
      if(wasStatic)M.Body.setStatic(actor,false);
      M.Body.scale(actor,width/oldW,height/oldH);M.Body.setInertia(actor,Infinity);
      if(wasStatic)M.Body.setStatic(actor,true);
    }
    rebuildWalls(); writePosition();
    if (actor) M.Body.setPosition(actor, { x: x + width / 2, y: y + height / 2 });
    if (goal) { goal.x = clamp(goal.x, 6, limits().right); goal.y = clamp(goal.y, 6, floorY()); }
    renderer.resize(width, height);
  }
  function turnThen(name, target) {
    goal = target; nextState = name;
    faceGoal = Math.abs(target.x - x) < 5 ? pose.face : Math.sign(target.x - x);
    staticBody(); setState('turn');
  }
  function returnToFloor() {
    pointerCard = null;
    const nearX = x < innerWidth / 2 ? 18 : limits().right - 12;
    turnThen('return', { x: clamp(nearX, 6, limits().right), y: floorY() });
  }
  function cancelHover() {
    clearTimeout(dwellTimer); dwellTimer = null; pointerCard = null;
    if (state === 'approach' || state === 'peek' || state === 'anticipate' || (state === 'turn' && nextState === 'anticipate')) returnToFloor();
  }
  function beginPeek(card, px, py) {
    if (!card.isConnected || drag || special(state) || state==='drop' || state==='land' || overlayOpen() || reduced.matches) return;
    const rect=card.querySelector('.work-thumb')?.getBoundingClientRect()||card.getBoundingClientRect();
    // Keep the character on the margin away from the visitor's pointer.
    const nearLeft=rect.left+rect.width*.5 < innerWidth*.5;
    if(Math.abs((nearLeft?rect.left:rect.right)-px)<width*.76)return;
    const tx=nearLeft?rect.left-width*.56:rect.right-width*.44;
    const target={x:clamp(tx,6,limits().right),y:clamp(rect.top+rect.height*.45-height*.5,6,floorY())};
    pointerCard = card;
    turnThen('anticipate', target);
  }
  function overlayOpen() {
    return document.getElementById('lightbox')?.classList.contains('open') || document.getElementById('panel')?.classList.contains('open');
  }
  function beginDrop(throwVelocity = { x: 0, y: 0 }) {
    vx = clamp(throwVelocity.x, -650, 650); vy = clamp(throwVelocity.y, -700, 850);
    dropTime = 0; accumulator = 0;
    if (actor) {
      M.Body.setPosition(actor, { x: x + width / 2, y: y + height / 2 });
      M.Body.setStatic(actor, false); M.Body.setInertia(actor, Infinity);
      M.Sleeping.set(actor, false); M.Body.setVelocity(actor, { x: vx / 60, y: vy / 60 });
    }
    if (reduced.matches) { y = floorY(); vx = vy = 0; setState('idle'); staticBody(); writePosition(); return; }
    setState('drop');
  }
  function react(kind,count){
    if(kind==='happy'&&state==='angry')return;
    vx=vy=0;goal=null;faceGoal=0;staticBody();setState(kind);wakeAt=elapsed+12;
    if(kind==='tsundere')window.PortfolioMascotDialogue?.speak('C3',{actor:'floating'});
    else if(kind==='angry')window.PortfolioMascotDialogue?.clear();
    else {if(count===1)window.PortfolioMascotDialogue?.speak('C1',{actor:'floating'});requestMotion(count===2?'proud':'heart');}
  }
  const taps=window.createMascotTapSequence({
    enabled:()=>ready&&!overlayOpen()&&!document.hidden&&!preferences?.isResting()&&preferences?.get().floating!==false,
    onReact:count=>{renderer.energy.tap(count);renderer.ensureMotion(count===2?'proud':'heart','high').catch(()=>{});window.PortfolioMascotDialogue?.clear();clearTimeout(dwellTimer);pointerCard=null;candidate=null;vx=vy=0;goal=null;faceGoal=0;staticBody();gestureUntil=0;if(!['tsundere','angry'].includes(state))setState('attention');},
    onResolve:react
  });
  function resetTaps(){taps.reset();if(state==='attention'){setState('idle');wakeAt=elapsed+10;}}
  bodyElement.setAttribute('aria-label','与橙子互动，点击比心，双击点赞，连点三次傲娇，五次生气，也可以拖动');
  bodyElement.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || drag || !ready || overlayOpen()) return;
    renderer.energy.press(true);
    clearTimeout(dwellTimer); pointerCard = null;
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, offsetX: event.clientX - x, offsetY: event.clientY - y, moved: false, samples: [{ x: event.clientX, y: event.clientY, t: performance.now() }] };
    bodyElement.setPointerCapture(event.pointerId);
    staticBody(); event.preventDefault();
  });
  bodyElement.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
    if (!drag.moved) { window.PortfolioMascotDialogue?.clear();resetTaps();renderer.energy.press(false);drag.moved = true; setState('drag'); host.classList.add('dragging'); }
    const now = performance.now();
    const previous=drag.samples[drag.samples.length-1];
    vx=clamp((event.clientX-previous.x)*1000/Math.max(5,now-previous.t),-1100,1100);
    vy=clamp((event.clientY-previous.y)*1000/Math.max(5,now-previous.t),-1100,1100);
    drag.samples.push({ x: event.clientX, y: event.clientY, t: now });
    drag.samples = drag.samples.filter(sample => now - sample.t <= 100).slice(-8);
    x = event.clientX - drag.offsetX; y = event.clientY - drag.offsetY;
    writePosition(); staticBody(); event.preventDefault();
  });
  function release(event, cancelled) {
    if (!drag || event.pointerId !== drag.id) return;
    const session = drag; drag = null; renderer.energy.press(false); host.classList.remove('dragging');
    if (bodyElement.hasPointerCapture(event.pointerId)) bodyElement.releasePointerCapture(event.pointerId);
    if (!session.moved && !cancelled) {
      taps.tap();return;
    }
    resetTaps();if(cancelled&&!session.moved){staticBody();return;}
    const samples = session.samples, first = samples[0], end = samples[samples.length - 1];
    let velocity = { x: 0, y: 0 };
    if (!cancelled && end && first && end.t > first.t && performance.now() - end.t < 100) {
      const dt = (end.t - first.t) / 1000;
      velocity = { x: (end.x - first.x) / dt, y: (end.y - first.y) / dt };
    }
    beginDrop(velocity);
  }
  bodyElement.addEventListener('pointerup', e => release(e, false));
  bodyElement.addEventListener('pointercancel', e => release(e, true));
  bodyElement.addEventListener('lostpointercapture', e => { if (drag && drag.id === e.pointerId) release(e, true); });
  bodyElement.addEventListener('click', e => e.stopPropagation());
  bodyElement.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();taps.tap();}});
  bodyElement.style.touchAction = 'none';
  let lastPointer=null,candidate=null,stillSince=0,dwellPoint=null;
  function inspectHover(){
    if(!ready||document.hidden||window.portfolioMascotObscured||preferences?.isResting()||preferences?.get().style==='quiet'||!hoverCapable.matches||!lastPointer||drag||overlayOpen()||reduced.matches||special(state))return;
    const card=document.elementFromPoint(lastPointer.x,lastPointer.y)?.closest('.work-card');
    if(!card){if(candidate||pointerCard)cancelHover();candidate=null;return;}
    if(pointerCard===card&&['turn','anticipate','approach','peek'].includes(state))return;
    if(candidate!==card){candidate=card;stillSince=performance.now();dwellPoint={...lastPointer};return;}
    if(Math.hypot(lastPointer.x-dwellPoint.x,lastPointer.y-dwellPoint.y)>10){stillSince=performance.now();dwellPoint={...lastPointer};}
    if(performance.now()-stillSince>380&&!['drop','land','drag'].includes(state))beginPeek(card,lastPointer.x,lastPointer.y);
  }
  document.addEventListener('pointermove',event=>{if(event.pointerType!=='touch'){lastPointer={x:event.clientX,y:event.clientY};}},{passive:true});
  setInterval(inspectHover,95);
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget){lastPointer=null;candidate=null;cancelHover();}});
  addEventListener('scroll', ()=>{candidate=null;cancelHover();}, { passive: true });
  addEventListener('resize', resize);
  reduced.addEventListener('change', () => { cancelHover(); if (reduced.matches) { setState('idle'); y = floorY(); vx = vy = 0; staticBody(); writePosition(); } });
  document.addEventListener('visibilitychange', () => { last = 0; accumulator = 0; pausedByVisibility = document.hidden;if(document.hidden)resetTaps(); });
  addEventListener('blur',()=>{lastPointer=null;candidate=null;cancelHover();if(drag)release({pointerId:drag.id},true);resetTaps();});
  document.addEventListener('portfolio-contact-copied',()=>requestMotion('heart'));
  function stepMovement(dt) {
    if (state === 'drag') {vx*=Math.exp(-dt*10);vy*=Math.exp(-dt*10);return;}
    if (drag) return;
    if(motions?.has(state)){
      if(state==='run-stop'&&runPlan){const before=x;x=runPlan.from+(runPlan.to-runPlan.from)*motions.progress(state,stateTime);y=floorY();vx=(x-before)/Math.max(dt,.001);vy=0;staticBody();}
      if(stateTime>=motions.get(state).duration){vx=vy=0;faceGoal=0;staticBody();setState('idle');wakeAt=elapsed+delay(8+Math.random()*4);gestureAt=elapsed+delay(13+Math.random()*10);}
      return;
    }
    if (state === 'drop') {
      dropTime += dt;
      const oldVy = vy;
      if (actor) {
        accumulator += dt;
        while (accumulator >= 1 / 60) { M.Engine.update(engine, 1000 / 60); accumulator -= 1 / 60; }
        x = actor.position.x - width / 2; y = actor.position.y - height / 2;
        vx = actor.velocity.x * 60; vy = actor.velocity.y * 60;
      } else { vy += 1050 * dt; vx *= Math.exp(-2 * dt); x += vx * dt; y += vy * dt; }
      if (y >= floorY() - 2 && (oldVy > 40 || dropTime > .25)) {
        y = floorY(); landingStrength = clamp(Math.abs(oldVy) / 600, .3, 1);
        vx = vy = 0; staticBody(); faceGoal = 0; transitionAfterLand = 'idle'; setState('land');
      }
      return;
    }
    if (state === 'turn') {
      vx = approach(vx, 0, 12, dt); vy = approach(vy, 0, 12, dt);
      if (stateTime > .14 && Math.abs(pose.face - faceGoal) < .23) setState(nextState || 'walk');
      return;
    }
    if (state === 'anticipate') { if (stateTime > .13) setState('approach'); return; }
    if (['walk', 'approach', 'return'].includes(state) && goal) {
      const dx = goal.x - x, dy = goal.y - y, distance = Math.hypot(dx, dy);
      const maxSpeed = state === 'walk' ? 65 : state==='approach' ? 930 : 810;
      const desiredSpeed = Math.min(maxSpeed, distance * (state==='walk'?4:8));
      const targetVX = distance ? dx / distance * desiredSpeed : 0, targetVY = distance ? dy / distance * desiredSpeed : 0;
      vx = approach(vx, targetVX, 17, dt); vy = approach(vy, targetVY, 17, dt);
      const beforeX = x, beforeY = y;
      x += vx * dt; y += vy * dt;
      if (Math.hypot(goal.x - x, goal.y - y) < 1.5 && Math.hypot(vx, vy) < 7) {
        x = goal.x; y = goal.y; vx = vy = 0;
        if (state === 'approach') { setState('peek'); faceGoal = x+width/2<innerWidth/2 ? .75 : -.75; }
        else { faceGoal = 0; setState('settle'); }
      }
      stride += Math.hypot(x - beforeX, y - beforeY) / 48 * Math.PI * 2;
      staticBody(); return;
    }
    vx = approach(vx, 0, 12, dt); vy = approach(vy, 0, 12, dt);
    if (state === 'settle' && stateTime > .5) { setState('idle'); wakeAt = elapsed + 11 + Math.random() * 9; }
    if (state === 'land' && stateTime > .82) { const edge=x<innerWidth/2?18:limits().right-12;if(!reduced.matches&&Math.abs(x-edge)>22)returnToFloor();else setState(transitionAfterLand);wakeAt=elapsed+12; }
    if (state === 'happy' && stateTime > 1.65 && !(pendingReaction?.ticket===revision&&elapsed<pendingReaction.until)) { setState('idle'); wakeAt = elapsed + 12; }
    if(state==='sleep'&&stateTime>4.8){setState('idle');wakeAt=elapsed+10;}
    if((state==='tsundere'&&stateTime>3.35)||(state==='angry'&&stateTime>3.45)){if(y<floorY()-3&&!reduced.matches)returnToFloor();else setState('idle');wakeAt=elapsed+12;gestureAt=elapsed+8;}
    if (state === 'idle') {
      faceGoal = 0;
      if (!reduced.matches && preferences?.ambientAllowed() && elapsed > gestureAt) {
        const choice=Math.random();gestureAt=elapsed+delay(13+Math.random()*12);
        if(nextMotion&&choice<.75){const selected=nextMotion();if(selected&&selected!=='run-stop')requestMotion(selected,true);}
        else{gesture=choice<.86?'wave':'look';gestureUntil=elapsed+1.7;if(choice>.96){setState('sleep');return;}}
      }
      if (!reduced.matches && preferences?.ambientAllowed() && preferences.get().actions.includes('run-stop') && elapsed > wakeAt && !candidate && !bodyElement.matches(':hover')) {
        const side = x > innerWidth * .5 ? -1 : 1;
        const destination=clamp(x+side*(70+Math.random()*85),12,limits().right-6);
        if(motions&&(Math.random()<.75||!hoverCapable.matches))startRun(destination);
        else turnThen('walk', { x: destination, y: floorY() });
        wakeAt = elapsed + delay(14);
      }
    }
  }
  function updatePose(dt) {
    const locomotion = ['walk','approach','return'].includes(state);
    const moving = Math.min(1, Math.hypot(vx,vy) / 75);
    const stealth = ['anticipate','approach','peek'].includes(state);
    if (elapsed > nextBlink) { blinkStart = elapsed; nextBlink = elapsed + 2.4 + Math.random() * 3; }
    const blinkAge = (elapsed - blinkStart) / .18;
    const targets = {
      face: faceGoal, phase: stride, speed: locomotion ? moving : 0,
      float: ['approach','return'].includes(state)&&Math.abs(vy)>25?1:0,
      crouch: stealth ? .35 : state === 'land' ? Math.exp(-stateTime * 5) * landingStrength : 0,
      wave: state === 'idle' && gesture === 'wave' && elapsed < gestureUntil ? Math.sin(Math.PI * clamp((gestureUntil - elapsed) / 1.7,0,1)) : 0,
      happy: state === 'happy' ? 1 : 0, peek: state === 'peek' ? 1 : 0,
      blink: blinkAge >= 0 && blinkAge < 1 ? Math.sin(blinkAge * Math.PI) : 0,
      landing: state === 'land' ? Math.exp(-stateTime * 5) * landingStrength : 0,
      fall: state === 'drop' ? clamp(Math.abs(vy) / 500,.2,1) : 0,
      drag: state === 'drag' ? 1 : 0,
      gaze: stealth ? 1 : state === 'idle' && gesture === 'look' && elapsed < gestureUntil ? .6 : .1,
      lean: locomotion ? Math.sign(vx) * moving * .15 : state === 'drag' ? clamp(vx/550,-1,1) : state==='drop'?clamp(vx/800,-1,1):0
    };
    for (const key of Object.keys(targets)) {
      if (key === 'phase') pose.phase = targets.phase;
      else if (key === 'blink') pose.blink = reduced.matches ? 0 : targets.blink;
      else pose[key] = approach(pose[key], reduced.matches ? (key === 'face' ? 0 : 0) : targets[key], key === 'face' ? 7 : 10, dt);
    }
    pose.time = elapsed;
  }
  function frame(now) {
    if (!alive) return;
    requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, .04); last = now;
    if (!ready || document.hidden || pausedByVisibility) return;
    if((window.portfolioMascotObscured||overlayOpen())&&drag)release({pointerId:drag.id},true);
    if(window.portfolioMascotObscured&&!drag){resetTaps();paused=true;accumulator=0;return;}
    if (overlayOpen()) { resetTaps();paused = true; clearTimeout(dwellTimer); accumulator = 0; return; }
    if (paused) { paused = false; cancelHover(); }
    elapsed += dt; stateTime += dt;
    stepMovement(dt); writePosition(); updatePose(dt);
    if(!frame.renderAt||now-frame.renderAt>=(reduced.matches?80:12)){renderer.render({...pose,state,stateTime,motionFace:runPlan?.face,reduced:reduced.matches},Math.min(.06,(now-(frame.renderAt||now))/1000));frame.renderAt=now;}
  }
  window.mascotCancelHover=cancelHover;
  const rect = host.getBoundingClientRect();
  width = rect.width || width; height = rect.height || height;
  x = clamp(innerWidth - width - 24,6,limits().right); y = floorY();
  if (engine) {
    actor = M.Bodies.rectangle(x + width / 2, y + height / 2, width, height, { restitution: .15, friction: .65, frictionAir: .025, inertia: Infinity });
    M.Composite.add(engine.world, actor); rebuildWalls();
  }
  resize(); staticBody(); setState('idle');
  renderer.posterReady.then(()=>{resize();host.classList.add('mascot-ready');renderer.render(pose,0);}).catch(()=>{});
  document.addEventListener('portfolio-mascot-preferences',()=>{revision++;pendingReaction=null;resetTaps();gestureUntil=0;gestureAt=elapsed+delay(5);wakeAt=elapsed+delay(12);if(!drag&&preferences.get().style==='quiet'&&['run-stop','walk'].includes(state)){vx=vy=0;goal=null;setState('idle');staticBody();}});document.addEventListener('portfolio-mascot-rest',()=>{revision++;pendingReaction=null;resetTaps();});
  Promise.resolve(renderer.ready).then(() => { ready = true; host.classList.add('mascot-ready'); renderer.render(pose, 0); }).catch(error => { host.dataset.error = 'asset-load'; console.error('Mascot asset failed',error); });
  Object.defineProperty(window, 'mascotDebug', { configurable: true, get: () => ({ state, x, y, vx, vy, face: pose.face, pose: { ...pose }, ready, paused, width, height, physics: !!engine, clickStreak:taps.count }) });
  if (new URLSearchParams(location.search).has('mascotDemo')) {
    window.mascotMotionsReady=()=>renderer.loadMotions();
    window.mascotDemo = name => {
      clearTimeout(dwellTimer); pointerCard = null; vx = vy = 0; staticBody();
      if(motions?.has(name)){
        if(!renderer.atlases['motion_'+name])return {error:'motion-not-loaded'};
        y=floorY();faceGoal=0;
        if(name==='run-stop'){const target=clamp(x+(x>innerWidth*.5?-1:1)*120,12,limits().right-6);runPlan={from:x,to:target,face:Math.sign(target-x)};faceGoal=runPlan.face;}
        setState(name);gestureAt=elapsed+30;wakeAt=elapsed+30;
      }
      else if (name === 'walk') turnThen('walk', { x: x > innerWidth / 2 ? 30 : limits().right - 20, y: floorY() });
      else if (name === 'peek') { faceGoal = .7; setState('peek'); }
      else if (name === 'drop') { y = Math.max(10,floorY()-240); beginDrop({x:-80,y:0}); }
      else if(name==='tsundere'||name==='angry'){resetTaps();react(name,name==='tsundere'?3:5);}
      else if(name==='sleep'){faceGoal=0;setState('sleep');}
      else if(name==='wave'){setState('idle');gesture='wave';gestureUntil=elapsed+1.7;gestureAt=elapsed+30;wakeAt=elapsed+30;}
      else if (name === 'happy') { faceGoal=0;setState('happy'); }
      else if (name === 'drag') { setState('drag'); }
      else { faceGoal=0;setState('idle');wakeAt=elapsed+30; }
      return window.mascotDebug;
    };
  }
  requestAnimationFrame(frame);
})();
