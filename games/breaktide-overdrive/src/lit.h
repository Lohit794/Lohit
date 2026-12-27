#pragma once
static const char *boxVert = R"(#version 300 es
precision highp float;
precision highp int;
layout(location=0)in vec3 coord;
layout(location=1)in vec3 normal;
layout(location=2)in vec2 tex;
layout(location=3)in vec4 center;
layout(location=4)in vec3 ax;
layout(location=5)in vec3 ay;
layout(location=6)in vec3 az;
layout(location=7)in vec3 paint;
uniform mat4 vp,lightVP;
out vec2 uv;
out vec3 shadowPos,pos,wn;
flat out vec3 col;
flat out float mat,seed;
void main(){
 vec3 w=center.xyz+mat3(ax,ay,az)*coord;
 vec3 n=normalize(mat3(normalize(ax),normalize(ay),normalize(az))*normal);
 pos=w;uv=tex;col=paint;mat=mod(center.w,64.);wn=n;
 seed=fract(dot(floor(center.xyz*2.),vec3(.17131,.363,.493)));
 shadowPos=(lightVP*vec4(w,1.)).xyz*.5+.5;
 gl_Position=vp*vec4(w,1.);
}
)";
static const char *boxFrag = R"(#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
precision highp sampler2DArray;
in vec2 uv;
in vec3 shadowPos,pos,wn;
flat in vec3 col;
flat in float mat,seed;
uniform sampler2DShadow smap;
uniform sampler2DArray maps,weather,art;
uniform vec3 fog,lux,shade,neon,eye,sun,flash;
uniform float night,power,zone,tm,shadowTexel,rain;
uniform int handheld,fast;
uniform sampler2D stains;
out vec4 pix;
float sat(float f){return clamp(f,0.,1.);}
vec3 skyColor(vec3 d){
 // Match the panorama's sun to the light used for shadows.
 vec2 st=vec2((atan(d.x,-d.z)-atan(sun.x,-sun.z))*.15915494+.6003,1.-asin(clamp(abs(d.y),0.,1.))*.6366198);
 vec3 c=textureLod(weather,vec3(st,zone),2.4).rgb;
 if(zone==1.) c=c*vec3(1.08,.76,.53)+vec3(.09,.02,.04);
 if(zone==2.) c=c.bgr*vec3(.52,.61,.86)+vec3(.04,.036,.12);
 return mix(fog,c,smoothstep(-.03,.3,abs(d.y)));
}
float visibility(vec3 w,float nl){
 if(min(w.x,w.y)<=.002||max(w.x,w.y)>=.998||nl<.002||handheld==1)return 1.;
 vec3 p=vec3(w.xy,w.z-(.00027+.00054*(1.-nl)));
 if(fast==1)return texture(smap,p);
 vec2 off=vec2(.78,.36)*shadowTexel;
 return .25*(texture(smap,p+vec3(off,0))+texture(smap,p-vec3(off,0))+
             texture(smap,p+vec3(-off.y,off.x,0))+texture(smap,p+vec3(off.y,-off.x,0)));
}
float facade(vec2 a,float variation){
 vec2 v=fract(a);
 float pane=step(.065,v.x)*step(.08,v.y)*step(v.x,.94)*step(v.y,.89);
 float s=fract(dot(floor(a),vec2(.2321,.0801))+variation);
 return pane*mix(.12,1.,step(.62,s))*(1.-.22*step(.55,v.x));
}
void main(){
 vec3 n=normalize(wn),v=eye-pos;
 float dist=length(v);v/=max(dist,.0001);
 vec3 lp=handheld==1?normalize(vec3(-.45,.78,.41)):sun;
 float L=dot(n,lp),face=visibility(shadowPos,L);
 float x=uv.x,y=uv.y;
 vec2 edges=min(uv,1.-uv);float seam=min(edges.x,edges.y);
 float top=abs(n.y),ground=step(.52,top),side=step(abs(n.z),abs(n.x))*(1.-ground);
 vec2 coord=mix(pos.xy,pos.xz,ground);
 coord=mix(coord,pos.zy,side);
 vec3 tangent=mix(vec3(1,0,0),vec3(0,0,1),side);
 vec3 bitangent=mix(vec3(0,1,0),vec3(0,0,1),ground);
 float layer=(mat==4.||mat==23.)?(zone==1.?4.:0.):mat==5.?2.:(mat==14.||mat==1.||mat==2.||mat==9.||mat==30.)?1.:3.;
 float freq=handheld==1?2.65:mat==4.||mat==23.?.15:mat==5.?.21:.254;
 vec2 world=coord*freq;
 vec4 surface=texture(maps,vec3(world,layer));
 vec2 tilt=(surface.xy*2.-1.);
 float grain=surface.z;
 float rough=clamp(surface.a,.14,.96);
 vec3 color=col,spec=vec3(0.),self=vec3(0.);
 float reflectivity=0.,bump=.33,ao=1.;
 float grit=(grain-(layer==3.?.284:layer==1.?.5:.51));
 vec3 shadowTint=shade;
 float lt=sat(n.y);
 if(mat==1.||mat==2.||mat==9.||mat==22.){
  // A recessed pane, sill, metal frame and a parallax interior behind it.
  float floorHeight=mat==2.?.075:mat==9.?.026:mat==22.?.15:.13;
  float edge=mat==9.?.019:mat==2.?.085:.046;
  float cols=mat==9.?3.:2.;
  float u=fract(x*cols);
  float dframe=min(min(y-floorHeight,.925-y),min(x-edge,1.-x-edge));
  bool window=top<.5&&dframe>0.;
  if(window){
   vec3 viewR=reflect(-v,n);
   vec3 sky=skyColor(viewR);
   float horiz=atan(viewR.x,-viewR.z)*.15915;
   float city=fract(floor(horiz*41.)*.681115)*.26+.082;
   vec2 ref=vec2(horiz*425.,viewR.y*40.);
   float wave=smoothstep(city-.02,city+.015,viewR.y);
   vec3 bounce=mix(vec3(.092,.155,.19)+vec3(.74,.53,.34)*facade(ref,.499)*(.14+night*.78),sky,wave);
   if(viewR.y<-.065)bounce=mix(vec3(.23,.295,.32),vec3(.065,.106,.155),night);
   // The view through the window moves independently of the reflections.
   vec2 dir=vec2(dot(v,vec3(n.z,0.,-n.x)),v.y)/max(dot(n,v),.06);
   vec2 cell=uv*vec2(1.,1.2)-dir*.38;
   vec2 room=fract(cell+vec2(seed,0.));
   float inside=step(.23,room.x)*step(room.x,.846)*step(.683,room.y)*step(room.y,.814);
   float office=step(.62,fract(seed*8.47));
   float blinds=step(.876,fract(seed*4.137))*step(.39,y)*(.56+.38*step(.36,fract(y*30.)));
   vec3 interior=mix(vec3(.035,.063,.102),vec3(.26,.23,.19),office);
   vec3 warm=mix(vec3(1.,.655,.26),vec3(.49,.839,1.),step(.52,seed));
   interior+=warm*(.43*inside+blinds*.25+.12*room.y)*(.33+office);
   float nd=sat(dot(n,v)),fres=.19+.77*pow(1.-nd,3.);
   vec3 tone=mat==22.?vec3(1.,.71,.45):mat==9.?vec3(.50,.74,.92):vec3(.49,.83,.95);
   vec3 pane=bounce*tone*(.54+.44*face+.16*seed)+interior*.34;
   pane=mix(pane,bounce,fres*.63);
   pane+=warm*office*(night*.65+.052)*(1.-fres)*(1.-.43*blinds);
   pane+=.14*warm*step(.76,seed)*step(.64,room.y);
   pane+=vec3(1.,.87,.71)*pow(max(0.,dot(viewR,lp)),235.)*face;
   pane*=1.+grit*.5;
   float sill=smoothstep(.0,.026,dframe);
   pane*=.42+.58*sill;
   if(u<.018||u>.982||dframe<.012||(mat==2.&&abs(y-.681)<.017)){
     color=vec3(.09,.136,.17);reflectivity=.28;
   }else{
    color=vec3(.0);self=pane;
   }
   bump=.0;
  }else{
   color*=.91+grit*2.2;
   if(y<.017||x<.007||x>.993)color*=.46;
   if(y>.96)color*=.72;
   if(top>.7)color*=.75;
   if(top<.6&&mat==2.&&x<.06)color*=1.19;
  }
 }else if(mat==4.||mat==5.||mat==23.){
  if(mat==5.){
   vec2 joint=fract(pos.xz*.735);float e=min(min(joint.x,joint.y),min(1.-joint.x,1.-joint.y));
   color=vec3(.86,.85,.815)*(.32+.75*grain);
   color*=.55+.45*smoothstep(0.,.011,e);
  }else if(mat==4.){
   color=vec3(.84,.9,.96)*grain*(zone==1.?1.78:1.31);
   float stripe=min(abs(mod(pos.x+13.,26.)-13.),abs(mod(pos.z+13.,26.)-13.));
   color*=.9+.19*smoothstep(.5,2.6,stripe);
  }else color=col*(.5+1.54*grain)*mix(.33,1.,smoothstep(.13,.29,grain));
  vec4 stain=texture(maps,vec3(pos.xz*.062,4.));
  float wet=mix(.16+.77*night,1.,rain)*smoothstep(.10,.28,stain.z);
  if(rain>.5){
    vec2 rippleUV=pos.xz*1.84;
    vec2 key=floor(rippleUV);
    vec2 jitter=fract((key.xy+key.yx*.612)*vec2(.326,.413));
    float phase=fract(tm*2.64+dot(jitter,vec2(.69,.75)));
    vec2 d=fract(rippleUV)-.5-(jitter-.5)*.58;
    float distR=length(d);
    float ripple=(1.-smoothstep(.008,.037,abs(distR-phase*.28)))*(1.-phase)*wet;
    tilt+=d*(ripple*1.91);
    self+=ripple*vec3(.195,.23,.26);
    color*=.83;
  }
  rough=mix(rough,.08,wet);
  bump=.46-.31*wet;reflectivity=wet*(mat==5.?.18+rain*.24:.73+rain*.17);
  float soot=texture(stains,pos.xz/160.+.5).r;
  color*=(1.-wet*.3)*(1.-soot*.82);
  reflectivity*=1.-soot;
  color+=vec3(.12,.031,.007)*soot*smoothstep(.29,.39,stain.z);
  if(zone==2.){
   vec2 d=abs(mod(pos.xz+13.,26.)-13.);
   float glow=exp(-.055*dot(d,d));
   self+=vec3(.03,.115,.17)*glow;
  }
 }else if(mat==6.||mat==29.){
  self=color*1.26;color*=.13;bump=0.;
 }else if(mat==7.){
  float k=abs(x-.5)+abs(y-.5);
  float z=sat(1.-k*1.35);
  color=mix(vec3(.49,.085,.016),vec3(.92,.24,.04),z);
  self=vec3(1.,.32,.03)*z*1.4+vec3(.9,.74,.32)*step(k,.234);
  if(y<.065||y>.935||abs(k-.28)<.015||abs(y-.14)<.016)self*=.14;
  self*=.933+.11*sin(tm*3.+y*4.);
 }else if(mat==8.){
  color*=.94+grit*1.42;
  if(fract(x*3.)<.02||seam<.022)color*=.48;
  if(y>.778&&y<.813)self+=.25*col;
  reflectivity=.12;
 }else if(mat==10.){
  if(top<.5) color=mix(vec3(1.,.61,.021),vec3(.037,.045,.051),step(.5,fract((x+y*.21)*6.)));
  color*=.85+grit*2.;
 }else if(mat==11.||mat==28.){
  color*=.61+.39*smoothstep(.15,.34,fract(x*14.))+.13*step(.85,fract(x*14.));
  color*=.86+grit*2.;
  if(seam<.045)color*=.55;
  reflectivity=.13;
 }else if(mat==14.||mat==30.){
  color*=.85+grit*3.+.09*seed;
  if(seam<.009)color*=.58;
 }else if(mat==17.){
  color*=.19;reflectivity=.76;rough=.055;bump=.035;
 }else if(mat==18.){
  // Fan-shaped crown leaves. A folded mesh gives each frond a lit ridge.
  float s=abs(y-.5)*2.;
  float f=fract(x*29.-s*1.4);
  float detail=1.-smoothstep(10.,33.,dist);
  if((s>.96||f<.10*s)&&detail>.71)discard;
  color*=.6+.28*mix(.45,step(.47,f),detail)+.27*(1.-s)+.34*(1.-x)+grit;
  self=color*.14;bump=.31;
 }else if(mat==21.){
  float glass=facade(vec2(x*10.,pos.y/3.4),seed);
  color=mix(col*.45,vec3(.14,.32,.45),glass);
  self=vec3(.94,.67,.37)*glass*night*step(.43,seed);
 }else if(mat>=32.&&mat<48.){
  vec3 label=texture(art,vec3(x,1.-y,mat-32.)).rgb;
  float light=(mat==41.||mat==42.||mat==44.||mat==46.)?.05:.56+night*.85;
  color=label*(1.-.53*light)*(.95+grit*.91);
  self=label*light;
  if(seam<.016){self*=.62;color*=.73;}
  bump=.08;
 }else if(mat==48.){
  color*=.48;bump=0.;rough=.049;reflectivity=.93;
  self=col*.49*pow(1.-sat(dot(n,v)),2.);
 }else if(mat==16.){
  color=vec3(.057,.061,.073)*(.86+grit*2.+.27*step(.45,fract(x*31.)));
  bump=1.;
 }else if(mat==24.){
  color=col*(.65+.24*step(.47,fract(x*13.)))*(.88+.32*step(.59,fract(y*9.)));reflectivity=.17;
 }else if(mat==25.){
  float weave=step(.55,fract(coord.x*285.+sin(coord.y*1350.)));
  color*=.82+.17*weave+grit*2.;
 }else if(mat==31.){
  float fin=fract(y*9.);color*=.21+.7*step(.5,fin)+.18*step(.87,fin);if(seam<.046)color=col;
 }else{
  color*=.93+grit*(handheld==1?1.74:1.37);
  if(mat==12.||mat==15.)color*=.75+.25*smoothstep(0.,.04,seam);
  if(mat==3.||mat==15.||mat==27.){reflectivity=.27;rough*=.73;}
  if(mat==13.)color*=.64+.33*step(.1,fract(y*14.));
 }
 if(handheld==1){bump*=.63;reflectivity*=.74;}
 vec3 normal=normalize(n+bump*(tangent*tilt.x-bitangent*tilt.y));
 float diffuse=max(dot(normal,lp),0.)*face;
 float hemi=sat(.5+.5*normal.y);
 vec3 ambient=mix(shadowTint*vec3(.58,.53,.57),shadowTint*vec3(1.17,1.19,1.24),hemi);
 if(handheld==1)ambient=mix(vec3(.21,.246,.31),vec3(.635,.697,.812),hemi);
 vec3 key=handheld==1?mix(vec3(1.1,1.07,1.01),vec3(.39,.67,.76),night*.73):lux;
 vec3 val=color*(ambient+key*diffuse*.83);
 vec3 R=reflect(-v,normal);
 float fresnel=pow(1.-sat(dot(v,normal)),3.);
 if(reflectivity>.008){
  vec3 env=skyColor(R);
  if(rain>.5)env=mix(env,fog,.24);
  if(mat==4.||mat==23.||mat==5.){
   float building=step(.24,fract(atan(R.z,R.x)*3.75));
   env=mix(env,vec3(.12,.18,.25),building*.52);
   if(zone==2.){
    float light=pow(max(0.,sin(atan(R.z,R.x)*12.)),11.);
    env+=mix(vec3(1.,.085,.44),vec3(0.,.77,1.),step(.5,building))*light;
   }
  }
  val=mix(val,env,reflectivity*(.22+.68*fresnel));
 }
 float peak=pow(sat(dot(R,lp)),mix(120.,9.,rough));
 val+=peak*face*key*(.055+.54*reflectivity);
 if(handheld==1){
  val+=vec3(.24,.45,.67)*pow(sat(dot(R,normalize(vec3(.65,.45,-.7)))),13.)*(.45+reflectivity);
  val+=vec3(1.,.38,.105)*power*sat(-pos.z-.34)*.52;
 }else{
  vec3 delta=flash-pos;
  float fall=power*sat(1.-dot(delta,delta)*.0025)*(.26+.74*max(dot(n,normalize(delta+vec3(.001))),0.));
  val+=vec3(1.,.4,.095)*fall;
  if(night>.8){
   vec2 a=mod(pos.xz+13.,26.)-13.;
   float direct=sat(1.-abs(pos.y-3.)*.16);
   val+=color*vec3(.068,.14,.22)*direct;
   val+=color*vec3(.34,.107,.04)*exp(-.032*dot(a,a))*direct;
  }
 }
 val+=self;
 float t=1.-exp(-max(dist-7.,0.)*(zone==1.?.0066:zone==2.?.0057:.0046));
 if(rain>.5&&handheld==0)t=1.-(1.-t)*exp(-max(dist-5.,0.)*.0057);
 if(mat==21.)t=max(t,.47);
 vec3 haze=fog+pow(sat(dot(-v,lp)),7.)*vec3(.26,.125,.04);
 pix=vec4(mix(val,haze,min(t,.92)),1.);
}
)";

