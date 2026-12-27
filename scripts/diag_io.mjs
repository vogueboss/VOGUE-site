(async () => {
  const main = document.querySelector('main');
  main.scrollTop = main.scrollHeight;
  await new Promise(r => setTimeout(r, 1200));
  const dbg = (window).__ioDebug || [];
  main.scrollTop = 0;
  await new Promise(r => setTimeout(r, 500));
  return {ioEntries: dbg.length, sample: dbg.slice(0,8), revealed: Array.from(document.querySelectorAll('.vc-album')).map(b=>b.classList.contains('is-revealed'))};
})()
