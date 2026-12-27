(() => ({url: location.href, h1: document.querySelector('h1')?.textContent, albumCount: document.querySelectorAll('[class*="album"]').length, bodyText: document.body.innerText.slice(0,200)}))()
