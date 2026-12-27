(() => {
  const s = document.createElement('style');
  s.textContent = '.site-header{align-items:stretch !important;} .site-nav{align-self:stretch !important;}';
  document.head.appendChild(s);
  const h = document.querySelector('.site-header');
  const n = document.querySelector('.site-nav');
  return {headerHeight: h.getBoundingClientRect().height, navTop: n.getBoundingClientRect().top - h.getBoundingClientRect().top, navHeight: n.getBoundingClientRect().height};
})()