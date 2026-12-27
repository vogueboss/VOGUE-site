(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await sleep(1000);
  const h = document.querySelector('.site-header');
  const brand = document.querySelector('.site-brand a');
  const cross = document.querySelector('.site-nav-cross');
  const crossArt = document.querySelector('.site-nav-cross-art img') || document.querySelector('.site-nav-cross img');
  const years = Array.from(document.querySelectorAll('.site-nav a'));
  const hr = h.getBoundingClientRect();
  const style = getComputedStyle(h);
  const brandR = brand.getBoundingClientRect();
  const crossR = cross ? cross.getBoundingClientRect() : null;
  const crossStyle = cross ? getComputedStyle(cross) : null;
  return {
    header: {top:Math.round(hr.top), bottom:Math.round(hr.bottom), height:Math.round(hr.height), paddingTop:style.paddingTop, paddingBottom:style.paddingBottom, gap:style.gap, alignItems:style.alignItems},
    brand: {height:Math.round(brandR.height), fontSize:getComputedStyle(brand).fontSize, top:Math.round(brandR.top-hr.top), bottom:Math.round(hr.bottom-brandR.bottom)},
    cross: crossR ? {width:Math.round(crossR.width), height:Math.round(crossR.height), fontSize:crossStyle.height, top:Math.round(crossR.top-hr.top), bottom:Math.round(hr.bottom-crossR.bottom)} : null,
    years: years.map(a=>{const r=a.getBoundingClientRect();return {text:a.textContent.trim(), height:Math.round(r.height), top:Math.round(r.top-hr.top), bottom:Math.round(hr.bottom-r.bottom)};}),
    matchMediaCoarse: window.matchMedia('(pointer: coarse)').matches,
    matchMediaHoverNone: window.matchMedia('(hover: none)').matches,
  };
})()