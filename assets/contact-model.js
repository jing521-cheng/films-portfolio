/* Shared contact data rules, used by the server, public page and editor. */
((root,factory)=>{const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.PortfolioContactModel=model;})(globalThis,()=>{
 'use strict';
 const maxItems=20,kinds=new Set(['phone','wechat','mail','douyin','custom']);
 function safeLink(value){
  let text=String(value||'').trim();if(!text||text.length>2000||/[\x00-\x1f\x7f]/.test(text))return '';
  if(/^www\./i.test(text))text='https://'+text;
  if(/^tel:/i.test(text))return /^tel:\+?[\d(). -]{3,64}$/i.test(text)?'tel:'+text.slice(4).replace(/[(). -]/g,''):'';
  try{const u=new URL(text);if(['http:','https:'].includes(u.protocol)&&u.hostname&&!u.username&&!u.password)return u.href;if(u.protocol==='mailto:'&&u.pathname&&!/[<>"\s]/.test(u.pathname))return u.href;}catch{}
  return '';
 }
 function legacyItems(site={}){
  const text=key=>String(site[key]||'').trim(),phone=text('phone').replace(/[^+0-9]/g,'');
  return [
   {id:'phone',kind:'phone',label:'手机号',value:text('phone'),action:'link',target:/\d{3}/.test(phone)?'tel:'+phone:'',buttonLabel:'拨打电话'},
   {id:'wechat',kind:'wechat',label:'微信',value:text('wechat'),action:'copy',target:'',buttonLabel:'复制微信号'},
   {id:'mail',kind:'mail',label:'邮件',value:text('mail'),action:'link',target:text('mail')?'mailto:'+encodeURIComponent(text('mail')).replace(/%40/g,'@'):'',buttonLabel:'发送邮件'},
   {id:'douyin',kind:'douyin',label:'抖音号',value:text('douyin'),action:'link',target:safeLink(site.douyinUrl),buttonLabel:'查看抖音主页'}
  ];
 }
 function itemsOf(site={}){return Array.isArray(site.contactItems)?site.contactItems:legacyItems(site);}
 function validateItems(items){
  if(!Array.isArray(items)||items.length>maxItems)throw Error('联系方式须为列表，最多添加 '+maxItems+' 项');
  const ids=new Set();return items.map((item,index)=>{
   const prefix='第 '+(index+1)+' 项联系方式';if(!item||typeof item!=='object'||Array.isArray(item))throw Error(prefix+'无效');
   const field=(key,max,name)=>{const value=item[key]??'';if(typeof value!=='string'||value.length>max)throw Error(prefix+'的'+name+'最多 '+max+' 个字符');return value.trim();};
   const id=field('id',80,'编号')||'contact-'+(index+1);if(!/^[a-zA-Z0-9_-]+$/.test(id)||ids.has(id))throw Error('联系方式编号无效或重复');ids.add(id);
   const label=field('label',60,'显示名称');if(!label)throw Error(prefix+'请填写显示名称');
   const value=field('value',500,'展示内容'),buttonLabel=field('buttonLabel',40,'按钮文字'),action=item.action??'copy';if(!['copy','link'].includes(action))throw Error(prefix+'请选择复制内容或跳转链接');
   let target=field('target',2000,action==='link'?'跳转地址':'复制内容');if(action==='link'&&target){target=safeLink(target);if(!target)throw Error(prefix+'的链接请使用 https://、http://、mailto: 或 tel: 地址');}
   return {id,kind:kinds.has(item.kind)?item.kind:'custom',label,value,action,target,buttonLabel};
  });
 }
 function legacyFields(items){const first=kind=>items.find(item=>item.kind===kind);return {phone:first('phone')?.value||'',wechat:first('wechat')?.value||'',mail:first('mail')?.value||'',douyin:first('douyin')?.value||'',douyinUrl:first('douyin')?.action==='link'?first('douyin').target:''};}
 return {maxItems,safeLink,legacyItems,itemsOf,validateItems,legacyFields};
});
