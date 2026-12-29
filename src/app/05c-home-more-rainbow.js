/* Home and More rainbow (Jacob 2026-12-28): its own switch (localStorage rbh) under Section colors, per device, on unless turned off.
   Adds colors to what render() just drew: Home's buttons, headings and rows, and the cards, buttons and groups of More and the settings pages.
   Left alone on purpose: job rows (their color is the inspector's calendar color), warning boxes (.banner, or a card with its own border color) and the Schedule. */
const HRB={
  views:new Set(['menu','mgrp','repset','agrset','offset','pricing','devices','sync','templates']),
  on:()=>rbOn('rbh'),
  /* Home leaves out red and gray: red there means something needs attention, and gray looks turned off */
  pal:EDPAL.filter(c=>c!=='#b3261e'&&c!=='#546e7a'),hc:n=>HRB.pal[n%HRB.pal.length],
  own:e=>!!(e.style.borderColor||e.classList.contains('banner')||e.classList.contains('eqbad')||e.closest('.banner')),
  paint(e,c,k){e.classList.add(k);e.style.setProperty('--cc',c)},
  /* true = Home's headings are done here */
  look(){if(!HRB.on())return false;if(S.view==='home'){HRB.home();return true}if(HRB.views.has(S.view))HRB.more();return false},
  rows(root,sel){let i=0;for(const r of root.querySelectorAll(sel))if(!HRB.own(r))HRB.paint(r,rbPal(i++),'rbrow')},
  home(){const m=$app.querySelector('main');if(!m)return;let i=0;
    for(const e of m.querySelectorAll('section.hgrp,.btn')){if(e.matches('.hgrp')){e.style.setProperty('--cc',HRB.hc(i++));continue}
      if(HRB.own(e)||e.closest('.card,.bkst'))continue;const g=e.closest('.hgrp');if(!g)HRB.paint(e,HRB.hc(i++),'rbbtn');else if(!e.closest('.li'))HRB.paint(e,g.style.getPropertyValue('--cc'),'rbbtn')}
    /* rows start two colors after their heading, so the first row never matches it */
    for(const g of m.querySelectorAll('.hgrp')){let k=HRB.pal.indexOf(g.style.getPropertyValue('--cc'))+2;for(const r of g.querySelectorAll('.li'))if(!r.matches('.jobli')&&!HRB.own(r))HRB.paint(r,HRB.hc(k++),'rbrow')}},
  more(){for(const m of $app.querySelectorAll('main')){if(m.classList.contains('mgnav')||S.view==='menu'&&!m.classList.contains('mgpane'))continue;let i=0;
    for(const e of m.querySelectorAll(':scope>.card,:scope>.btn:not(.primary),.mgc>.card,.mgc>.btn')){if(HRB.own(e))continue;const c=rbPal(i++);
      if(e.matches('.btn')){HRB.paint(e,c,'rbbtn');continue}
      HRB.paint(e,c,'rbcard');const f=e.firstElementChild,h=f&&(f.tagName==='B'||f.matches('.row')&&f.firstElementChild&&f.firstElementChild.tagName==='B')?f:null;
      if(h){e.classList.add('cbar');h.classList.add('cbarh')}}
    if(S.view==='templates')HRB.rows(m,'.list .li')}}
};
