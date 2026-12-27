extends RefCounted
# Close-range coupe body, moving wheel sets and light strip, shared by paint color.
const Geo=preload("res://src/geometry.gd")
const INK=Color("111726")
const GLASS=Color("203952")
const CHROME=Color("bdc8cf")
const LIGHT=Color("fff0c9")
const GLOW=Color("ff1645")
const RUBBER=Color("121323")
const GOLD=Color("eca955")
var cache={}
var enamel=ShaderMaterial.new()
var rims
var city
func setup(world):
	city=world
	enamel.shader=preload("res://shaders/enamel.gdshader")
	rims=wheel_mesh()
func wheel_mesh():
	var g=Geo.new()
	var axis=Vector3.RIGHT
	g.tube(-axis*.145,axis*.145,.359,.359,RUBBER,24)
	g.tube(axis*.144,axis*.171,.358,.321,Color("242333"),24)
	g.tube(axis*.17,axis*.179,.286,.277,CHROME,24)
	g.tube(axis*.178,axis*.182,.253,.253,INK,24)
	g.tube(axis*.182,axis*.184,.191,.191,Color("606578"),20)
	for j in 10:
		var a=Vector3.UP.rotated(axis,TAU*j/10.)
		var b=a.rotated(axis,.21)
		g.line(axis*.187+a*.043,axis*.19+b*.26,.032,Color("ced6d8"),.017)
	g.tube(axis*.177,axis*.206,.083,.077,INK,12)
	g.tube(axis*.205,axis*.212,.031,.03,GOLD,9)
	return g.mesh(city.enamel)
func rounded(y,w,front,back,r):
	var out=PackedVector3Array()
	for corners in [[w-r,front+r],[w-r,back-r],[-w+r,back-r],[-w+r,front+r]]:
		var k=out.size()/5
		for j in 5:
			var a=(k-1.+j*.25)*PI/2.
			out.append(Vector3(corners[0]+cos(a)*r,y,corners[1]+sin(a)*r))
	return out
