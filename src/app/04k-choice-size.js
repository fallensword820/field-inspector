/* ---------- Size of the choice buttons in an inspection (Jacob 2026-12-28) ----------
   The buttons an item's rows are picked with (Location, Covering, Condition...). 100% is the size they had before; 125% is the default.
   Kept per device, on top of "Size of text and buttons". The CSS is .chz in 00-page.html, which multiplies by --chz. */
const CHZ={sizes:[100,110,125,150,175],
  get(){const z=+localGet('chipsz');return this.sizes.includes(z)?z:125},
  apply(){document.documentElement.style.setProperty('--chz',CHZ.get()/100)},
  html(){const z=this.get();return `<b style="margin-top:10px">Choice buttons in an inspection</b><div class="muted">The buttons you tap in each row of an item, like Location or Condition. 100% is the old size.</div>
   <div class="seg" role="group" aria-label="Size of the choice buttons">${this.sizes.map(x=>`<button type="button" class="${x===z?'on':''}" data-chz="${x}" aria-pressed="${x===z}">${x}%</button>`).join('')}</div>
   <div class="qchips chz" aria-hidden="true" style="margin-top:4px;pointer-events:none"><span class="muted" style="align-self:center;font-weight:600">Example:</span><span class="qchip">Garage</span><span class="qchip on">Utility Room</span><span class="qchip">Basement</span></div>`}};
CHZ.apply();
$app.addEventListener('click',async e=>{const b=e.target.closest('[data-chz]');if(!b)return;localSet('chipsz',b.dataset.chz);CHZ.apply();await rerender()});
