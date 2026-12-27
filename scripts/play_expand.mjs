(async () => {
  const track = document.querySelector('.vc-row');
  if (track) track.click();
  await new Promise(r => setTimeout(r, 1500));
  const bar = document.querySelector('.mplayer-bar-main');
  if (bar) bar.click();
  await new Promise(r => setTimeout(r, 1500));
  const input = document.querySelector('.mplayer-seek-range');
  if (!input) return {error: 'no seek input'};
  const cs = getComputedStyle(input);
  const thumb = input.getBoundingClientRect();
  return {
    height: cs.height,
    padding: cs.padding,
    background: cs.backgroundImage,
    webkitTrack: null,
  };
})()
