// Run with node test/search.cjs from the source root. No requests or keys.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({});
for(const n of ['catalog','logic','deals'])vm.runInContext(fs.readFileSync('assets/'+n+'.js','utf8'),ctx);
let checks=0;
function same(input,expected){assert.equal(input,expected);checks++;}
function hit(q,p,id){const r=ctx.route(q);same(r.p,p);if(id)same(r.id,id);}
hit('YouTube','topic','yt');hit('YouTube premium tips','topic','yt');
hit('YT music','topic','music');hit('https://app.runwayml.com/plan?key=secret','topic','ai');
hit('pika.art','topic','ai');hit('video generator','topic','ai');
hit('https://www.unknown-domain.org/new?t=12','unknown');hit('Spotify Premium','topic','music');
hit('convert speech to text','topic','subs');hit('Google Drive','topic','storage');
hit('iPhone 15','results');hit('laptop under ₹50000','results');hit('Bluetooth headphones','results');
hit('my bluetooth switches off','guide','bt');hit('phone hanging','guide','speed');hit('camera fails','guide','camera');
hit('my phone battery drains fast','guide','battery');hit('low storage','guide','space');
hit('gaming lag','guide','game');hit('Wi-Fi slow','guide','wifi');hit('phone overheating','guide','heat');
hit('my apps keep crashing','guide','crash');hit('phone check','phone');hit('compare plans','plans');
same(ctx.route('youtube hacks').tab,'tips');same(ctx.route('youtube').tab,'offer');
same(ctx.route('https://www.unknown.org/page?secret=123').q,'unknown.org');
same(ctx.domain('http://127.0.0.1/'),'');same(ctx.domain('hidden.onion'),'');
same(ctx.product('Earbuds under ₹2,000').max,2000);same(ctx.product('Laptops below 50k').max,50000);
same(ctx.product('Earbuds under ₹2,000').name,'Earbuds');
same(ctx.match('Create videos from your images with our AI Video Generator',true),'ai');
same(ctx.match('A free online photo editor for web users',true),'photo');
same(ctx.related('Spigen case for iPhone 15','iPhone 15'),true);
same(ctx.related('Spigen case for iPhone 15','iPhone 15 case'),false);
same(ctx.related('Backpack for laptop','laptop'),true);
same(ctx.related('Apple iPhone 15 128 GB','iPhone 15'),false);
same(ctx.related('Apple iPhone 16 128 GB','iPhone 15'),true);
same(ctx.related('Shoe polish for running shoes','shoes'),true);
same(ctx.cleanDeal({title:'Item',price:12,url:'https://bad.example/test'}),null);
const products=[{title:'Basic shoes',price:900,off:50},{title:'Shoes laces',price:10,off:97},{title:'Running shoes',price:1000,off:70}];
same(ctx.rank(products,'shoes','off').hits[0].price,1000);
same(ctx.rank(products,'shoes','price').hits[0].price,900);
same(ctx.rank(products,'shoes under 950','off').hits.length,1);
same(ctx.checkout([{price:2100,coupon:200,fee:35},{price:2000}])[0].pay,1935);
same(ctx.checkout([{price:1800,fee:40,coupon:100},{price:1710}])[0].i,1);
same(ctx.checkout([{price:100,coupon:120}]).length,0);
same(ctx.annual({monthly:149,yearly:1300,term:3,promo:99})[0][1],1300);
same(ctx.annual({monthly:99,term:2,promo:'0'})[0][1],990);
same(ctx.advice({disk:100,space:7})[0],'space');same(ctx.advice({battery:12})[0],'battery');
same(ctx.advice({heat:3})[0],'heat');same(ctx.advice({low:true})[0],'speed');
const cats=vm.runInContext('Object.values(C)',ctx);
same(cats.length,28);
for(const c of cats) {
 same(c.tools.length>=2,true);same(c.tips.length>=1,true);
 for(const item of c.tools.concat(c.offers))same(new URL('https://'+item[item.length-1]).protocol,'https:');
}
console.log(checks+' assertions passed.');
