/* A locally drawn keepsake. No camera, remote upload or visitor image. */
window.createChengziPhoto=(canvas,renderer)=>{
 const box=canvas.parentElement,card=document.createElement('div');
 card.className='chengzi-print';card.hidden=true;
 card.innerHTML='<canvas width="640" height="746" role="img" aria-label="橙子的纪念照"></canvas><div><button type="button" data-save>保存纪念照</button><button type="button" data-close aria-label="收起纪念照">返回</button></div>';
 const hint=document.createElement('button');
 hint.type='button';hint.className='chengzi-hint';
 hint.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3Z" stroke-linejoin="round"/><circle cx="12" cy="13" r="4"/></svg>轻点互动  ·  长按留影';
 hint.setAttribute('aria-label','为橙子拍一张纪念照');
 box.append(hint,card);
 let shot=0;
 const print=card.querySelector('canvas'),ctx=print.getContext('2d');
 const close=(focus=false)=>{
   if(card.hidden)return;
   card.hidden=true;canvas.inert=false;hint.hidden=false;box.classList.remove('printed');
   if(focus)canvas.focus({preventScroll:true});
 };
 const take=()=>{
   if(!renderer.loaded||!card.hidden||window.PortfolioMascotPreferences?.isResting())return;
   window.PortfolioMascotDialogue?.clear();
   const choices=[[renderer.atlases.idleWave,13,'#eed5b0'],[renderer.atlases.motion_heart,10,'#edc6b9'],[renderer.atlases.walkHappy,12,'#bed9d5']].filter(x=>x[0]);
   const [sheet,index,color]=choices[shot++%choices.length];
   const date=new Date().toLocaleDateString('sv-SE').replaceAll('-','.');
   ctx.fillStyle='#fffcf5';ctx.fillRect(0,0,640,746);
   const bg=ctx.createLinearGradient(0,30,0,610);
   bg.addColorStop(0,color);bg.addColorStop(1,'#f9ecd9');
   ctx.fillStyle=bg;ctx.fillRect(30,30,580,580);
   ctx.fillStyle='#32231022';ctx.beginPath();ctx.ellipse(320,564,100,12,0,0,Math.PI*2);ctx.fill();
   ctx.drawImage(sheet.image,Math.round((index%4)*sheet.cw),Math.round(Math.floor(index/4)*sheet.ch),Math.floor(sheet.cw),Math.floor(sheet.ch),60,58,520,520);
   ctx.fillStyle='#28384b';ctx.font='bold 39px "Microsoft YaHei",sans-serif';ctx.fillText('橙子',38,684);
   ctx.font='21px monospace';ctx.fillStyle='#92503a';ctx.fillText('CHENGZI',136,682);
   ctx.textAlign='right';ctx.fillText(date,599,682);ctx.textAlign='left';
   canvas.inert=true;hint.hidden=true;card.hidden=false;box.classList.add('printed');
   card.querySelector('[data-save]').focus({preventScroll:true});
 };
 hint.addEventListener('click',take);
 card.querySelector('[data-close]').onclick=()=>close(true);
 card.querySelector('[data-save]').onclick=()=>{
   const link=document.createElement('a');link.href=print.toDataURL('image/png');link.download='橙子纪念照.png';link.click();
 };
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close(true);});
 document.addEventListener('portfolio-mascot-rest',()=>close());
 document.addEventListener('portfolio-mascot-preferences',()=>close());
 return {take,close,get open(){return !card.hidden;}};
};
