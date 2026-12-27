(() => {
  const al = document.querySelector('.vc-album--traumatized-2026');
  const meta = al ? al.querySelector('.vc-album-meta') : null;
  return {
    hasAlbum: !!al,
    hasMeta: !!meta,
    margin: meta ? getComputedStyle(meta).marginTop : null,
    metaTop: meta ? meta.getBoundingClientRect().top : null,
    windowWidth: window.innerWidth,
    gapDebug: window.__gapDebug,
  };
})()