func body(color):
	if cache.has(color):return cache[color]
	var g=Geo.new()
	var trim=Geo.new()
	var l=Geo.new()
	var specs=[
		[.152,.93,-2.32,2.21,.32,INK],[.233,1.036,-2.35,2.27,.28,INK],
		[.32,1.028,-2.29,2.288,.24,color.darkened(.26)],
		[.492,1.053,-2.27,2.27,.28,color],
		[.657,1.038,-2.21,2.225,.26,color],
		[.72,1.007,-2.13,2.18,.24,color.lightened(.12)],
		[.843,.941,-1.44,2.054,.22,color],
		[.872,.912,-1.225,1.84,.25,color],
		[.924,.887,-1.13,1.629,.24,INK],
		[1.245,.793,-.462,.908,.215,GLASS],
		[1.303,.75,-.317,.763,.22,color],
		[1.326,.665,-.216,.61,.17,color.lightened(.12)]]
	var bottom=null
	for i in specs.size():
		var p=specs[i]
		var top=rounded(p[0],p[1],p[2],p[3],p[4])
		if bottom!=null:g.slab(bottom,top,p[5],false)
		if i==specs.size()-1:
			for j in range(1,top.size()-1):
				g.face(top[0],top[j],top[j+1],top[0],p[5])
		bottom=top
	# Rear cove, amber badge, six LED blades and a split diffuser.
	trim.box(Vector3(0,.614,2.247),Vector3(1.79,.203,.095),INK)
	trim.box(Vector3(0,.312,2.283),Vector3(1.43,.245,.049),RUBBER)
	trim.box(Vector3(0,.692,2.29),Vector3(1.685,.019,.013),CHROME)
	trim.box(Vector3(0,.465,2.31),Vector3(.443,.161,.034),LIGHT)
	for i in range(-3,4):
		trim.box(Vector3(i*.049,.469,2.33),Vector3(.027,.05+.016*(i%2),.012),INK)
		trim.box(Vector3(i*.118,.22,2.248),Vector3(.036,.14,.23),RUBBER)
	for j in range(-1,2):
		trim.line(Vector3(j*.044-.022,.592,2.312),Vector3(j*.044+.014,.651,2.312),.012,GOLD)
	for j in 7:
		var z=.98+j*.104
		var y=1.229-j*.048
		trim.box(Vector3(0,y+.021,z),Vector3(1.29+.037*j,.032,.087),INK,Basis(Vector3.RIGHT,.35))
	for i in range(-2,3):
		trim.box(Vector3(i*.128,.854,1.966),Vector3(.09,.051,.125),INK)
	trim.box(Vector3(0,.389,-2.298),Vector3(1.39,.174,.057),INK)
	for j in range(-7,8):
		trim.box(Vector3(j*.081,.375,-2.33),Vector3(.018,.126,.034),Color("2a3244"))
	for s in [-1.,1.]:
		var x=1.039*s
		for i in 3:
			l.box(Vector3(s*(.308+i*.211),.61,2.301),Vector3(.181,.067,.018),GLOW)
			l.box(Vector3(s*(.254+i*.211),.628,2.302),Vector3(.026,.073,.018),GLOW)
		trim.box(Vector3(s*.652,.572,-2.249),Vector3(.459,.158,.067),INK)
		l.box(Vector3(s*.651,.619,-2.29),Vector3(.408,.028,.028),LIGHT)
		for k in [-1.,1.]:
			l.box(Vector3(s*.65+k*.093,.561,-2.287),Vector3(.136,.042,.031),LIGHT)
			var exhaust=Vector3(s*.638+k*.091,.288,2.289)
			trim.tube(exhaust,exhaust+Vector3.BACK*.102,.082,.078,CHROME,12)
			trim.tube(exhaust+Vector3.BACK*.101,exhaust+Vector3.BACK*.11,.058,.061,RUBBER,12)
		# Quarter glass pillars follow the sloping roofline.
		g.line(Vector3(.861*s,.908,-1.04),Vector3(.755*s,1.268,-.373),.065,color)
		g.line(Vector3(.87*s,.914,1.5),Vector3(.761*s,1.273,.81),.159,color)
		trim.line(Vector3(.879*s,.918,.446),Vector3(.79*s,1.258,.395),.055,INK)
		trim.line(Vector3(.879*s,.901,-.878),Vector3(.879*s,.901,1.406),.031,CHROME)
		trim.line(Vector3(.86*s,.987,-.61),Vector3(1.105*s,.938,-.64),.045,INK)
		g.box(Vector3(1.092*s,.961,-.667),Vector3(.196,.096,.236),color)
		trim.box(Vector3(1.092*s,.961,-.548),Vector3(.152,.069,.027),GLASS)
		trim.box(Vector3(x,.657,.427),Vector3(.028,.049,.201),CHROME)
		trim.box(Vector3(x,.268,0),Vector3(.075,.104,2.099),INK)
		l.box(Vector3(x,.395,-1.951),Vector3(.052,.051,.167),GOLD)
		for j in 3:
			trim.box(Vector3(x,.447+j*.059,.849),Vector3(.04,.032,.315),RUBBER)
		for z in [-1.438,1.435]:
			var center=Vector3(x,.378,z)
			for i in 10:
				var a=center+Vector3(0,sin(PI*i/10.)*.415,cos(PI*i/10.)*.415)
				var b=center+Vector3(0,sin(PI*(i+1)/10.)*.415,cos(PI*(i+1)/10.)*.415)
				trim.line(a,b,.065,INK)
				g.line(a+Vector3.UP*.037,b+Vector3.UP*.037,.058,color)
			trim.tube(center-Vector3(.028*s,0,0),center+Vector3(.012*s,0,0),.384,.384,INK,16)
		trim.box(Vector3(s*.615,.905,1.945),Vector3(.07,.16,.172),INK)
	g.box(Vector3(0,.99,1.954),Vector3(1.967,.071,.235),color)
	trim.box(Vector3(0,.951,1.965),Vector3(1.96,.026,.24),INK)
	cache[color]=[g.mesh(enamel),trim.mesh(city.enamel),l.mesh(city.lights)]
	return cache[color]
func install(vehicle,color):
	var root=Node3D.new()
	vehicle.add_child(root)
	var parts=body(color)
	for j in 3:
		var node=MeshInstance3D.new()
		node.mesh=parts[j]
		if j>0:node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		root.add_child(node)
	for z in [-1.438,1.435]:
		for s in [-1.,1.]:
			var wheel=MeshInstance3D.new()
			wheel.mesh=rims
			wheel.position=Vector3(s*.924,.38,z)
			wheel.rotation.y=PI if s<0 else 0.
			wheel.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			root.add_child(wheel)
	root.hide()
	return root
func spin(root,speed,turn,delta):
	for i in 4:
		var wheel=root.get_child(i+3)
		var mirrored=i%2==0
		wheel.rotation.y=(PI if mirrored else 0.)-(turn*.31 if i<2 else 0.)
		wheel.rotation.x=wrapf(wheel.rotation.x+speed*delta*(1. if mirrored else -1.)/.36,-PI,PI)
