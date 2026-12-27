(async () => {
  const main = document.querySelector('main');
  const before = {top: main.scrollTop, sh: main.scrollHeight, ch: main.clientHeight};
  main.scrollTop = main.scrollHeight;
  await new Promise(r => setTimeout(r, 900));
  const mid = {top: main.scrollTop, sh: main.scrollHeight, ch: main.clientHeight};
  await new Promise(r => setTimeout(r, 500));
  const after = {top: main.scrollTop, sh: main.scrollHeight, ch: main.clientHeight};
  return {before, mid, after, revealed: Array.from(document.querySelectorAll('.vc-album')).map(b=>b.classList.contains('is-revealed'))};
})()
