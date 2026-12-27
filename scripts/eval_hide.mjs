(() => {
  const h=document.querySelector('.site-header');
  const n=document.querySelector('.site-nav');
  const before=h.getBoundingClientRect().height;
  n.style.display='none';
  const after=h.getBoundingClientRect().height;
  n.style.display='';
  return {before, after};
})()