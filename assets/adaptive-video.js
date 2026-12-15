/* 720P by default, up to 1080P; manual quality, adaptive mode and playback speed. */
(()=>{
 const players=new WeakMap(),pending=new WeakMap();
 const rates=[.5,1,1.25,2,3];let selector=null,speed=null;
 const pixels=level=>Math.min(Number(level.width)||Infinity,Number(level.height)||Infinity);
 function controls(video){
  if(video.id!=='lbVideo')return null;
  const right=document.querySelector('.vp-right');if(!right)return null;
  if(!selector){selector=document.createElement('select');selector.id='videoQuality';selector.setAttribute('aria-label','视频清晰度');selector.className='video-quality';selector.hidden=true;right.prepend(selector);}
  if(!speed){speed=document.createElement('select');speed.id='videoSpeed';speed.setAttribute('aria-label','播放倍速');speed.className='video-quality video-speed';for(const rate of rates){const option=document.createElement('option');option.value=String(rate);option.textContent=rate+'×';speed.append(option);}selector.after(speed);}
  speed.hidden=false;speed.value='1';speed.onchange=()=>{const rate=Number(speed.value);if(rates.includes(rate))video.playbackRate=rate;};return selector;
 }
 function options(choose,levels){
  const allowed=levels.map((level,index)=>({level,index,size:pixels(level)})).filter(item=>item.size<=1080);
  const preferred=allowed.filter(item=>item.size<=720).at(-1)||allowed[0];
  if(choose){choose.replaceChildren();const auto=document.createElement('option');auto.value='-1';auto.textContent='自动';choose.append(auto);for(const item of allowed){const option=document.createElement('option');option.value=String(item.index);option.textContent=item.size+'P';choose.append(option);}choose.hidden=!preferred;choose.value=String(preferred?.index??-1);}
  return {allowed,preferred};
 }
 function holdToBoost(video,signal){
  if(video.id!=='lbVideo')return;const wrap=document.getElementById('lbVideoWrap');if(!wrap)return;
  let hint=wrap.querySelector('#videoHoldHint');if(!hint){hint=document.createElement('div');hint.id='videoHoldHint';hint.className='video-hold-hint';hint.setAttribute('role','status');hint.textContent='2× 倍速播放 · 松开恢复 1×';hint.hidden=true;wrap.append(hint);}
  let press=null,timer=null,blockedUntil=0;
  const surface=target=>target instanceof Element&&!target.closest('.vp-controls,button,a,input,select,textarea');
  function finish(event){
   if(!press||(event?.pointerId!==undefined&&event.pointerId!==press.id))return;
   const previous=press;press=null;clearTimeout(timer);timer=null;
   if(previous.active){blockedUntil=performance.now()+700;video.playbackRate=1;if(speed)speed.value='1';hint.hidden=true;delete video.dataset.holdSpeed;wrap.classList.remove('is-speed-hold');}
   if(wrap.hasPointerCapture(previous.id))wrap.releasePointerCapture(previous.id);
  }
  wrap.addEventListener('pointerdown',event=>{
   if(press){finish();return;}blockedUntil=0;
   if(!event.isPrimary||event.button!==0||!surface(event.target)||video.paused||video.ended)return;
   press={id:event.pointerId,x:event.clientX,y:event.clientY,active:false};
   timer=setTimeout(()=>{if(!press||video.paused||video.ended){finish();return;}press.active=true;video.playbackRate=2;if(speed)speed.value='2';video.dataset.holdSpeed='2';hint.hidden=false;wrap.classList.add('is-speed-hold');try{wrap.setPointerCapture(press.id);}catch{}},350);
  },{signal});
  window.addEventListener('pointermove',event=>{
   if(!press||event.pointerId!==press.id)return;
   if(!press.active&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>12){blockedUntil=performance.now()+700;finish();return;}
   if(press.active&&event.cancelable)event.preventDefault();
  },{passive:false,signal});
  window.addEventListener('pointerup',finish,{capture:true,signal});window.addEventListener('pointercancel',finish,{signal});wrap.addEventListener('lostpointercapture',finish,{signal});
  wrap.addEventListener('click',event=>{if(performance.now()<blockedUntil&&surface(event.target)){blockedUntil=0;event.preventDefault();event.stopImmediatePropagation();}},{capture:true,signal});
  wrap.addEventListener('contextmenu',event=>{if(press)event.preventDefault();},{signal});
  window.addEventListener('blur',finish,{signal});document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();},{signal});
  video.addEventListener('pause',finish,{signal});video.addEventListener('ended',finish,{signal});signal.addEventListener('abort',()=>finish(),{once:true});
 }
 function keyboardControls(video,signal){
  if(video.id!=='lbVideo')return;const wrap=document.getElementById('lbVideoWrap'),modal=document.getElementById('lightbox');if(!wrap||!modal)return;
  let hint=wrap.querySelector('#videoActionHint');if(!hint){hint=document.createElement('div');hint.id='videoActionHint';hint.className='video-hold-hint';hint.setAttribute('role','status');hint.hidden=true;wrap.append(hint);}
  let legend=modal.querySelector('#videoKeyboardHint');if(!legend){legend=document.createElement('p');legend.id='videoKeyboardHint';legend.className='video-keyboard-hint';legend.textContent='← / → 快退 / 快进 5 秒　Shift + ← / → 10 秒　↑ / ↓ 倍速　空格 播放 / 暂停';modal.querySelector('.lb-box')?.append(legend);}
  let timer;const feedback=text=>{clearTimeout(timer);hint.textContent=text;hint.hidden=!!video.dataset.holdSpeed;timer=setTimeout(()=>hint.hidden=true,900);};
  const focusPlayer=()=>{if(modal.classList.contains('open')&&!modal.contains(document.activeElement))wrap.focus({preventScroll:true});};
  modal.addEventListener('transitionend',event=>{if(event.target===modal)focusPlayer();},{signal});requestAnimationFrame(focusPlayer);
  document.addEventListener('keydown',event=>{
   if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||!modal.classList.contains('open'))return;
   if(event.target instanceof Element&&event.target.closest('input,select,textarea,[contenteditable]:not([contenteditable="false"])'))return;
   if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    if(!Number.isFinite(video.duration)||video.duration<=0)return;event.preventDefault();const step=(event.shiftKey?10:5)*(event.key==='ArrowRight'?1:-1);video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+step));feedback((step>0?'快进 ':'快退 ')+Math.abs(step)+' 秒');
   }else if(event.key==='ArrowUp'||event.key==='ArrowDown'){
    event.preventDefault();if(video.dataset.holdSpeed)return;const rate=event.key==='ArrowUp'?(rates.find(n=>n>video.playbackRate+.001)||rates.at(-1)):([...rates].reverse().find(n=>n<video.playbackRate-.001)||rates[0]);video.playbackRate=rate;if(speed)speed.value=String(rate);feedback(rate+'× 倍速');
   }else if((event.code==='Space'||event.key===' ')&&!event.repeat){
    if(event.target instanceof Element&&event.target.closest('button,a'))return;event.preventDefault();if(video.paused)video.play().catch(()=>{});else video.pause();
   }
  },{signal});
  signal.addEventListener('abort',()=>{clearTimeout(timer);hint.hidden=true;},{once:true});
 }
 window.stopPortfolioVideo=video=>{pending.get(video)?.abort();pending.delete(video);const hls=players.get(video);if(hls){hls.destroy();players.delete(video);}video._portfolioHls=null;if(video.id==='lbVideo'){if(selector)selector.hidden=true;if(speed)speed.hidden=true;}};
 window.playPortfolioVideo=(video,work,autoplay=true)=>{
  window.stopPortfolioVideo(video);const controller=new AbortController();pending.set(video,controller);video.preload='metadata';video.playbackRate=1;video.dataset.quality='';video.poster=typeof assetUrl==='function'?assetUrl(work.p):work.p;
  const choose=controls(video),isHls=/\.m3u8(?:$|\?)/.test(work.v);
  holdToBoost(video,controller.signal);
  keyboardControls(video,controller.signal);
  const syncRate=()=>{if(video.id==='lbVideo'&&speed)speed.value=String(video.playbackRate);};video.addEventListener('ratechange',syncRate,{signal:controller.signal});
  if(!isHls){video.dataset.streaming='file';video.src=work.v;if(autoplay)video.play().catch(()=>{});return;}
  video.dataset.streaming='hls';
  if(!window.Hls?.isSupported()){
   if(!video.canPlayType('application/vnd.apple.mpegurl')){video.dispatchEvent(new Event('error'));return;}
   (async()=>{try{
    const response=await fetch(work.v,{signal:controller.signal});if(!response.ok)throw Error('manifest');const text=await response.text(),lines=text.split(/\r?\n/),levels=[];
    for(let i=0;i<lines.length;i++){const match=/^#EXT-X-STREAM-INF:.*RESOLUTION=(\d+)x(\d+)/.exec(lines[i]);if(!match)continue;let j=i+1;while(j<lines.length&&(!lines[j].trim()||lines[j].startsWith('#')))j++;if(j<lines.length)levels.push({width:+match[1],height:+match[2],url:new URL(lines[j].trim(),new URL(work.v,location.href)).href});}
    if(controller.signal.aborted)return;const {allowed,preferred}=options(choose,levels);let currentUrl='';
    const setSource=(url,size,first=false)=>{const time=first?0:video.currentTime,playing=first?autoplay:!video.paused,rate=video.playbackRate;currentUrl=url;video.src=url;video.addEventListener('loadedmetadata',()=>{if(controller.signal.aborted||currentUrl!==url)return;if(time>0)video.currentTime=time;video.playbackRate=rate;if(playing)video.play().catch(()=>{});},{once:true,signal:controller.signal});video.dataset.quality=String(size||'');};
    if(choose)choose.onchange=()=>{const item=allowed.find(item=>item.index===Number(choose.value));setSource(item?.level.url||work.v,item?.size);};setSource(preferred?.level.url||work.v,preferred?.size,true);
   }catch(error){if(error.name==='AbortError')return;video.src=work.v;if(autoplay)video.play().catch(()=>{});}})();return;
  }
  const hls=new Hls({enableWorker:true,autoStartLoad:false,startLevel:-1,capLevelToPlayerSize:false,maxBufferLength:20,maxMaxBufferLength:40,backBufferLength:10,maxBufferSize:24*1024*1024,abrEwmaDefaultEstimate:1700000,abrBandWidthFactor:.7,abrBandWidthUpFactor:.5,lowLatencyMode:false});players.set(video,hls);video._portfolioHls=hls;
  let waitingToStart=autoplay;const started=()=>{waitingToStart=false;};video.addEventListener('play',started,{signal:controller.signal});
  hls.on(Hls.Events.FRAG_BUFFERED,()=>{
   if(!waitingToStart||players.get(video)!==hls)return;const duration=hls.levels[hls.currentLevel]?.details?.totalduration||video.duration,wanted=Math.min(8,Number.isFinite(duration)&&duration>0?duration:8);
   for(let i=0;i<video.buffered.length;i++)if(video.buffered.start(i)<=video.currentTime+.1&&video.buffered.end(i)-video.currentTime>=wanted-.15){waitingToStart=false;video.play().catch(()=>{});break;}
  });
  hls.on(Hls.Events.MANIFEST_PARSED,()=>{
   const {allowed,preferred}=options(choose,hls.levels);if(!preferred){video.dispatchEvent(new Event('error'));return;}hls.autoLevelCapping=allowed.at(-1).index;hls.startLevel=preferred.index;hls.loadLevel=preferred.index;
   if(choose)choose.onchange=()=>{const value=Number(choose.value);if(value===-1||allowed.some(item=>item.index===value))hls.nextLevel=value;};hls.startLoad(0);
  });
  hls.on(Hls.Events.LEVEL_SWITCHED,(_,data)=>{const size=pixels(hls.levels[data.level]||{});video.dataset.quality=Number.isFinite(size)?String(size):'';if(choose?.options[0])choose.options[0].textContent='自动'+(Number.isFinite(size)?'（'+size+'P）':'');});
  let recoveries=0;hls.on(Hls.Events.ERROR,(_,data)=>{if(!data.fatal)return;if(data.type===Hls.ErrorTypes.MEDIA_ERROR&&recoveries++<2){hls.recoverMediaError();return;}video.dispatchEvent(new Event('error'));});
  hls.attachMedia(video);hls.loadSource(work.v);
 };
})();
