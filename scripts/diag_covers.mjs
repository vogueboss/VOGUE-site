(() => {
  const blocks = Array.from(document.querySelectorAll('.vc-album'));
  return blocks.map((b, i) => {
    const cascade = b.querySelector('.vc-cascade');
    const img = cascade ? cascade.querySelector('img') : null;
    return {
      albumIndex: i,
      title: (b.querySelector('.vc-h')?.textContent || '').trim(),
      isRevealed: b.classList.contains('is-revealed'),
      cascadeMeasured: cascade ? cascade.classList.contains('vc-cascade--measured') : null,
      cascadeOpacity: cascade ? getComputedStyle(cascade).opacity : null,
      imgComplete: img ? img.complete : null,
      imgNatural: img ? img.naturalWidth + 'x' + img.naturalHeight : null,
      imgSrc: img ? img.currentSrc : null,
    };
  });
})()
