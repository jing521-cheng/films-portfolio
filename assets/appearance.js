/* Layout presentation only. The existing work filters and player remain the owners of playback. */
(()=>{
 'use strict';
 const model=window.PortfolioLayoutModel,query=new URLSearchParams(location.search),preview=query.has('appearancePreview'),demo=query.has('mascotDemo');
 const root=document.documentElement,hero=document.getElementById('top'),heroActor=document.getElementById('mascotHero');
 let override=null,heroVisible=true;
 const isPortrait=work=>work.c==='竖屏'||(Number(work.outputHeight)>Number(work.outputWidth)&&Number(work.outputWidth)>0);
 function fallbackImage(image){if(image.dataset.fallback)return;image.dataset.fallback='1';image.src=new URL('assets/cover_appliance.jpg',document.baseURI).href;}
 function syncMascot(){if(window.PortfolioMascotPreferences){window.PortfolioMascotPreferences.syncVisibility(heroVisible);return;}const hidden=(preview&&parent!==window)||(!demo&&root.dataset.homeLayout!=='classic'&&heroVisible);document.body.dataset.heroVisible=String(hidden);window.portfolioMascotObscured=hidden;}
 if(heroActor)new IntersectionObserver(entries=>{heroVisible=entries[0].isIntersecting;syncMascot();},{rootMargin:'-80px 0px 0px 0px',threshold:0}).observe(heroActor);
 function apply(site){
  const home=model.homeLayoutOf(override?.homeLayout||query.get('homePreview')||site.homeLayout),works=model.worksLayoutOf(override?.worksLayout||query.get('worksPreview')||site.worksLayout);
  root.dataset.homeLayout=home;root.dataset.worksLayout=works;document.body.dataset.appearancePreview=String(preview&&parent!==window);
  const useOriginalCopy=home==='classic'||home==='film-gallery';
  document.getElementById('heroName').textContent=String(site.name||'程自强')+(useOriginalCopy?'作品集':'');
  document.getElementById('heroSubtitle').textContent=home==='studio'?'个人作品集':'影像作品集';
  const lead=String(site.lead||'').trim();document.getElementById('heroLead').textContent=!useOriginalCopy&&(!lead||lead==='作品集网站')?'视频创作 · 剪辑 · 视觉叙事':lead;
  document.querySelector('.hero-eyebrow').textContent=home==='editorial'?'CHENG ZI QIANG / PERSONAL PORTFOLIO':home==='cinema'?'CZQ / PERSONAL EDITION':home==='studio'?'HELLO, I AM':'VIDEO PORTFOLIO';
  heroVisible=heroActor.getBoundingClientRect().bottom>80&&heroActor.getBoundingClientRect().top<innerHeight;syncMascot();
 }

 function updateWorkCount(shown,total){let label=document.getElementById('workCount');if(!label){label=document.createElement('div');label.id='workCount';label.className='work-count';label.setAttribute('role','status');document.getElementById('filters').insertAdjacentElement('afterend',label);}label.textContent=shown===total?total+' 部作品':shown+' / '+total+' 部作品';}
 if(preview)window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='portfolio-appearance-preview')return;
  override={homeLayout:model.homeLayoutOf(event.data.homeLayout),worksLayout:model.worksLayoutOf(event.data.worksLayout)};window.renderAll?.();
  if(event.data.section==='works')document.getElementById('works').scrollIntoView({block:'start',behavior:'instant'});else if(event.data.section==='home')window.scrollTo({top:0,behavior:'instant'});
 });
 window.PortfolioAppearance={apply,isPortrait,fallbackImage,updateWorkCount};
})();
