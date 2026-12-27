shader_type spatial;
render_mode cull_disabled;
uniform float night=0.;
varying vec3 wp;
varying vec3 world_normal;
void vertex(){
	wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	world_normal=MODEL_NORMAL_MATRIX*NORMAL;
}
void fragment(){
	vec3 n=normalize(world_normal);
	vec3 eye=normalize(CAMERA_POSITION_WORLD-wp);
	vec3 reflected=reflect(-eye,n);
	float coat=pow(max(1.-abs(dot(n,eye)),0.),3.);
	vec3 base=COLOR.rgb;
	float mirrored=smoothstep(-.16,.35,reflected.y);
	vec3 sky=mix(vec3(.42,.21,.14),vec3(.15,.42,.62),mirrored);
	float dark=step(.04,base.b-base.r)*step(base.r,.25);
	float line=sin(23.*reflected.x+11.*reflected.z+.18*wp.z);
	float buildings=step(.19,line)*step(reflected.y,line*.43);
	sky*=1.-buildings*.51;
	vec3 light=mix(sky,vec3(.05,.065,.15),night);
	ALBEDO=mix(base,light,dark*.33);
	METALLIC=.31+.24*dark;
	ROUGHNESS=.224-.082*dark;
	EMISSION=light*(.07+coat*.58+dark*.22)+vec3(1.,.69,.51)*pow(max(0.,1.-abs(reflected.y-.16)),49.)*(1.-night)*.33;
}
