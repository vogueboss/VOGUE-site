(() => {
  const c = document.querySelector('.site-nav-cross');
  const s = getComputedStyle(c, '::before');
  const r = c.getBoundingClientRect();
  return {cross: {w:Math.round(r.width), h:Math.round(r.height)}, pseudo: {width:s.width, height:s.height, top:s.top, left:s.left}};
})()