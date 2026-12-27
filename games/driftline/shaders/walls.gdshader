shader_type spatial;
uniform sampler2D albedo_tex:source_color,filter_linear_mipmap,repeat_enable;
uniform sampler2D normal_tex:hint_normal,filter_linear_mipmap,repeat_enable;
uniform sampler2D arm_tex:filter_linear_mipmap,repeat_enable;
uniform int detail=1;
uniform float night=0.;
varying vec3 wp;
varying vec3 normal_world;
void vertex(){
	wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	normal_world=MODEL_NORMAL_MATRIX*NORMAL;
}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void fragment(){
	bool side=abs(normal_world.x)>.7;
	float across=side?wp.z:wp.x;
	vec2 unit=vec2(across*.385,wp.y*.305);
	float rnd=hash(floor(unit)+floor(side?wp.x:wp.z));
	vec2 f=fract(unit);
	float extent=smoothstep(120.,315.,length(VERTEX));
	vec2 edge=abs(f-.5);
	float pane=step(.073,f.x)*step(.2,f.y)*step(f.y,.925);
	pane=mix(pane,.63,extent)*step(abs(normal_world.y),.3);
	vec3 shell=COLOR.rgb*(.76+.38*texture(albedo_tex,unit*.58).rgb);
	vec3 eye=normalize(CAMERA_POSITION_WORLD-wp);
	vec3 ray=reflect(-eye,normal_world);
	float glint=clamp(ray.y*.9+.36+wp.y*.002,0.,1.);
	vec3 glass=mix(vec3(.035,.087,.136),vec3(.42,.73,.89),glint);
	float silhouette=hash(floor(vec2(across*.052+ray.x*3.,wp.x*.006+ray.z*3.)));
	glass*=.65+.35*smoothstep(silhouette*.59-.21,silhouette*.59,ray.y);
	glass+=vec3(.36,.11,.14)*max(0.,sin(ray.x*2.75+ray.z*2.3))*(1.-night);
	float curtain=1.;
	if(detail>0 && extent<.96){
		float back=fract(f.x+(side?eye.z:eye.x)*.23);
		curtain=.58+.42*smoothstep(.03,.28,abs(back-.5));
		if(rnd>.52 && f.y>rnd*.58+.19)curtain*=.61+.24*step(.45,fract(f.y*21.));
		glass*=curtain;
		float bar=step(.49,f.x)*step(f.x,.516)+step(.78,f.y)*step(f.y,.811);
		glass*=1.-bar*.68;
		if(detail==2){
			vec2 b=texture(normal_tex,unit*.58).rg*2.-1.;
			NORMAL=normalize(NORMAL+vec3(b,0.)*(1.-pane)*.23);
			shell*=.83+.17*texture(arm_tex,unit*.58).r;
		}
	}
	float light=step(.63,rnd)*night*pane*curtain;
	ALBEDO=mix(shell,glass,pane);
	ROUGHNESS=mix(.77,.23,pane);
	METALLIC=pane*.36;
	EMISSION=glass*pane*.23+light*mix(vec3(.45,.95,1.19),vec3(1.4,.65,.21),step(.768,rnd));
}
