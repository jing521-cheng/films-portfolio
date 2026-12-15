/* Shared custom contact section and live administrator preview. */
(()=>{
 'use strict';
 const model=window.PortfolioContactModel;
 const themes=[{id:'card',name:'居中名片',description:'暖白卡片 · 柔和层次'},{id:'minimal',name:'极简留白',description:'中轴排版 · 短线分隔'},{id:'frame',name:'典雅画框',description:'细线边框 · 序号装饰'},{id:'cinema',name:'电影片尾',description:'深色背景 · 居中字幕'}];
 const theme=value=>themes.some(t=>t.id===value)?value:'card',esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icons={phone:'<svg viewBox="0 0 24 24"><path d="m7 3 3 5-2 2c1 3 3 5 6 6l2-2 5 3c-1 4-3 5-7 3C7 17 3 12 3 7c0-2 1-3 4-4Z"/></svg>',copy:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/></svg>',mail:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',douyin:'<svg viewBox="0 0 24 24"><path d="M10 17V5l9-2v12"/><ellipse cx="6.5" cy="18" rx="3.5" ry="3"/><ellipse cx="15.5" cy="16" rx="3.5" ry="3"/></svg>',link:'<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2"/></svg>'};
 const english={phone:'PHONE',wechat:'WECHAT',mail:'EMAIL',douyin:'DOUYIN'},legacyIds={phone:'Phone',wechat:'Wechat',mail:'Mail',douyin:'Douyin'};
 function markup(items,preview){const prefix=preview?'previewContact':'contact';return '<div class="wrap contact-inner"><div class="contact-heading"><div class="contact-eyebrow">CONTACT</div><h2>联系方式</h2></div><div class="contact-panel">'+items.map((item,i)=>{
  const isLink=item.action==='link',href=isLink?model.safeLink(item.target):'',content=String(item.value||''),canAct=isLink?!!href:!!String(item.target||content),tag=isLink?'a':'button',kind=Object.hasOwn(english,item.kind)?item.kind:'custom',id=legacyIds[item.id]||('Item'+i),label=String(item.label||'联系方式'),buttonText=item.buttonLabel||(isLink?'打开链接':'复制内容');
  const attrs=' data-contact-button="'+esc(item.id)+'"'+(isLink?(href?' href="'+esc(href)+'"'+(/^https?:/i.test(href)?' target="_blank" rel="noopener noreferrer"':''):' aria-disabled="true" tabindex="-1"'):' type="button"'+(!canAct?' disabled':''));
  return '<div class="contact-item" data-contact-item="'+esc(item.id)+'"><span class="contact-ordinal" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span><span class="contact-label">'+esc(label)+(english[kind]?'<span class="contact-english">'+english[kind]+'</span>':'')+'</span><'+tag+attrs+' class="contact-value'+(!content?' is-empty':'')+'" id="'+prefix+id+'" data-contact-value="'+kind+'">'+esc(content||'—')+'</'+tag+'><div class="contact-actions"'+(!canAct?' hidden':'')+'><'+tag+attrs+' class="contact-action" id="'+prefix+id+'Action">'+(icons[kind]||icons[isLink?'link':'copy'])+'<span>'+esc(buttonText)+'</span>'+(isLink?'<span class="contact-jump" aria-hidden="true">↗</span>':'')+'</'+tag+'></div></div>';
 }).join('')+(!items.length?'<p class="contact-empty">添加联系方式后，可在这里查看效果。</p>':'')+'</div></div>';}
 async function copyText(value){
  if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(value);return;}catch{}}
  const input=document.createElement('textarea'),active=document.activeElement;input.value=value;input.readOnly=true;input.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(input);input.select();try{if(!document.execCommand('copy'))throw Error('copy');}finally{input.remove();active?.focus?.({preventScroll:true});}
 }
 function announce(message){if(typeof window.toast==='function')window.toast(message);else document.dispatchEvent(new CustomEvent('portfolio-contact-notice',{detail:message}));}
 function render(root,site,options={}){
  if(!root)return;const preview=!!options.preview,items=model.itemsOf(site),signature=JSON.stringify([preview,items]);
  if(root._contactSignature!==signature){root.innerHTML=markup(items,preview);root._contactSignature=signature;}
  root.classList.add('portfolio-contact');root.classList.toggle('is-preview',preview);root.hidden=!preview&&!items.length;root._contactPreview=preview;root._contactItems=new Map(items.map(item=>[item.id,item]));
  root.dataset.contactsReady='1';const override=!preview?new URLSearchParams(location.search).get('contactPreview'):null;root.dataset.contactTheme=theme(override||site.contactTheme);
  if(root._contactBound)return;root._contactBound=true;root.addEventListener('click',async event=>{
   const action=event.target.closest('[data-contact-button]');if(!action||!root.contains(action))return;if(root._contactPreview||action.getAttribute('aria-disabled')==='true'){event.preventDefault();return;}
   const item=root._contactItems.get(action.dataset.contactButton);if(!item||item.action==='link')return;event.preventDefault();const value=String(item.target||item.value||'');if(!value)return;
   try{await copyText(value);announce(item.kind==='wechat'&&item.label==='微信'?'微信号已复制':item.label+'已复制');document.dispatchEvent(new CustomEvent('portfolio-contact-copied'));}catch{announce('复制未成功，请选中内容后复制');}
  });
 }
 window.PortfolioContacts={themes,theme,render,itemsOf:model.itemsOf};
})();
