(() => {
  const years = Array.from(document.querySelectorAll('.site-nav a'));
  const cross = document.querySelector('.site-nav-cross');
  const res = [];
  for (const a of years) {
    const r = a.getBoundingClientRect();
    const cx = Math.round(r.left + r.width/2);
    const cy = Math.round(r.top + r.height/2);
    const hit = document.elementFromPoint(cx, cy);
    res.push({ year: a.textContent.trim(), hitTag: hit?.tagName, hitClass: hit?.className?.slice(0,40), ok: hit === a || a.contains(hit) });
  }
  const cr = cross.getBoundingClientRect();
  const cx = Math.round(cr.left + cr.width/2);
  const cy = Math.round(cr.top + cr.height/2);
  const hit = document.elementFromPoint(cx, cy);
  res.push({ year: 'CROSS', hitTag: hit?.tagName, hitClass: hit?.className?.slice(0,40), ok: hit === cross || cross.contains(hit) });
  return res;
})()