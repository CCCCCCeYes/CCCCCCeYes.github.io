(() => {
  'use strict';
  const root=document.documentElement, byId=id=>document.getElementById(id);
  const moon=byId('cc-night'), book=byId('cc-read');
  // If the optional CDN lightbox is unavailable, the rest of Butterfly still initializes.
  if(!window.Fancybox&&typeof GLOBAL_CONFIG!=='undefined'&&GLOBAL_CONFIG.lightbox==='fancybox')GLOBAL_CONFIG.lightbox=false;
  // Use the theme's existing data-theme and storage format, including its right-side button.
  function sync(){
    const dark=root.dataset.theme==='dark';
    moon.setAttribute('aria-pressed',String(dark));
    const old=byId('darkmode');
    if(old)old.setAttribute('aria-pressed',String(dark));
  }
  moon.addEventListener('click',()=>{
    const dark=root.dataset.theme!=='dark';
    const apply=dark?window.activateDarkMode:window.activateLightMode;
    if(apply)apply();else root.dataset.theme=dark?'dark':'light';
    try{saveToLocal.set('theme',root.dataset.theme,3650);}catch{}
    sync();
  });
  sync();
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-theme']});
  const prefs='cc-reading';
  let annotated=false;
  function mark(){
    const terms=new Map(JSON.parse(byId('cc-terms').textContent));
    for(const area of document.querySelectorAll('main,#site-title,#post-info')){
      const walk=document.createTreeWalker(area,NodeFilter.SHOW_TEXT),texts=[];
      while(walk.nextNode()){
        const t=walk.currentNode;
        if(terms.has(t.data)&&!t.parentElement.closest('script,style,pre,code,math,svg,time,.katex,.highlight,.MathJax,.cc-noun'))texts.push(t);
      }
      for(const t of texts){
        let at=0;
        const doc=document.createDocumentFragment();
        for(const [a,b,tech] of terms.get(t.data)){
          if(a>at)doc.append(t.data.slice(at,a));
          const span=document.createElement('span');
          span.className=tech?'cc-noun cc-tech':'cc-noun';
          span.textContent=t.data.slice(a,b);
          doc.append(span);at=b;
        }
        if(at<t.length)doc.append(t.data.slice(at));
        t.replaceWith(doc);
      }
    }
    annotated=true;
  }
  function setRead(on){
    if(on&&!annotated)mark();
    root.dataset.reading=on?'on':'off';
    book.setAttribute('aria-pressed',String(on));
  }
  book.onclick=()=>{
    setRead(root.dataset.reading!=='on');
    try{localStorage.setItem(prefs,root.dataset.reading);}catch{}
  };
  let saved=false;
  try{saved=localStorage.getItem(prefs)==='on';}catch{}
  setRead(saved);
  for(const el of document.querySelectorAll('#cc-modes button,#cc-open,.cc-close')){
    for(const evt of ['blur','pointerleave','focus','pointerenter'])el.addEventListener(evt,()=>el.classList.remove('cc-dismiss'));
  }
  // APlayer and its original NetEase playlist remain in place. The independent
  // official iframe needs only the same playlist identifier, never an account secret.
  const dock=byId('cc-music'),open=byId('cc-open'),panel=byId('cc-panel'),holder=byId('cc-frame'),
    label=byId('cc-state'),retry=byId('cc-reload'),stop=byId('cc-stop');
  const original=document.querySelector('.aplayer[data-server="netease"][data-type="playlist"]');
  let timer,frame;
  function checkPlayer(){
    const body=original?.querySelector('.aplayer-body');
    const width=body?.getBoundingClientRect().width||0;
    dock.classList.toggle('cc-player-live',width>0);
    dock.classList.toggle('cc-wide',width>140);
    if(width>0&&width<=140)dock.style.setProperty('--cc-left',Math.ceil(width+9)+'px');
    if(body&&'ResizeObserver' in window&&!body.hasAttribute('data-cc-observed')){
      body.setAttribute('data-cc-observed','true');
      new ResizeObserver(checkPlayer).observe(body);
    }
  }
  if(original)new MutationObserver(checkPlayer).observe(original,{childList:true,attributes:true,attributeFilter:['class']});
  checkPlayer();
  window.addEventListener('resize',checkPlayer);
  function collapse(returnFocus=false){
    panel.hidden=true;
    open.setAttribute('aria-expanded','false');
    if(returnFocus)open.focus({preventScroll:true});
  }
  function unload(){
    clearTimeout(timer);
    holder.replaceChildren();
    frame=null;
    dock.classList.remove('cc-loaded');
    stop.disabled=true;
  }
  function load(){
    unload();
    for(const p of (window.aplayers||[]))p?.pause?.();
    original?.querySelector('audio')?.pause();
    const f=document.createElement('iframe');
    f.title='网易云音乐 · blog_cccccceyes 歌单';
    f.referrerPolicy='strict-origin-when-cross-origin';
    f.src='https://music.163.com/outchain/player?type=0&id='+dock.dataset.playlist+'&auto=0&height=280';
    f.height='300';f.width='330';
    label.textContent='正在载入原歌单…';
    frame=f;
    timer=setTimeout(()=>{if(f===frame)label.textContent='加载较慢，请重试。';},10000);
    f.onload=()=>{
      if(f!==frame)return;
      clearTimeout(timer);
      // An iframe load event cannot establish whether any one track can play.
      label.textContent='网易云官方播放器';
    };
    holder.append(f);
    dock.classList.add('cc-loaded');
    stop.disabled=false;
  }
  function expand(){
    panel.hidden=false;
    open.setAttribute('aria-expanded','true');
    if(!frame)load();
  }
  open.onclick=()=>panel.hidden?expand():collapse();
  panel.querySelector('.cc-close').onclick=()=>collapse(true);
  retry.onclick=load;
  stop.onclick=()=>{unload();collapse(true);};
  const leave=()=>{unload();collapse();};
  byId('cc-client').addEventListener('click',leave);
  byId('cc-web').addEventListener('click',leave);
  document.addEventListener('play',e=>{if(original?.contains(e.target)&&frame)leave();},true);
  document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!dock.contains(e.target))collapse();});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(!panel.hidden)collapse(true);
      for(const el of document.querySelectorAll('#cc-modes button,#cc-open,.cc-close'))el.classList.add('cc-dismiss');
    }
  });
  // A broken track must not take the whole list or its official alternatives with it.
  if(original)original.addEventListener('error',e=>{
    if(e.target.tagName!=='AUDIO'||frame)return;
    dock.classList.add('cc-error');
    open.querySelector('span').textContent='官方歌单';
  },true);
})();
