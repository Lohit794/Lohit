// Build the game's bitmap types and launcher ident. Run from the project root.
const {createCanvas,GlobalFonts} = require('@napi-rs/canvas');
const fs = require('fs');
const dir = process.env.FONT_BASE || '/usr/share/fonts/truetype/artifacts/';
const fonts = [
['barlow-condensed/BarlowCondensed_700Bold_Italic.ttf',110,'BCT'],
['barlow-condensed/BarlowCondensed_700Bold.ttf',64,'BCN'],
['space-grotesk/SpaceGrotesk_700Bold.ttf',44,'SPC'],
['dm-mono/DMMono_400Regular.ttf',38,'DMM']];
let atlas = createCanvas(2048,1024), a=atlas.getContext('2d');
a.fillStyle='white';a.fillRect(0,0,12,12);
let data='',x=22,y=0,row=0;
for(const [path,size,face] of fonts){
 if(!GlobalFonts.registerFromPath(dir+path,face))throw Error(path);
 a.font=size+'px "'+face+'"';a.textBaseline='alphabetic';
 let entry=[];
 for(let j=32;j<127;j++){
  let c=String.fromCharCode(j),m=a.measureText(c);
  let l= Math.ceil(Math.abs(m.actualBoundingBoxLeft))+4;
  let u= Math.ceil(Math.abs(m.actualBoundingBoxAscent))+4;
  let w=l+Math.ceil(Math.abs(m.actualBoundingBoxRight))+4,h=u+Math.ceil(Math.abs(m.actualBoundingBoxDescent))+4;
  if(x+w>=2047){x=0;y+=row+2;row=0;}
  if(y+h>1024)throw Error('font atlas overflow at '+y+' '+j);
  a.fillText(c,x+l,y+u);
  entry.push([x,y,w,h,l,u,Math.round(m.width*100),size]);
  x+=w+2;row=Math.max(row,h);
 }
 data+='{'+entry.map(t=>'{'+t.join(',')+'}').join(',\n')+'},\n';
}
console.log('atlas height',y+row);
let px=a.getImageData(0,0,2048,1024).data,buf=Buffer.alloc(px.length/4);
for(let i=0;i<buf.length;i++)buf[i]=px[4*i+3];
fs.writeFileSync('assets/types.bin',buf);
fs.writeFileSync('src/glyphs.h','static const short glyph[4][95][8]={\n'+data+'};\n');
let ic=createCanvas(384,384), p=ic.getContext('2d');
p.scale(3.84,3.84);
let grd=p.createLinearGradient(0,0,80,100);grd.addColorStop(0,'#173342');grd.addColorStop(1,'#080d1a');p.fillStyle=grd;p.fillRect(0,0,100,100);
function poly(color,v){p.fillStyle=color;p.beginPath();for(let i=0;i<v.length;i+=2)p.lineTo(v[i],v[i+1]);p.closePath();p.fill();}
for(let k=-70;k<140;k+=8)poly('#ffffff09',[k,0,k+.38,0,k-36,100,k-36.38,100]);
p.save();p.translate(5,-2.4);p.scale(.90,.90);
poly('#e2ff55',[18,34,57,34,37,48,14,48]);
poly('#e2ff55',[25,52,49,52,17,80]);
poly('#ff6339',[43,49,83,17,68,41,89,41,36,83,55,49]);
poly('#ffffff',[44,18,56,18,52,30,40,30]);poly('#ffffff',[60,21,69,21,66,30,57,30]);
poly('#ff6339',[66,66,78,66,74,78,62,78]);
p.restore();
poly('#e2ff55',[30,76,75,76,71,88,26,88]);
p.fillStyle='#091821';p.font='10px "BCT"';p.textAlign='center';p.fillText("OVERDRIVE",50,85.5,39);
fs.writeFileSync('res/drawable-nodpi/mark.png',ic.toBuffer('image/png'));
