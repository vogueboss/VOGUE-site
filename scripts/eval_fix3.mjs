(() => {
  const s = document.createElement('style');
  s.textContent = '.site-header{height:auto !important; min-height:0 !important; max-height:none !important; align-content:flex-start !important; overflow:visible !important;}';
  document.head.appendChild(s);
  const h = document.querySelector('.site-header');
  const cs = getComputedStyle(h);
  return {bcr: h.getBoundingClientRect().height, computedHeight: cs.height, minHeight: cs.minHeight, maxHeight: cs.maxHeight, overflowY: cs.overflowY, alignContent: cs.alignContent, display: cs.display, flexWrap: cs.flexWrap};
})()