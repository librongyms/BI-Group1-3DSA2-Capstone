/* ================= CHRISTMAS GIFT FINDER =================
   Five quick questions, then the store's products are ranked with DataCo sales data (assets/gift-data.js):
   how well each product sells, how much more it sells in November and December, and how often it arrived on time.
   Every recommendation lists why it was picked. Answers are logged in this browser (localStorage "dataco-gift-quiz")
   so the Insights dashboard can show what gift shoppers look for (Gift Finder tab).
   Uses app.js globals: $, esc, money, P, byId, sale, IMG, imgFail, S, SHIP_ORDER, range, addToCart, ship, store, toast, VIEWS, TITLES, route. */
(()=>{
const G=window.GIFT_DATA||{p:{},meta:{lines:180519,onTime:.452}};
const stat=id=>G.p[id]||[0,0,G.meta.onTime,null,0];
const LOG="dataco-gift-quiz";
/* Quizzes also go to the Google Sheet in config.js (GiftQuiz tab), so quizzes taken on any phone show on the dashboard.
   Each quiz has its own id; sending it again (after a cart add) updates the same row. If the sheet can't be reached,
   the quiz stays in this browser and is sent the next time the site opens. */
const newId=()=>Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10);
let quizSending=false, quizAgain=false;
async function syncQuizzes(){
  if(!API) return; if(quizSending){quizAgain=true; return;} quizSending=true; quizAgain=false;
  try{ const log=store.get(LOG,[]);
    for(const e of log){ if(!e.id) e.id=newId(); if(e.synced===e.added.length) continue;
      try{ await sendOrder({type:"quiz",...e}); e.synced=e.added.length; store.set(LOG,log); }   // sendOrder posts JSON to the sheet (app.js)
      catch(err){ console.warn("Gift quiz not sent to the sheet yet:",err); store.set(LOG,log); break; } }
  } finally { quizSending=false; if(quizAgain) syncQuizzes(); }
}

const Q=[
 {k:"who",q:"Who is the gift for?",opts:[["him","Him","Partner, dad, brother or a friend"],["her","Her","Partner, mom, sister or a friend"],["kid","A kid or teen","Ages 3 to 17"],["santa","Secret Santa","Coworker or classmate, no size to guess"],["me","Myself","You earned it this year"]]},
 {k:"budget",q:"What is your budget?",opts:[["25","Under $25","Stocking stuffers"],["50","$25 to $50","Secret Santa range"],["150","$50 to $150","A proper present"],["400","$150 to $400","The main gift"],["big","$400 and up","Go big this year"]]},
 {k:"likes",q:"What are they into?",sub:"Pick up to 3.",multi:3,opts:[["golf","Golf"],["run","Running and fitness"],["out","Outdoors and water"],["style","Clothes and team colors"],["tech","Tech and gadgets"],["home","Home, music and hobbies"],["any","Not sure, surprise me"]]},
 {k:"when",q:"When does it need to arrive?",opts:[["xmas","Before Christmas Eve","By December 24"],["ny","Before New Year's Eve","By December 31"],["any","No rush","A late gift is fine"]]},
 {k:"style",q:"What kind of gift?",opts:[["safe","A sure thing","What most shoppers already buy"],["season","A festive pick","Sells more in November and December"],["wow","A big wow","The top of your budget"]]}
];
const BUDGET={"25":[0,25,"under $25"],"50":[25,50,"$25 to $50"],"150":[50,150,"$50 to $150"],"400":[150,400,"$150 to $400"],"big":[400,Infinity,"$400 and up"]};
const LIKE_NAME=Object.fromEntries(Q[2].opts.map(([k,t])=>[k,t]));
const WHO_NAME={him:"him",her:"her",kid:"a kid or teen",santa:"Secret Santa",me:"yourself"};

/* what each interest covers: store departments plus a few words in the product name */
const LIKE={
 golf:p=>p.dep==="Golf",
 run:p=>p.dep==="Fitness"||p.dep==="Footwear",
 out:p=>p.dep==="Fan Shop"||p.dep==="Outdoors"||/Hiking|Trail|Backpack|Kayak|Hammock|Bike/.test(p.name),
 style:p=>p.dep==="Apparel"||/Polo|Tee\b|T-Shirt|Shorts|Jersey|Dress|Sock|Team Golf|NFL/.test(p.name),
 tech:p=>p.dep==="Technology"||/GPS|Watch|Tracker|Monitor|Camera|Rangefinder|Fitbit|GoPro|Laptop/.test(p.name),
 home:p=>["Discs Shop","Book Shop","Home and Garden","Pet Shop","Health and Beauty"].includes(p.dep)
};
const isKid=p=>/Kids'|Youth|Boys'|Girls'|Toddler|Baby|Children's|^Toys$/i.test(p.name);
const sized=p=>p.dep==="Apparel"||p.dep==="Footwear"||/Polo|Shorts|Dress|Shoe|Glove\b/.test(p.name);
const NOT_FOR_KIDS=new Set([1004]);            // gun safe

/* department best-seller rank, for the "why" list */
const depRank=new Map(); {const g={}; P.forEach(p=>(g[p.dep]=g[p.dep]||[]).push(p)); Object.values(g).forEach(list=>list.sort((a,b)=>b.units-a.units).forEach((p,i)=>depRank.set(p.id,i+1)));}
const clamp=v=>Math.max(0,Math.min(1,v));

/* ---------- delivery: which option gets it there in time ---------- */
function deadline(when){
  if(when==="any") return null;
  const t=new Date(); t.setHours(0,0,0,0);
  const d=new Date(t.getFullYear(),11,when==="xmas"?24:31);
  return {date:d,days:Math.round((d-t)/864e5),label:when==="xmas"?"Christmas Eve":"New Year's Eve"};
}
const fmtDay=d=>d.toLocaleDateString("en-US",{month:"short",day:"numeric"});
function shipPlan(when){
  const dl=deadline(when); if(!dl) return {mode:"Standard Class",text:"No deadline, so Standard Class is fine. It is free and arrives in about "+range("Standard Class").join(" to ")+" days."};
  if(dl.days<0) return {mode:"Same Day",late:true,text:`${dl.label} has passed this year. Same Day is the fastest option.`};
  // slowest option whose usual worst case (75th percentile of past orders) still fits; Standard Class is the most reliable in the data
  for(const m of SHIP_ORDER){ const [,hi]=range(m); if(hi<=dl.days){ const by=new Date(dl.date); by.setDate(by.getDate()-hi);
    return {mode:m,text:`Choose <b>${m}</b> (free). Past orders took ${range(m).join(" to ")} days, so it arrives before ${dl.label} if you order by <b>${fmtDay(by)}</b>. ${dl.days} days to go.`}; } }
  return {mode:"Same Day",late:true,text:`Only ${dl.days} day${dl.days===1?"":"s"} to ${dl.label}. Choose <b>Same Day</b> delivery.`};
}

/* ---------- the ranking ---------- */
const WEIGHTS={safe:{pop:.55,hol:.2,ont:.25,top:0},season:{pop:.3,hol:.5,ont:.2,top:0},wow:{pop:.35,hol:.15,ont:.15,top:.35}};
function rank(a){
  const [lo,hi]=BUDGET[a.budget]; const likes=(a.likes||[]).filter(x=>x!=="any");
  const w={...WEIGHTS[a.style]}; if(a.when!=="any"){ w.ont+=.1; } const wsum=w.pop+w.hol+w.ont+w.top;
  const scored=P.map(p=>{
    const [units,orders,ont,lift]=stat(p.id), price=sale(p);
    const part={pop:1-(p.rank-1)/(P.length-1), hol:lift==null?.45:clamp((lift-.6)/1), ont:clamp((ont-.35)/.2), top:hi===Infinity?clamp((price-lo)/1600):clamp((price-lo)/(hi-lo||1))};
    let fit=0; const why=[], miss=[];
    // budget
    if(price>=lo&&price<=hi) why.push(`Fits your ${BUDGET[a.budget][2]} budget`);
    else if(price>hi&&price<=hi*1.2) {fit-=.12; miss.push(`A little over budget (${money(price)})`);}
    else fit-=.6;
    // interests
    if(likes.length){ const hit=likes.filter(k=>LIKE[k](p)); if(hit.length) why.push(`Matches: ${hit.map(k=>LIKE_NAME[k]).join(", ")}`); else fit-=.35; }
    // who it is for
    if(a.who==="him"&&/Women's|Girls'|dresses/i.test(p.name)) fit-=.5;
    if(a.who==="her"&&/Men's|Boys'/.test(p.name)) fit-=.5;
    if(a.who==="kid"){ if(NOT_FOR_KIDS.has(p.id)) fit-=1; else if(isKid(p)){fit+=.25; why.push("Made for kids");} else if(/Men's|Women's/.test(p.name)) fit-=.15; }
    if(a.who==="santa"){ if(sized(p)) fit-=.2; else why.push("No size to guess"); }
    if(a.who!=="me"&&a.who!=="santa"&&!sized(p)&&why.length<3) why.push("No size to guess");
    // what the data says
    const data=[];
    data.push(p.rank<=20?`#${p.rank} best seller in the store, ${units.toLocaleString()} sold`:`#${depRank.get(p.id)} best seller in ${p.dep}, ${units.toLocaleString()} sold`);
    if(lift!=null&&lift>=1.1) data.push(`Sells ${Math.round((lift-1)*100)}% more in Nov and Dec than in a usual month`);
    if(ont>=G.meta.onTime+.02) data.push(`Arrived on time in ${Math.round(ont*100)}% of orders (store: ${Math.round(G.meta.onTime*100)}%)`);
    if(p.deal) data.push("10% off this week (Fan Shop Week)");
    const base=(w.pop*part.pop+w.hol*part.hol+w.ont*part.ont+w.top*part.top)/wsum;
    return {p,part,w,wsum,score:base+fit,base,why:[...data,...why].slice(0,4),miss};
  }).sort((x,y)=>y.score-x.score);
  // no more than 2 of the same brand in one department (no wall of putter grips),
  // and with no interest picked, no more than 3 from one department
  const seen={}, perDep={}, out=[];
  for(const r of scored){ const key=r.p.dep+"|"+r.p.name.split(" ")[0]; if((seen[key]||0)>=2) continue; if(!likes.length&&(perDep[r.p.dep]||0)>=3) continue;
    seen[key]=(seen[key]||0)+1; perDep[r.p.dep]=(perDep[r.p.dep]||0)+1; out.push(r); if(out.length===6) break; }
  return out;
}

/* ---------- quiz UI ---------- */
let step=0, ans={}, picks=[], plan=null, logIdx=-1;
function renderQ(){
  const q=Q[step], cur=ans[q.k], multi=q.multi;
  $("giftQuiz").hidden=false; $("giftResults").hidden=true; document.querySelector(".gift-hero").hidden=false;
  $("giftQuiz").innerHTML=`<div class="gq__prog" aria-hidden="true">${Q.map((_,i)=>`<span class="${i<step?"done":i===step?"on":""}"></span>`).join("")}</div>
    <p class="t-small muted">Question ${step+1} of ${Q.length}</p>
    <h2 class="gq__q" id="gqTitle" tabindex="-1">${esc(q.q)}</h2>${q.sub?`<p class="t-small muted">${esc(q.sub)}</p>`:""}
    <div class="gq__opts" role="${multi?"group":"radiogroup"}" aria-labelledby="gqTitle">${q.opts.map(([v,t,s])=>{const on=multi?(cur||[]).includes(v):cur===v; return `<button type="button" class="choice gq__opt ${on?"on":""}" data-ga="${v}" ${multi?`aria-pressed="${on}"`:`role="radio" aria-checked="${on}"`}><b>${esc(t)}</b>${s?`<span>${esc(s)}</span>`:""}</button>`;}).join("")}</div>
    <div class="btn-row gq__nav">${step?`<button type="button" class="btn btn--secondary" data-gnav="-1">Back</button>`:""}${multi?`<button type="button" class="btn btn--primary" data-gnav="1" ${(cur||[]).length?"":"disabled"}>Next</button>`:""}</div>`;
  $("gqTitle").focus({preventScroll:true});
}
function choose(v){
  const q=Q[step];
  if(q.multi){ let cur=ans[q.k]||[]; if(v==="any") cur=cur.includes("any")?[]:["any"]; else { cur=cur.filter(x=>x!=="any"); cur=cur.includes(v)?cur.filter(x=>x!==v):cur.length<q.multi?[...cur,v]:cur; } ans[q.k]=cur; renderQ(); return; }
  ans[q.k]=v; setTimeout(next,160); renderQ();
}
function next(){ if(step<Q.length-1){step++; renderQ();} else showResults(); }

function showResults(){
  picks=rank(ans); plan=shipPlan(ans.when);
  // log the answers for the dashboard
  const log=store.get(LOG,[]); log.push({id:newId(),synced:-1,t:new Date().toISOString(),who:ans.who,budget:ans.budget,likes:ans.likes,when:ans.when,style:ans.style,picks:picks.map(r=>r.p.id),names:Object.fromEntries(picks.map(r=>[r.p.id,r.p.name])),added:[]});
  store.set(LOG,log.slice(-1000)); logIdx=Math.min(log.length,1000)-1; syncQuizzes();
  document.querySelector("#tableauBox iframe")?.contentWindow?.postMessage({type:"dataco-gift-quiz-changed"},"*");
  const likes=(ans.likes||[]).filter(x=>x!=="any").map(k=>LIKE_NAME[k].toLowerCase());
  $("giftQuiz").hidden=true; document.querySelector(".gift-hero").hidden=true; const R=$("giftResults"); R.hidden=false;
  const seg=(r,k,cls,label)=>{const v=r.w[k]*r.part[k]/r.wsum*100; return v>0.5?`<span class="gs__seg ${cls}" style="width:${v}%" title="${label}: ${Math.round(v)} points"></span>`:"";};
  R.innerHTML=`<div class="gr__head"><div><p class="eyebrow">Your gift shortlist</p><h2 class="gr__title" tabindex="-1" id="grTitle">6 gifts for ${esc(WHO_NAME[ans.who])}, ${esc(BUDGET[ans.budget][2])}${likes.length?`, into ${esc(likes.join(", "))}`:""}</h2></div>
      <div class="btn-row"><button type="button" class="btn btn--secondary" data-gnav="restart">Start over</button></div></div>
    <div class="gr__ship ${plan.late?"gr__ship--late":""}"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg><p>${plan.text}</p></div>
    <div class="grid gr__grid">${picks.map((r,i)=>{const p=r.p, sc=Math.round(Math.max(0,Math.min(1,r.score))*100); return `<article class="tile prod gift span-4">
      <button type="button" class="tile__media prod__open" data-qv="${p.id}" aria-label="Quick view: ${esc(p.name)}"><img src="${esc(IMG(p.id))}" alt="" loading="lazy" onerror="imgFail(this,${p.id})"><span class="gift__no">${i+1}</span>${p.deal?`<span class="prod__off">10% off</span>`:""}</button>
      <div class="gift__body">
        <div class="prod__info"><span class="prod__dep">${esc(p.dep)}</span><h3 class="prod__name"><button type="button" class="prod__link" data-qv="${p.id}">${esc(p.name)}</button></h3></div>
        <div class="gs"><div class="gs__top"><span>Gift score</span><b>${sc}</b></div><div class="gs__bar" role="img" aria-label="Gift score ${sc} of 100">${seg(r,"pop","gs--pop","Sales")}${seg(r,"hol","gs--hol","Holiday demand")}${seg(r,"ont","gs--ont","On-time delivery")}${seg(r,"top","gs--top","Budget fit")}</div></div>
        <p class="t-label gift__whyh">Why we picked it</p>
        <ul class="gift__why">${r.why.map(x=>`<li>${esc(x)}</li>`).join("")}${r.miss.map(x=>`<li class="miss">${esc(x)}</li>`).join("")}</ul>
        <div class="prod__row"><span class="prod__price">${money(sale(p))}${p.deal?` <s class="was">${money(p.price)}</s>`:""}</span><button class="btn btn--primary" type="button" data-gadd="${p.id}">Add to cart</button></div>
      </div></article>`;}).join("")}</div>
    <div class="gs__legend t-small"><span><i class="gs--pop"></i>Sales</span><span><i class="gs--hol"></i>Holiday demand</span><span><i class="gs--ont"></i>On-time delivery</span>${ans.style==="wow"?`<span><i class="gs--top"></i>Top of budget</span>`:""}</div>
    <details class="gr__how"><summary>How the ranking works</summary>
      <p>Every one of the store's ${P.length} products gets a gift score from ${G.meta.lines.toLocaleString()} DataCo order lines (${G.meta.from} to ${G.meta.to}):</p>
      <ul><li><b>Sales</b>: its best-seller rank by units sold.</li><li><b>Holiday demand</b>: its average units in a November or December month compared with its usual month.</li><li><b>On-time delivery</b>: the share of its orders that arrived on time.</li>${ans.style==="wow"?"<li><b>Top of budget</b>: how close the price is to the top of your budget.</li>":""}</ul>
      <p>Your answers set the weights (a festive pick leans on holiday demand, a deadline adds weight to on-time delivery) and remove products that miss the budget, interests or person. No more than 2 products of one brand per department make the list, so you see a real choice.</p></details>`;
  $("grTitle").focus({preventScroll:true}); window.scrollTo(0,0);
}

/* ---------- events ---------- */
document.addEventListener("click",e=>{
  const o=e.target.closest("[data-ga]"); if(o){choose(o.dataset.ga); return;}
  const n=e.target.closest("[data-gnav]"); if(n){ const v=n.dataset.gnav; if(v==="restart"){step=0; ans={}; renderQ();} else if(v==="-1"){step=Math.max(0,step-1); renderQ();} else next(); return; }
  const a=e.target.closest("[data-gadd]"); if(a){ const id=+a.dataset.gadd;
    if(plan) ship=plan.mode;                 // the cart opens with the delivery option that makes the deadline
    addToCart(id); toast(plan&&ans.when!=="any"?`Added. Delivery set to ${plan.mode}`:"Added to cart");
    const log=store.get(LOG,[]); const entry=log[logIdx]; if(entry&&!entry.added.includes(id)){entry.added.push(id); store.set(LOG,log); syncQuizzes();}
    a.textContent="Added"; a.classList.add("added"); setTimeout(()=>{a.textContent="Add to cart"; a.classList.remove("added");},1400); }
});

/* ---------- page: #gifts ---------- */
VIEWS.push("gifts"); TITLES.gifts="Christmas gift finder · DataCo";
function enter(){ if(location.hash!=="#gifts") return; if(!$("giftQuiz").innerHTML||$("giftResults").hidden) renderQ(); }
addEventListener("hashchange",enter);
if(location.hash==="#gifts"){ route(); enter(); }
window.DataCoGifts={rank,shipPlan};
syncQuizzes();   // send any quiz saved while offline
})();
