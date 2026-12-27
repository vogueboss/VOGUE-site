(() => {
  const R = (el) => { if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height,top:r.top,right:r.right,bottom:r.bottom,left:r.left}; };
  const header = document.querySelector('.site-header');
  const brand = document.querySelector('.site-brand');
  const brandA = document.querySelector('.site-brand a');
  const nav = document.querySelector('.site-nav');
  const cross = document.querySelector('.site-nav-cross');
  const years = Array.from(document.querySelectorAll('.site-nav a'));
  const hr = R(header);
  const contains = (parent, child) => !!parent && !!child && child.left >= parent.left-0.5 && child.right <= parent.right+0.5 && child.top >= parent.top-0.5 && child.bottom <= parent.bottom+0.5;
  const overlapPx = (a,b) => { if(!a||!b) return 0; const x=Math.max(0, Math.min(a.right,b.right)-Math.max(a.left,b.left)); const y=Math.max(0, Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)); return Math.round(x*y); };
  const cr = R(cross);
  const yr = years.map((y,i)=>({i,text:(y.textContent||'').trim(), rect:R(y)}));
  const first = document.querySelector('main')?.firstElementChild;
  const firstRect = R(first);
  const headerBottom = hr ? hr.bottom : 0;
  return {
    header:hr, brand:R(brand), brandA:R(brandA), nav:R(nav), cross:cr, years:yr,
    allYearsInside: yr.every(y=>contains(hr,y.rect)),
    crossInside: contains(hr,cr),
    crossOverlapsAny: yr.some(y=>overlapPx(cr,y.rect)>0),
    crossYearOverlapPx: yr.reduce((m,y)=>Math.max(m,overlapPx(cr,y.rect)),0),
    headerContentOverlap: firstRect ? Math.max(0, headerBottom - firstRect.top) : 0,
    headerHeight: header?header.getBoundingClientRect().height:0,
    navClientWidth: nav?nav.clientWidth:0, navScrollWidth: nav?nav.scrollWidth:0
  };
})()