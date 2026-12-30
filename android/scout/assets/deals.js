'use strict';
const cash=v=>'₹'+Number(v).toLocaleString('en-IN',{maximumFractionDigits:2});
const etime=t=>{
 const d=new Date(t);
 if(!t||isNaN(d.getTime()))return '';
 return d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'});
};
const storeNames=['Amazon','Flipkart','Croma','Reliance Digital','Myntra','PriceBefore'];
function shops(q){
 const k=enc(q);
 const urls=['www.amazon.in/s?k='+k,'www.flipkart.com/search?q='+k,'www.croma.com/searchB?q='+k+'%3Arelevance','www.reliancedigital.in/search?q='+k,'www.myntra.com/'+enc(q.toLowerCase().replace(/\s+/g,'-')),'www.pricebefore.com/search/?q='+k];
 return `<div class="cloud">${urls.map((u,i)=>ext(u,storeNames[i]+ic('arrow-up-right',15),'chip')).join('')}</div>`;
}
function deals(){
 return pageTop('Price check',ib('open','history','Recent searches','recent'),false)+pad(
 `<p class="intro">Compare offers in India. Add a model number or a budget for closer matches.</p>${search('deals')}<p class="hint">Product searches use the Scoopdeals India feed.</p>`+
 sec('Try a search')+`<div class="cloud">${['Earbuds under ₹2,000','Shoes','Smartwatch','Headphones','Power bank','Laptop'].map(q=>btn('shop',q,q,'chip')).join('')}</div>`+
 sec('At checkout')+list([row('calc','','calculator','Compare final prices','Include delivery, fees and coupons'),out('www.pricebefore.com/','history','Price history','Paste the store link on PriceBefore'),out('buyhatke.com/','tag','Buyhatke','Check a listing for other offers')])+
 sec('Before you buy')+note('Use the same model, size and warranty. A bigger percentage off the list price can still mean a higher bill.')+
 sec('Store offers')+list([out('www.amazon.in/deals','shopping-bag','Amazon India'),out('www.flipkart.com/offers-list','shopping-bag','Flipkart')]));
}
function cleanDeal(d){
 if(!d||!d.title||!(Number(d.price)>0)||!isFinite(Number(d.price))||!/^https:\/\/scoopdeals\.in\/p\/[a-zA-Z0-9_%/.-]+$/.test(d.url))return null;
 const o=Number(d.percent_off);
 return {title:String(d.title).slice(0,280),url:d.url,price:Number(d.price),off:o>0&&o<=100?o:0,was:String(d.list_price||''),store:String(d.store||'Store').slice(0,50),checked:etime(d.price_history_checked),posted:etime(d.posted)};
}
function cardPrice(d,i){
 return `<div class="card deal"><div class="between"><strong>${e(d.store)}</strong>${d.off?pill(d.off+'% off'):''}</div>
 <h3>${e(d.title)}</h3><div class="price">${cash(d.price)} <s>${e(d.was)}</s></div>
 <small>${d.checked?'History checked '+e(d.checked)+' · ':''}${d.posted?'Posted '+e(d.posted):'Date unavailable'}</small>
 <div class="between">${ext(d.url,'View deal '+ic('arrow-up-right',16),'source')}${btn('addPrice',i,S.cart&&S.cart.some(x=>x.url===d.url)?'View totals':ic('plus',15)+'Compare','soft')}</div></div>`;
}
function rank(arr,query,sort){
 const {name,max}=product(query);
 const all=arr.filter(d=>!max||d.price<=max);
 let hits=[],extra=[];
 all.forEach(d=>(related(d.title,name)?extra:hits).push(d));
 const cmp=sort==='price'?((a,b)=>a.price-b.price||b.off-a.off):((a,b)=>b.off-a.off||a.price-b.price);
 hits.sort(cmp);extra.sort(cmp);return {hits,extra};
}
async function loadResults(s,more=false){
 if(s.waiting||s.p!=='results')return;
 s.waiting=true;s.error='';
 if(!more){s.items=[];s.cursor='';s.extra=false;}
 if(S===s)draw(true);
 const prod=product(s.q), param='?q='+enc(prod.name)+'&sort='+(s.sort==='price'?'price':'off');
 async function request(store,cursor){
  const r=await fetch('/prices'+param+(store?'&store='+enc(store):'')+(cursor?'&cursor='+enc(cursor):''));
  const data=await r.json();
  if(!data||!Array.isArray(data.deals))throw Error(data.error||'offline');
  return data;
 }
 function append(d){
   const seen=new Set(s.items.map(x=>x.url));
   d.deals.map(cleanDeal).filter(x=>x&&!seen.has(x.url)).forEach(x=>{s.items.push(x);seen.add(x.url);});
 }
 try{
  const d=await request(s.store,s.cursor);append(d);
  s.cursor=d.next_cursor||'';s.total=Number(d.total)||s.items.length;
  // Supplement a capped all-store page when one of the two major shops is absent.
  if(!more&&!s.store&&s.cursor&&S===s){
    for(const k of ['amazon','flipkart']){
     if(!s.items.some(i=>i.store.toLowerCase().includes(k))&&S===s){
       if(S===s)draw(true);
       try{append(await request(k,''));}catch(_){s.partial=true;}
     }
    }
  }
 }catch(err){s.error=err.message||'offline';}
 s.waiting=false;s.loaded=true;
 if(S===s)draw(true);
}
function results(){
 const s=S,prod=product(s.q),store=s.store||'',sort=s.sort||'off',items=s.items||[];
 const {hits,extra}=rank(items,s.q,sort);
 s.visible=hits.concat(extra);
 let controls=`<div class="tabs">${btn('sort','off','Biggest discount',sort==='off'?'selected':'')}${btn('sort','price','Lowest price',sort==='price'?'selected':'')}</div>
 <div class="cloud filters">${['','amazon','flipkart','myntra'].map(k=>btn('store',k,k?k[0].toUpperCase()+k.slice(1):'All stores','chip '+(k===store?'active':''))).join('')}</div>`;
 let body='';
 if(hits.length){
  let best=[];
  for(const d of hits)if(!best.some(x=>x.store===d.store))best.push(d);
  body=`<div class="card winners"><strong>${sort==='price'?'Lowest listed price':'Largest listed discount'} by store</strong>${best.map(d=>ext(d.url,`<span>${e(d.store)}<small class="productname">${e(d.title)}</small></span><b>${cash(d.price)}${d.off?' · '+d.off+'% off':''}</b>${ic('arrow-up-right',15)}`,'winner')).join('')}<small>Across ${hits.length} loaded matches. Verify the exact variant, delivery and final price.</small></div>`;
 }
 if(s.waiting)body+='<div class="loading" role="status"><i></i> Checking the deal feed…</div>';
 if(s.error)body+=note((s.error==='rate'?'The feed is busy. Retry in a minute.':s.error==='query'?'Enter at least two characters.':'Couldn’t reach the deal feed. Check your connection or open a store below.')+btn('reload','','Retry','link'));
 if(s.partial)body+=note('Some additional store results were unavailable.');
 if(!s.waiting&&!s.error&&!hits.length)body+=note(extra.length?'Only possible accessories or related items turned up. They’re listed separately below.':'No matching offers in this feed'+(prod.max?' within your budget':'')+'. Search the stores directly or try a shorter product name.');
 return pageTop('Price check',mark())+pad(search('deals',s.q)+
 `<div class="between query"><h2>${e(prod.name)}${prod.max?' · up to '+cash(prod.max):''}</h2>${ib('reload','refresh-cw','Refresh prices')}</div>`+controls+body+
 sec('Search stores directly')+shops(prod.name)+
 btn('calc','',ic('calculator',18)+'Compare checkout totals'+(s.cart&&s.cart.length?' ('+s.cart.length+')':''),'soft full')+
 '<p class="foot">Scoopdeals India covers selected listings. Discounts use store list prices. Prices may have changed since posting. Store links may earn Scoopdeals a commission.</p>'+
 (hits.length?sec('Matching offers',pill(hits.length+' shown'))+hits.map(cardPrice).join(''):'')+
 (s.cursor?btn('more','',s.waiting?'Loading…':'Load more offers','primary full'):'')+
 (extra.length?btn('extra','',(s.extra?'Hide':'Show')+' related items ('+extra.length+')','link extra'):'')+
 (s.extra?extra.map((d,i)=>cardPrice(d,hits.length+i)).join(''):'')+
 (s.q?link('alt','','Looking for a free app instead?'):''));
}
function checkout(rows){
 return rows.map((r,i)=>{
  const a=Math.round((+r.price||0)*100),b=Math.round((+r.fee||0)*100),c=Math.round((+r.coupon||0)*100),was=Number(r.was);
  if(!a||a<0||b<0||c<0||c>a||!isFinite(a+b+c))return null;
  const pay=(a+b-c)/100;
  return {i,name:r.name||'Store '+(i+1),pay,off:was>0&&was>=pay?Math.round(1000*(1-pay/was))/10:null};
 }).filter(Boolean).sort((x,y)=>x.pay-y.pay);
}
function calcSummary(rows){
 let ranked=checkout(rows);
 if(!ranked.length)return note('Enter the price for at least two stores to compare. Use the same product and variant.');
 const diff=ranked.length>1?ranked[1].pay-ranked[0].pay:0;
 return `<div class="card winners"><strong>${ranked.length===1?'Checkout total':diff?'Lowest total · save '+cash(diff):'Lowest totals are tied'}</strong>${ranked.map(r=>`<div class="winner"><span>${e(r.name)}</span><b>${cash(r.pay)}${r.off!=null?' · '+r.off+'% off':''}</b></div>`).join('')}<small>${ranked.length<2?'Add another valid price. Coupons cannot exceed the item price.':'Savings compare the two lowest totals. Percentages use the MRP you entered.'}</small></div>`;
}
function calc(){
 const field=(i,r,k,t)=>`<label>${t}<input data-i="${i}" data-k="${k}" type="${k==='name'?'text':'number'}" ${k==='name'?'maxlength="40"':'inputmode="decimal" step="0.01" min="0" placeholder="₹0"'} value="${e(r[k])}"></label>`;
 return pageTop('Compare totals')+pad(`<p class="intro">Use prices for the same item. Add delivery charges and only the coupons you can use. MRP is optional.</p><div id="summary">${calcSummary(S.rows)}</div>`+
 S.rows.map((r,i)=>`<div class="card checkout"><div class="between">${field(i,r,'name','Store')}${S.rows.length>1?ib('drop','trash-2','Remove store',i):''}</div>${r.title?'<p>'+e(r.title)+'</p>':''}<div class="fields">${field(i,r,'price','Item price')+field(i,r,'was','MRP')+field(i,r,'fee','Delivery & fees')+field(i,r,'coupon','Instant discount')}</div></div>`).join('')+
 btn('addRow','',ic('plus',17)+'Add a store','soft full')+btn('summary','','Show comparison','primary full'));
}

