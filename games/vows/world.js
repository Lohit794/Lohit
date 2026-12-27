const T=THREE, V=(...a)=>new T.Vector3(...a), pi=Math.PI,tau=2*pi,{cos,sin,abs,sqrt,max,min,pow,atan2,hypot}=Math,clip=(x,a=0,b=1)=>min(b,max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=x=>clip(x)**2*(3-2*clip(x));
let seed=291;function rand(){return (seed=1664525*seed+1013904223>>>0)/4294967296}const R=(a,b)=>lerp(a,b,rand()),pick=a=>a[Math.floor(rand()*a.length)]
const scene=new T.Scene(),cam=new T.PerspectiveCamera(51,1,.065,240),mirror=cam.clone(),view=document.getElementById("world"),capture=location.hash==='#film';
let ren;try{ren=new T.WebGLRenderer({canvas:view,antialias:true,alpha:false,preserveDrawingBuffer:capture,powerPreference:'high-performance'})}catch(e){document.body.innerHTML='<main style="padding:8vw;color:white;font:20px sans-serif">Vows.exe needs WebGL 2. Open the downloaded HTML file in an up-to-date Chrome, Edge or Firefox browser with hardware acceleration.</main>';throw e}
const time={value:0},phase={value:0},sun={value:V(-.29,.19,-1).normalize()},reflect={value:0},res={value:new T.Vector2()},rt=new T.WebGLRenderTarget(480,270,{generateMipmaps:false}),shader=(vs,fs,more={},settings={})=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{time,phase,sun,reflecting:reflect,res,...more},...settings})
let width,height,eco=false;
function size(w=innerWidth,h=innerHeight){
 width=w;height=h;cam.aspect=mirror.aspect=w/h;cam.updateProjectionMatrix();mirror.updateProjectionMatrix()
 let scale=capture?1:min(devicePixelRatio||1,1.85,sqrt((eco?470000:1280000)/(w*h)));ren.setSize(Math.round(w*scale),Math.round(h*scale),false);rt.setSize(Math.round(w*scale*(capture?.5:.33)),Math.round(h*scale*(capture?.5:.33)));res.value.set(view.width,view.height)}
