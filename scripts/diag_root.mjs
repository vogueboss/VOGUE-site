(async () => ({scrollRoot: (window).__scrollRootDebug, revealed: Array.from(document.querySelectorAll('.vc-album')).map(b=>b.classList.contains('is-revealed'))}))()
