const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const money=v=>"$"+v.toFixed(2);
const nice=s=>s.replace(/_/g," ").toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function toast(t){const el=$("toast");el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,1800);}

/* ================= STORE DATA ================= */
const S=window.SHOP;
// PRODUCT_IMAGES (product-images.js) wins; PRODUCT_FILES lists the files really in assets/products
const IMG=id=>(window.PRODUCT_IMAGES||{})[id]||(window.PRODUCT_FILES||{})[id]||`assets/products/${id}.jpg`;
function imgFail(el,id){ const exts=["jpg","jpeg","JPG","JPEG","png","webp"]; const i=+(el.dataset.try||0)+1; if(el.src.includes(`assets/products/${id}.`) && i<exts.length){ el.dataset.try=i; el.src=`assets/products/${id}.${exts[i]}`; } else { el.closest(".tile__media,.thumb,.qv__img")?.classList.add("no-img"); el.remove(); } }
const DEAL_DEP="Fan Shop", DEAL=0.10;
// Names cut short in the source data
const FIX={"Under Armour Girls' Toddler Spine Surge Runni":"Under Armour Girls' Toddler Spine Surge Running Shoe","Diamondback Women's Serene Classic Comfort Bi":"Diamondback Women's Serene Classic Comfort Bike",
  "adidas Youth Germany Black/Red Away Match Soc":"adidas Youth Germany Black/Red Away Match Soccer Jersey","Glove It Women's Mod Oval 3-Zip Carry All Gol":"Glove It Women's Mod Oval 3-Zip Carry All Golf Bag",
  "Bridgestone e6 Straight Distance NFL Carolina":"Bridgestone e6 Straight Distance NFL Carolina Panthers Golf Balls","Titleist Pro V1x High Numbers Personalized Go":"Titleist Pro V1x High Numbers Personalized Golf Balls",
  "Nike Men's Deutschland Weltmeister Winners Bl":"Nike Men's Deutschland Weltmeister Winners Black Tee","Bridgestone e6 Straight Distance NFL San Dieg":"Bridgestone e6 Straight Distance NFL San Diego Chargers Golf Balls",
  "Titleist Pro V1 High Numbers Personalized Gol":"Titleist Pro V1 High Numbers Personalized Golf Balls","Under Armour Women's Micro G Skulpt Running S":"Under Armour Women's Micro G Skulpt Running Shoe",
  "Bridgestone e6 Straight Distance NFL Tennesse":"Bridgestone e6 Straight Distance NFL Tennessee Titans Golf Balls","Nike Women's Free 5.0 TR FIT PRT 4 Training S":"Nike Women's Free 5.0 TR FIT PRT 4 Training Shoe",
  "Fitbit The One Wireless Activity & Sleep Trac":"Fitbit The One Wireless Activity & Sleep Tracker","Merrell Men's All Out Flash Trail Running Sho":"Merrell Men's All Out Flash Trail Running Shoe",
  "Merrell Women's Siren Mid Waterproof Hiking B":"Merrell Women's Siren Mid Waterproof Hiking Boot","Cleveland Golf Women's 588 RTX CB Satin Chrom":"Cleveland Golf Women's 588 RTX CB Satin Chrome Wedge",
  "Merrell Women's Grassbow Sport Waterproof Hik":"Merrell Women's Grassbow Sport Waterproof Hiking Shoe","Diamondback Boys' Insight 24 Performance Hybr":"Diamondback Boys' Insight 24 Performance Hybrid Bike",
  "Diamondback Girls' Clarity 24 Hybrid Bike 201":"Diamondback Girls' Clarity 24 Hybrid Bike 2014","Stiga Master Series ST3100 Competition Indoor":"Stiga Master Series ST3100 Competition Indoor Table Tennis Table"};
/* Store departments. The DataCo dataset files many products under the wrong department (porcelain crafts
   in Apparel, running shoes in Golf, golf clubs in Outdoors, a bike rack in Footwear), so the store sorts
   them by what they are. The dataset and the dashboard keep their original labels (origDep, cat). */
