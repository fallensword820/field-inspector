/* ---------- Line at the top of each item in the report (Jacob 2027-01-01) ----------
   Set per template in Report design & layout: D.itW = thickness in points ('0' = none, the default), D.itC = hex color.
   With a line on, it takes the place of the thin gray lines under the item or its heading. The PDF, View report, the preview and Proofread & edit get it
   from CSS (.itl and --il, set by spCSS). In Word it is a one-point-high paragraph of its own: as a border on the heading, Word joins two headings in a row
   into one box and leaves the second line out. Sections printed as a table have lines of their own and don't get it. */
const ITL={W:[['0','None'],['1','Thin'],['2','Medium'],['3','Thick'],['4.5','Extra thick']],
  of(D){const w=parseFloat(D.itW);return {w:isNaN(w)?0:Math.max(0,Math.min(6,w)),c:/^[0-9a-f]{6}$/i.test(D.itC||'')?D.itC:'000000'}},
  css(D,u){const l=this.of(D);return l.w?`--il:calc(${l.w}*${u}) solid #${l.c};`:''},
  /* The opening tag of an item; ri = something prints beside the heading */
  tag(D,ri){return this.of(D).w?'<div class="ritem itl">':`<div class="ritem"${ri?' style="border-bottom:1px solid #d5dbe2;padding-bottom:var(--sp-l,4px)"':''}>`},
  word(X,D,before){const l=this.of(D);return l.w?[new X.Paragraph({spacing:{before,after:0,line:20,lineRule:X.LineRuleType.EXACT},keepNext:true,border:{bottom:{style:X.BorderStyle.SINGLE,size:Math.round(l.w*8),color:l.c.toUpperCase(),space:0}},children:[]})]:[]},
  card(D,seg){const l=this.of(D);return `<div class="card" id="dz-itline"><b>Line at the top of each item</b><div class="muted">A line across the page above every item (Gutters, Siding...), in the PDF and in Word. It takes the place of the thin gray lines. Sections printed as a table keep their own lines.</div>
   <div class="muted">Thickness</div>${seg('itW',this.W)}${l.w?`<div class="muted">Color</div>${palRow('bg','itln',l.c.toUpperCase())}`:''}</div>`}};
