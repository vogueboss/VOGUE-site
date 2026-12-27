(async () => {
  const main = document.querySelector('main');
  (window).__condDebug = [];
  main.scrollTop = main.scrollHeight;
  await new Promise(r => setTimeout(r, 2500));
  return {cond: (window).__condDebug, revealed: Array.from(document.querySelectorAll('.vc-album')).map(b=>({t:b.querySelector('.vc-h')?.textContent?.trim(), r:b.classList.contains('is-revealed')}))};
})()
