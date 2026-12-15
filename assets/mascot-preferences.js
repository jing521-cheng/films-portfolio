/* Applies saved character settings and a visitor's local rest choice without touching site data. */
(()=>{
 'use strict';
 const model=window.PortfolioMascotModel;if(!model)return;
 const html=document.documentElement,query=new URLSearchParams(location.search),preview=query.has('appearancePreview')&&parent!==window,demo=query.has('mascotDemo');
 let settings=model.normalize(window.PORTFOLIO_INITIAL_SITE?.mascotSettings),heroVisible=true,collapsed=false,lastAction=null;
 if(!preview)try{collapsed=localStorage.getItem('czq-mascot-rest')==='1';}catch{}
 const button=document.createElement('button');button.id='mascotRest';button.type='button';document.body.append(button);
 const overlay=()=>document.getElementById('lightbox')?.classList.contains('open');
 function syncVisibility(value){if(typeof value==='boolean')heroVisible=value;const hideForVideo=settings.hideDuringVideo&&overlay(),hero=settings.home&&!collapsed&&!hideForVideo,hideFloating=preview||!settings.floating||collapsed||hideForVideo||(!demo&&settings.singleOnHome&&settings.home&&heroVisible);html.dataset.mascotHome=hero?'on':'off';html.dataset.mascotZodiac=settings.zodiac?'on':'off';html.dataset.mascotCollapsed=collapsed?'true':'false';html.style.setProperty('--mascot-size-factor',String(settings.size/110));document.body.dataset.mascotObscured=String(hideFloating);document.body.dataset.heroVisible=String(hideFloating);window.portfolioMascotObscured=hideFloating;button.hidden=preview||!settings.allowRest||(!settings.home&&!settings.floating)||!!overlay();button.textContent=collapsed?'唤醒橙子':'收起橙子';button.setAttribute('aria-pressed',String(collapsed));}
 function apply(site){const next=model.normalize(site?.mascotSettings),changed=JSON.stringify(next)!==JSON.stringify(settings),sizeChanged=next.size!==settings.size;settings=next;syncVisibility();if(changed){document.dispatchEvent(new CustomEvent('portfolio-mascot-preferences',{detail:{...settings,actions:[...settings.actions]}}));if(sizeChanged)dispatchEvent(new Event('resize'));}}
 button.addEventListener('click',()=>{collapsed=!collapsed;try{localStorage.setItem('czq-mascot-rest',collapsed?'1':'0');}catch{}syncVisibility();document.dispatchEvent(new CustomEvent('portfolio-mascot-rest'));dispatchEvent(new Event('resize'));});
 const box=document.getElementById('lightbox');if(box)new MutationObserver(()=>syncVisibility()).observe(box,{attributes:true,attributeFilter:['class']});
 window.PortfolioMascotPreferences={get:()=>settings,apply,syncVisibility,isResting:()=>collapsed,delay:seconds=>seconds*(settings.style==='lively'?.55:settings.style==='quiet'?2:1),ambientAllowed:()=>settings.style!=='quiet'&&settings.actions.length>0,pickAction(hero=false){const list=settings.style==='quiet'?[]:settings.actions.filter(action=>!hero||action!=='run-stop'),choices=list.filter(action=>action!==lastAction),available=choices.length?choices:list;if(!available.length)return null;lastAction=available[Math.floor(Math.random()*available.length)];return lastAction;}};
 syncVisibility();
})();
