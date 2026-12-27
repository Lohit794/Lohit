shader_type spatial;
render_mode cull_disabled;
uniform sampler2D albedo_tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D normal_tex : hint_normal, filter_linear_mipmap, repeat_enable;
uniform sampler2D arm_tex : filter_linear_mipmap, repeat_enable;
uniform float span=4.;
uniform float gain=1.;
uniform float depth=.34;
uniform float wet=0.;
uniform int detail=1;
varying vec2 tc;
varying vec3 tdir;
varying vec3 bdir;
void vertex(){
	vec3 wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
	vec3 n=normalize(MODEL_NORMAL_MATRIX*NORMAL);
	vec3 t=normalize(cross(n,abs(n.y)>.86?vec3(0.,0.,1.):vec3(0.,1.,0.)));
	vec3 b=cross(n,t);
	tc=vec2(dot(wp,t),-dot(wp,b))/span;
	tdir=mat3(VIEW_MATRIX)*t;
	bdir=mat3(VIEW_MATRIX)*b;
}
void fragment(){
	vec3 albedo=texture(albedo_tex,tc).rgb;
	float rough=.8;
	float metal=0.;
	float occlusion=1.;
	if(detail>0){
		vec3 arm=texture(arm_tex,tc).rgb;
		rough=arm.g;
		metal=arm.b;
		occlusion=mix(.6,1.,arm.r);
		vec2 perturb=texture(normal_tex,tc).rg*2.-1.;
		NORMAL=normalize(NORMAL+depth*(tdir*perturb.x+bdir*perturb.y));
	}
	ALBEDO=COLOR.rgb*albedo*gain*(1.-wet*.24)*occlusion;
	ROUGHNESS=clamp(rough*(1.-.63*wet),.12,1.);
	METALLIC=metal*.82;
}
