extends RefCounted

# Each set uses a tiled world-space projection. Normal maps are in OpenGL convention.
const MATERIALS={
	"paving":["concrete_tiles_02",3.9,1.28,.45],
	"sand":["coast_sand_03",5.1,1.16,.32],
	"lawn":["grass_ground",8.8,1.23,.6],
	"stone":["coast_sand_rocks_02",7.2,1.11,.77],
	"brick":["brown_brick_02",4.65,.9,.72],
	"metal":["rusty_metal_04",5.25,1.1,.51],
	"runway":["asphalt_track",6.9,2.06,.21],
	"stucco":["grey_plaster_02",4.83,1.12,.48]
}
var stack={}
var road
var wall
func bind(m,key):
	for slot in ["albedo","normal","arm"]:
		m.set_shader_parameter(slot+"_tex",load("res://art/pbr/"+key+"_"+slot+".jpg"))
func setup(roads,walls):
	road=roads
	wall=walls
	bind(road,"asphalt_02")
	bind(wall,"grey_plaster_02")
	for label in MATERIALS:
		var data=MATERIALS[label]
		var m=ShaderMaterial.new()
		m.shader=preload("res://shaders/surface.gdshader")
		bind(m,data[0])
		m.set_shader_parameter("span",data[1])
		m.set_shader_parameter("gain",data[2])
		m.set_shader_parameter("depth",data[3])
		stack[label]=m
func quality(q):
	for m in stack.values()+[road,wall]:
		m.set_shader_parameter("detail",q)
func weather(wet):
	for m in stack.values():m.set_shader_parameter("wet",wet)
