(() => {
  const links = Array.from(document.querySelectorAll('.site-nav a')).sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left);
  const gaps = [];
  for (let i=1;i<links.length;i++){
    const prev=links[i-1].getBoundingClientRect();
    const cur=links[i].getBoundingClientRect();
    gaps.push(Math.round((cur.left-(prev.left+prev.width))*100)/100);
  }
  const last = links[links.length-1].getBoundingClientRect();
  const header = document.querySelector('.site-header').getBoundingClientRect();
  return { count: links.length, gaps, minGap: Math.min(...gaps), maxGap: Math.max(...gaps), lastRight: Math.round(last.right), headerRight: Math.round(header.right), overflow: last.right > header.right + 1 };
})()