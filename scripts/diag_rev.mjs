(async () => {
  const main = document.querySelector('main');
  (window).__revealDebug = [];
  main.scrollTop = main.scrollHeight;
  await new Promise(r => setTimeout(r, 2500));
  return {calls: (window).__scrollListenerCalls, debug: (window).__revealDebug, revealed: Array.from(document.querySelectorAll('.vc-album')).map(b=>b.classList.contains('is-revealed'))};
})()
