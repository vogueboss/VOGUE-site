(() => {
  const el = document.querySelector('.site-header');
  const pick = (node) => {
    const cs = getComputedStyle(node);
    const r = node.getBoundingClientRect();
    return {
      tag: node.tagName.toLowerCase(),
      classes: node.className,
      display: cs.display,
      position: cs.position,
      left: cs.left,
      right: cs.right,
      top: cs.top,
      bottom: cs.bottom,
      margin: cs.margin,
      transform: cs.transform,
      zIndex: cs.zIndex,
      width: Math.round(r.width*100)/100,
      height: Math.round(r.height*100)/100,
      x: Math.round(r.x*100)/100,
      y: Math.round(r.y*100)/100,
      text: (node.textContent || '').trim().slice(0, 40),
    };
  };
  const walk = (node, depth = 0) => {
    if (depth > 4) return [];
    const out = [{ depth, ...pick(node) }];
    for (const c of Array.from(node.children)) out.push(...walk(c, depth + 1));
    return out;
  };
  return walk(el);
})()