(() => {
  'use strict';
  const root = document.documentElement, $ = selector => document.querySelector(selector);
  const hero = $('#top'), cover = $('#cutCover'), story = $('#story'), nav = $('#cutNav');
  const pin = $('.cut-pin'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rest=$('#mascotRest'), foot=$('.cut-foot');
  const small = matchMedia('(max-height: 585px)');
  const reels = [
    ['78f88c98-b857-44bb-a253-717e157f6b08',544329594],
    ['ce010ebc-5242-40a9-bbd3-54817cf561c1',206691129],
    ['581f653e-f8f1-48a7-a41d-254bac54b4d5',172644897],
    ['8926b789-651a-4831-947a-bf268f1e8fa8',4432763],
    ['8a307925-add3-4ea2-b8fc-b5e80fd8bb72',24069374],
    ['0bbc3169-9ab4-429f-ba5d-d45e27390dc8',21741317],
    ['f4ce1c40-c297-4ee2-a116-3b8511064d53',94083148]
  ];
  const scenes = [
    [5,'wide','远景','城，浮在水墨里。','先看塔，再看水里的倒影。沿着这条水路，视线慢慢走进城。'],
    [1,'medium','中景','两个人，一只木箱。','两人都低下了头。顺着他们的目光，镜头把故事交给了箱子里的东西。'],
    [2,'close','特写','停在她的眼睛。','背景退成一片虚影。眼眶里那一点光，让人想再等一秒。']
  ];
  const el = (tag,cls,text) => {
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(text) node.textContent=text;
    return node;
  };
  const pad=n=>String(n).padStart(2,'0'), clamp=x=>Math.min(1,Math.max(0,x));
  const file = key=>'assets/film-'+key+'.webp';
  const matches = (w,k) => w.id===reels[k][0] && Number(w.localSize)===reels[k][1];
  const poster = w=>{
    if(root.dataset.worksLayout!=='film-gallery'||w.p!=='/media/'+w.id+'-poster.webp')return w.p;
    const k=reels.findIndex((_,i)=>matches(w,i));
    return k<0?w.p:file('work-'+k);
  };
  let cards=[], current=-1, queued=false, pinned=false, model, previous='';
  function play(k){
    const i=model.works.findIndex(w=>matches(w,k));
    if(i>=0) openLightbox(i);
  }
  function select(index){
    if(index===current)return;
    const focus=cards[current]?.note.contains(document.activeElement);
    current=index;
    cards.forEach(({img,step,note},n)=>{
      const on=n===index;
      img.classList.toggle('active',on);
      note.inert=!on;
      note.setAttribute('aria-hidden',String(!on));
      step.setAttribute('aria-pressed',String(on));
    });
    if(focus)cards[index].note.querySelector('button').focus({preventScroll:true});
  }
  function jump(index){
    if(!pinned){select(index);return;}
    const y=story.getBoundingClientRect().top+scrollY;
    const distance=story.offsetHeight-pin.offsetHeight;
    const fraction=index===0?0:(index+.38)/cards.length;
    window.scrollTo({top:y+distance*fraction,behavior:'instant'});
    update();
  }
  function update(){
    queued=false;
    if(!root.classList.contains('cut-on'))return;
    const y=scrollY;
    const bounds=story.getBoundingClientRect();
    const reading=!!cards.length && bounds.top<innerHeight-2 && bounds.bottom>innerHeight*.4;
    root.classList.toggle('cut-reading',reading);
    const dock=y<hero.offsetHeight-100 ? foot : document.body;
    if(rest && rest.parentElement!==dock)dock.append(rest);
    if(!cover.hidden&&!reduced.matches && y<hero.offsetHeight+100)
      cover.style.setProperty('--shift',clamp(y/hero.offsetHeight)*6+'%');
    if(!pinned||!cards.length)return;
    const rect=bounds;
    const end=rect.height-pin.offsetHeight;
    if(end<=0)return;
    const position=clamp(-rect.top/end)*cards.length;
    const index=Math.min(cards.length-1,Math.floor(position));
    select(index);
    if(rect.top>innerHeight||rect.bottom<0)return;
    for(const [i,c] of cards.entries()){
      const p=clamp(position-i);
      c.step.style.setProperty('--played',p);
      if(Math.abs(i-index)<=1)c.img.style.setProperty('--shift',((p-.5)*8)+'%');
    }
  }
  function schedule(){
    if(!queued){queued=true;requestAnimationFrame(update);}
  }
  function layout(){
    pinned=cards.length>1 && !reduced.matches && !small.matches;
    story.classList.toggle('pinned',pinned);
    story.style.setProperty('--cuts',cards.length);
    if(!pinned && cards.length && current<0)select(0);
    update();
  }
  function render(site){
    model=site;
    const enabled=root.dataset.homeLayout==='film-gallery';
    const find=k=>site.works.find(w=>matches(w,k));
    // The recovered vertical ad predates output dimension metadata. Only annotate the browser copy.
    const vertical=find(3);
    if(vertical&&!vertical.outputWidth&&!vertical.outputHeight){
      Object.assign(vertical,{outputWidth:720,outputHeight:1280});
    }
    const featured=enabled && find(6);
    root.classList.toggle('cut-on',enabled);
    if(!enabled){
      root.classList.remove('cut-reading');
      if(rest&&rest.parentElement!==document.body)document.body.append(rest);
    }
    root.classList.toggle('cut-feature',!!featured);
    root.classList.toggle('cut-czq',enabled&&site.name==='程自强');
    cover.hidden=!featured;
    if(enabled){
      $('#heroName').textContent=site.name || '影像作品集';
      $('.hero-eyebrow').textContent='影像作品集   /   FILM PORTFOLIO';
      if(!site.lead||site.lead.trim()==='作品集网站')$('#heroLead').textContent='短片创作　 /　 品牌影像　 /　 视觉叙事';
      $('.cut-count').textContent=pad(site.works.length)+' 部作品';
      if(featured){
        const img=cover.querySelector('img');
        if(!img.hasAttribute('src'))img.src=file('cover');
        cover.querySelector('.cut-caption span:last-child').textContent='播放《'+featured.t+'》';
        cover.onclick=()=>play(6);
      }
    }
    const items=enabled?scenes.filter(([k])=>find(k)):[];
    nav.hidden=story.hidden=!items.length;
    $('.cut-foot a').href=items.length?'#story':'#works';
    const key=JSON.stringify(items.map(([k])=>[k,find(k).t]));
    if(key===previous){layout();return;}
    previous=key;
    $('.cut-steps').replaceChildren();$('.cut-frames').replaceChildren();$('.cut-notes').replaceChildren();
    current=-1;
    cards=items.map(([k,frame,label,heading,body],index)=>{
      const title=find(k).t;
      const img=el('img','cut-shot '+frame);
      img.alt='';img.decoding='async';img.fetchPriority='low';img.src=file(frame);
      const note=el('article','cut-note'),step=el('button','cut-step');
      const watch=el('button','cut-watch','播放《'+title+'》');
      watch.prepend(el('span','cut-play'));
      watch.onclick=()=>play(k);
      note.append(el('small','',pad(index+1)+'   /   '+label),el('h3','',heading),el('p','',body),watch);
      step.append(el('span','',pad(index+1)),document.createTextNode(label));
      step.setAttribute('aria-label','第'+(index+1)+'幕，'+label+'《'+title+'》');
      step.onclick=()=>jump(index);
      $('.cut-frames').append(img);$('.cut-notes').append(note);$('.cut-steps').append(step);
      return {img,note,step};
    });
    layout();
  }
  function open(){
    if(!root.classList.contains('cut-on'))return false;
    const loader=$('#loader'), skip=$('#cutSkip');
    const cancel=new AbortController(), opts={signal:cancel.signal,passive:true};
    function finish(){
      cancel.abort();
      loader.classList.add('hide');skip.hidden=true;
      root.classList.remove('cut-intro');
    }
    if(reduced.matches || location.hash || scrollY>0 || window!==window.top){finish();return true;}
    root.classList.add('cut-intro');skip.hidden=false;
    skip.addEventListener('click',finish,opts);
    for(const event of ['wheel','touchstart','keydown','scroll'])window.addEventListener(event,finish,opts);
    setTimeout(()=>loader.classList.add('hide'),680);
    setTimeout(finish,1550);
    return true;
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',layout,{passive:true});
  reduced.addEventListener('change',layout);
  window.FilmStory={open,render,poster};
})();
