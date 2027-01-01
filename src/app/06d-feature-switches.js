/* ---------- Extra features with an On/Off switch each (Jacob 2026-12-30): More > Features on or off ----------
   "Build 1-8 with on and off features in settings." OFF.feat {key:false} = off; missing = on. Shared by the whole office.
   Turning one off only hides it: what was typed is kept and comes back when it is turned on again.
   DEF: key, name, what it does, and opt() = the card with its own settings, shown while it is on. A new feature needs a line here, its card key in MG (06) and FEAT.on('key') where it draws. */
const FEAT={
  OPT:new Set(['book','bmatch','mlock','bsheet']),/* off until it is turned on, because it needs setting up, or Jacob asked for it */
  on(k){if(k==='mlock'&&LK.any())return true;const v=(OFF.feat||{})[k];return this.OPT.has(k)?v===true:v!==false},
  DEF:[
    ['attn','Needs attention list','One short list at the top of Home: website requests, past-due bills, unsigned agreements, access, quotes, call-backs.',()=>ATTN.setHTML()],
    ['ctf','Agent follow-up','Call-back dates, dated notes, and a list of agents who have gone quiet.',()=>CTF.setHTML()],
    ['src','How they found you','A row of buttons on bookings and quotes, a question on the website form, and a chart in Analytics.',()=>LSRC.setHTML()],
    ['card','Fuller client card','Quotes, balance owed and emails sent, on the client\'s card.',null],
    ['omw','“On my way” text','A button on today\'s bookings that writes the text with their name and your arrival time.',()=>OMW.setHTML()],
    ['rcpr','Receipt reading','Reads the store, date and total from a receipt photo for you to check. Works with no signal.',null],
    ['goal','Goals and last year','A yearly income goal, and this year next to last year, at the top of Analytics.',null],
    ['lic','License and insurance reminders','Warns you before a license, insurance policy or certificate runs out.',()=>LICR.setHTML()],
    ['book','Online booking','A page where people pick an open time. It goes on hold on your calendar and you call to confirm.',()=>WEB.setHTML()],
    ['bmatch','Match my bank statement','Checks that each bank or card statement adds up to the cent, and that every line matches something in your books or has a reason. Open it from Bookkeeping and taxes.',null],
    ['mlock','Lock a month','Once a month is finished, its payments, prices, expenses and mileage can\'t be added to, changed or deleted. Only an owner or manager can unlock it, with a PIN and a reason. Open it from Bookkeeping and taxes.',null],
    ['bsheet','Balance sheet','What the business owns, what it owes, and the owners\' equity on any date, as a draft for your accountant. Needs "Match my bank statement" on too. Open it from Bookkeeping and taxes.',null]],
  async set(k,on){if(k==='mlock'&&!on&&!await LK.off())return;const a={...(OFF.feat||{})};if(on!==this.OPT.has(k))delete a[k];else a[k]=on;OFF.feat=a;await saveOff()},
  setHTML(){return `<!--§feat--><div class="card" id="st-feat"><b>Features on or off</b><div class="muted">For the whole office. Turning one off hides it and keeps what you typed.</div>
     ${this.DEF.map(([k,t,d])=>`<label class="abck ftck"><input type="checkbox" data-feat="${k}"${this.on(k)?' checked':''}><span><b>${t}</b><span class="muted" style="display:block">${d}</span></span></label>`).join('')}</div>
     ${this.DEF.map(([k,,,opt])=>`<!--§ft${k}-->${opt&&this.on(k)?opt():''}`).join('')}<!--§ftend-->`}};
$app.addEventListener('change',async e=>{const k=(e.target.dataset||{}).feat;if(!k||!can('office'))return;await FEAT.set(k,e.target.checked);MGIDX=null;await rerender()});
