(() => {
  const out=[];
  function walk(sheet) {
    try {
      const rules = sheet.cssRules || sheet.rules;
      for (const r of rules) {
        if (r.cssRules) walk(r);
        else if (r.selectorText && r.selectorText.includes('.site-header') && /height/i.test(r.cssText)) {
          out.push(r.cssText);
        }
      }
    } catch (e) {}
  }
  for (const s of document.styleSheets) walk(s);
  return out;
})()