const STORE_DEPT={
  "Golf":[885,804,926,917,835,906,823,828,905,797,775,793,703,893,924,886,771,792,818,821,778,897,825,810,822,777,677,691,607,705,715,786,671,743,858,773,845,768,860,502,728,724,730,725],
  "Footwear":[191,627,403,116,44,276,282,249,278,273,37,251,646,359,258,78,666,647,19,625,652],
  "Apparel":[565,642,564,172,135,572,567,93,134,1350,1363,1357,1347],
  "Fitness":[365,24,306,295,305,35,364,303,311,127,208,60,226,235],
  "Fan Shop":[1014,1004,1073,957,977,981,982,1059],
  "Outdoors":[58,61,216],
  "Technology":[1349,1351,1352,1360,203],
  "Discs Shop":[1362,1354,1358,1348],
  "Book Shop":[1346],"Pet Shop":[1359],"Health and Beauty":[1356],
  "Home and Garden":[1353,1355,1361]
};
const DEPT_OF=new Map(Object.entries(STORE_DEPT).flatMap(([d,ids])=>ids.map(id=>[id,d])));
const P=S.products.map(([id,name,cat,dep,price,units],i)=>{const d=DEPT_OF.get(id)||dep; return {id,name:FIX[name]||name,cat,origDep:dep,dep:d,price,units,rank:i+1,deal:d===DEAL_DEP};});
const byId=new Map(P.map(p=>[p.id,p]));
const sale=p=>p.deal?Math.round(p.price*(1-DEAL)*100)/100:p.price;
const depCount={};P.forEach(p=>depCount[p.dep]=(depCount[p.dep]||0)+1);
const DEPS=["Golf","Footwear","Fitness","Apparel","Fan Shop","Technology","Discs Shop","Outdoors","Home and Garden","Health and Beauty","Pet Shop","Book Shop"];
const SHIP_ORDER=["Standard Class","Second Class","First Class","Same Day"];
const PROMISE={"Standard Class":"4 days","Second Class":"2 days","First Class":"1 day","Same Day":"same day"};
function typical(m){const [avg,sch,p25,p75]=S.ship[m]; if(m==="Same Day") return "same or next day"; return p25===p75?`about ${p25} day${p25>1?"s":""}`:`about ${p25} to ${p75} days`;}
const range=m=>{const [,,p25,p75]=S.ship[m]; return m==="Same Day"?[0,1]:[p25,p75];};

/* ================= PRODUCT CARD ================= */
function card(p,span="span-3"){
  return `<article class="tile prod ${span}">
    <button type="button" class="tile__media prod__open" data-qv="${p.id}" aria-label="Quick view: ${esc(p.name)}"><img src="${esc(IMG(p.id))}" alt="" loading="lazy" onerror="imgFail(this,${p.id})">${p.deal?`<span class="prod__off">10% off</span>`:""}<span class="prod__peek" aria-hidden="true">Quick view</span></button>
    <div class="prod__info"><span class="prod__dep">${esc(p.dep)}</span><h3 class="prod__name"><button type="button" class="prod__link" data-qv="${p.id}">${esc(p.name)}</button></h3></div>
    <div class="prod__row"><span class="prod__price">${money(sale(p))}${p.deal?` <s class="was">${money(p.price)}</s>`:""}</span><button class="btn btn--secondary prod__add" type="button" data-add="${p.id}" aria-label="Add ${esc(p.name)} to the cart">Add</button></div>
  </article>`;
}

/* ================= HOME ================= */
const DEPT_IMG={"Outdoors":"assets/departments/outdoors.jpg","Fitness":"assets/departments/fitness.jpg","Footwear":"assets/departments/footwear.jpg","Apparel":"assets/departments/apparel.jpg","Golf":"assets/departments/golf.jpg","Discs Shop":"assets/departments/discs-shop.jpg","Technology":"assets/departments/technology.jpg","Fan Shop":"assets/img/photo-f157791607-500.jpg","Health and Beauty":"assets/img/photo-f27587425-500.jpg","Pet Shop":"assets/img/photo-f114418769-500.jpg","Book Shop":"assets/img/photo-f113229533-500.jpg","Home and Garden":"assets/img/photo-f152886486-500.jpg"};
const CUT=new Set();
const DEPT_ORDER=DEPS;
$("deptRow").innerHTML=DEPT_ORDER.map(d=>`<a class="dept${CUT.has(d)?" dept--cut":""}" href="#shop" data-dep="${esc(d)}"><span class="dept__img"><img src="${DEPT_IMG[d]}" alt="" loading="lazy"></span><span class="dept__body"><span class="dept__name">${esc(d)}</span><span class="dept__count">${depCount[d]} product${depCount[d]===1?"":"s"}</span></span><span class="dept__go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></a>`).join("");
$("bestGrid").innerHTML=P.slice(0,8).map(p=>card(p)).join("");
$("dealGrid").innerHTML=P.filter(p=>p.deal).map(p=>card(p)).join("");

/* department carousel: the arrows scroll one page of cards */
(()=>{const row=$("deptRow"); const btns=document.querySelectorAll("[data-scroll]");
  const sync=()=>btns.forEach(b=>{b.disabled=+b.dataset.scroll<0?row.scrollLeft<=2:row.scrollLeft+row.clientWidth>=row.scrollWidth-2;});
  btns.forEach(b=>b.addEventListener("click",()=>row.scrollBy({left:+b.dataset.scroll*row.clientWidth*.9,behavior:calm()?"auto":"smooth"})));
  row.addEventListener("scroll",sync,{passive:true}); addEventListener("resize",sync); sync(); window.syncDepts=sync;})();