static const char *skyFrag = R"(#version 300 es
precision highp float;
precision highp sampler2DArray;
in highp vec2 xy;
uniform vec3 ahead,rightv,up,eye,fog,water,wave,sun;
uniform float rain;
uniform float tm,night,zone;
uniform sampler2DArray weather,maps;
out vec4 pix;
vec3 clouds(vec3 d){
 float a=dot(sun,d);
 float u=(atan(d.x,-d.z)-atan(sun.x,-sun.z))*.15915494;
 vec2 tc=vec2(u+.6003,1.-asin(clamp(d.y,0.,1.))*.6366198);
 if(zone==2.)tc.y*=.84;
 vec3 sky=textureLod(weather,vec3(tc,zone),.25).rgb;
 if(zone==0.)sky=sky*vec3(.84,.97,1.07)+vec3(.021,.047,.046);
 if(zone==1.)sky=pow(sky,vec3(1.14,1.38,1.44))*vec3(1.34,.815,.654)+vec3(.15,.021,.076);
 if(zone==2.){
  sky=sky.bgr*vec3(.41,.44,.77)+vec3(.008,.042,.14);
  sky+=vec3(.63,.84,1.)*smoothstep(.99928,.99942,a);
  sky+=vec3(.13,.31,.47)*pow(max(a,0.),98.);
 }else{
  sky+=vec3(1.,.79,.43)*(.35*pow(max(a,0.),13.)+.58*pow(max(a,0.),218.));
 }
 if(rain>.5){
   float gray=dot(sky,vec3(.32,.54,.14));
   sky=mix(sky*.72,gray*vec3(.34,.48,.63),.72)+fog*.087;
 }
 return mix(fog,sky,smoothstep(-.036,.167,d.y));
}
void main(){
 vec3 d=normalize(ahead+rightv*xy.x+up*xy.y);
 vec3 c;
 if(d.y>=-.00001)c=clouds(d);
 else{
  float t=(-1.65-eye.y)/d.y;
  vec2 p=eye.xz+t*d.xz;
  float lod=clamp(log2(max(0.01,t)*.18),1.2,6.);
  vec2 m=textureLod(maps,vec3(p*vec2(.038,.091)+tm*vec2(.025,.016),0.),lod+.43).rg;
  vec2 n=textureLod(maps,vec3(p*.064-tm*vec2(.046,.016),4.),lod).rg;
  vec3 normal=normalize(vec3((m.x+n.y-1.)*.68,1.,(m.y+n.x-1.)*.7));
  vec3 ref=reflect(d,normal);
  float f=pow(1.-max(dot(-d,normal),0.),3.);
  vec3 a=mix(water,wave,.37+.2*sin(p.x*.18+cos(p.y*.11))+n.x*.2);
  float streak=pow(max(dot(sun,ref),0.),180.);
  c=mix(a,clouds(ref),.13+.76*f)+streak*vec3(1.,.81,.55);
  float shore=1.-smoothstep(78.9,82.6,max(abs(p.x),abs(p.y)));
  c+=vec3(.51,.71,.83)*shore*smoothstep(.42,.61,n.x);
  c=mix(c,fog,smoothstep(64.,340.,t));
 }
 pix=vec4(c,1.);
}
)";
static const char *spriteVert = R"(#version 300 es
precision highp float;
layout(location=0)in vec3 coord;
layout(location=2)in vec2 tex;
layout(location=3)in vec4 center;
layout(location=4)in vec3 ax;
layout(location=5)in vec3 ay;
layout(location=6)in vec3 az;
layout(location=7)in vec3 paint;
uniform mat4 vp;
uniform vec3 rightv,up;
out vec2 uv;flat out vec3 tint;
flat out float life,mode,layer;
void main(){
 float a=ay.x;
 vec2 q=vec2(coord.x*cos(a)-coord.y*sin(a),coord.y*cos(a)+coord.x*sin(a))*ax.x;
 vec3 p=center.xyz+rightv*q.x+up*q.y;
 if(center.w==56.){
   vec3 wind=vec3(-.166,1.,.058);
   vec3 lateral=normalize(cross(wind,cross(rightv,up))+rightv*.001);
   if(dot(lateral,rightv)<0.)lateral=-lateral;
   p=center.xyz+lateral*coord.x*ax.y+wind*coord.y*ax.x;
 }
 gl_Position=vp*vec4(p,1.);
 uv=tex;tint=paint;life=az.x;mode=center.w;layer=az.y;
}
)";
static const char *spriteFrag = R"(#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 uv;flat in vec3 tint;
flat in float life,mode,layer;
uniform sampler2DArray sprites;
uniform float night;
out vec4 pix;
void main(){
 if(mode==56.){
    float a=life*max(0.,1.-abs(uv.x*2.-1.))*(1.-uv.y);
    pix=vec4(tint*a,a*.37);return;
 }
 float d=length(uv-.5)*2.;
 if(d>=1.)discard;
 vec4 m=texture(sprites,vec3(uv,layer));
 float fade=1.-smoothstep(.7,1.,d);
 if(mode==52.){
  float a=m.a*fade*min(1.,life*1.8)*.66;
  vec3 c=mix(tint*vec3(.36,.372,.4),tint*vec3(1.16,1.18,1.21),m.r*1.45);
  c*=1.-night*.28;
  c+=vec3(.7,.213,.04)*smoothstep(.6,1.,life)*m.g;
  pix=vec4(c*a,a);
 }else if(mode==53.){
  float hot=clamp(m.g*1.45+life*.72-d*.26-.24,0.,1.);
  vec3 c=mix(tint*.31,tint*1.47,hot)+vec3(1.,.65,.21)*smoothstep(.55,.95,hot);
  float a=m.a*fade*min(1.,life*3.)*.85;
  pix=vec4(c*a,a*.81);
 }else{
  float halo=exp(-d*6.)*(1.-d)+pow(max(0.,1.-d),15.);
  pix=vec4(tint*(life*halo),0.);
 }
}
)";
static const char *blurFrag = R"(#version 300 es
precision highp float;
in highp vec2 xy;
uniform sampler2D src;
uniform vec2 ofs;
uniform int stepnum;
out vec4 pix;
vec3 pick(vec2 p){
 vec3 c=texture(src,p).rgb;
 if(stepnum==0) c*=smoothstep(.62,1.,max(c.r,max(c.g,c.b)));
 return c;
}
void main(){
 vec2 uv=xy*.5+.5;
 vec3 a=pick(uv)*.227027;
 a+=(pick(uv-1.384615*ofs)+pick(uv+1.384615*ofs))*.316216;
 a+=(pick(uv-3.230769*ofs)+pick(uv+3.230769*ofs))*.070270;
 pix=vec4(a,1.);
}
)";
static const char *copyFrag = R"(#version 300 es
precision highp float;
in highp vec2 xy;
uniform highp sampler2D zbuf;
uniform int fast;
uniform sampler2D frame,bloom;
uniform vec2 texel;
uniform float night;
out vec4 pix;
float luma(vec3 c){return dot(c,vec3(.26,.63,.11));}
float linearZ(vec2 p){
 float d=texture(zbuf,p).r;
 float scale=d<.099?1.-d/.098:(1.-d)/.90;
 return .085/(scale+.000207);
}
float occ(vec2 p,vec2 d,float z){
 float a=linearZ(p+d),b=linearZ(p-d);
 vec2 h=(z-vec2(a,b))/max(.001,z);
 h*=1.-smoothstep(vec2(.09),vec2(.45),abs(h));
 return clamp((h.x+h.y)*11.-.018,0.,1.);
}
void main(){
 vec2 uv=xy*.5+.5;
 vec2 tx=vec2(texel.x,0.),ty=vec2(0.,texel.y);
 vec3 c=texture(frame,uv).rgb;
 vec3 a=texture(frame,uv-tx).rgb,b=texture(frame,uv+tx).rgb;
 vec3 e=texture(frame,uv-ty).rgb,f=texture(frame,uv+ty).rgb;
 vec3 lo=min(c,min(min(a,b),min(e,f))),hi=max(c,max(max(a,b),max(e,f)));
 float diff=luma(hi-lo);
 vec3 avg=(a+b+e+f)*.25;
 c=mix(c+(c-avg)*.11,avg,.235*smoothstep(.14,.44,diff));
 float z=linearZ(uv);
 if(z<78.&&fast==0){
  float k=clamp(135./z,2.4,10.);
  float o=occ(uv,tx*k,z)+occ(uv,ty*k,z)+occ(uv,(tx+ty)*k*.42,z)+occ(uv,(tx-ty)*k*.42,z);
  c*=1.-o*.083;
 }
 vec3 glow=texture(bloom,uv).rgb;
 c+=glow*(.24+night*.44);
 c=mix(vec3(luma(c)),c,1.10);
 c=(c-.44)*1.075+.457;
 c=mix(c,c/(.41+c*.62),smoothstep(.88,1.35,max(c.r,max(c.g,c.b)))*.57);
 c*=1.-.137*dot(xy,xy)*.56;
 pix=vec4(c,1.);
}
)";
