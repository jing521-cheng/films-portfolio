/* Shared appearance choices; unknown stored values fall back to the refined defaults. */
((root,factory)=>{const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else{root.PortfolioLayoutModel=model;const initial=root.PORTFOLIO_INITIAL_SITE||{};document.documentElement.dataset.homeLayout=model.homeLayoutOf(initial.homeLayout);document.documentElement.dataset.worksLayout=model.worksLayoutOf(initial.worksLayout);}})(globalThis,()=>{
 const homeLayouts=[{id:'film-gallery',name:'电影画廊版',description:'暖色纸面 · 矩形画框'},{id:'editorial',name:'温润个人名片',description:'姓名留白 · 精灵陪伴'},{id:'cinema',name:'墨蓝签名扉页',description:'墨蓝底色 · 个人签名'},{id:'studio',name:'留白画框',description:'居中人物 · 轻盈排版'},{id:'classic',name:'原版首页',description:'原有布局 · 随时切回'}];
 const worksLayouts=[{id:'film-gallery',name:'电影画廊版',description:'墨蓝片框 · 等宽陈列'},{id:'curated',name:'精选与作品目录',description:'精选主次 · 完整目录 · 保留画面比例'},{id:'gallery',name:'策展画廊',description:'大幅精选 · 规整陈列'},{id:'masonry',name:'瀑布展览',description:'横竖交错 · 保持画面比例'},{id:'catalog',name:'电影目录',description:'逐行排版 · 封面与介绍'},{id:'classic',name:'原版作品区',description:'原有网格 · 随时切回'}];
 const homeLayoutOf=value=>homeLayouts.some(item=>item.id===value)?value:'editorial',worksLayoutOf=value=>worksLayouts.some(item=>item.id===value)?value:'gallery';
 return {homeLayouts,worksLayouts,homeLayoutOf,worksLayoutOf};
});
