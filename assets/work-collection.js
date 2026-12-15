/* Keeps the full original work order in data while presenting a selectable featured collection. */
(()=>{
 'use strict';let expanded=false;
 const button=document.createElement('button');button.id='workIndexToggle';button.type='button';button.hidden=true;document.getElementById('workGrid').insertAdjacentElement('afterend',button);
 function sync(){document.documentElement.dataset.worksExpanded=String(expanded);button.setAttribute('aria-expanded',String(expanded));button.textContent=expanded?'收起作品目录 ↑':'浏览完整作品目录（'+button.dataset.remaining+'） ↓';}
 button.addEventListener('click',()=>{expanded=!expanded;sync();});
 window.PortfolioWorkCollection={reset(){expanded=false;},apply(list){const active=document.documentElement.dataset.worksLayout==='curated',remaining=Math.max(0,list.length-2);button.dataset.remaining=String(remaining);button.hidden=!active||!remaining;sync();}};
})();
