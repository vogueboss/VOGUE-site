(() => {
  const s = document.createElement('style');
  s.textContent = '.site-header{align-content:flex-start !important; height:auto !important; min-height:0 !important;}';
  document.head.appendChild(s);
  const h = document.querySelector('.site-header');
  return {height: h.getBoundingClientRect().height, scrollHeight: h.scrollHeight, clientHeight: h.clientHeight};
})()