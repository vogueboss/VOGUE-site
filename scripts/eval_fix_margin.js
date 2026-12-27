(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const main = document.querySelector('main');
  if (main) { main.scrollTop = 0; }
  await sleep(2500);
  const al = document.querySelector('.vc-album--traumatized-2026');
  const islandTop = al.getBoundingClientRect().top;
  const imgs = Array.from(al.querySelectorAll('.vc-cascade-img'));
  let coverBottom = -Infinity;
  imgs.forEach(img => { coverBottom = Math.max(coverBottom, img.getBoundingClientRect().bottom - islandTop); });
  const meta = al.querySelector('.vc-album-meta');
  const targetGap = 32;
  const passes = [];
  for (let i=0;i<6;i++) {
    const metaTop = meta.getBoundingClientRect().top - islandTop;
    const gap = metaTop - coverBottom;
    const delta = targetGap - gap;
    const cur = parseFloat(getComputedStyle(meta).marginTop) || 0;
    passes.push({pass:i, gap:Math.round(gap*100)/100, delta:Math.round(delta*100)/100, margin:Math.round(cur*100)/100});
    if (Math.abs(delta) <= 0.5) break;
    meta.style.marginTop = `${Math.max(0, cur + delta)}px`;
    void meta.offsetHeight;
  }
  return { coverBottom, finalMargin: getComputedStyle(meta).marginTop, finalGap: meta.getBoundingClientRect().top - islandTop - coverBottom };
})()