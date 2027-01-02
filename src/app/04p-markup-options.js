/* ---------- Photo mark-up: colors and thickness (Jacob 2027-01-02) ----------
   The color buttons are a palette like the others (PAL.mark, palRow in 05): add with the wheel or RGB, remove with Edit colors, synced and in backups.
   Thickness is for arrows, circles, boxes and drawing. Every mark keeps its own color and width (m.c, m.w), so changing these never touches marks already made.
   The color and thickness last used are remembered on each device. openMarkup and drawMark are in 11. */
const MKOPT={COLS:[['#ff2d2d','Red'],['#ffd400','Yellow'],['#ffffff','White'],['#2f8cff','Blue'],['#000000','Black']],
  /* times the normal width, name, line width on the button */
  WIDE:[[.6,'Thin',2],[1,'Normal',4],[2,'Thick',8],[3.2,'Extra thick',13]],
  label:v=>(MKOPT.COLS.find(c=>c[0]===v)||[,v.toUpperCase()])[1],
  /* the color to draw with: this one, or the last one used, as long as it is still among the buttons */
  color:c=>[c,localGet('mkcol'),PAL.mark[0]].find(x=>x&&PAL.mark.includes(x))||'#ff2d2d',
  wide:()=>{const w=+localGet('mkwide');return MKOPT.WIDE.some(x=>x[0]===w)?w:1},
  wideHTML:on=>MKOPT.WIDE.map(([k,l,w])=>`<button type="button" class="mkw${k===on?' on':''}" data-wide="${k}" aria-pressed="${k===on}" title="${l}" aria-label="${l} lines"><svg width="28" height="18" aria-hidden="true"><line x1="7" y1="9" x2="21" y2="9" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/></svg></button>`).join(''),
  /* how light a color is, 0 to 1 */
  lum:c=>{const n=parseInt(String(c).slice(1),16)||0;return ((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)/255}};