/* hero slideshow: arrows, dots, swipe; plays every 6 s, pauses on hover, focus and reduced motion */
(()=>{const root=$("slider"); const slides=[...root.querySelectorAll(".slide")]; const dots=[...root.querySelectorAll(".dot")]; let i=0, timer=null;
  function go(n){ i=(n+slides.length)%slides.length;
    slides.forEach((s,k)=>{const on=k===i; s.classList.toggle("is-on",on); s.setAttribute("aria-hidden",String(!on)); s.querySelectorAll("a,button").forEach(a=>on?a.removeAttribute("tabindex"):a.setAttribute("tabindex","-1"));});
    dots.forEach((d,k)=>{d.classList.toggle("is-on",k===i); d.setAttribute("aria-selected",String(k===i));}); }
  const play=()=>{stop(); if(!calm()) timer=setInterval(()=>go(i+1),6000);}; function stop(){clearInterval(timer);}
  root.querySelectorAll("[data-slide]").forEach(b=>b.addEventListener("click",()=>{go(i+ +b.dataset.slide); play();}));
  dots.forEach(d=>d.addEventListener("click",()=>{go(+d.dataset.to); play();}));
  root.addEventListener("mouseenter",stop); root.addEventListener("mouseleave",play); root.addEventListener("focusin",stop); root.addEventListener("focusout",play);
  let x0=null; root.addEventListener("touchstart",e=>{x0=e.touches[0].clientX;},{passive:true});
  root.addEventListener("touchend",e=>{if(x0===null)return; const dx=e.changedTouches[0].clientX-x0; if(Math.abs(dx)>40){go(i+(dx<0?1:-1)); play();} x0=null;});
  go(0); play();})();

/* ================= SHOP ================= */
let shopFilter="All", query="", sortBy="best";
function renderShop(){
  const chips=["All","Deals",...DEPS];
  $("chips").innerHTML=chips.map(c=>`<button type="button" class="chip ${c===shopFilter?"on":""}" data-chip="${esc(c)}" aria-pressed="${c===shopFilter}">${esc(c)}${c!=="All"&&c!=="Deals"?` <span class="chip__n">${depCount[c]}</span>`:""}</button>`).join("");
  const q=query.toLowerCase();
  let list=P.filter(p=>(shopFilter==="All"||(shopFilter==="Deals"?p.deal:p.dep===shopFilter)) && (!q||(p.name+" "+p.cat+" "+p.dep).toLowerCase().includes(q)));
  if(sortBy==="low") list=[...list].sort((a,b)=>sale(a)-sale(b));
  if(sortBy==="high") list=[...list].sort((a,b)=>sale(b)-sale(a));
  if(sortBy==="name") list=[...list].sort((a,b)=>a.name.localeCompare(b.name));
  const title=shopFilter==="All"?"All products":shopFilter==="Deals"?"Fan Shop sale":shopFilter;
  $("shopTitle").textContent=title; $("shopCrumb").textContent=title;
  $("resultCount").textContent=`${list.length} product${list.length===1?"":"s"}${q?` matching “${query}”`:""}`;
  $("plist").innerHTML=list.map(p=>card(p)).join("")||`<div class="empty span-12">No products match “${esc(query)}”. Try another word or pick All.</div>`;
}
$("q").addEventListener("input",e=>{query=e.target.value.trim(); shopFilter="All"; renderShop();});
$("sort").addEventListener("change",e=>{sortBy=e.target.value; renderShop();});

/* ================= QUICK VIEW ================= */
let qvId=null, qvN=1;
function openQV(id){
  const p=byId.get(+id); if(!p) return; qvId=p.id; qvN=1;
  const img=$("qvImg"); img.parentElement.classList.remove("no-img"); if(!img.isConnected) $("qvOff").before(img);
  img.src=IMG(p.id); img.alt=p.name; img.dataset.try=0; img.onerror=()=>imgFail(img,p.id);
  $("qvOff").hidden=!p.deal; $("qvDep").textContent=p.dep; $("qvName").textContent=p.name;
  $("qvPrice").innerHTML=`${money(sale(p))}${p.deal?` <s class="was">${money(p.price)}</s> <span class="qv__save">You save ${money(p.price-sale(p))}</span>`:""}`;
  $("qvFacts").innerHTML=`<div><dt>Department</dt><dd>${esc(p.dep)}</dd></div><div><dt>Best seller rank</dt><dd>#${p.rank} of ${P.length}</dd></div><div><dt>Units sold</dt><dd>${p.units.toLocaleString()}</dd></div>`;
  $("qvShip").textContent=`Free delivery. Standard Class typically arrives in ${typical("Standard Class").replace("about ","")}.`;
  $("qvQty").textContent=qvN; $("qv").showModal();
}
$("qvMinus").addEventListener("click",()=>{qvN=Math.max(1,qvN-1);$("qvQty").textContent=qvN;});
$("qvPlus").addEventListener("click",()=>{qvN=Math.min(20,qvN+1);$("qvQty").textContent=qvN;});
$("qvAdd").addEventListener("click",()=>{addToCart(qvId,qvN); $("qv").close();});
$("qv").addEventListener("click",e=>{ if(e.target===e.currentTarget||e.target.closest("[data-close]")) $("qv").close(); });

