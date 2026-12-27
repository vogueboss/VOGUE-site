(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const main = document.querySelector('main');
  if (main) { main.scrollTop = 0; }
  await sleep(2500);
  const al = document.querySelector('.vc-album--traumatized-2026');
  const cascade = al.querySelector('.vc-cascade');
  const frame = al.querySelector('.vc-cascade-frame');
  const meta = al.querySelector('.vc-album-meta');
  const title = al.querySelector('.vc-h');
  const imgs = Array.from(al.querySelectorAll('.vc-cascade-img'));
  const rect = x => { const r = x.getBoundingClientRect(); return {top:Math.round(r.top),left:Math.round(r.left),width:Math.round(r.width),height:Math.round(r.height),bottom:Math.round(r.bottom)}; };
  return {
    album: rect(al),
    cascade: rect(cascade),
    frame: frame ? rect(frame) : null,
    meta: rect(meta),
    title: rect(title),
    imgs: imgs.map((img,i)=>({i, ...rect(img)})),
    cascadeStyle: {aspectRatio:getComputedStyle(cascade).aspectRatio, overflow:getComputedStyle(cascade).overflow, height:getComputedStyle(cascade).height},
    frameStyle: frame ? {position:getComputedStyle(frame).position, aspectRatio:getComputedStyle(frame).aspectRatio, overflow:getComputedStyle(frame).overflow} : null,
    metaStyle: {marginTop:getComputedStyle(meta).marginTop, position:getComputedStyle(meta).position}
  };
})()