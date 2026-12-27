(() => {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const hoverNone = window.matchMedia('(hover: none)').matches;
  const rows = Array.from(document.querySelectorAll('.vc-row'));
  const texts = rows.map((r) => {
    const title = r.querySelector('.vc-title');
    const artist = r.querySelector('.vc-artist');
    return {
      titleLines: title ? Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight)) : null,
      artistLines: artist ? Math.round(artist.getBoundingClientRect().height / parseFloat(getComputedStyle(artist).lineHeight)) : null,
      artistWS: artist ? getComputedStyle(artist).whiteSpace : null,
      artistClamp: artist ? getComputedStyle(artist).webkitLineClamp : null,
      artistOverflow: artist ? getComputedStyle(artist).overflow : null,
    };
  });
  const heights = rows.map((r) => Math.round(r.getBoundingClientRect().height * 100) / 100);
  const uniqueHeights = [...new Set(heights)];
  const ellipsisCount = rows.filter((r) => {
    const a = r.querySelector('.vc-artist');
    const t = r.querySelector('.vc-title');
    return (a && a.scrollWidth > a.clientWidth + 1) || (t && t.scrollWidth > t.clientWidth + 1);
  }).length;
  return { coarse, hoverNone, rowCount: rows.length, uniqueHeights, ellipsisCount, sample: texts.slice(0, 5) };
})()