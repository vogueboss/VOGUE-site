(() => {
  const style = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const s = getComputedStyle(el);
    return {
      display: s.display, position: s.position, height: s.height, minHeight: s.minHeight,
      flexWrap: s.flexWrap, justifyContent: s.justifyContent, alignItems: s.alignItems, alignContent: s.alignContent,
      gap: s.gap, rowGap: s.rowGap, columnGap: s.columnGap, padding: s.padding, margin: s.margin,
      width: s.width, overflow: s.overflow, overflowX: s.overflowX, overflowY: s.overflowY
    };
  };
  return {
    header: style('.site-header'),
    brand: style('.site-brand'),
    nav: style('.site-nav'),
    year: style('.site-nav a'),
    cross: style('.site-nav-cross')
  };
})()