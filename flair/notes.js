(() => {
  const root=document.documentElement;
  for (const [id,key,on,off] of [['moon','theme','dark','light'],['book','reading','on','off']]){
    const btn=document.getElementById(id);
    const sync=()=>btn.setAttribute('aria-pressed',String(root.dataset[key]===on));
    sync();
    btn.addEventListener('click',()=>{
      root.dataset[key]=root.dataset[key]===on?off:on;
      try{ localStorage.setItem('flair:'+key,root.dataset[key]); }catch{}
      sync();
    });
    btn.onblur=btn.onpointerleave=()=>btn.classList.remove('dismiss');
    document.addEventListener('keydown',e=>{if(e.key==='Escape')btn.classList.add('dismiss');});
    btn.addEventListener('focus',()=>btn.classList.remove('dismiss'));
    btn.addEventListener('pointerenter',()=>btn.classList.remove('dismiss'));
  }
  function enableSearch(){
  const input=document.querySelector('#query');
  if(!input)return;
  const posts=[...document.querySelectorAll('.recent-post-item')],categories=[...document.querySelectorAll('[data-category]')];
  const initial=new URLSearchParams(location.search);
  let category=initial.get('category')||'',terms=null;
  input.value=initial.get('q')||'';
  const heading=document.getElementById('list-heading'),reset=document.getElementById('reset');
  function refresh(){
    if(!input.isConnected)return;
    let count=0;
    const q=input.value.trim().toLowerCase();
    for(const [i,article] of posts.entries()){
      article.hidden=!!((category&&article.dataset.cat!==category)||(q&&!(terms?.[i]||article.textContent.toLowerCase()).includes(q)));
      if(!article.hidden)count++;
    }
    for (const a of categories) a.classList.toggle('active',category===a.dataset.category);
    heading.textContent=category||(q?'搜索结果':'最新文章');
    reset.hidden=!(q||category);
    document.getElementById('empty').hidden=!!count;
    document.getElementById('count').textContent='共 '+count+' 篇文章';
    const params=new URLSearchParams();
    if(category)params.set('category',category);
    if(q)params.set('q',input.value);
    history.replaceState(history.state,'',location.pathname+(params.size?'?'+params:'')+location.hash);
  }
  for(const a of categories)a.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();category=category===a.dataset.category?'':a.dataset.category;refresh();
    if(innerWidth<850)heading.scrollIntoView({block:'center'});
  };
  input.oninput=refresh;
  reset.onclick=()=>{category='';input.value='';refresh();input.focus();};
  refresh();
  fetch('/search.json').then(r=>r.json()).then(t=>{if(t.length===posts.length)terms=t;refresh();}).catch(()=>{});
  }
  enableSearch();
  const audio=document.querySelector('#music audio');
  if(!audio)return;
  // Leave navigation native unless a listener has started a track or opened the original playlist.
  // The player remains in the same document while the article changes.
  let connected=false, pending, currentPath=location.pathname;
  async function navigate(url,back=false){
    pending?.abort();
    const controller=pending=new AbortController();
    try{
      const response=await fetch(url.href,{signal:controller.signal});
      if(!response.ok||new URL(response.url).origin!==location.origin)throw new Error();
      const doc=new DOMParser().parseFromString(await response.text(),'text/html');
      if(controller.signal.aborted)return;
      if(!doc.querySelector('#music')||!doc.querySelector('main'))throw new Error();
      if(!back)history.pushState(null,'',url.href);
      currentPath=url.pathname;
      document.title=doc.title;
      for(const selector of ['main','.nav-links','link[rel=canonical]','meta[name=description]']){
        document.querySelector(selector).replaceWith(doc.querySelector(selector));
      }
      const header=document.getElementById('page-header');
      header.className=doc.getElementById('page-header').className;
      document.getElementById('site-info')?.remove();
      const title=doc.getElementById('site-info');
      if(title)header.append(title);
      document.body.className=doc.body.className;
      enableSearch();
      const article=document.querySelector('main');
      article.tabIndex=-1;
      article.focus({preventScroll:true});
      scrollTo({top:0,behavior:'instant'});
    }catch{
      if(!controller.signal.aborted)location.assign(url.href);
    }
  }
  document.addEventListener('click',ev=>{
    const a=ev.target.closest('a[href]');
    if(!a||ev.defaultPrevented||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey||a.target||a.hasAttribute('download'))return;
    if(!connected&&audio.paused&&!audio.currentTime&&!document.querySelector('#music-remote iframe'))return;
    const url=new URL(a.href);
    if(url.origin!==location.origin||url.hash||!url.pathname.endsWith('/'))return;
    ev.preventDefault();
    connected=true;
    navigate(url);
  });
  addEventListener('popstate',()=>{
    if(!connected)return;
    if(location.pathname===currentPath){pending?.abort();enableSearch();return;}
    navigate(new URL(location.href),true);
  });
})();