/* ================= DELIVERY ================= */
let estMode="Standard Class";
const fmt=d=>d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"});
function renderDelivery(){
  $("estOpts").innerHTML=SHIP_ORDER.map(m=>`<button type="button" role="radio" class="choice ${m===estMode?"on":""}" data-est="${m}" aria-checked="${m===estMode}"><b>${m}</b><span>Promised ${PROMISE[m]}</span></button>`).join("");
  const [a,b]=range(estMode); const t=new Date(); const d1=new Date(t), d2=new Date(t); d1.setDate(t.getDate()+a); d2.setDate(t.getDate()+b);
  const late=S.ship[estMode][0]>S.ship[estMode][1];
  $("estOut").innerHTML=`<p class="t-small muted">Order today, ${fmt(t)}</p><p class="est__dates">${a===b?`Arrives ${fmt(d1)}`:`Arrives ${fmt(d1)} to ${fmt(d2)}`}</p><p class="t-small ${late?"est__warn":"muted"}">${late?`Usually slower than its ${PROMISE[estMode]} promise.`:`Usually on time against its ${PROMISE[estMode]} promise.`}</p>`;
  const max=5;
  $("cmp").innerHTML=SHIP_ORDER.map(m=>{const [avg,sch]=S.ship[m]; return `<div class="cmp__row"><b>${m}</b><div class="cmp__bars"><div class="bar"><span class="bar__fill bar__fill--promise" style="--w:${Math.max(sch,.15)/max*100}%"></span><span class="bar__lab">Promised ${PROMISE[m]}</span></div><div class="bar"><span class="bar__fill" style="--w:${Math.max(avg,.15)/max*100}%"></span><span class="bar__lab">Actual ${typical(m)}</span></div></div></div>`;}).join("");
}

