shader_type spatial;
render_mode cull_disabled;
varying vec3 wp;
uniform float night=0.;
uniform float wet=0.;
uniform vec4 launch=vec4(0.);
uniform float wake=0.;
float coast(vec2 p,vec2 mid,vec2 size){
	vec2 d=abs(p-mid)-size;
	return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.);
}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
	vec2 p=wp.xz;
	float a=sin(p.x*.91+p.y*2.+TIME*1.9);
	float b=cos(p.y*3.3+1.4*a+p.x*.39-TIME*1.3);
	float c=sin(p.x*1.6-2.25*p.y+TIME+2.*b);
	float shine=smoothstep(1.26,2.0,c+b);
	float edge=coast(p,vec2(0.),vec2(569.,535.));
	edge=min(edge,coast(p,vec2(-1200.,0.),vec2(520.,555.)));
	edge=min(edge,coast(p,vec2(0.,-1055.),vec2(569.,375.)));
	vec3 col=mix(vec3(.055,.58,.58),vec3(.009,.18,.35),smoothstep(0.,86.,edge));
	float foam=1.-smoothstep(.8,2.7,abs(edge+sin(TIME+p.y)*.52+c*.5));
	if(wake>.01) {
		vec2 delta=p-launch.xy;
		float aft=-dot(delta,launch.zw);
		if(aft>0. && aft<36.) {
			float across=abs(dot(delta,vec2(launch.w,-launch.z)));
			float wake_width=1.+aft*.25+c*.16;
			float outboard=1.-smoothstep(.26,1.8+aft*.06,abs(across-wake_width));
			float froth=1.-smoothstep(.46,2.1,across);
			float swell=.57+.29*b+.22*cos(aft*3.1-TIME*6.+c);
			foam=max(foam,clamp(wake*(outboard+froth)*swell,0.,1.)*smoothstep(0.,2.,aft)*(1.-smoothstep(2.,36.,aft)));
		}
	}
	col+=vec3(.42,.32,.24)*shine;
	NORMAL=normalize(NORMAL+vec3(a,b,c)*(.1+wet*.12));
	ALBEDO=mix(col,vec3(.84,1.,1.),foam);
	EMISSION=(.21-night*.15)*col+shine*.11;
	ROUGHNESS=.19;
	METALLIC=.21;
}
