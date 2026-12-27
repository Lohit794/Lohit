shader_type spatial;
uniform sampler2D albedo_tex : source_color,filter_linear_mipmap_anisotropic,repeat_enable;
uniform sampler2D normal_tex : hint_normal,filter_linear_mipmap,repeat_enable;
uniform sampler2D arm_tex : filter_linear_mipmap,repeat_enable;
uniform float wet=0.;
uniform float night=0.;
uniform int detail=1;
varying vec3 wp;
float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void vertex(){wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;}
void fragment(){
	vec2 p=wp.xz;
	vec2 tc=p/8.35;
	vec3 base=texture(albedo_tex,tc).rgb;
	vec2 lane=abs(mod(p+50.,100.)-50.);
	float tire=abs(mod(min(lane.x,lane.y),4.46)-2.23);
	float dark=smoothstep(.56,.91,tire)*smoothstep(1.37,.94,tire);
	float shine=.86;
	vec2 bump=vec2(0.);
	if(detail>0){
		vec3 arm=texture(arm_tex,tc).rgb;
		base*=.81+.19*arm.r;
		shine=arm.g;
		bump=texture(normal_tex,tc).rg*2.-1.;
		NORMAL=normalize(NORMAL+mat3(VIEW_MATRIX)*vec3(bump.x,0.,-bump.y)*.15);
	}
	float puddle=texture(albedo_tex,p*.023+vec2(.37,.06)).r;
	float slick=wet*clamp(.89-bump.y*.2+(puddle-.35)*1.8,.32,1.);
	ALBEDO=base*vec3(.66,.69,.79)*(.98-dark*.14-slick*.37);
	METALLIC=.035+slick*.43;
	ROUGHNESS=clamp(shine-dark*.11-slick*.68,.085,.94);
	if(wet>.001){
		vec3 r=normalize(wp-CAMERA_POSITION_WORLD);
		r.y=-r.y;
		bool along=lane.x<lane.y;
		float side=along?r.x:r.z;
		float axis=along?p.x:p.y;
		float hit=(round(axis*.01)*100.+sign(side)*14.-axis)/(sign(side+.00001)*max(abs(side),.01));
		vec3 wall=wp+clamp(hit,0.,170.)*r;
		float coord=along?wall.z:wall.x;
		float seed=rand(vec2(floor(coord*.04),round(axis*.01)));
		float h=8.+44.*seed;
		vec2 tile=vec2(coord*.375,wall.y*.31)+bump*vec2(.105,.39);
		vec2 edge=abs(fract(tile)-.5);
		float mask=step(wall.y,h)*step(14.,abs(mod(coord+50.,100.)-50.));
		float window=(1.-smoothstep(.35,.45,edge.x))*(1.-smoothstep(.32,.49,edge.y))*step(.52,rand(floor(tile)));
		vec3 sky=mix(vec3(.62,.54,.72),vec3(.061,.086,.17),night);
		vec3 facade=vec3(.09,.14,.2)+window*mix(vec3(.09,.38,.51),vec3(1.,.45,.21),seed)*(.55+night);
		EMISSION=mix(sky,facade,mask)*slick*pow(1.-max(r.y,0.),2.)*.8;
	}
}
