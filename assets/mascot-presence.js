/* Reactive rig shared by the portrait and the roaming actor. Positions are in artwork pixels. */
(()=>{
 'use strict';
 const limit=(n,a,b)=>Math.min(b,Math.max(a,n));
 const quiet=matchMedia('(prefers-reduced-motion: reduce)');
 const pointer={x:0,y:0,active:false};
 document.addEventListener('pointermove',e=>{
   if(e.pointerType==='touch')return;
   pointer.x=e.clientX;pointer.y=e.clientY;pointer.active=true;
 },{passive:true});
 const forget=()=>{pointer.active=false;};
 window.addEventListener('blur',forget);
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)forget();});
 class Spring{
   constructor(){this.v=0;this.x=0;}
   step(target,rate,friction,dt){
     // Small substeps keep the response stable at low refresh rates.
     for(let t=dt;t>0;t-=1/120){
       const h=Math.min(t,1/120);
       this.v+=(rate*rate*(target-this.x)-2*friction*rate*this.v)*h;
       this.x+=this.v*h;
     }
     return this.x;
   }
 }
 class ChengziMotion{
   constructor(canvas){
     this.canvas=canvas;this.t=0;this.petted=0;this.fx=[];this.pressed=false;
     this.gx=new Spring();this.gy=new Spring();this.tilt=new Spring();this.hop=new Spring();
     this.drag=new Spring();this.lastState='idle';this.fired=false;
     this.hero=canvas.id==='mascotHero';
   }
   burst(type,count=6){
     if(quiet.matches)return;
     for(let i=0;i<count;i++){
       const a=(i%2?-1:1),u=i/count;
       this.fx.push({x:.5+a*(.21+.09*u),y:.48-.2*u,vx:a*(.065+.085*Math.random()),vy:-.25-Math.random()*.15,
         life:.58+.32*Math.random(),age:-u*.18,size:.019+.015*Math.random(),type:i%3===1?'star':type});
     }
     this.fx=this.fx.slice(-18);
   }
   press(value){
     this.pressed=value;
     if(value&&!quiet.matches){this.hop.v=115;this.tilt.v=-.55;}
   }
   tap(count){
     if(quiet.matches)return;
     this.hop.v=-220;this.tilt.v=count%2?1.45:-1.45;
     this.burst(count===1?'heart':'star',4);
   }
   pet(){
     if(quiet.matches)return;
     this.petted=.88;this.hop.v=-100;this.burst('heart',7);
   }
   tick(p,dt,state,age,frame){
     if(p.reduced){
       this.fx.length=0;this.petted=0;
       return {roll:0,x:0,y:0,shadow:1};
     }
     this.t+=dt;this.petted=Math.max(0,this.petted-dt);
     if(state!==this.lastState){
       this.fired=false;
       if(state==='land')this.hop.v=210;
       if(state==='attention')this.tilt.v+=.55;
       if(state==='wave')this.hop.v=-120;
       this.lastState=state;
     }
     if(!this.fired && ((['heart','proud'].includes(state)&&frame>=6)|| (state==='angry'&&frame>=3))){
       this.fired=true;this.hop.v=-170;this.burst(state==='heart'?'heart':'star',7);
     }
     const resting=state==='idle'||state==='attention'||state==='look';
     let tx=0,ty=0;
     if(resting&&pointer.active&&!this.petted){
       const r=this.canvas.getBoundingClientRect();
       tx=Math.tanh((pointer.x-r.left-r.width*.52)/Math.max(85,r.width*.78));
       ty=Math.tanh((pointer.y-r.top-r.height*.45)/Math.max(90,r.height*.6));
     }
     const gx=this.gx.step(tx,19,.86,dt),gy=this.gy.step(ty,17,.85,dt);
     const tilt=this.tilt.step(resting?gx*.019:0,14,.73,dt);
     const swing=this.drag.step(state==='drag'?limit(p.lean||0,-1,1)*.12:0,15,.55,dt);
     const press=this.hop.step(this.pressed?7:0,23,.58,dt);
     const breath=Math.sin(this.t*2.42);
     let lift=0,angle=0;
     if(state==='walk'){lift=-4*Math.abs(Math.sin(p.phase||0));angle=.027*Math.sin(p.phase||0);}
     if(state==='wave'){angle=-Math.sin(Math.min(1,age/1.38)*Math.PI*2)*.046;}
     if(state==='drag'||state==='float'){angle=.036*Math.sin(this.t*4);lift=3*Math.sin(this.t*5);}
     if(state==='heart'||state==='proud'||state==='happy'){
       lift=-9*Math.exp(-(((age-.68)/.22)**2));angle=.046*Math.sin(Math.min(age/1.55,1)*Math.PI*2);
     }
     if(state==='angry')angle=.034*Math.sin(age*29)*Math.exp(-age*1.1);
     if(state==='land')lift=-5*Math.exp(-(((age-.26)/.1)**2));
     for(const f of this.fx){f.age+=dt;f.x+=dt*f.vx;f.y+=dt*f.vy;f.vy+=dt*.23;}
     this.fx=this.fx.filter(f=>f.age<f.life);
     return {gx,gy,breath,roll:tilt+angle+swing,x:swing*-.18,y:lift+press,shadow:limit(1+(lift+press)*.015,.75,1.08)};
   }
   drawPortrait(ctx,draw,image,frame,pose){
     // Split at the scarf. The head pivots around the collar while the feet stay planted.
     const pet=this.petted?Math.sin(Math.PI*this.petted/.88):0;
     ctx.save();ctx.beginPath();ctx.rect(0,159,315,160);ctx.clip();draw();ctx.restore();
     ctx.save();
     ctx.translate(160+pose.gx*1.65,161+pose.gy*1.15+pose.breath*1.3+pet*2.8);
     ctx.rotate(pose.gx*.057+pose.breath*.011+pet*.10);
     ctx.translate(-160,-161);
     ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(315,0);ctx.lineTo(315,159);
     ctx.lineTo(207,159);ctx.lineTo(188,166);ctx.lineTo(136,166);ctx.lineTo(115,159);ctx.lineTo(0,159);ctx.closePath();ctx.clip();
     draw();
     if(frame===0 && (Math.abs(pose.gx)+Math.abs(pose.gy)>.04)){
       for(const [x,y] of [[141,120],[190,116]]){
         ctx.save();ctx.beginPath();ctx.ellipse(x,y,12.1,12.15,-.15,0,2*Math.PI);ctx.clip();
         ctx.fillStyle='#fff8ef';ctx.fillRect(x-14,y-14,28,28);
         ctx.drawImage(image,x-12,y-13,24,26,x-12+pose.gx*2.65,y-13+pose.gy*1.95,24,26);
         ctx.restore();
       }
     }
     ctx.restore();
   }
   paint(ctx,w,h){
     for(const f of this.fx){
       if(f.age<0)continue;
       const u=f.age/f.life,r=w*f.size*Math.sin(Math.PI*Math.sqrt(u));
       ctx.save();ctx.translate(f.x*w,f.y*h);ctx.rotate(f.vx*2+u*.3);
       ctx.scale(r,r);ctx.globalAlpha=Math.min(1,(1-u)*4);
       ctx.beginPath();
       if(f.type==='heart'){
         ctx.fillStyle='#dc684d';ctx.moveTo(0,.91);ctx.bezierCurveTo(-2,-.28,-.62,-1.52,0,-.61);ctx.bezierCurveTo(.64,-1.52,2,-.28,0,.91);
       }else{
         ctx.fillStyle='#da9244';ctx.moveTo(0,-1.3);
         ctx.quadraticCurveTo(.14,-.15,1,0);ctx.quadraticCurveTo(.14,.15,0,1.3);
         ctx.quadraticCurveTo(-.14,.15,-1,0);ctx.quadraticCurveTo(-.14,-.15,0,-1.3);
       }
       ctx.fill();ctx.restore();
     }
   }
 }
 window.ChengziMotion=ChengziMotion;
})();
