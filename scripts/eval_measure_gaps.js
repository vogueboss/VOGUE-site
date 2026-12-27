(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const main = document.querySelector('main');
  if (main) { main.scrollTop = 0; }
  await sleep(500);
  // reveal all by scrolling bottom
  if (main) { main.scrollTop = main.scrollHeight; }
  await sleep(2000);
  if (main) { main.scrollTop = 0; }
  await sleep(500);
  const albums = Array.from(document.querySelectorAll('.vc-album'));
  const out = albums.map((al, ai) => {
    const rect = al.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const imgs = Array.from(al.querySelectorAll('.vc-cascade-img'));
    let coverBottom = -Infinity;
    imgs.forEach(img => {
      const r = img.getBoundingClientRect();
      coverBottom = Math.max(coverBottom, r.bottom);
    });
    const meta = al.querySelector('.vc-album-meta');
    const metaRect = meta ? meta.getBoundingClientRect() : null;
    const metaTop = metaRect ? metaRect.top : null;
    const gap = (metaTop != null) ? (metaTop - coverBottom) : null;
    const cascade = al.querySelector('.vc-cascade');
    const cascadeRect = cascade ? cascade.getBoundingClientRect() : null;
    return {
      index: ai,
      title: (al.querySelector('.vc-h')?.textContent || '').trim(),
      classes: al.className,
      imgCount: imgs.length,
      coverBottomRel: coverBottom - rect.top,
      metaTopRel: metaTop != null ? metaTop - rect.top : null,
      gapPx: gap,
      cascadeHeight: cascadeRect ? cascadeRect.height : null,
      cascadeAspect: cascade ? getComputedStyle(cascade).aspectRatio : null,
      metaMarginTop: meta ? getComputedStyle(meta).marginTop : null,
    };
  });
  // also singles wrap
  const singles = document.querySelector('.vc-singles-wrap');
  let singlesInfo = null;
  if (singles) {
    const r = singles.getBoundingClientRect();
    singlesInfo = { top: r.top + window.scrollY, height: r.height };
  }
  return { viewport: {w: window.innerWidth, h: window.innerHeight}, url: location.hash, albums: out, singles: singlesInfo, matchMediaCoarse: window.matchMedia('(pointer: coarse)').matches, matchMediaHoverNone: window.matchMedia('(hover: none)').matches };
})()