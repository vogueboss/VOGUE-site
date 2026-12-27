(() => {
  const el = document.querySelector('.site-nav-cross');
  if (!el) return { error: 'no cross' };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width/2, y: r.top + r.height/2, hash: location.hash };
})()
