/* ---------- Photos on their own page (Jacob 2027-01-02) ----------
   A button in the Section photos card of an inspection (s.phOwn): every photo of the section that is not in a header spot prints on a page of its own
   after the section, also when there is room under the text, and the next section starts a new page. Up to 6 per page, like other photo pages.
   PHL.split (12d) moves the photos, so the PDF, Word and the previews agree. It wins over the packs of the template. */
const OWNP={
  n:(s,D)=>secAllPh(hpStrip(prnSec(s),D)).length,
  /* Does section k start a new page: its own setting, or the section before it has photos on their own page */
  np(insp,k,D){const b=insp.sections[k-1];return secNP(insp.sections[k],D)||!!(b&&b.phOwn&&this.n(b,D))},
  btn:s=>`<button type="button" class="btn small phown${s.phOwn?' on':''}" data-a="phown" aria-pressed="${!!s.phOwn}">${s.phOwn?'&#10003; ':''}Photos on their own page</button>`,
  msg(s,D){const n=this.n(s,D);return `<div class="secroom" aria-live="polite"><div class="roommsg yes">&#10003; ${!n?'Photos you add print':n===1?'The photo prints':n===2?'Both photos print':'All '+n+' photos print'} on ${n>PHL.PER?'pages of their own':n===1?'its own page':'their own page'}.</div></div>`}};