function annual(inputs){
 const monthly=Number(inputs.monthly),term=Number(inputs.term),promo=Number(inputs.promo),yearly=Number(inputs.yearly);
 if(!Number.isFinite(monthly)||monthly<=0||monthly>1e8)return [];
 const total=monthly*12,rows=[['Monthly plan',total]];
 if(Number.isInteger(term)&&term>0&&term<=12&&inputs.promo!==''&&Number.isFinite(promo)&&promo>=0&&promo<1e9)rows.push(['Intro offer',promo+(12-term)*monthly]);
 if(Number.isFinite(yearly)&&yearly>0&&yearly<1e9)rows.push(['Annual plan',yearly]);
 return rows.sort((a,b)=>a[1]-b[1]);
}
function annualResult(data){
 const compare=annual(data);
 if(compare.length<2)return note('Enter the regular monthly price and either a full-year price or an introductory offer. For free trial months, enter 0 as the total offer price.');
 const save=Number(data.monthly)*12-compare[0][1];
 return `<div class="card winners"><strong>${save>0?'Save '+cash(save)+' in year one':'Regular monthly billing costs the same or less'}</strong>${compare.map(([t,v])=>`<div class="winner"><span>${t}<small>${cash(v/12)} per month on average</small></span><b>${cash(v)}</b></div>`).join('')}<small>Assumes a full 12 months and renewal at the regular rate. Include any taxes in the amounts you enter.</small></div>`;
}
function plans(){
 const field=(key,label,ph)=>`<label>${label}<input type="number" min="${key==='term'?1:0}" ${key==='term'?'max="12" step="1" inputmode="numeric"':'step="0.01" inputmode="decimal"'} placeholder="${ph}" data-plan="${key}" value="${e(S.data[key])}"></label>`;
 return pageTop('Compare plans')+pad(`<p class="intro">Use the prices shown for your account to compare the first year of a subscription.</p>
 <div class="card checkout"><div class="fields">${field('monthly','Regular monthly fee','₹ per month')}${field('yearly','Annual price','₹ per year')}${field('term','Intro months','1 to 12')}${field('promo','Total intro price','₹ for all intro months')}</div></div>
 <div id="annual">${annualResult(S.data)}</div>`+btn('resetPlan','','Clear amounts','soft full')+note('Check whether you qualify, which features are included and when the offer renews. Cancel any trial you don’t want to continue before the billing date.'));
}

