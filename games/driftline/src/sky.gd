extends Node3D
var env=Environment.new()
var sun=DirectionalLight3D.new()
var sky=ShaderMaterial.new()
var fx=ShaderMaterial.new()
var panel=MeshInstance3D.new()
var city
var camera
var night=0.
var q=1
const SCALES=[.62,.8,.93,1.]
const MINIMA=[.48,.56,.67,.77]
func setup(map,cam):
	city=map
	camera=cam
	var world=WorldEnvironment.new()
	world.environment=env
	add_child(world)
	env.background_mode=Environment.BG_SKY
	env.sky=Sky.new()
	sky.shader=preload("res://shaders/horizon.gdshader")
	env.sky.sky_material=sky
	env.sky.radiance_size=Sky.RADIANCE_SIZE_32
	env.sky.process_mode=Sky.PROCESS_MODE_REALTIME
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.reflected_light_source=Environment.REFLECTION_SOURCE_SKY
	env.fog_enabled=true
	env.fog_mode=Environment.FOG_MODE_DEPTH
	env.fog_sky_affect=0.
	env.glow_intensity=.64
	env.glow_strength=.83
	env.glow_bloom=.055
	env.glow_hdr_threshold=.91
	env.glow_blend_mode=Environment.GLOW_BLEND_MODE_ADDITIVE
	add_child(sun)
	sun.directional_shadow_mode=DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.shadow_normal_bias=1.8
	sun.shadow_bias=.055
	sun.shadow_opacity=.76
	var quad=QuadMesh.new()
	quad.size=Vector2(2,2)
	panel.mesh=quad
	panel.extra_cull_margin=4096.
	panel.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	fx.shader=preload("res://shaders/lens.gdshader")
	fx.render_priority=100
	panel.material_override=fx
	camera.add_child(panel)
	panel.position.z=-1
func quality(value):
	q=value
	city.quality(q)
	get_viewport().scaling_3d_scale=SCALES[q]
	get_viewport().msaa_3d=[Viewport.MSAA_DISABLED,Viewport.MSAA_DISABLED,Viewport.MSAA_2X,Viewport.MSAA_4X][q]
	camera.far=[334.,470.,626.,825.][q]
	sun.directional_shadow_mode=DirectionalLight3D.SHADOW_ORTHOGONAL if q<2 else DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.shadow_enabled=q>0
	sun.directional_shadow_max_distance=[0.,58.,96.,134.][q]
	env.glow_enabled=q>0
	fx.set_shader_parameter("high",q>=2)
func lens(speed,mist):
	panel.visible=q>=2 or (q==1 and speed>23.)
	fx.set_shader_parameter("speed",clampf((speed-16.)/27.,0.,1.))
	fx.set_shader_parameter("mist",mist)
func light(hour,rain,fog):
	var phase=(hour-6.)*PI/12.
	var height=sin(phase)
	var day=smoothstep(-.23,.43,height)
	var pink=1.-smoothstep(.015,.39,abs(height))
	var cloud=clampf(rain*.91+fog*.75,0.,1.)
	night=1.-smoothstep(-.14,.23,height)
	var dir=Vector3(.23,height,cos(phase)).normalized()
	sky.set_shader_parameter("daylight",day)
	sky.set_shader_parameter("dusk",pink)
	sky.set_shader_parameter("clouds",cloud)
	sky.set_shader_parameter("star_dir",dir)
	sun.look_at(-Vector3(dir.x,maxf(.27,dir.y),dir.z),Vector3.UP)
	sun.light_energy=(1.-cloud*.58)*(.16+day*.98+pink*.27)
	sun.light_color=Color("8595ff").lerp(Color("fff0d7"),day).lerp(Color("ffb280"),pink)
	env.ambient_light_energy=.62+day*.34
	env.ambient_light_color=Color("6874ab").lerp(Color("c1d9f0"),day).lerp(Color("efb9c7"),pink*.51)
	env.fog_light_color=Color("302553").lerp(Color("acdaec"),day).lerp(Color("ffb69f"),pink).lerp(Color("899aae"),cloud*.85)
	env.fog_depth_begin=10.
	env.fog_depth_end=lerpf(camera.far*.94,102.,fog)
	env.fog_depth_curve=lerpf(1.57,.93,fog)
	env.fog_density=.86
	for m in [city.windows,city.lights,city.asphalt,city.sea,fx]:
		m.set_shader_parameter("night",night)
	city.asphalt.set_shader_parameter("wet",rain)
	city.surfaces.weather(rain)
	city.sea.set_shader_parameter("wet",rain)
