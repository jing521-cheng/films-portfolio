/* Whole-body action clips shared by the renderer and both actors. */
(()=>{
 'use strict';
 const intro=.035,outro=.1,definitions=[{"key":"heart","name":"比心感谢","holds":[0.12,0.07,0.07,0.08,0.08,0.08,0.09,0.14,0.24,0.22,0.13,0.1,0.08,0.08,0.1,0.25]},{"key":"proud","name":"得意点赞","holds":[0.12,0.08,0.08,0.08,0.09,0.1,0.12,0.12,0.28,0.1,0.1,0.08,0.08,0.08,0.1,0.25]},{"key":"thinking","name":"认真思考","holds":[0.12,0.08,0.08,0.08,0.08,0.1,0.12,0.25,0.22,0.1,0.09,0.25,0.09,0.09,0.1,0.25]},{"key":"pout","name":"委屈求安慰","holds":[0.12,0.09,0.09,0.09,0.1,0.12,0.15,0.26,0.24,0.16,0.12,0.15,0.1,0.1,0.1,0.25]},{"key":"run-stop","name":"侧身小跑急刹","holds":[0.12,0.08,0.08,0.08,0.1,0.09,0.09,0.09,0.09,0.09,0.14,0.14,0.19,0.12,0.1,0.25]},{"key":"stretch","name":"伸懒腰打起精神","holds":[0.12,0.09,0.11,0.09,0.09,0.1,0.12,0.28,0.18,0.11,0.1,0.12,0.17,0.1,0.1,0.25]}];
 const clips=Object.fromEntries(definitions.map(m=>[m.key,{...m,intro,outro,duration:intro+outro+m.holds.reduce((a,b)=>a+b,0),url:new URL('assets/mascot-motion-'+m.key+'.webp?v=motions-1',document.baseURI).href}]));
 const get=name=>clips[name],has=name=>Object.hasOwn(clips,name);
 function frame(name,age,reduced=false){const clip=get(name);if(!clip)return 0;if(reduced)return ({heart:8,proud:8,thinking:7,pout:7,stretch:7})[name]||0;let time=age-clip.intro;if(time<0)return 0;for(let i=0;i<clip.holds.length;i++){if(time<clip.holds[i])return i;time-=clip.holds[i];}return 15;}
 function progress(name,age){const clip=get(name);if(!clip)return 0;const start=clip.intro+clip.holds.slice(0,4).reduce((a,b)=>a+b,0),end=clip.intro+clip.holds.slice(0,11).reduce((a,b)=>a+b,0),u=Math.max(0,Math.min(1,(age-start)/(end-start)));return u*u*(3-2*u);}
 function deck(names=['heart','proud','thinking','pout','stretch']){let bag=[];return()=>{if(!bag.length){bag=[...names];for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}}return bag.pop();};}
 window.MascotMotions={clips,get,has,frame,progress,deck};
})();
