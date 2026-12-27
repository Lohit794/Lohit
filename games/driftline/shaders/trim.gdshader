shader_type spatial;
render_mode unshaded;
uniform float night=0.;
void fragment(){
	ALBEDO=COLOR.rgb*(.93+night*1.9);
}