/* ================= CART ================= */
let cart=store.get("dataco-cart",{});
let ship="Standard Class", pay="Debit card", market="USCA";
const PAYS=["Debit card","Bank transfer","Cash","Online payment"];
const MARKETS=["USCA","LATAM","Europe","Pacific Asia","Africa"];
function saveCart(bump){store.set("dataco-cart",cart); const n=Object.values(cart).reduce((a,b)=>a+b,0); const c=$("cartCount"); c.textContent=n; c.hidden=!n;
  if(bump&&!calm()){c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");}}
function addToCart(id,n=1){cart[id]=(cart[id]||0)+n; saveCart(true); toast(n>1?`Added ${n} to cart`:"Added to cart");}
const cartItems=()=>Object.entries(cart).map(([id,q])=>({p:byId.get(+id),q})).filter(x=>x.p);
function renderCart(){
  const items=cartItems();
  if(!items.length){ $("cartOut").innerHTML=`<div class="box view--narrow"><p>Your cart is empty.</p><div class="btn-row"><a class="btn btn--primary" href="#shop" data-dep="All">Shop the store</a></div></div>`; return; }
  const sub=items.reduce((a,x)=>a+x.p.price*x.q,0), disc=items.reduce((a,x)=>a+(x.p.price-sale(x.p))*x.q,0), tot=sub-disc;
  $("cartOut").innerHTML=`<div class="cartgrid"><div class="stack-5">
    <div class="box">${items.map(({p,q})=>`<div class="line"><div class="thumb"><img src="${esc(IMG(p.id))}" alt="" onerror="imgFail(this,${p.id})"></div><div><div class="line__name">${esc(p.name)}</div><div class="t-small muted">${esc(p.dep)} · ${money(sale(p))} each</div></div>
      <div class="qty"><button type="button" data-q="${p.id}" data-d="-1" aria-label="One fewer">−</button><span>${q}</span><button type="button" data-q="${p.id}" data-d="1" aria-label="One more">+</button></div><b class="line__total">${money(sale(p)*q)}</b><button class="rm" type="button" data-rm="${p.id}">Remove</button></div>`).join("")}</div>
    <div class="box"><h2 class="box__title">Delivery</h2><div class="choices">${SHIP_ORDER.map(m=>`<button type="button" class="choice ${m===ship?"on":""}" data-ship="${m}" aria-pressed="${m===ship}"><b>${m}</b><span>Typically ${typical(m)}</span></button>`).join("")}</div>
      <h2 class="box__title">Ship to</h2><div class="chips">${MARKETS.map(x=>`<button type="button" class="chip ${x===market?"on":""}" data-market="${x}" aria-pressed="${x===market}">${x}</button>`).join("")}</div>
      <h2 class="box__title">Payment</h2><div class="chips">${PAYS.map(x=>`<button type="button" class="chip ${x===pay?"on":""}" data-pay="${x}" aria-pressed="${x===pay}">${x}</button>`).join("")}</div></div></div>
    <div class="box"><h2 class="box__title">Order summary</h2><div class="sum"><div><span>Subtotal</span><span>${money(sub)}</span></div><div><span>Discount${disc?" (Fan Shop Week)":""}</span><span>−${money(disc)}</span></div><div><span>Shipping (${ship})</span><span>Free</span></div><div class="sum__total"><span>Total</span><span>${money(tot)}</span></div></div>
      <button class="btn btn--primary place" type="button" id="placeBtn">Place the order</button><p class="t-small muted">Paying by ${pay.toLowerCase()}</p></div></div>`;
}
let lastOrder=null, pendingTrack=null;
/* Orders go to the Google Sheet set in config.js (see SETUP-NEW-ORDERS.md); the dashboard reads them from there.
   Each order is also kept in this browser (localStorage "dataco-orders"). If the sheet can't be reached,
   the order is saved here and sent the next time the site opens (syncLocalOrders, at the end of this file). */
const API=((window.DATACO_CONFIG||{}).ordersApiUrl||"").trim();
// Payment names as they appear in the DataCo dataset's "Type" column
const PAY_TYPE={"Debit card":"DEBIT","Bank transfer":"TRANSFER","Cash":"CASH","Online payment":"PAYMENT"};
/* text/plain avoids a CORS "preflight", which Apps Script can't answer. */
async function sendOrder(order){
  const r=await fetch(API,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(order)});
  const j=await r.json(); if(!j.ok) throw new Error(j.error||"Order not saved"); return j;
}
let placing=false;
async function placeOrder(){
  const items=cartItems(); if(!items.length||placing) return; placing=true;
  const btn=$("placeBtn"); if(btn){btn.disabled=true; btn.textContent="Placing the order…";}
  // the sheet and dashboard get the dataset's own category and department (cat, origDep)
  const lines=items.map(({p,q})=>({pid:p.id,name:p.name,cat:p.cat,dep:p.origDep,price:p.price,paid:sale(p),qty:q}));
  const total=Math.round(items.reduce((a,x)=>a+sale(x.p)*x.q,0)*100)/100;
  const mine=store.get("dataco-orders",[]);
  let id=Math.max(S.maxOrder,...mine.map(o=>+o.id||0))+1, synced=false;
  if(API){
    try{ const j=await sendOrder({market,ship,pay,payType:PAY_TYPE[pay],items:lines}); id=j.orderId; synced=true; }
    catch(err){ console.warn("Could not save order to Google Sheets:",err); toast("Saved on this device only (sheet not reachable)"); }
  }
  mine.push({id,d:new Date().toISOString().slice(0,10),ship,pay,market,n:items.reduce((a,x)=>a+x.q,0),total,items:lines,synced});
  store.set("dataco-orders",mine); cart={}; saveCart(); lastOrder=id; placing=false;
  document.querySelector("#tableauBox iframe")?.contentWindow?.postMessage({type:"dataco-orders-changed"},"*");
  $("thanks").textContent=`Thank you. Order ${id} is placed`; $("thanksSub").textContent=`${ship}, typically ${typical(ship)}. Total ${money(total)}, paid by ${pay.toLowerCase()}.`;
  location.hash="placed";
}

document.addEventListener("click",e=>{
  const v=e.target.closest("[data-qv]"); if(v){openQV(v.dataset.qv); return;}
  const a=e.target.closest("[data-add]"); if(a){addToCart(+a.dataset.add); a.textContent="Added"; a.classList.add("added"); setTimeout(()=>{a.textContent="Add";a.classList.remove("added");},1200); return;}
  const c=e.target.closest("[data-chip]"); if(c){shopFilter=c.dataset.chip; renderShop(); return;}
  const d=e.target.closest("[data-dep]"); if(d){shopFilter=d.dataset.dep; query=""; $("q").value=""; if(location.hash==="#shop") renderShop(); return;}
  const q=e.target.closest("[data-q]"); if(q){const id=q.dataset.q; cart[id]=(cart[id]||0)+(+q.dataset.d); if(cart[id]<=0) delete cart[id]; saveCart(); renderCart(); return;}
  const r=e.target.closest("[data-rm]"); if(r){delete cart[r.dataset.rm]; saveCart(); renderCart(); return;}
  const s=e.target.closest("[data-ship]"); if(s){ship=s.dataset.ship; renderCart(); return;}
  const m=e.target.closest("[data-est]"); if(m){estMode=m.dataset.est; renderDelivery(); $("estOpts").querySelector(`[data-est="${estMode}"]`)?.focus(); return;}
  const p=e.target.closest("[data-pay]"); if(p){pay=p.dataset.pay; renderCart(); return;}
  const mk=e.target.closest("[data-market]"); if(mk){market=mk.dataset.market; renderCart(); return;}
  if(e.target.closest("#placeBtn")) placeOrder();
  if(e.target.closest("#trackThis")) pendingTrack=lastOrder;
});

/* ================= TRACK ================= */
let ORD=null;
function loadOrders(cb){ if(window.ORDERS) return cb(); const s=document.createElement("script"); s.src="assets/orders.js"; s.onload=cb; s.onerror=()=>{$("trackOut").innerHTML=`<div class="box">Order history could not load. Check that assets/orders.js was uploaded with the site.</div>`;}; document.head.appendChild(s); }
function findOrder(id){
  const mine=store.get("dataco-orders",[]).find(o=>String(o.id)===String(id)); if(mine) return {mine:true,...mine};
  if(!window.ORDERS) return null;
  if(!ORD){ ORD=new Map(); for(const line of window.ORDERS.rows.split("\n")){ ORD.set(line.slice(0,line.indexOf(",")),line); } }
  const line=ORD.get(String(id)); if(!line) return null;
  const [oid,d,st,sm,ds,real,sch,n,tot,pay,place]=line.split(","); const L=window.ORDERS.lk; const [city,country]=place.split("|");
  return {id:oid,d,st:L.st[st],ship:L.sm[sm],ds:L.ds[ds],real:+real,sch:+sch,n:+n,total:+tot,pay:L.pay[pay],city,country};
}
/* Website orders live in the Google Sheet. The rows are fetched once and reused for a minute. */
let sheetCache=null, sheetAt=0;
async function sheetRows(){
  if(!API) return [];
  if(sheetCache&&Date.now()-sheetAt<60000) return sheetCache;
  try{ const j=await (await fetch(API,{cache:"no-store"})).json(); if(j.ok){ sheetCache=j.rows||[]; sheetAt=Date.now(); } }catch(e){}
  return sheetCache||[];
}
async function sheetOrderIds(){ return [...new Set((await sheetRows()).map(r=>+r["Order Id"]).filter(Boolean))].sort((a,b)=>a-b); }
async function findSheetOrder(id){
  const rows=(await sheetRows()).filter(r=>String(r["Order Id"])===String(id)); if(!rows.length) return null;
  const PAYN={DEBIT:"Debit card",TRANSFER:"Bank transfer",CASH:"Cash",PAYMENT:"Online payment"}; const r=rows[0];
  return {mine:true,id,d:String(r["order date (DateOrders)"]).split(" ")[0].replace(/^(\d+)\/(\d+)\/(\d{4})$/,(m,mo,da,y)=>`${y}-${mo.padStart(2,"0")}-${da.padStart(2,"0")}`),ship:r["Shipping Mode"],pay:PAYN[r["Type"]]||r["Type"],n:rows.reduce((a,x)=>a+(+x["Order Item Quantity"]||0),0),total:rows.reduce((a,x)=>a+(+x["Order Item Total"]||0),0)};
}
/* "Try an order" line: the newest website orders first, then a few from the DataCo history. */
async function renderTryLine(){
  const el=$("tryLine"); if(!el||el.dataset.done) return; el.dataset.done="1";
  const mine=store.get("dataco-orders",[]).map(o=>+o.id).filter(Boolean);
  const recent=[...new Set([...(await sheetOrderIds()),...mine])].sort((a,b)=>b-a).slice(0,3);
  const past=[77202,75939,68000,2];
  el.innerHTML="Try an order: "+recent.map(id=>`<button type="button" data-o="${id}">${id} <small>(new)</small></button>`).join("")+past.map(id=>`<button type="button" data-o="${id}">${id}</button>`).join("");
}
function track(id){
  id=String(id).replace(/\D/g,""); if(!id){$("trackOut").innerHTML=""; return;}
  $("ono").value=id; $("trackOut").innerHTML=`<div class="box t-small muted">Looking up order ${id}…</div>`;
  loadOrders(async()=>{
    let o=findOrder(id);
    if(!o&&API&&+id>S.maxOrder) o=await findSheetOrder(id);
    if(!o){ const ids=await sheetOrderIds(), mine=store.get("dataco-orders",[]).map(x=>+x.id).filter(Boolean), last=Math.max(S.maxOrder,...ids,...mine);
      $("trackOut").innerHTML=`<div class="box"><b>We couldn't find order ${esc(id)}.</b><p class="t-small muted">Past orders run from 1 to ${S.maxOrder}.${last>S.maxOrder?` Website orders run from ${S.maxOrder+1} to ${last}.`:""} Check the number on your confirmation and try again.</p></div>`; return; }
    let step, status, pill;
    if(o.mine){ step=1; status="Placed"; pill=["good","Payment received"]; }
    else {
      const st=o.st;
      if(st==="CANCELED"||st==="SUSPECTED_FRAUD"){ step=0; status=st==="CANCELED"?"Canceled":"On hold for review"; pill=["bad","Shipping canceled"]; }
      else if(["PENDING","PENDING_PAYMENT","PAYMENT_REVIEW"].includes(st)){ step=1; status=nice(st); pill=["warn","Awaiting payment"]; }
      else if(["PROCESSING","ON_HOLD"].includes(st)){ step=2; status=nice(st); pill=o.ds==="Late delivery"?["warn","Running late"]:["good",o.ds]; }
      else { step=4; status="Delivered"; pill=o.ds==="Late delivery"?["bad","Late delivery"]:["good",o.ds]; }
    }
    const days=o.mine?typical(o.ship):`${o.real} day${o.real===1?"":"s"} (promised ${o.sch})`;
    const steps=[["Placed",o.mine?"Payment received":"Order received"],["Processing","Packing"],["Shipped",o.ship],["Delivered",step===4?`After ${o.real} day${o.real===1?"":"s"}`:`Typically ${typical(o.ship)}`]];
    $("trackOut").innerHTML=`<div class="box tcard"><div class="tcard__top"><div><div class="t-small muted">Order ${esc(o.id)} · placed ${esc(o.d)}</div><h2 class="box__title">Status: ${esc(status)}</h2></div><span class="state state--${pill[0]}">${esc(pill[1])}</span></div>
      <div class="steps">${steps.map((s,i)=>`<div class="step ${i<step?"done":"todo"}"><b>${s[0]}</b><span>${esc(s[1])}</span></div>`).join("")}</div>
      <dl class="facts"><div><dt>Shipping</dt><dd>${esc(o.ship)}</dd></div><div><dt>${o.mine?"Typical time":"Shipping time"}</dt><dd>${esc(days)}</dd></div><div><dt>Payment</dt><dd>${esc(nice(o.pay))}</dd></div>
      <div><dt>Items</dt><dd>${o.n}</dd></div><div><dt>Total</dt><dd>${money(o.total)}</dd></div><div><dt>Destination</dt><dd>${o.mine?esc(o.market||"Your address"):esc(o.city+", "+o.country)}</dd></div></dl></div>`;
  });
}
$("trackForm").addEventListener("submit",e=>{e.preventDefault(); track($("ono").value);});
$("tryLine").addEventListener("click",e=>{const b=e.target.closest("[data-o]"); if(b) track(b.dataset.o);});

/* Self-contained dashboard: no Tableau service or build step required. */
function showTableau(){
 const box=$("tableauBox");if(box.dataset.loaded)return;
 const frame=document.createElement('iframe');
 frame.src='dashboard/index.html';frame.title='DataCo Supply Chain Dashboard';
 frame.style.cssText='width:100%;height:1300px;border:0;display:block;border-radius:16px;';
 window.addEventListener('message',event=>{
  if(event.source!==frame.contentWindow)return;
  if(location.protocol!=='file:' && event.origin!==location.origin)return;
  if(event.data?.type==='dataco-dashboard-height' && Number.isFinite(event.data.height))frame.style.height=Math.min(12000,Math.max(400,event.data.height))+'px';
 });
 box.replaceChildren(frame);box.dataset.loaded='1';
}

/* ================= ROUTER: one page at a time =================
   #home, #shop, #deals, #delivery, #track, #cart, #placed, #insights are pages;
   a hash naming a part of the home page (#departments, #best) opens Home and scrolls to it. */
const VIEWS=["home","shop","deals","delivery","track","cart","placed","insights"];
const TITLES={home:"DataCo: sports and outdoor gear shipped to 164 countries",shop:"Shop all products · DataCo",deals:"Fan Shop Week deals · DataCo",delivery:"Delivery options · DataCo",track:"Track an order · DataCo",cart:"Your cart · DataCo",placed:"Order placed · DataCo",insights:"Insights · DataCo"};
function route(){
  const h=location.hash.slice(1);
  let v=h.startsWith("insights")?"insights":h, part=null;
  if(!VIEWS.includes(v)){ part=h&&document.getElementById(h)&&$("home").contains(document.getElementById(h))?h:null; v="home"; }
  if(v==="placed"&&!lastOrder) v="home";
  VIEWS.forEach(x=>{const el=$(x); const on=x===v; el.hidden=!on; if(on&&!calm()){el.classList.remove("view-in"); void el.offsetWidth; el.classList.add("view-in");}});
  document.querySelectorAll("[data-nav]").forEach(a=>{ if(a.dataset.nav===v) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
  document.title=TITLES[v];
  if(v==="shop") renderShop();
  if(v==="cart") renderCart();
  if(v==="delivery") renderDelivery();
  if(v==="home") window.syncDepts?.();
  if(v==="track"&&pendingTrack){track(pendingTrack);pendingTrack=null;}
  if(v==="track") renderTryLine();
  document.body.classList.toggle("wide",v==="insights");
  if(v==="insights") showTableau();
  if(part) document.getElementById(part).scrollIntoView({behavior:calm()?"auto":"smooth"}); else window.scrollTo(0,0);
}
addEventListener("hashchange",route);

/* ================= SCROLL MOTION =================
   Cards and blocks rise into place as they scroll into view, a short wave across each row;
   the hero photo drifts slower than the page. Off under reduced motion. */
function initMotion(full=!calm()){
  if(!("IntersectionObserver" in window)||initMotion.done) return; initMotion.done=true;
  // full motion: rise, wave and parallax; with reduced motion asked for, a plain fade only
  document.documentElement.classList.add("rv-on", full?"rv-full":"rv-fade");
  const SEL=".prod,.dept,.perks li,.blk__head,.page-head,.promo,.est,.deliv__img,.cmp__row,.lead,.tcard,.okcard";   // not the cart's boxes or the chips: they re-draw on every click
  const io=new IntersectionObserver(es=>{for(const e of es){ if(!e.isIntersecting) continue; e.target.classList.add("rv-in"); io.unobserve(e.target);} },{rootMargin:"0px 0px -8% 0px",threshold:.08});
  function scan(root=document){
    root.querySelectorAll(SEL).forEach(el=>{
      if(el.dataset.rv) return; el.dataset.rv="1"; el.classList.add("rv");
      // stagger by position in its row: siblings of the same kind, 70 ms apart, at most 6 steps
      const sibs=[...el.parentElement.children].filter(x=>x.matches(SEL)); const i=sibs.indexOf(el);
      const cols=Math.max(1,Math.round(el.parentElement.clientWidth/Math.max(el.clientWidth,1))||1);
      el.style.setProperty("--rv-d",`${Math.min(i%cols,5)*70}ms`);
      io.observe(el);
    });
  }
  scan();
  new MutationObserver(ms=>{for(const m of ms) for(const n of m.addedNodes) if(n.nodeType===1){ if(n.matches?.(SEL)) scan(n.parentElement); else scan(n);} })
    .observe(document.querySelector("main"),{childList:true,subtree:true});
  // re-run for a page that was hidden when the page loaded
  addEventListener("hashchange",()=>requestAnimationFrame(()=>scan()));
  // hero parallax: the photo moves at 30% of the scroll while the slideshow is on screen
  if(!full) return;
  const slider=$("slider"); let tick=false;
  addEventListener("scroll",()=>{ if(tick) return; tick=true; requestAnimationFrame(()=>{ tick=false;
    if($("home").hidden) return; const r=slider.getBoundingClientRect(); if(r.bottom<0) return;
    slider.style.setProperty("--plx",`${Math.round(Math.min(Math.max(0,-r.top+104)*0.3,r.height*0.13))}px`); }); },{passive:true});
}
window.DataCoMotion=initMotion; initMotion();

saveCart(); route();

/* Orders saved on this device while the Google Sheet wasn't reachable are sent to the sheet the next time
   the site opens, one by one. Each is marked "sending" first and "synced" right after, so a reload or a second
   tab never sends the same order twice. Orders with missing prices can't be saved by the sheet: they are skipped. */
async function syncLocalOrders(){
  if(!API) return;
  const mine=store.get("dataco-orders",[]); let sent=0;
  for(const o of mine){
    if(!o||o.synced||!Array.isArray(o.items)||!o.items.length) continue;
    if(o.sending&&Date.now()-o.sending<120000) continue;
    // orders saved by the older version of the site used {id,q,sale}; convert them to the sheet's fields
    o.items=o.items.map(it=>it.pid!=null?it:{pid:it.id,name:it.name,cat:it.cat,dep:(byId.get(+it.id)||{}).origDep||it.dep,price:it.price,paid:it.sale,qty:it.q});
    const ok=o.items.every(it=>Number.isFinite(+it.price)&&+it.price>0&&Number.isFinite(+it.paid)&&+it.qty>=1&&it.pid!=null);
    if(!ok){o.synced=true; o.skipped=true; store.set("dataco-orders",mine); continue;}
    o.sending=Date.now(); store.set("dataco-orders",mine);
    try{
      const j=await sendOrder({market:o.market,ship:o.ship,pay:o.pay,payType:PAY_TYPE[o.pay]||"DEBIT",items:o.items});
      o.synced=true; o.sheetId=j.orderId; delete o.sending; sent++;
    }catch(err){ console.warn("Could not send saved order",o.id,"to Google Sheets:",err); delete o.sending; store.set("dataco-orders",mine); break; }
    store.set("dataco-orders",mine);
  }
  if(sent) toast(`${sent} saved order${sent===1?"":"s"} sent to the Google Sheet`);
}
syncLocalOrders();
