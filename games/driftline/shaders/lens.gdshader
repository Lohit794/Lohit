shader_type spatial;
render_mode unshaded,fog_disabled,depth_test_disabled,depth_draw_never,cull_disabled;
uniform sampler2D frame : hint_screen_texture, repeat_disable, filter_linear;
uniform sampler2D depth_tex : hint_depth_texture, repeat_disable, filter_nearest;
uniform float speed=0.;
uniform float mist=0.;
uniform float night=0.;
uniform bool high=false;
void vertex(){POSITION=vec4(VERTEX.xy,1.,1.);}
float depth_at(vec2 p,mat4 inv){
	float d=textureLod(depth_tex,p,0.).x;
#if CURRENT_RENDERER == RENDERER_COMPATIBILITY
	vec3 ndc=vec3(p,d)*2.-1.;
#else
	vec3 ndc=vec3(p*2.-1.,d);
#endif
	vec4 v=inv*vec4(ndc,1.);
	return min(-v.z/v.w,800.);
}
void fragment(){
	vec2 p=SCREEN_UV;
	vec3 col=textureLod(frame,p,0.).rgb;
	float z=depth_at(p,INV_PROJECTION_MATRIX);
	if(high&&z<95.){
		float ao=0.;
		float radius=clamp(92./z,2.,16.);
		for(int i=0;i<8;i++){
			float a=2.4*float(i);
			vec2 o=vec2(cos(a),sin(a))*radius*(.45+.08*float(i))/VIEWPORT_SIZE;
			float diff=z-depth_at(p+o,INV_PROJECTION_MATRIX);
			ao+=smoothstep(.06,.39,diff)*(1.-smoothstep(.61,1.95,diff));
		}
		col*=1.-ao*.052;
	}
	if(speed>.02){
		vec2 dir=(p-.5)*speed*.015*smoothstep(.15,.6,length(p-.5));
		vec3 blur=vec3(0.);
		for(int i=-2;i<=2;i++){blur+=textureLod(frame,p+dir*float(i),0.).rgb;}
		col=mix(col,blur*.2,.78);
	}
	if(high&&mist>.02){
		vec3 ray=(INV_PROJECTION_MATRIX*vec4(p*2.-1.,1.,1.)).xyz;
		vec3 dr=mat3(INV_VIEW_MATRIX)*ray/abs(ray.z);
		float fog=0.;
		float step_len=min(z,110.)*.16667;
		for(int i=0;i<6;i++){
			vec3 pos=CAMERA_POSITION_WORLD+dr*(float(i)+.5)*step_len;
			float cloud=.58+.26*sin(pos.x*.11+TIME*.3)+.16*cos(pos.z*.17-TIME*.19);
			fog+=cloud*exp(-max(pos.y,0.)*.062)*step_len*.013;
		}
		col=mix(col,vec3(.65,.73,.81)*(1.-night*.7),mist*(1.-exp(-fog)));
	}
	ALBEDO=col;
	ALPHA=1.;
}
