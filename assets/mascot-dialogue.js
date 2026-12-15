/* The seven selected job-portfolio lines. One visible speaker, no dialogue during playback. */
(()=>{
 'use strict';
 const lines=Object.freeze({A3:'点开封面，可以观看完整作品。',B6:'联系方式收好啦，期待好消息。',B5:'下一段创作，期待有机会同行。',C3:'被发现了，我是他的头号支持者。',C1:'谢谢你来看他的作品。',A2:'从这里，看看他的创作。',B4:'镜头之外，还有更多想与你交流。'});
 const bubble=document.createElement('div');bubble.id='chengziBubble';bubble.className='chengzi-dialogue';bubble.setAttribute('role','status');bubble.setAttribute('aria-live','polite');bubble.setAttribute('aria-atomic','true');bubble.hidden=true;
 const text=document.createElement('span');text.id='chengziLine';bubble.append(text);document.body.append(bubble);
 const preferences=window.PortfolioMascotPreferences,preview=new URLSearchParams(location.search).has('appearancePreview');
 let active=null,frame=0,expiry=0,sectionTimer=0,hoverTimer=0,lastAmbient=-Infinity;const seen=new Set();
 const videoOpen=()=>document.getElementById('lightbox')?.classList.contains('open')||document.getElementById('panel')?.classList.contains('open');
 const available=()=>!preview&&!document.hidden&&!videoOpen()&&!preferences?.isResting();
 function visible(element){if(!element)return false;const rect=element.getBoundingClientRect(),style=getComputedStyle(element);return rect.width>0&&rect.height>0&&rect.bottom>80&&rect.top<innerHeight-10&&rect.right>0&&rect.left<innerWidth&&style.visibility!=='hidden'&&style.display!=='none';}
 function speaker(actor){const hero=document.getElementById('mascotHero'),floating=document.getElementById('spirit');if(actor==='hero')return visible(hero)?hero:null;if(actor==='floating')return visible(floating)?floating:null;return visible(hero)&&preferences?.get().home!==false?hero:visible(floating)?floating:null;}
 function clear(){active=null;clearTimeout(expiry);cancelAnimationFrame(frame);frame=0;bubble.hidden=true;bubble.removeAttribute('data-line');text.textContent='';}
 function place(){if(!active)return;if(!available()||!visible(active.anchor)){clear();return;}const rect=active.anchor.getBoundingClientRect(),width=bubble.offsetWidth,height=bubble.offsetHeight,left=Math.max(12,Math.min(innerWidth-width-12,rect.left+rect.width/2-width/2)),above=rect.top-height-10>=12,top=above?rect.top-height-10:Math.min(innerHeight-height-12,Math.max(12,rect.bottom+10));bubble.style.left=left+'px';bubble.style.top=top+'px';bubble.style.setProperty('--chengzi-arrow',Math.max(18,Math.min(width-18,rect.left+rect.width/2-left))+'px');bubble.dataset.placement=above?'above':'below';frame=requestAnimationFrame(place);}
 function speak(key,{actor,priority=['C1','C3'].includes(key)?3:['B6','B4'].includes(key)?2:key==='A3'?1:0}={}){
  if(!lines[key]||!available())return false;const anchor=speaker(actor);if(!anchor||active&&active.priority>priority)return false;
  clear();active={anchor,priority,ends:performance.now()+3600};text.textContent=lines[key];bubble.dataset.line=key;bubble.hidden=false;place();expiry=setTimeout(clear,3600);return true;
 }
 function cancelPending(){clearTimeout(sectionTimer);clearTimeout(hoverTimer);}
 function scene(){if(!available())return;for(const [id,key] of [['contact','B5'],['works','A2']]){const element=document.getElementById(id);if(!element||element.hidden||seen.has(key))continue;const rect=element.getBoundingClientRect();if(rect.top<innerHeight*.65&&rect.bottom>innerHeight*.35){if(speak(key)){seen.add(key);lastAmbient=performance.now();}else if(active)sectionTimer=setTimeout(scene,Math.max(100,active.ends-performance.now()+50));return;}}}
 function scheduleScene(){clearTimeout(sectionTimer);sectionTimer=setTimeout(scene,900);}
 function hover(event){const card=event.target.closest?.('.work-card');if(!card||event.type==='pointerover'&&card.contains(event.relatedTarget))return;clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>{if(!card.isConnected||!(card.matches(':hover')||card.contains(document.activeElement))||performance.now()-lastAmbient<10000)return;if(speak('A3'))lastAmbient=performance.now();},950);}
 document.addEventListener('pointerover',hover);document.addEventListener('focusin',hover);document.addEventListener('pointerout',event=>{const card=event.target.closest?.('.work-card');if(card&&!card.contains(event.relatedTarget))clearTimeout(hoverTimer);});
 addEventListener('scroll',()=>{clearTimeout(hoverTimer);scheduleScene();},{passive:true});
 document.addEventListener('portfolio-contact-copied',()=>{cancelPending();speak('B6');});
 document.addEventListener('portfolio-video-closed',()=>{cancelPending();requestAnimationFrame(()=>speak('B4'));});
 document.addEventListener('portfolio-mascot-rest',()=>{cancelPending();clear();});document.addEventListener('portfolio-mascot-preferences',()=>{cancelPending();clear();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelPending();clear();}});
 const box=document.getElementById('lightbox');if(box)new MutationObserver(()=>{if(videoOpen()){cancelPending();clear();}}).observe(box,{attributes:true,attributeFilter:['class']});
 document.addEventListener('DOMContentLoaded',()=>{Promise.resolve(window.portfolioReady).then(scheduleScene).catch(()=>{});});
 window.PortfolioMascotDialogue={lines,speak,clear};
})();
