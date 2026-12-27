shader_type sky;
uniform float daylight=0.8;
uniform float dusk=1.;
uniform float clouds=0.;
uniform vec3 star_dir=vec3(.19,.13,-.97);
float hash(vec2 p){return fract(sin(dot(p,vec2(41.17,19.63)))*4325.37);}
float noise(vec2 p){
	vec2 i=floor(p),f=smoothstep(vec2(0),vec2(1),fract(p));
	return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void sky(){
	vec3 v=EYEDIR;
	float h=clamp(v.y,0.,1.);
	vec3 top=mix(vec3(.018,.023,.1),vec3(.06,.45,.8),daylight);
	vec3 edge=mix(vec3(.16,.11,.32),vec3(.83,.95,1.),daylight);
	top=mix(top,vec3(.23,.16,.57),dusk);
	edge=mix(edge,vec3(1.,.65,.35),dusk);
	vec3 col=mix(edge,top,smoothstep(-.02,.62,pow(h,.78)));
	col+=vec3(.26,-.08,.075)*dusk*exp(-abs(h-.19)*8.);
	vec2 p=v.xz/(h+.02)*vec2(2.4,3.9)+vec2(TIME*.015,0.);
	float c=noise(p)*.58+.29*noise(p*2.1)+noise(p*5.3)*.13;
	col=mix(col,mix(edge,vec3(.35,.38,.5),clouds),smoothstep(.465,.74,c)*smoothstep(.02,.15,h)*.48);
	float sun=distance(v,normalize(star_dir));
	col+=vec3(1.,.52,.145)*exp(-sun*6.)*.93;
	if(sun<.079 && (h>star_dir.y || fract(v.y*92.)>.24)){
		col=mix(vec3(1.5,.45,.1),vec3(2.,1.74,.94),smoothstep(star_dir.y-.078,star_dir.y+.078,h));
	}
	if(h>.04)col+=step(.998,hash(floor(v.xz/(h+.3)*290.)))*(1.-daylight)*.49;
	COLOR=mix(col,vec3(.4,.45,.55)*(.37+daylight*.72),clouds*.77);
}
