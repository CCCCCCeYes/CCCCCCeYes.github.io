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
  const input=document.querySelector('#query');
  if(!input)return;
  const posts=[...document.querySelectorAll('.recent-post-item')],categories=[...document.querySelectorAll('[data-category]')];
  const initial=new URLSearchParams(location.search);
  let category=initial.get('category')||'',terms=null;
  input.value=initial.get('q')||'';
  const heading=document.getElementById('list-heading'),reset=document.getElementById('reset');
  function refresh(){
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
    history.replaceState(null,'',location.pathname+(params.size?'?'+params:''));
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
})();
