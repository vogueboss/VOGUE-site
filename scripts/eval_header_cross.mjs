(() => {
  const brand = document.querySelector('.site-brand');
  const cross = document.querySelector('.site-nav-cross');
  const logo = brand.querySelector('a');
  const b = brand.getBoundingClientRect();
  const c = cross.getBoundingClientRect();
  const l = logo.getBoundingClientRect();
  const csb = getComputedStyle(brand);
  const csc = getComputedStyle(cross);
  return {
    brand: { x: b.x, y: b.y, w: b.width, h: b.height, margin: csb.margin, padding: csb.padding, gap: csb.gap },
    logo: { x: l.x, y: l.y, w: l.width, h: l.height, fontSize: getComputedStyle(logo).fontSize },
    cross: { x: c.x, y: c.y, w: c.width, h: c.height, margin: csc.margin, padding: csc.padding, left: csc.left, right: csc.right, transform: csc.transform, order: csc.order },
    gapBetween: c.x - (b.x + b.width),
  };
})()