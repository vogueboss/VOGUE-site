(async () => {
  const main = document.querySelector('main');
  (window).__ioDebug = [];
  main.scrollTop = main.scrollHeight;
  await new Promise(r => setTimeout(r, 1500));
  const dbg = (window).__ioDebug || [];
  main.scrollTop = 0;
  await new Promise(r => setTimeout(r, 500));
  return {count: dbg.length, entries: dbg, revealed: Array.from(document.querySelectorAll('.vc-album')).map(b=>b.classList.contains('is-revealed'))};
})()
