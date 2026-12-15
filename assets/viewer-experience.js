(()=>{
 const player=document.getElementById('lbVideo'),box=document.getElementById('lbVideoWrap');
 const notice=document.createElement('div');notice.className='video-notice';notice.hidden=true;notice.innerHTML='<div>视频暂时无法加载<small>请检查网络，或稍后重新打开这部作品。</small></div>';box.append(notice);
 player.addEventListener('error',()=>{notice.hidden=true;if(player.getAttribute('src'))notice.hidden=false;});player.addEventListener('loadstart',()=>notice.hidden=true);player.addEventListener('playing',()=>notice.hidden=true);
 const modalIds=['lightbox'];let lastFocus=null;
 for(const id of modalIds){const modal=document.getElementById(id);modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label',id==='panel'?'网站管理':'作品播放');
  new MutationObserver(()=>{if(modal.classList.contains('open')){lastFocus=document.activeElement;const close=modal.querySelector(id==='panel'?'#panelClose':'#lbClose');(modal.querySelector('#lbVideoWrap')||close)?.focus({preventScroll:true});}else lastFocus?.focus?.({preventScroll:true});}).observe(modal,{attributes:true,attributeFilter:['class']});
 }
 document.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const modal=modalIds.map(id=>document.getElementById(id)).find(x=>x.classList.contains('open'));if(!modal)return;const nodes=[...modal.querySelectorAll('button,a[href],input,select,[tabindex="0"]')].filter(x=>x.offsetParent!==null);const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}});
})();
