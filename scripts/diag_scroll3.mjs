(async () => {
  const main = document.querySelector('main');
  main.scrollTop = main.scrollHeight;
  await new Promise(r => setTimeout(r, 2500));
  return Array.from(document.querySelectorAll('.vc-album')).map(b=>({t: b.querySelector('.vc-h')?.textContent?.trim(), r: b.classList.contains('is-revealed')}));
})()
