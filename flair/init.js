(() => {
  const doc=document.documentElement;
  try {
    doc.dataset.theme=localStorage.getItem('flair:theme') || (matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
    doc.dataset.reading=localStorage.getItem('flair:reading') || 'off';
  } catch {}
})();
