(() => {
  const rows = Array.from(document.querySelectorAll('.vc-row'));
  return rows.map((r, i) => {
    const title = r.querySelector('.vc-title');
    const artist = r.querySelector('.vc-artist');
    const tr = title.getBoundingClientRect();
    const ar = artist.getBoundingClientRect();
    return {
      i,
      height: Math.round(r.getBoundingClientRect().height * 100)/100,
      titleH: Math.round(tr.height*100)/100,
      artistH: Math.round(ar.height*100)/100,
      titleLH: getComputedStyle(title).lineHeight,
      artistLH: getComputedStyle(artist).lineHeight,
      titleText: title.textContent.slice(0, 24),
      artistText: artist.textContent.slice(0, 24),
    };
  });
})()