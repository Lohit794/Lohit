// Offline asset compiler. Runtime textures are directly uploadable, with no JPEG/HDR decoder in the game.
const fs=require('fs'),sharp=require('sharp');
const src=process.argv[2]||'../tmp',dir='assets/',p=path=>src+'/'+path;
function sky(name,id,exposure=1){
 const data=fs.readFileSync(p(name+'_4k.hdr'));
 let s=data.indexOf('\n',data.indexOf('-Y '))+1;
 const W=4096,H=1024,tex=Buffer.alloc(W*H*3),scan=Buffer.alloc(W*4);
 let max=0,ex=0,ey=0,av=0;
 for(let y=0;y<H;y++){
  if(data[s++]!==2||data[s++]!==2)throw new Error('RGBE header');
  s+=2;
  for(let k=0;k<4;k++){
   let x=0;
   while(x<W){let n=data[s++];if(n>128){let v=data[s++];n-=128;scan.fill(v,k*W+x,k*W+x+n);}else{data.copy(scan,k*W+x,s,s+n);s+=n;}x+=n;}
  }
  for(let i=0;i<W;i++){
   let sc=Math.pow(2,scan[3*W+i]-136);
   let r=scan[i]*sc,g=scan[W+i]*sc,b=scan[2*W+i]*sc;
   if(r+g+b>max){ex=i;ey=y;max=r+g+b;}
   av+=Math.log(Math.max(.00000001,(r+g+b)/3));
   let q=(y*W+i)*3;
   for(let k=0;k<3;k++){
    let c=scan[k*W+i]*sc*exposure;
    let v=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
    tex[q+k]=Math.min(255,Math.round(255*Math.sqrt(Math.min(v,1))));
   }
  }
 }
 console.log(id,name,'light',ex/W,1-ey/H,'max',max,'geo mean',Math.exp(av/W/H));
 fs.writeFileSync(dir+'sky'+id+'.bt',tex);
}
const mats=['asphalt_01','concrete_wall_007','precast_concrete_wall','metal_plate_02','worn_asphalt'];
async function matsPack(){
 for(let i=0;i<mats.length;i++){
  const n=mats[i];const [rgb,normal,arm]=await Promise.all(['diff','nor_gl','arm'].map(a=>sharp(p(n+'_'+a+'_2k.jpg')).removeAlpha().toColourspace('srgb').raw().toBuffer()));
  const N=2048*2048,tex=Buffer.alloc(N*4);
  let sum=0,sq=0;
  for(let j=0;j<N;j++){
   const l=j*3,k=j*4;
   const gray=(rgb[l]*.31+rgb[l+1]*.53+rgb[l+2]*.16)*(.55+.45*arm[l]/255);
   tex[k]=normal[l];tex[k+1]=normal[l+1];tex[k+2]=gray;tex[k+3]=arm[l+1];
   sum+=gray;sq+=gray*gray;
  }
  console.log(n,sum/N,Math.sqrt(sq/N-(sum/N)**2));
  fs.writeFileSync(dir+'surface'+i+'.bt',tex);
 }
}
sky('sunflowers_puresky',0,1);
sky('evening_road_01_puresky',1,.26);
sky('dikhololo_night',2,1);
if(!process.argv.includes('sky'))matsPack().catch(e=>{console.error(e);process.exit(1)});