size()
const sky=new T.Mesh(new T.SphereGeometry(175,44,24),shader(`varying vec3 dir;
void main(){dir=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
`varying vec3 dir;uniform vec3 sun;uniform float time,phase;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
void main(){vec3 d=normalize(dir);float h=max(0.,d.y),s=length(d-sun);
vec3 base=mix(vec3(1.,.63,.53),vec3(.76,.34,.58),smoothstep(.0,.28,h));
base=mix(base,vec3(.19,.155,.46),smoothstep(.08,.63,h));base=mix(base,vec3(.052,.065,.21),smoothstep(.46,1.,h));
base=mix(base,mix(vec3(.68,.33,.62),vec3(.055,.06,.23),smoothstep(.0,.47,h)),phase*.85);
base+=vec3(.54,.34,.06)*exp(-s*3.8);
vec2 p=d.xz/(h+.07)*1.48+vec2(.009*time,0.);
float f=n(p)*.56+n(p*2.9)*.25+n(p*6.3)*.12+n(p*13.)*.07;
float clouds=smoothstep(.49,.69,f)*smoothstep(.0,.095,h)*(1.-smoothstep(.44,.85,h));
base=mix(base,vec3(1.,.74,.67)-phase*vec3(.31,.39,.14),clouds*(.46+.27*exp(-s*4.)));
base+=vec3(.68,.37,.06)*exp(-s*9.);
base=mix(base,vec3(1.,1.,.85),1.-smoothstep(.111,.114,s));
vec2 grid=d.xy*250.;float star=hash(floor(grid));base+=step(.989,star)*(1.-smoothstep(.01,.24,length(fract(grid)-.5)))*(.75+.25*sin(time*3.+star*98.))*smoothstep(.1,.33,h);
gl_FragColor=vec4(base,1.);}`,{},{depthWrite:false,side:T.BackSide}));sky.frustumCulled=false;sky.renderOrder=9;scene.add(sky)
const water=new T.Mesh(new T.PlaneGeometry(235,235),shader(`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
`varying vec3 wp;uniform vec2 res;uniform sampler2D tMap;uniform float time;uniform vec3 sun;
void main(){vec2 p=wp.xz;float t=time;vec3 ray=normalize(wp-cameraPosition);float d=distance(wp,cameraPosition);
float f=sin(p.y*7.1+p.x*2.4+t*2.)+.6*sin(p.y*14.-p.x*3.2+t*1.6)+.32*sin(p.y*23.+p.x*4.+t*3.5);
vec2 uv=gl_FragCoord.xy/res;uv.y=1.-uv.y;uv+=vec2(f*.003,.006*f+.004*sin(p.x*4.+t))*min(1.,22./d);
vec3 c=texture2D(tMap,clamp(uv,.001,.999)).rgb;vec3 b=mix(vec3(.16,.46,.59),vec3(.21,.165,.40),1.-abs(ray.y));
c=mix(c,b,.25+.46*abs(ray.y));float blaze=abs(normalize(ray.xz).x-sun.x+.025*f);
c+=vec3(.95,.58,.28)*exp(-blaze*14.)*smoothstep(.45,1.9,f)*step(ray.z,0.)*.75;
c+=vec3(.25,.35,.45)*smoothstep(1.72,2.,f)*.35;gl_FragColor=vec4(c,1.);}`,{tMap:{value:rt.texture}}));water.rotation.x=-pi/2;water.position.y=-.74;scene.add(water)
const surface=shader(`attribute vec4 tint;varying vec3 col,nrm,wp;varying float shine;
void main(){wp=(modelMatrix*vec4(position,1.)).xyz;nrm=mat3(modelMatrix)*normal;col=tint.rgb;shine=tint.w;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
`varying vec3 col,nrm,wp;varying float shine;uniform float phase,reflecting;
void main(){if(reflecting>.5 && wp.y<-.72)discard;
vec3 n=normalize(nrm),v=normalize(cameraPosition-wp),l=normalize(vec3(-.48,.75,-.42));
float diff=max(dot(l,n),0.),edge=pow(1.-max(0.,dot(v,n)),3.),a=max(n.y,0.);
vec3 light=vec3(.70,.635,.78)+diff*vec3(.61,.44,.31)+a*vec3(.12,.11,.13)+max(n.z,0.)*vec3(.105,.12,.13);
vec3 c=col*light+vec3(.045,.016,.07)*(1.-a)+vec3(1.,.53,.29)*edge*(.055+.39*diff);
c=mix(c,c*vec3(.79,.81,1.)+vec3(.016,.01,.08),phase);
if(shine>0.){c+=shine*(.3*edge*vec3(.58,.75,1.)+vec3(.98,.71,.38)*pow(max(0.,dot(n,normalize(l+v))),28.)+.31*pow(max(0.,dot(n,normalize(v+vec3(.35,.65,.65)))),64.));}
if(shine<0.)c=mix(c,col,-shine);
float dist=distance(wp,cameraPosition);float fog=1.-exp(-pow(dist*.021,2.)*.72);
vec3 haze=mix(vec3(1.,.65,.62),vec3(.605,.39,.715),phase);c=mix(c,haze,fog*.94);
gl_FragColor=vec4(c,1.);}`)
const group=(p,x=0,y=0,z=0)=>{let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
function bake(g){ // combine geometry in local coordinates
 let pos=[],nor=[],cols=[],ind=[],M=new T.Matrix4(),N=new T.Matrix3(),vec=V();g.updateWorldMatrix(true,true);let inv=g.matrixWorld.clone().invert();
 g.traverse(o=>{if(!o.isMesh)return;M.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(M)
 let {attributes:{position:p,normal:n},index:ix}=o.geometry,K=pos.length/3,c=o.userData.rgb
 for(let i=0;i<p.count;i++){vec.fromBufferAttribute(p,i).applyMatrix4(M);pos.push(vec.x,vec.y,vec.z);vec.fromBufferAttribute(n,i).applyMatrix3(N).normalize();nor.push(vec.x,vec.y,vec.z);cols.push(...c)}
 if(ix)for(let i=0;i<ix.count;i++)ind.push(K+ix.getX(i));else for(let i=0;i<p.count;i++)ind.push(K+i)
 });let a=new T.BufferGeometry();for(let [k,b,n] of [['position',pos,3],['normal',nor,3],['tint',cols,4]])a.setAttribute(k,new T.Float32BufferAttribute(b,n));a.setIndex(ind);g.clear();let m=new T.Mesh(a,surface);g.add(m);return g}
const geos={};function obj(g,geo,c,x,y,z,a,b,d,s=0){let o=new T.Mesh(geo,surface);o.userData.rgb=[((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255,s];g.add(o);o.position.set(x,y,z);o.scale.set(a,b,d);return o}
const geom=(k,fn)=>geos[k]||(geos[k]=fn()),box=(g,c,x,y,z,a,b,d,s)=>obj(g,geom('box',()=>new T.BoxGeometry()),c,x,y,z,a,b,d,s),
ball=(g,c,x,y,z,a,b=a,d=a,s=0,l=12)=>obj(g,geom('sphere'+l,()=>new T.SphereGeometry(1,l,Math.ceil(l*.69))),c,x,y,z,a,b,d,s),
rock=(g,c,x,y,z,a,b=a,d=a,l=0,s=0)=>obj(g,geom('rock'+l,()=>new T.IcosahedronGeometry(1,l)),c,x,y,z,a,b,d,s),
cyl=(g,c,x,y,z,r,h,q=r,n=12,s=0)=>obj(g,geom('c'+n+'_'+(q/r).toFixed(2),()=>new T.CylinderGeometry(q/r,1,1,n)),c,x,y,z,r,h,r,s),
ring=(g,c,x,y,z,r,t,s=1,n=40)=>obj(g,geom('t'+(t/r).toFixed(3)+':'+n,()=>new T.TorusGeometry(1,t/r,n>34?5:6,n)),c,x,y,z,r,r,r,s),
beam=(g,c,a,b,r,q=r,s=0,n=7)=>{let A=V(...a),B=V(...b),mid=A.clone().lerp(B,.5),o=cyl(g,c,...mid.toArray(),r,A.distanceTo(B),q,n,s);o.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());return o}
function softBox(g,c,x,y,z,w,h,d,r,s=0,n=4){let k=['round',w,h,d,r,n].join('/'),geo=geom(k,()=>{let b=new T.BoxGeometry(w,h,d,n*2,n*2,n*2),p=b.attributes.position,m=b.attributes.normal,lim=V(w/2-r,h/2-r,d/2-r),lo=lim.clone().negate();for(let i=0;i<p.count;i++){let v=V().fromBufferAttribute(p,i),u=v.clone().clamp(lo,lim),normal=v.sub(u).normalize();m.setXYZ(i,...normal.toArray());p.setXYZ(i,...u.addScaledVector(normal,r).toArray())}return b});return obj(g,geo,c,x,y,z,1,1,1,s)}
const gold=0xffbd56,cream=0xffecce,ivory=0xfff9ec,navy=0x232340,coal=0x15152f,rose=0xff527e,teal=0x4adecb,pink=0xff9cad,sage=0x328b80,oak=0x873f50,blue=0x4152a0,plum=0x70305e;
const land=group(scene),lights=[],shades=[],pads=[[0,0,11],[0,17,5],[-17,7,5],[-17,-8,5],[17,-8,5],[17,7,5],[0,-18,6.3]]
function glow(x,y,z,r=1,c=0xff9850){lights.push([x,y,z,r,c])}
function shadow(x,z,r,d=r){shades.push([x,z,r,d])}
function lamp(g,x,y,z,k=1,hue=0xff9f4e){cyl(g,navy,x,y,z,.175*k,.59*k,.175*k,8);cyl(g,hue,x,y,z,.22*k,.45*k,.22*k,6,-1);for(let j of [-1,1])cyl(g,gold,x,y+j*.25*k,z,.21*k,.06*k,.21*k,8,.6);cyl(g,0xffeb92,x,y-.43*k,z,.025*k,.28*k,.034*k,5,-.75);glow(x,y,z,1.65*k,hue)}
function pole(x,z,h=2.3){cyl(land,oak,x,h/2,z,.067,h,.057);cyl(land,navy,x,.19,z,.145,.38,.1,8);cyl(land,gold,x,h,z,.097,.11,.097);shadow(x,z,.4)}
function line(x,z,u,v,y=4.2,n=9){let old=[x,y,z];for(let j=1;j<=n;j++){let t=j/n,b=[lerp(x,u,t),y-sin(pi*t)*.76,lerp(z,v,t)];beam(land,navy,old,b,.018);if(j<n){if(j%3===0)lamp(land,b[0],b[1]-.26,b[2],.81);else{ball(land,0xfff6af,b[0],b[1]-.06,b[2],.066,.094,.066,-1,6);glow(b[0],b[1],b[2],.62)}}old=b}}
for(let i=0;i<pads.length;i++){
 let [x,z,r]=pads[i],g=group(land,x,0,z);cyl(g,0x39365d,0,-.68,0,r,1.15,r,48);cyl(g,gold,0,-.32,0,r+.025,.09,r+.025,48,1);cyl(g,0xe09a81,0,-.13,0,r+.045,.24,r+.045,48);cyl(g,i===6?0xffd9a8:0xf4c494,0,-.053,0,r,.1,r,64)
 for(let t of [r-.22,r-.48,r*.57,r*.54]) ring(g,t===r-.48?0xac6465:0xcc825e,0,0,0,t,.026,0,64).rotation.x=pi/2
 for(let j=0;j<36;j++){let a=j*pi/18;let b=box(g,j%3?0xe49979:0xa9545a,(r-.77)*sin(a),0,(r-.77)*cos(a),.14,.016,j%3?.14:.29);b.rotation.y=a+pi/4}
 if(i){let a=atan2(x,z),len=hypot(x,z)-r-10.2,k=group(land,0,0,0);k.rotation.y=a;
 for(let j=0;j<=Math.ceil(len*2.7);j++){let v=10.35+j*.37;box(k,j%2?0xc77658:0xd78863,0,-.095,v,3.58,.175,.359)}
 for(let sign of [-1,1]){box(k,gold,sign*1.66,0,10.4+len/2,.065,.025,len+.5);box(k,oak,sign*1.8,-.13,10.4+len/2,.13,.33,len+.5);
 for(let q of [10.65,10.15+len]){let X=sin(a)*q+sign*1.75*cos(a),Z=cos(a)*q-sign*1.75*sin(a);pole(X,Z,1.08);lamp(land,X,1.42,Z,.93)}}}
}
for(let i=0;i<58;i++){let a=i*tau/58,r=R(53,84),h=R(4,23);rock(land,pick([0x3c477b,0x674075,0x544174]),r*cos(a),-.4,r*sin(a),R(6,13),h,R(5,11),1).rotation.y=a}
for(let i=0;i<38;i++){let a=R(0,tau),r=R(31,47),x=r*cos(a),z=r*sin(a),w=R(1,3);rock(land,0x3c476d,x,-.81,z,w,w*.76,w,1);for(let j=0;j<4;j++){let X=x+R(-1,1),Z=z+R(-1,1),H=R(1,5);for(let k=0;k<3;k++)cyl(land,k===1?0x355776:0x254668,X,H*(.3+k*.21),Z,H*(.29-.045*k),H*.66,0,6)}}

const trees=[];function grove(x,z,k=1,tone=0){
 const g=group(scene,x,0,z);trees.push(g);g.scale.setScalar(k);g.rotation.y=R(-1,1);let b=0x633447,jade=[0x338e88,0x50bb95,0x84d291],leaves=tone?jade:[0xff547f,0xf9789a,0xff99a4,0xffb2ae];shadow(x,z,k*2.5,k*1.68);
 beam(g,b,[0,-.1,0],[-.26,1.65,0],.42,.25);beam(g,b,[-.26,1.6,0],[.22,2.95,.12],.28,.19)
 for(let j=0;j<8;j++){let a=j*2.4,h=R(2.3,3.25),r=R(1,2.35),X=r*sin(a),Z=r*cos(a);beam(g,b,[-.19,1.25+j*.18,0],[X*.75,h,Z*.75],.152,.087);beam(g,b,[X*.75,h,Z*.75],[X,h+.59,Z],.105,.046);
 for(let v=0;v<4;v++){let f=rock(g,pick(leaves),X+R(-.66,.66),h+.66+R(-.26,.5),Z+R(-.67,.67),R(.68,1.41),R(.48,.87),R(.72,1.22),0);f.rotation.y=a}
 }rock(g,pick(leaves),0,4.52,0,1.98,1.01,1.72,1);for(let i=0;i<8;i++){let a=i*2.4;rock(g,pick([sage,0x225568,0x469777]),cos(a)*.76,.26,sin(a)*.73,.7,.5,.66,1)}
 bake(g)
}
function flowers(x,y,z,w,n=12,tone=0){for(let j=0;j<n;j++){let X=x+R(-w,w),Z=z+R(-w,w),s=R(.08,.21),h=y+R(.06,.39);rock(land,pick([sage,0x459673,0x275868]),X,y+.09,Z,s*1.7,s*1.6,s*1.72);rock(land,pick(tone?[cream,0xffbe47,0xfff1c6]:[rose,cream,0xff9992,0xff6a79]),X,h,Z,s,s*.94,s,0);if(j%3===0)rock(land,gold,X,h+s*.9,Z,.052)}}
for(let [i,P] of pads.entries()){let [x,z,r]=P,ang=atan2(x,z);for(let a of (i===0?[.62,1.58,2.48,3.82,4.7,5.66]:i===6?[-1.44,1.44]:[-1.22,1.22])){let X=x+(r-1)*sin(ang+a),Z=z+(r-1)*cos(ang+a);grove(X,Z,R(.83,1.36),i===5||i===3&&a<0);flowers(X,.03,Z,1.48,28)}
 if(i>0&&i!==6){let xx=x+3.83*sin(ang+.68),zz=z+3.83*cos(ang+.68),u=x+3.83*sin(ang-.68),v=z+3.83*cos(ang-.68);pole(xx,zz,4);pole(u,v,4);line(xx,zz,u,v,4,7)}
}
for(let i of [-1,1]){pole(i*4.25,6,4.6);pole(i*4.25,-6,4.6);line(i*4.25,6,i*4.25,-6,4.6,13);line(i*4.25,-6,i*3.97,-15.8,4.6,12);pole(i*3.97,-15.8,4.6);line(i*3.97,-15.8,i*3.92,-21.2,4.6,7);pole(i*3.92,-21.2,4.6)}
line(-3.92,-21.2,3.92,-21.2,4.6,10)
for(let j=0;j<112;j++){let a=R(0,tau),r=R(3,10),x=r*cos(a),z=r*sin(a);box(land,pick([pink,rose,ivory]),x,.019,z,.12,.016,.064).rotation.y=a*16}
const aisle=0xcc3158;box(land,aisle,0,.016,-13.15,2.2,.03,11.25)
for(let s of [-1,1]){box(land,gold,s*1.01,.034,-13.15,.045,.008,11.25);for(let j=0;j<6;j++){let z=-8.35-j*1.82;flowers(s*1.43,0,z,.33,12);cyl(land,cream,s*1.34,.255,z,.082,.51,.082,8);ball(land,0xffed95,s*1.34,.577,z,.045,.094,.045,-1,6);glow(s*1.34,.58,z,.61)}}
for(let j=0;j<21;j++){let z=-8-.5*j;box(land,0xff9b69,0,.035,z,.108,.007,.108).rotation.y=.785}
for(let d of [3.78,4.22,4.36]){ring(land,gold,0,2.4,-19.5,d*.72,d===4.22?.1:.043,1.45,74)}
for(let j=0;j<67;j++){let a=R(-2.42,2.42),x=3.01*sin(a),y=2.4+3.01*cos(a);if(j%3===0||abs(a)>1.15||abs(a)<.52)flowers(x,y-.22,-19.53,.28,6);if(j%4===0)glow(x,y,-19.24,.52)}
for(let s of [-1,1]){ring(land,0xffdc79,s*.258,3.7,-19.41,.49,.069,1.6).rotation.y=s*.45;flowers(s*2.44,0,-19.18,.64,32);for(let j=0;j<3;j++){cyl(land,ivory,s*(2.01+j*.25),.5,-18.78,.11,1+j*.3,.11);glow(s*(2.01+j*.25),1.07+j*.15,-18.78,.75)}}
for(let i=0;i<6;i++){let [x,z]=pads[i],g=group(land,x,0,z);shadow(x,z,2,1.7);cyl(g,navy,0,.24,0,1.2,.46,1.12,16);cyl(g,gold,0,.46,0,1.13,.076,1.13,16,1);cyl(g,0x64354d,0,.54,0,1.03,.12,1.05,16);cyl(g,0xffc079,0,.64,0,1.04,.09,1.04,16)
 if(i===1){for(let j=0;j<3;j++){let k=group(g,0,.86+.31*j,0);softBox(k,navy,0,0,0,1.72,.29,1.16,.06,.6,2);for(let u=0;u<7;u++)box(k,u===0?rose:teal,-.61+.196*u,0,.588,.11,.093,.018,-1)}
 for(let s of [-1,1]){softBox(g,coal,s*.81,2.02,-.19,.91,.83,.19,.07,.6,2);box(g,0x31627c,s*.81,2.02,-.089,.77,.7,.03);for(let v=0;v<6;v++)box(g,v===0?pink:teal,s*.81,2.25-v*.087,-.066,R(.17,.63),.029,.01,-1)}
 }else if(i===2){for(let s of [-1,1]){let k=group(g,s*.42,.92,0);k.rotation.z=s*.27;box(k,plum,0,0,0,.89,.11,1.26);box(k,cream,0,.135,0,.851,.18,1.19);for(let j=0;j<9;j++)box(k,oak,0,.23,.45-j*.11,R(.25,.72),.009,.024)}}
 else if(i===3){for(let n=0;n<9;n++){let h=1.14+.45*sin(n*.95);cyl(g,gold,(n-4)*.2,.7+h/2,-.3,.087,h,.087,10,.86);box(g,ivory,(n-4)*.185,.76,.35,.164,.17,.57);if(n%3)box(g,navy,(n-4)*.185-.06,.88,.21,.082,.12,.31)}}
 else if(i===0){for(let k=0;k<4;k++){cyl(g,k%2?cream:0xff8e94,0,.84+.35*k,0,.936-.168*k,.37,.936-.168*k,32);for(let j=0;j<15;j++)ball(g,k%2?rose:ivory,cos(j*tau/15)*(.92-.168*k),.96+.35*k,sin(j*tau/15)*(.92-.168*k),.097,.112,.097,0,7)}for(let s of [-1,1])ring(g,gold,s*.104,2.23,0,.195,.033,1)}
 else if(i===4){for(let j=0;j<3;j++)ring(g,[gold,pink,teal][j],0,1.86,0,.89+j*.14,.025,-.8).rotation.set(j*.96,j*.8,.71);glow(x,1.89,z,3,0x4596ff)}
 else if(i===5){for(let s of [-1,1]){let k=group(g,s*.47,1.09,0);box(k,s===1?rose:teal,0,0,0,.8,.8,.82);box(k,cream,0,.32,0,.858,.17,.87);box(k,gold,0,0,0,.115,.866,.881);box(k,gold,0,0,0,.87,.86,.097);for(let u of [-1,1])ring(k,gold,u*.102,.528,0,.12,.034,.7,16).scale.y*=.72}}
}
for(let j=0;j<92;j++){let a=R(0,tau),r=R(23,53),x=r*sin(a),z=r*cos(a),y=R(1.2,16);lamp(land,x,y,z,R(.65,1.58),pick([0xff9743,0xff7e5d,0xffc670]))}
for(let j=0;j<130;j++){let a=R(0,tau),r=R(12,34),x=r*sin(a),z=r*cos(a);cyl(land,oak,x,-.675,z,.34,.1,.41,7);cyl(land,0xffbf66,x,-.426,z,.204,.47,.184,6,-1);glow(x,-.34,z,1.51)}
const cells={};land.updateWorldMatrix(true,true);let pieces=[];land.traverse(o=>{if(o.isMesh)pieces.push(o)});for(let o of pieces){let p=o.getWorldPosition(V()),k=[Math.round(p.x/7),Math.round(p.z/7)];let c=cells[k]||(cells[k]=group(scene));o.matrix.copy(o.matrixWorld);o.matrixAutoUpdate=false;c.add(o)}land.clear();for(let c of Object.values(cells))bake(c)
const ficons=[];
for(let i=0;i<6;i++){let [x,z]=pads[i],g=group(scene,x,[2.9,2.44,1.98,2.88,1.86,2.44][i],z);ficons.push(g)
 if(i===1){box(g,0x245767,0,0,0,.8,.8,.22,.7);box(g,navy,0,0,.119,.62,.62,.04);box(g,teal,0,0,.15,.44,.44,.03,-1);for(let s of [-1,1])for(let j=-2;j<=2;j++){box(g,gold,j*.125,s*.45,0,.057,.16,.09);box(g,gold,s*.45,j*.125,0,.16,.057,.09)}g.rotation.z=.785}
 if(i===2){beam(g,gold,[-.43,-.57,0],[.4,.64,0],.034);for(let j=0;j<7;j++)for(let s of [-1,1])ball(g,s===1?rose:pink,-.26+.089*j+.12*s,-.28+.126*j,0,.104,.265,.06).rotation.z=s===1?-1.11:-.11}
 if(i===3){for(let s of [-1,1]){ball(g,gold,s*.29-.14,-.344+s*.07,0,.212,.149,.103,1);box(g,gold,s*.29,.012+s*.07,0,.092,.73,.11,.7)}box(g,gold,0,.366,0,.658,.161,.11,.5).rotation.z=.22}
 if(i===4){rock(g,teal,0,0,0,.46,.61,.46,0,-.9);for(let s of [-1,1])ball(g,navy,s*.11,.04,.385,.047,.102,.047)}
 if(i===5){ring(g,gold,0,0,0,.437,.067,1.3);rock(g,0x99ffff,0,.47,0,.188,.17,.153,0,-1)}
 if(i===0){for(let s of [-1,1])ball(g,rose,s*.122,0,0,.177,.291,.152,.58).rotation.z=-s*.65}
 bake(g)
}

const actors=[],palette=[0x4adacc,0xff7896,0x8862da,0xffbf43,0x3fcdb8,0xff7b4c,0x8685ff,0xac65ab,0x34adc8],spots=[[-.83,-18],[.83,-18],[1.63,16.83],[-15.45,6.96],[-15.51,-8],[15.43,-7.85],[15.43,7.08],[-2.25,-15.15],[2.25,-15.15],[-2.58,-16.87],[2.58,-16.87],[-3.33,-13.84],[3.33,-13.84],[-2.26,1.83],[2.91,-2.42],[-6.11,-3.9],[0,20.46]]
function bot(i){let [x,z]=spots[i],c=palette[i%9],hero=i===16,a=i===0,b=i===1,pl=group(scene,x,.04,z),body=group(pl),hd=group(body,0,1.22,0),core=group(body),parts=[],suit=a?0x273052:b?ivory:hero?0xf99a45:c,eye=a?0x75fff0:b?0xff9ab4:hero?0xffdb60:0x9affff;
 const lod=i<2||hero?6:3;
 softBox(hd,ivory,0,0,0,1.16,.944,.884,.34,.53,lod);
 softBox(hd,a?gold:c,0,-.013,.188,1.11,.777,.593,.262,.85,lod);
 softBox(hd,0x10172c,0,-.011,.314,1.034,.697,.42,.204,.65,lod+2);
 for(let s of [-1,1]){
 ball(hd,eye,s*.202,.014,.527,.058,.124,.024,-1,10);
 ball(hd,pink,s*.327,-.121,.522,.058,.025,.018,-.62,7)
 for(let [r,d,k] of [[.194,.55,navy],[.159,.616,gold],[.121,.648,c]])cyl(hd,k,s*d,0,0,r,.09,r,16,.42).rotation.z=pi/2;
 }
 if(i<2||hero){for(let j=-3;j<=3;j++)ball(hd,eye,j*.018,-.127+.002*j*j,.527,.013,.012,.007,-1,6)}
 if(a){cyl(hd,navy,0,.486,0,.489,.075,.489,32,.35);cyl(hd,0x1f2644,0,.669,0,.328,.36,.365,28,.33);cyl(hd,teal,0,.565,0,.347,.097,.35,28);ring(hd,gold,0,.839,0,.36,.018,1.1).rotation.x=pi/2}
 else if(b){for(let j=-4;j<=4;j++){let ang=j*.29;let X=.512*sin(ang),Y=.324+.112*cos(ang),Z=.381*cos(ang);for(let k=0;k<5;k++)ball(hd,j%2?pink:ivory,X+.069*cos(k*1.257),Y+.07*sin(k*1.257),Z,.061,.061,.056,0,7);ball(hd,gold,X,Y,Z+.052,.057,.057,.041,.6,7)}
 for(let s of [-1,1]){ball(hd,cream,s*.367,-.177,-.356,.262,.712,.213,.34).rotation.z=s*.214;ball(hd,rose,s*.187,.458,-.09,.232,.177,.12).rotation.z=s*.43}}
 else{beam(hd,navy,[.18,.34,0],[.301,.68,0],.032);ball(hd,eye,.301,.68,0,.095,.095,.095,-.88);if(hero){for(let s of [-1,1]){ball(hd,sage,s*.12,.568,.021,.217,.091,.079).rotation.z=s*.42}softBox(hd,navy,0,0,-.443,.476,.214,.058,.028,.5,2);for(let j=-1;j<2;j++)box(hd,eye,j*.114,0,-.479,.072,.102,.026,-1)}}
 softBox(core,suit,0,.531,0,.69,.6,.563,.201,.47,lod)
 cyl(core,gold,0,.755,0,.315,.094,.323,20,.73)
 if(a){box(core,ivory,0,.57,.289,.239,.34,.026);for(let s of [-1,1])ball(core,teal,s*.088,.692,.325,.093,.066,.056);for(let j=0;j<2;j++)ball(core,navy,0,.566-.113*j,.317,.026)}
 else{ball(core,navy,0,.54,.272,.117,.116,.04);ball(core,eye,0,.54,.304,.066,.066,.026,-1)}
 if(b){cyl(core,cream,0,.335,0,.492,.39,.284,24,.28);for(let j=0;j<18;j++)ball(core,ivory,.437*cos(j*tau/18),.143,.437*sin(j*tau/18),.085,.063,.085,0,7);cyl(core,rose,0,.509,0,.343,.074,.336,20)}
 if(hero){softBox(core,navy,0,.542,-.316,.548,.521,.283,.092,.55,2);box(core,gold,0,.54,-.467,.086,.39,.04);box(core,gold,0,.54,-.468,.415,.084,.041);ring(core,cream,0,.6,-.498,.099,.026,.64,18)}
 for(let s of [-1,1]){
 let arm=group(body,s*.395,.672,0),foot=group(pl,s*.179,.23,0);ball(arm,navy,0,-.095,0,.104,.176,.116,.3,8);ball(arm,ivory,0,-.235,.019,.126,.193,.133,.48,10);cyl(arm,c,0,-.285,.019,.13,.065,.13,12,.6);ball(arm,navy,0,-.416,.055,.112,.115,.117,.4,9);ball(foot,navy,0,-.081,0,.142,.147,.154,.55,9);softBox(foot,ivory,0,-.117,.048,.302,.216,.428,.104,.41,2);box(foot,c,0,-.172,.056,.253,.036,.427,.34);parts.push([s,bake(arm),bake(foot)])
 }
 bake(core);bake(hd);pl.scale.setScalar(i<2?1.16:hero?1:.83);let obj={pl,body,hd,parts,x,z};actors.push(obj);return obj}
for(let j=0;j<17;j++)bot(j)
let you=actors[16],target=group(scene);
ring(target,0xffe577,0,.073,0,1.44,.034,-1).rotation.x=pi/2;for(let i=0;i<12;i++)box(target,ivory,1.44*sin(i*pi/6),.075,1.44*cos(i*pi/6),.15,.038,.14,-1).rotation.y=pi*.25;bake(target)
let glory=group(scene,0,2.98,-17.82);for(let s of [-1,1]){ring(glory,gold,s*.151,0,0,.314,.062,1.5).rotation.y=s*.58;rock(glory,0xffedc8,s*.151,.335,0,.106,.094,.102,0,-.89)}bake(glory)
function points(list,gl=false){
 let g=new T.BufferGeometry(),coords=[],cs=[],sizes=[];
 for(let [x,y,z,s,c]of list){coords.push(x,y,z);cs.push((c>>16)/255,(c>>8&255)/255,(c&255)/255);sizes.push(s)}
 for(let [n,v,d] of [['position',coords,3],['hue',cs,3],['rad',sizes,1]])g.setAttribute(n,new T.Float32BufferAttribute(v,d))
 let p=new T.Points(g,shader(`attribute float rad;attribute vec3 hue;varying vec3 clr;uniform vec2 res;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(rad*res.y*projectionMatrix[1][1]*.5/(-mv.z),1.5,390.);clr=hue;}`,
 `varying vec3 clr;void main(){vec2 uv=2.*gl_PointCoord-1.;float q=length(uv);if(q>=1.)discard;gl_FragColor=vec4(clr,${gl?'pow(1.-q,2.95)*.7':'1.-smoothstep(.37,.97,q)'});}`,{},{depthWrite:false,transparent:true,blending:gl?T.AdditiveBlending:T.NormalBlending}));p.frustumCulled=false;scene.add(p);return p}
let glints=points(lights,true),dust=[],fire=[];
for(let i=0;i<1500;i++)dust.push([R(-24,24),R(.19,10),R(-24,24),R(.029,.103),pick([0xffef86,0xfff3dc,0xff927b,0xffedb2])])
for(let i=0;i<1200;i++)fire.push([0,0,0,R(.035,.144),pick([0xff6081,0xffdb69,0x54ffea,0xfff9a4,0xffb2e2,0xffffff])])
const specks=points(dust),blast=points(fire),air=group(scene)
for(let i=0;i<890;i++){let t=box(air,pick([0xffc8ab,0xf96a85,0xffb4c7,0xffe5b0]),R(-23,23),R(0,18),R(-23,23),R(.048,.14),.018,.074,-.38);t.rotation.set(R(0,pi),R(0,pi),R(0,pi))}
bake(air);air.children[0].material=shader(surface.vertexShader.replace('nrm=mat3','wp.y=mod(wp.y-time*.53,18.);wp.x+=sin(wp.z+time*.92)*.86;wp.z+=cos(time*.61+wp.x);nrm=mat3').replace('attribute vec4','uniform float time;attribute vec4'),surface.fragmentShader)
let shadeG=new T.PlaneGeometry(2,2);shadeG.rotateX(-pi/2)
let shadows=new T.InstancedMesh(shadeG,shader(`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,`varying vec2 v;void main(){gl_FragColor=vec4(.17,.026,.23,.51*(1.-smoothstep(.06,.5,length(v-.5))));}`,{},{transparent:true,depthWrite:false}),shades.length+17);shadows.frustumCulled=false;scene.add(shadows)
let tmp=new T.Object3D()
function splot(i,x,z,r,d){tmp.position.set(x,.052,z);tmp.scale.set(r,1,d);tmp.updateMatrix();shadows.setMatrixAt(i,tmp.matrix)}
shades.forEach((q,i)=>splot(i,...q))
let wedding=false,walking=0,party=false,pair=0,spin=0
function animate(t){
 time.value=t;glory.visible=wedding;glory.position.y=3.09+.12*sin(t*2);glory.rotation.y=.62*sin(t*2);glory.scale.setScalar(.97+.065*sin(4*t));blast.visible=party;
 if(party){let a=blast.geometry.attributes.position;for(let i=0;i<fire.length;i++){let n=i%6,b=(t*.63+n*.314+(n<4?0:i*.1783))%1,q=i*49.401,h=sin(i*6.671),r=(1-pow(1-b,3))*(2.68+sin(4*i)),u=sqrt(1-h*h)*r;let skyburst=n<4;
 if(skyburst)a.setXYZ(i,[-8,6,-4,2.5][n]+u*cos(q),[7,8,9,6.4][n]+h*r-b*b*2,-24-n*1.41+u*sin(q))
 else a.setXYZ(i,(n===4?-1:1)*1.73+cos(q)*b*3.72,4.94*b-5*b*b+1.9*sin(pi*b)+.06,-17.73+sin(q)*b*4.6)
 a && (blast.geometry.attributes.rad.array[i]=fire[i][3]*(1-b*b)*1.4)}a.needsUpdate=true;blast.geometry.attributes.rad.needsUpdate=true}
 ficons.forEach((g,i)=>{g.rotation.y=.87*sin(t*1.49+i);g.position.y=[2.9,2.44,1.98,2.88,1.86,2.44][i]+.135*sin(t*2.3+i)})
 specks.position.set(sin(t*.68),sin(t*.53)*.47,cos(t*.51));specks.rotation.y=sin(.12*t)*.15
 actors.forEach(({pl,body,hd,parts,x,z},i)=>{let hero=i===16,duo=i<2,q=t*2.9+i*2.3,dance=(party||hero&&spin>0),bop=t*6.283+i%2*pi,run=hero?walking:0;
 if(!hero){let k=i===0?-1:1,cc=i>=7&&i<=12;pl.position.x=x+(duo?-k*pair*.1:0)+(dance?.157*sin(bop):0);pl.position.z=z;pl.rotation.y=(duo?-k*(.52+pair*.88):cc?(x<0?1:-1)*1.91:i===2?0:(x>0?-.91:.91))+(dance?sin(bop)*.51:sin(q*.47)*.11)}
 body.position.y=.022*sin(q)+run*.094*abs(sin(t*12))+(dance?.155*abs(cos(bop)):0);hd.rotation.set(.033*sin(q+2),.136*sin(q*.71),.078*sin(q*.66)+(dance?.124*cos(bop):0));body.rotation.z=dance?sin(bop)*.173:.026*sin(q);
 body.rotation.x=.17*run
 for(let [s,arm,foot] of parts){arm.rotation.z=s*(.29+.104*sin(q)+(dance?1.33+.78*sin(bop):0));arm.rotation.x=run*s*sin(t*12)*.911-(duo?1.24*pair:0);foot.position.z=-run*s*.21*sin(t*12);foot.position.y=.23+run*max(0,s*cos(t*12))*.17+(dance?max(0,s*sin(bop))*.189:0)}
 splot(i+shades.length,pl.position.x,pl.position.z,.86*pl.scale.x,.56*pl.scale.x)
 });shadows.instanceMatrix.needsUpdate=true
}
let frames=0;
function draw(){
 let tall=cam.position.y>5.21;
 for(let tree of trees){
 let a=tree.position.z-you.pl.position.z,b=Math.abs(tree.position.x-cam.position.x);
 tree.visible=!(tall&&a>.16&&a<9.3&&b<3.68*tree.scale.x+1.56)
 }

 if(frames++%(capture?3:eco?5:2)===0){mirror.position.copy(cam.position);mirror.position.y=-1.48-cam.position.y;let dir=cam.getWorldDirection(V());dir.y*=-1;mirror.lookAt(mirror.position.clone().add(dir));mirror.fov=cam.fov;mirror.updateProjectionMatrix();water.visible=air.visible=glints.visible=specks.visible=shadows.visible=blast.visible=false;reflect.value=1;ren.setRenderTarget(rt);ren.render(scene,mirror);ren.setRenderTarget(null);reflect.value=0;water.visible=air.visible=glints.visible=specks.visible=shadows.visible=true;blast.visible=party}
 ren.render(scene,cam)
}
function shot(x,y,z,u,v,w,f=51){cam.position.set(x,y,z);cam.lookAt(u,v,w);cam.fov=f;cam.updateProjectionMatrix()}
function cover(t){let phone=width/height<1.04;party=wedding=false;pair=.24;target.visible=false;animate(t);if(phone)shot(.31+.21*sin(.41*t),1.64,-11.58,0,1.74,-18,52+max(0,.53-width/height)*85);else shot(.71+.27*sin(.4*t),1.52,-12.54,-1.54,1.46,-18,42+max(0,1.68-width/height)*24);draw()}

