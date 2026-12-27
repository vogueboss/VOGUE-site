(async () => {
  const main = document.querySelector('main') || document.scrollingElement;
  main.scrollTop = main.scrollHeight;
  await new Promise(r => setTimeout(r, 900));
  main.scrollTop = 0;
  await new Promise(r => setTimeout(r, 900));
  return Array.from(document.querySelectorAll('.vc-album')).map((b, i) => {
    const cascade = b.querySelector('.vc-cascade');
    const img = cascade ? cascade.querySelector('img') : null;
    return {
      i,
      title: (b.querySelector('.vc-h')?.textContent || '').trim(),
      isRevealed: b.classList.contains('is-revealed'),
      measured: cascade ? cascade.classList.contains('vc-cascade--measured') : null,
      opacity: cascade ? getComputedStyle(cascade).opacity : null,
      imgNatural: img ? img.naturalWidth + 'x' + img.naturalHeight : null,
    };
  });
})()
