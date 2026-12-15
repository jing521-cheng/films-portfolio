/* Matching high-detail complete frames for everyday and click-triggered actions. */
(()=>{
 'use strict';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
 const actions={idle:['idleWave',0],attention:['idleWave',0],look:['idleWave',0],wave:['idleWave',8],walk:['walkHappy',0],happy:['walkHappy',8],peek:['peekSleep',0],turn:['peekSleep',0],sleep:['peekSleep',8],drag:['dragLand',0],float:['dragLand',0],land:['dragLand',8],settle:['dragLand',8]};
 const emotional=state=>state==='tsundere'||state==='angry',motions=window.MascotMotions;
 const fullAction=state=>!!motions?.has(state);
 const atlasCache=new Map(),loadingImages=new Map();
 const load=(url,priority)=>new Promise((resolve,reject)=>{const image=new Image();image.decoding='async';image.fetchPriority=priority;loadingImages.set(url,image);image.onload=()=>{loadingImages.delete(url);resolve(image);};image.onerror=()=>{loadingImages.delete(url);reject(Error('橙子动作素材加载失败'));};image.src=url;});
 function getAtlas(url,priority='auto',complete=false){if(loadingImages.has(url)&&(priority==='high'||priority==='auto'&&loadingImages.get(url).fetchPriority==='low'))loadingImages.get(url).fetchPriority=priority;if(!atlasCache.has(url))atlasCache.set(url,load(url,priority).then(image=>measure(image,4,4,complete)).catch(error=>{atlasCache.delete(url);throw error;}));return atlasCache.get(url);}
 function measure(image,columns,rowCount,complete){
  const cw=image.width/columns,ch=image.height/rowCount;
  const key=new URL(image.src).pathname.split('/').pop();
  const stored=window.MascotBounds?.[key];
  const valid=stored && stored[0]===image.width && stored[1]===image.height;
  const bounds=Array.from({length:rowCount},(_,row)=>Array.from({length:columns},(_,col)=>{
   const i=2+4*(row*columns+col);
   const [left,right,top,bottom]=valid?stored.slice(i,i+4):[cw*.16,cw*.84,ch*.015,ch*.97];
   return {left,right,top,bottom,cx:(left+right)/2};
  }));
  const neutral=complete?[bounds[0][0],bounds[3][3]]:bounds[0];
  return {image,cw,ch,bounds,baseline:median(neutral.map(b=>b.bottom)),figureHeight:median(neutral.map(b=>b.bottom-b.top)),rowCenters:bounds.map(frames=>median(frames.map(b=>b.cx))),center:complete?neutral.reduce((sum,b)=>sum+b.cx,0)/2:median(bounds.flat().map(b=>b.cx))};
 }
 class MascotRenderer{
  constructor(canvas){
   this.canvas=canvas;this.ctx=canvas.getContext('2d');this.hero=canvas.id==='mascotHero';this.w=144;this.h=168;this.time=0;this.age=0;this.state='idle';this.face=1;this.energy=new window.ChengziMotion(canvas);this.idleAge=0;this.idleWait=2.2+Math.random()*2.5;
   const urls={idleWave:new URL('assets/mascot-hd-idle-wave.webp',document.baseURI).href,walkHappy:new URL('assets/mascot-hd-walk-happy.webp',document.baseURI).href,peekSleep:new URL('assets/mascot-hd-peek-sleep.webp',document.baseURI).href,dragLand:new URL('assets/mascot-hd-drag-land.webp',document.baseURI).href,...window.MASCOT_HD_ATLASES},emotions=window.MASCOT_EMOTIONS||new URL('assets/mascot-chibi-emotions.webp',document.baseURI).href;
   this.atlases={};this.motionPending=new Map();this.ready=getAtlas(urls.idleWave,'high').then(base=>{this.atlases.idleWave=base;this.loaded=true;return this;});
   const posterUrl=new URL('assets/mascot-neutral.webp',document.baseURI).href;
   if(!atlasCache.has(posterUrl))atlasCache.set(posterUrl,load(posterUrl,'high').then(image=>measure(image,1,1,false)).catch(error=>{atlasCache.delete(posterUrl);throw error;}));
   this.posterReady=atlasCache.get(posterUrl).then(atlas=>{this.posterAtlas=atlas;if(!this.loaded)this.renderPoster();return this;});this.posterReady.catch(()=>{});
   this.assetsReady=this.ready.then(()=>Promise.all([getAtlas(emotions,'low').then(sheet=>{this.emotionAtlas=sheet;}),...['walkHappy','peekSleep','dragLand'].map(async name=>{this.atlases[name]=await getAtlas(urls[name],'low');})])).then(()=>{this.canvas.dataset.hdReady='true';return this;});
   this.assetsReady.catch(()=>{this.canvas.dataset.assetStatus='partial';});
   this.ready.then(()=>{if(!document.hidden)this.ensureMotion('heart','auto').catch(()=>{});}).catch(()=>{});
  }
  ensureMotion(name,priority='low'){
   if(!fullAction(name))return Promise.reject(Error('Unknown mascot motion'));
   const key='motion_'+name;if(this.atlases[key])return Promise.resolve(this.atlases[key]);
   const atlasPromise=getAtlas(motions.get(name).url,priority,true);
   if(!this.motionPending.has(name)){const pending=atlasPromise.then(atlas=>{this.atlases[key]=atlas;return atlas;}).finally(()=>this.motionPending.delete(name));this.motionPending.set(name,pending);}
   return this.motionPending.get(name);
  }
  loadMotions(){return Promise.all(Object.keys(motions?.clips||{}).map(name=>this.ensureMotion(name)));}
  resize(w,h){if(!(w>0&&h>0))return;this.w=w;this.h=h;const d=Math.min(devicePixelRatio||1,2);this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);if(this.posterAtlas&&!this.loaded)this.renderPoster();}
  renderPoster(){if(!this.posterAtlas)return;const atlas=this.posterAtlas,ctx=this.ctx,d=this.canvas.width/this.w,scale=Math.min(this.w/(atlas.cw*.96),this.h*.91/atlas.figureHeight);ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,this.w,this.h);ctx.save();ctx.translate(this.w/2,this.h*.958);ctx.scale(scale,scale);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(atlas.image,-atlas.center,-atlas.baseline,atlas.cw,atlas.ch);ctx.restore();this.canvas.dataset.posterReady='true';}
  choose(p){
   if(p.pat && !p.reduced)return 'idle';
   if(p.reduced)return emotional(p.state)||fullAction(p.state)?p.state:'idle';
   if(p.drag>.3||p.fall>.3||p.state==='drag'||p.state==='drop')return 'drag';
   if(emotional(p.state)||fullAction(p.state))return p.state;if(p.state==='attention')return 'attention';
   if(p.state==='land')return 'land';if(p.state==='settle')return 'settle';if(p.state==='turn'||p.state==='anticipate')return 'turn';if(p.state==='sleep'||p.rest>.3)return 'sleep';
   if(p.happy>.15||p.state==='happy')return 'happy';if(p.float>.3&&p.speed>.045)return 'float';if(p.speed>.045)return 'walk';if(p.peek>.25||p.state==='peek')return 'peek';if(p.wave>.08)return 'wave';if(p.gaze>.45)return 'look';return 'idle';
  }
  frameFor(state,p,dt){
   if(fullAction(state))return motions.frame(state,Number.isFinite(p.stateTime)?p.stateTime:this.age,p.reduced);
   if(p.reduced)return state==='tsundere'?3:state==='angry'?4:0;
   if(emotional(state)){let age=this.age;const holds=state==='tsundere'?[.14,.2,.25,.38,.8,.48,.32,.28]:[.14,.24,.24,.2,.65,.65,.45,.28];for(let i=0;i<holds.length;i++){if(age<holds[i])return i;age-=holds[i];}return 7;}
   if(state==='attention')return 1;
   if(state==='idle'&&this.energy.petted>0)return 4;
   if(state==='idle'){this.idleAge+=dt;if(this.idleAge<this.idleWait)return 0;let age=this.idleAge-this.idleWait;for(const item of [{frame:1,t:.22},{frame:2,t:.26},{frame:3,t:.08},{frame:4,t:.09},{frame:5,t:.09},{frame:6,t:.18},{frame:7,t:.24}]){if(age<item.t)return item.frame;age-=item.t;}this.idleAge=0;this.idleWait=3.2+Math.random()*3.8;return 0;}
   if(state==='walk')return Math.floor((((p.phase||0)/(Math.PI*2))%1+1)%1*8)%8;
   if(state==='look')return this.age<.25?1:this.age<1.1?2:7;if(state==='float')return [2,3,3,4,4,3][Math.floor(this.age*4)%6];if(state==='turn')return Math.min(2,Math.floor(this.age*6));
   if(state==='sleep'){if(this.age<1)return Math.min(3,Math.floor(this.age*4));if(this.age<3.7)return this.age<2.4?4:5;return Math.min(7,6+Math.floor((this.age-3.7)*3));}
   if(state==='drag'){if(this.age<.3)return 1;if(this.age<.55)return 2;return [3,4,5,4][Math.floor((this.age-.55)*4)%4];}
   if(state==='peek'){if(this.age<1.2)return Math.min(5,Math.floor(this.age*5));return this.age%5>4.75?5:3;}if(state==='settle')return Math.min(7,4+Math.floor(this.age*7));
   return Math.min(7,Math.floor(this.age/(state==='wave'?1.45:state==='land'?1.05:1.25)*8));
  }
  render(p={},dt=.016){
   if(!this.loaded){this.renderPoster();return;}dt=clamp(dt,0,.08);this.time+=dt;const selected=this.choose(p),state=this.hero&&!emotional(selected)&&!fullAction(selected)&&selected!=='attention'?(selected==='wave'?'wave':'idle'):selected;
   if(state!==this.state){this.state=state;this.age=0;}else this.age+=dt;
   const isEmotion=emotional(state),isComplete=fullAction(state),action=actions[state]||actions.idle,key=isEmotion?'emotions':isComplete?'motion_'+state:action[0],available=isEmotion?!!this.emotionAtlas:!!this.atlases[key],displayState=available?state:'idle';
   const frame=available?this.frameFor(state,p,dt):0,atlas=isEmotion&&available?this.emotionAtlas:(this.atlases[key]||this.atlases.idleWave),index=frame+(isEmotion?(state==='angry'?8:0):available&&!isComplete?action[1]:0),row=Math.floor(index/4),column=index%4,bounds=atlas.bounds[row][column],ctx=this.ctx,d=this.canvas.width/this.w;
   ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,this.w,this.h);const face=Number(p.face)||0;if(Math.abs(face)>.2)this.face=face<0?-1:1;const mirrored=(state==='run-stop'?(Number(p.motionFace)||this.face)<0:['walk','turn','peek'].includes(state)&&this.face<0),airborne=state==='drag'||state==='float',scale=Math.min(this.w/(atlas.cw*.96),this.h*.91/atlas.figureHeight);
   const rig=this.energy.tick(p,dt,displayState,this.age,frame);
   if(!airborne){ctx.save();ctx.translate(this.w*.5,this.h*.965);ctx.scale(rig.shadow,rig.shadow);ctx.translate(-this.w*.5,-this.h*.965);ctx.fillStyle='rgba(36,55,74,.10)';ctx.beginPath();ctx.ellipse(this.w/2,this.h*.965,this.w*.15,this.h*.018,0,0,Math.PI*2);ctx.fill();ctx.restore();}
   const anchorY=available&&(isComplete||['drag','float','happy'].includes(state))?atlas.baseline:bounds.bottom;
   const sx=Math.round(column*atlas.cw),sy=Math.round(row*atlas.ch);
   const sw=Math.round((column+1)*atlas.cw)-sx,sh=Math.round((row+1)*atlas.ch)-sy;
   ctx.save();
   ctx.translate(this.w*(.5+rig.x),this.h*.958+rig.y*scale);
   if(mirrored)ctx.scale(-1,1);
   ctx.rotate(mirrored?-rig.roll:rig.roll);
   ctx.scale(scale,scale);
   ctx.translate(-atlas.center,-anchorY);
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   const draw=()=>ctx.drawImage(atlas.image,sx,sy,sw,sh,0,0,sw,sh);
   if(available && key==='idleWave' && index<8 && !p.reduced)
     this.energy.drawPortrait(ctx,draw,atlas.image,index,rig);
   else draw();
   ctx.restore();
   this.energy.paint(ctx,this.w,this.h);
   Object.assign(this.canvas.dataset,{animation:displayState,frame:String(frame),row:String(row),face:String(face),renderer:'illustrated-sprites',atlas:available?key:'idleWave',quality:'hd',sourceCellWidth:String(atlas.cw),sourceCellHeight:String(atlas.ch)});this.lastPose={...p};
  }
 }
 window.MascotRenderer=MascotRenderer;
})();
