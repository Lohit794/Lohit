// Individual vector-designed signs are baked into a texture array for a single instanced pass.
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas'), fs=require('fs');
let dir=process.env.FONT_BASE||'/usr/share/fonts/truetype/artifacts/';
for(let [n,v] of Object.entries({bc:'barlow-condensed/BarlowCondensed_700Bold',bci:'barlow-condensed/BarlowCondensed_700Bold_Italic',space:'space-grotesk/SpaceGrotesk_700Bold',dm:'dm-mono/DMMono_400Regular'}))
 if(!GlobalFonts.registerFromPath(dir+v+'.ttf',n))throw Error(n);
let c=createCanvas(1024,256),g=c.getContext('2d'),all=[];
const ink='#0d1e29',ice='#fffef4',hot='#fa5525',mint='#48ffda',gold='#ffb823',blue='#155ce9',yellow='#f1ff55';
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
function tx(s,x,y,size,color,font='bc',align='left',max=1000){g.fillStyle=color;g.font=size+'px "'+font+'"';g.textAlign=align;g.fillText(s,x,y,max);}
function tri(v,c){g.fillStyle=c;g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.closePath();g.fill();}
function line(x,y,xx,yy,t,c){g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();}
function ring(x,y,r,w,c){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();}
function page(color){rect(0,0,1024,256,color)}
function end(){all.push(Buffer.from(g.getImageData(0,0,1024,256).data));}
function stripes(x,y,w,h,d,c){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();for(let i=x-d*2;i<x+w+h;i+=d*2)line(i,y,i-h*.65,y+h,d,c);g.restore();}
function star(x,y,r,n,c){for(let i=0;i<n;i++){let a=Math.PI*2*i/n;line(x+Math.cos(a)*r*.56,y+Math.sin(a)*r*.56,x+Math.cos(a)*r,y+Math.sin(a)*r,r*.08,c);}}
page('#14242a');star(135,124,102,23,'#ffad3e');ring(135,124,47,7,'#ffad3e');tx('S U N L I N E',277,167,155,ice,'bc','left',702);tx('INTERNATIONAL    /    TERMINAL  A',283,218,29,'#f9bb6c','dm');end();
page('#106274');for(let j=0;j<3;j++)tri([45+14*j,185-51*j,130+14*j,128-51*j,212+14*j,185-51*j,130+14*j,157-51*j],ice);tx('SEACREST',286,190,190,ice,'bci','left',692);end();
page('#ff6223');tx('03',28,206,221,ink,'space');rect(330,29,7,199,ink);tx('DOCKLANDS',383,151,137,ink,'bc','left',575);tx('FREIGHT   /   TERMINAL',391,207,35,ink,'dm');end();
page('#11162a');for(let j=0;j<6;j++)ring(133,128,29+j*12,6,j%2?'#ff347a':mint);tx('N O V A',277,199,184,mint,'space','left',700);end();
page('#fbf0d6');rect(0,0,249,256,hot);for(let j=0;j<6;j++)line(29,83+j*19,217,39+j*19,11,ice);tx('HARBOR',282,179,158,ink,'space','left',690);tx('T H E    W A T E R F R O N T',293,224,28,ink,'dm');end();
page('#063dcd');tri([49,199,139,44,227,199,135,137],ice);tx('AERIS',306,196,186,ice,'space','left',664);end();
page('#203838');tx('EAST',35,190,185,ice,'bc','left',355);tx('MARKET',391,190,185,'#eee975','bc','left',562);rect(38,211,928,6,ice);end();
page('#100e17');rect(0,15,1024,8,'#ff2f73');rect(0,233,1024,8,'#ff2f73');tx('NIGHT   SHIFT',512,187,174,'#ff5b99','bci','center',908);end();
page('#121f2a');rect(0,0,252,256,'#e54019');tx('07',126,202,222,ice,'bc','center');tx('B R E A K E R',281,140,123,ice,'bci','left',696);tx('T I D A L    E N G I N E E R I N G',288,204,29,'#b0c7d1','dm');end();
page('#ffc32a');stripes(0,0,200,256,34,ink);tx('CAUTION',254,163,173,ink);tx('HIGH VOLTAGE    /    KEEP CLEAR',259,218,34,ink,'dm');end();
page(ink);tx('BT',32,204,221,ice,'bci');rect(274,39,9,182,hot);tx('R-07',317,181,161,ice,'bci');for(let i=0;i<39;i++)rect(650+i*8,57,[5,2,4,7,2][i%5],107,ice);tx('09116-7413',661,209,37,ice,'dm');end();
page('#064333');tx('QUAY ROAD',54,148,147,ice,'bc','left',720);tx('C E N T R A L     /     4 0 0  m',57,207,30,ice,'dm');tri([810,114,905,33,999,114,920,93,920,211,887,211,887,93],ice);end();
page('#161c27');rect(12,12,1000,232,'#ffedbd');rect(22,22,980,212,'#19242b');tx('AQ  5649',509,202,202,'#ffedbd','dm','center',900);end();
page('#072338');tx('SOUTH PIER',48,145,134,mint,'bc','left',578);tx('BAYLINK    /    EXPRESS',56,210,40,ice,'dm');rect(738,0,286,256,mint);tx('03',880,194,183,ink,'space','center');end();
page('#3f433c');for(let i=0;i<12;i++)rect(i*91,0,5,256,ink);rect(0,70,1024,140,ink);tx('LOGISTICS',512,186,127,ice,'bci','center',887);end();
page('#ffd252');tx('PORT AUTHORITY',20,145,135,ink,'bc','left',970);stripes(0,188,1024,72,36,ink);end();
fs.writeFileSync('assets/decals.bt',Buffer.concat(all));
