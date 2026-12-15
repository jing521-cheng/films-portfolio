/* Orientation and content category are independent: a portrait promotion belongs in both filters. */
((root,factory)=>{const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.PortfolioWorkModel=model;})(globalThis,()=>{
 'use strict';
 const portrait=work=>Number(work.outputWidth)>0&&Number(work.outputHeight)>0?Number(work.outputHeight)>Number(work.outputWidth):work.c==='竖屏';
 const filter=(works,category)=>works.filter(work=>category==='全部'?true:category==='横屏'?!portrait(work):category==='竖屏'?portrait(work):work.c===category);
 function curated(works){const selected=works.filter(work=>work.featured===true).slice(0,2);if(!selected.length&&works.length)selected.push(works[0]);if(selected.length<2){const next=works.find(work=>!selected.includes(work)&&portrait(work))||works.find(work=>!selected.includes(work));if(next)selected.push(next);}return{selected,ordered:[...selected,...works.filter(work=>!selected.includes(work))]};}
 const focus=(value)=>Number.isFinite(value)?Math.max(0,Math.min(100,value)):50;
 const label=work=>work.c==='宣传片'?(portrait(work)?'竖屏':'横屏')+' · 宣传片':portrait(work)?'竖屏':'横屏';
 return{portrait,filter,curated,focus,label};
});
