extends Node3D
const Geo=preload("res://src/geometry.gd")
const TITLE=preload("res://art/title.ttf")
const SHOPS=[Vector2(488,25),Vector2(212,-42),Vector2(-112,166),Vector2(-288,-360),Vector2(12,426),Vector2(390,-188),Vector2(-888,303),Vector2(-1490,-212),Vector2(210,-800)]
const MARINAS=[Vector2(572,50),Vector2(572,-250),Vector2(400,538),Vector2(0,538),Vector2(-400,538),Vector2(-1200,558),Vector2(572,-1100)]
const BEACH=["ffa398","fff1c1","9eddde","edaade","ffdcaa"]
const TOWERS=["49839e","91b1bf","4c647d","c2d7de","738fa3"]
const POOR=["b08478","a79883","bdad90","859b99","c78566"]
const NEON=["ff4978","36faff","ffc75a","f17eff","57ffcc"]
var rng=RandomNumberGenerator.new()
var cells={}
var footprint=[]
var solids=Geo.new()
var glass=Geo.new()
var detail=Geo.new()
var glow=Geo.new()
var plain=StandardMaterial3D.new()
var enamel=StandardMaterial3D.new()
var windows=ShaderMaterial.new()
var lights=ShaderMaterial.new()
var asphalt=ShaderMaterial.new()
var sea=ShaderMaterial.new()
var local_meshes=[]
var palm_meshes=[]
var palm_nodes=[]
var palm_transforms=[[],[],[]]
var wheel
var lod=1
var surfaces=preload("res://src/surfaces.gd").new()
var islands=preload("res://src/islands.gd").new()
var paving=Geo.new()
var gardens=Geo.new()
var facades=Geo.new()
var harbor=Geo.new()
var western_pads=[]
var street_details=[]
var hotel_mesh=Geo.new()
var boardwalk=Geo.new()
var shutters=Geo.new()
var static_root
var cluster_nodes=[]
const MAIN=Rect2(-569,-535,1138,1070)
const KEYS=Rect2(-1720,-555,1040,1110)
const AIRPORT=Rect2(-569,-1430,1138,750)
const MAP_CENTER=Vector2(-556,-400)
const MAP_SIZE=2650.
const AREAS=[MAIN,KEYS,AIRPORT]
const BRIDGES=[Rect2(-680,-312,111,24),Rect2(-680,288,111,24),Rect2(-312,-680,24,145),Rect2(288,-680,24,145)]
const SAFE_WATER=Rect2(-1910,-1640,2775,2505)
const FAST_STOPS=[Vector2(505.8,55.3),Vector2(-892,304),Vector2(297,-786)]

func setup():
	rng.seed=336761
	plain.vertex_color_use_as_albedo=true
	plain.vertex_color_is_srgb=true
	plain.roughness=.83
	plain.cull_mode=BaseMaterial3D.CULL_DISABLED
	enamel=plain.duplicate()
	enamel.metallic=.32
	enamel.roughness=.26
	windows.shader=preload("res://shaders/walls.gdshader")
	lights.shader=preload("res://shaders/trim.gdshader")
	asphalt.shader=preload("res://shaders/road.gdshader")
	sea.shader=preload("res://shaders/sea.gdshader")
	surfaces.setup(asphalt,windows)
	ground()
	for i in 3:palm_meshes.append(make_palm(i))
	for x in range(-5,5,2):
		for z in range(-5,5,2):
			for dx in 2:
				for dz in 2:
					block((x+dx)*100+50,(z+dz)*100+50)
			flush()
	coast()
	landmarks()
	flush()
	islands.build(self)

	# Each cell has its own frustum and shadow bounds. A city-wide batch
	# would draw every tree for both shadow cascades on every frame.
	var zones={}
	for row in palm_transforms:
		for form in row:
			var key=Vector2i(floori((form.origin.x+590.)/108.),floori((form.origin.z+590.)/108.))
			if not zones.has(key):zones[key]=[]
			zones[key].append(form)
	for key in zones:
		var batch=MultiMesh.new()
		batch.transform_format=MultiMesh.TRANSFORM_3D
		batch.mesh=palm_meshes[posmod(key.x+key.y*2,3)]
		batch.instance_count=zones[key].size()
		for i in batch.instance_count:batch.set_instance_transform(i,zones[key][i])
		var node=MultiMeshInstance3D.new()
		node.multimesh=batch
		add_child(node)
		palm_nodes.append(node)
func pick(items):
	return items[rng.randi_range(0,items.size()-1)]
func flush():
	paving.put(self,surfaces.stack.paving,false)
	gardens.put(self,surfaces.stack.lawn,false,271.)
	facades.put(self,surfaces.stack.brick)
	harbor.put(self,surfaces.stack.metal)
	var storefront=hotel_mesh.put(self,plain,false,155.)
	if storefront:street_details.append(storefront)
	paving=Geo.new()
	gardens=Geo.new()
	facades=Geo.new()
	harbor=Geo.new()
	hotel_mesh=Geo.new()
	glass.put(self,windows)
	solids.put(self,plain)
	glow.put(self,lights,false,520.)
	var item=detail.put(self,plain,false,185.)
	if item:local_meshes.append(item)
	solids=Geo.new()
	glass=Geo.new()
	detail=Geo.new()
	glow=Geo.new()
func quality(q):
	lod=q
	surfaces.quality(q)
	for n in street_details:n.visibility_range_end=[109.,178.,244.,343.][q]
	for n in palm_nodes:n.visibility_range_end=[130.,196.,296.,369.][q]
	for n in local_meshes:n.visibility_range_end=[133.,202.,298.,376.][q]
func register(x,z,w,d,h):
	var rect=Rect2(x-w/2.,z-d/2.,w,d)
	footprint.append(rect)
	for i in range(floori((x-w/2.-4.)/50.),floori((x+w/2.+4.)/50.)+1):
		for j in range(floori((z-d/2.-4.)/50.),floori((z+d/2.+4.)/50.)+1):
			var k=Vector2i(i,j)
			if not cells.has(k):cells[k]=[]
			cells[k].append([rect,h])
func height(p:Vector2,r:float=0.)->float:
	var k=Vector2i(floori(p.x/50.),floori(p.y/50.))
	var top:=0.
	if cells.has(k):
		for b in cells[k]:
			if b[0].grow(r).has_point(p):top=maxf(top,b[1])
	return top
func clear_ray(a:Vector2,b:Vector2,h:float=1.35):
	var count=ceili(a.distance_to(b)/2.)
	for j in range(1,count):
		if height(a.lerp(b,float(j)/count))>h:return false
	return true
func water(p:Vector2):
	if absf(p.x)<=569. and absf(p.y)<=535.:return false
	if KEYS.has_point(p) or AIRPORT.has_point(p):return false
	for r in BRIDGES:
		if r.has_point(p):return false
	return true
func road_bounds(p):
	if p.x<=-627 and absf(p.y)<590.:return Rect2(-1600,-400,800,800)
	if p.y<=-605 and absf(p.x)<600.:return Rect2(-400,-900,800,200)
	return Rect2(-500,-500,1000,1000)
func clamp_land(p,b):
	return p.clamp(b.position,b.end)
func blocked_edge(p):return not SAFE_WATER.has_point(p)
func frame(clock_value):
	islands.animate(clock_value)

func district(p:Vector2):
	if water(p):return "AZUL BAY"
	if KEYS.has_point(p):
		if p.y<-260:return "SUNSET RIDGE"
		if absf(p.x+1200)<252 and absf(p.y)<222:return "CROWN CIRCUIT"
		return "PALM KEYS"
	if AIRPORT.has_point(p):return "AZUL INTERNATIONAL"
	if p.x<-569 or p.y<-535:return "BAY CROSSING"
	if p.x>=495:return "CORAL BEACH"
	if p.y>300:return "SOUTH HARBOR"
	if p.x < -305:return "TIN ROW"
	if p.y < -305:return "NORTH HEIGHTS"
	if p.x>250:return "MIRAGE STRIP"
	return "DOWNTOWN"
func ground():
	var ocean=Geo.new()
	ocean.plane(-522,-350,5700,5000,-.16,Color.WHITE)
	ocean.put(self,sea,false)
	var sand=Geo.new()
	sand.plane(0,0,1138,1070,-.055,Color("fff4dd"))
	sand.put(self,surfaces.stack.sand,false)
	sand=Geo.new()
	sand.plane(0,0,1030,1030,-.032,Color("a4a691"))
	sand.plane(-535,0,65,1062,-.02,Color("769e77"))
	sand.plane(0,-520,1030,27,-.02,Color("91af79"))
	sand.plane(-80,522,850,26,-.022,Color("999699"))
	sand.put(self,surfaces.stack.lawn,false)
	var streets=Geo.new()
	var paint=Geo.new()
	var ivory=Color("f8ece0")
	var gold=Color("ffc665")
	for ix in range(-5,6):
		var x=ix*100.
		var express=ix==-3
		var w=12. if express else 9.
		for horizontal in [true,false]:
			var h=.002 if horizontal else 0.
			stripe(streets,x,0,w*2,1020,h,Color("414453"),horizontal)
			for side in [-1,1]:
				stripe(paint,x+side*(w-.4),0,.14,1016,.022,ivory,horizontal)
				stripe(paint,x+side*.19,0,.116,1016,.024,gold,horizontal)
			for n in range(-5,5):
				var z=n*100.
				for j in 8:
					for s in [-1,1]:
						stripe(paint,x+s*(w*.5),z+15+j*10,.145,4,.025,ivory,horizontal)
				if not express:
					for j in 12:
						stripe(paint,x-7.7+j*1.4,z+12.5,.72,2.45,.027,ivory,horizontal)
						stripe(paint,x-7.7+j*1.4,z+87.5,.72,2.45,.027,ivory,horizontal)
				else:
					for j in 4:
						var a=Vector3(x,0,z+20+j*20)
						if horizontal:a=Vector3(a.z,0,x)
						var s=Vector3(.75,.68,19.9) if not horizontal else Vector3(19.9,.68,.75)
						solids.box(a+Vector3.UP*.32,s,Color("c5bdae"))
						glow.box(a+Vector3.UP*.67,Vector3(.76,.09,.76),gold)
						register(a.x,a.z,s.x,s.z,.7)
	streets.put(self,asphalt,false)
	paint.put(self,plain,false)
func stripe(g,x,z,w,d,y,color,hor):
	if hor:g.plane(z,x,d,w,y,color)
	else:g.plane(x,z,w,d,y,color)
func block(x,z):
	var downtown=abs(x)<246 and abs(z)<255
	var port=z>300
	var poor=x < -300 and not port
	var beach=x>300 and not port
	var center=Vector3(x,0,z)
	var surface="c9bda7" if beach else ("9394a0" if port else "b7b1ad")
	paving.box(center-Vector3.UP*.13,Vector3(80,.38,80),Color("fff4e9") if beach else Color("e1e3eb"))
	if not port:gardens.plane(x,z,73,73,.066,Color("d8ffe1"))
	if beach:
		for dz in [-1.,1.]:
			island_shop(Vector3(x+37,0,z+dz*12),posmod(int(x+z*dz),4))

	if (x+z)%300==0 and not (beach or port or downtown):
		for j in 8:
			palm(x+rng.randf_range(-30,30),z+rng.randf_range(-30,30))
		solids.box(center+Vector3.UP*.45,Vector3(18,.9,18),Color("f6e5c9"))
		solids.plane(x,z,17,17,.92,Color("4cb9d5"))
		register(x,z,18,18,.95)
	else:
		for a in [-1,1]:
			for b in [-1,1]:
				var pos=Vector3(x+17*a,0,z+17*b)
				if port and a==1:
					for row in range(-1,2):
						var crates=rng.randi_range(1,3)
						for j in crates:
							container(pos+Vector3(row*7,3.15*j,0))
					continue
				var h=rng.randf_range(9.,31.)
				var w=rng.randf_range(23.,30.)
				var d=rng.randf_range(21.,30.)
				var col=Color(pick(BEACH))
				if downtown:
					h=rng.randf_range(34.,128.)
					if a==1 and b==1:h*=.56
					col=Color(pick(TOWERS))
				elif port or poor:
					h=rng.randf_range(4.,10.)
					col=Color(pick(POOR))
				elif beach:h=rng.randf_range(9.,27.)
				if poor:
					w=26
					d=23
				if x==450 and z==50 and a==1 and b==1:
					h=15
					col=Color("ffb39f")
					w=30
				building(pos,w,d,h,col,beach,poor,port,downtown,a,b)
	for side in [-1,1]:
		var px=x+side*37.2
		for lane in [-1,1]:
			var p=Vector3(px,0,z+lane*25)
			if beach or (not port and rng.randf()>.51):palm(p.x,p.z)
		var base=Vector3(x+side*39,0,z+side*9)
		lamp(base,side)
		if beach:palm(px,z-5)
func building(pos,w,d,h,col,beach,poor,port,tall,a,b):
	var ext=Vector3(w,h,d)
	register(pos.x,pos.z,w,d,h)
	var top=pos+Vector3.UP*h
	if poor:
		facades.box(pos+Vector3.UP*h*.5,ext,Color("f9d5c1"))
		for level in range(1,int(h)-1,3):
			for j in 5:
				var pane=pos+Vector3(-9+j*4.55,level+1,b*(d*.5+.05))
				detail.box(pane,Vector3(2.6,1.55,.14),Color("253742"))
				detail.box(pane+Vector3(0,.86,0),Vector3(3.1,.15,.66),Color("c0bba5"))
	elif port:
		harbor.box(pos+Vector3.UP*h*.5,ext,Color("e2f3fb"))
	else:glass.box(pos+Vector3.UP*h*.5,ext,col)
	solids.box(top,Vector3(w+1,.52,d+1),col.lightened(.26))
	var accent=Color(pick(NEON))
	if tall:
		var k=Vector3(w*.53,6,d*.6)
		glass.box(top+Vector3.UP*3,k,col)
		glow.box(top+Vector3.UP*6,k*Vector3(1.01,.08,1.01),accent)
		if h>95:
			solids.box(top+Vector3.UP*11,Vector3(.45,13,.45),Color("697289"))
			glow.box(top+Vector3.UP*17,Vector3(.7,.8,.7),Color("ff2243"))
		var side=pos+Vector3(a*w*.503,h*.5,b*d*.483)
		glow.box(side,Vector3(.38,h,.36),accent)
	if poor or port:
		solids.box(top+Vector3.UP*.82,Vector3(3,1.65,3),Color("67717a"))
		detail.box(pos+Vector3(a*w*.5,1.68,0),Vector3(.65,3.3,7),Color("576276"))
		for i in 6:
			detail.box(pos+Vector3(a*(w*.5+.4),.45+i*.5,0),Vector3(.22,.085,7.1),Color("9d9e95"))
		if poor:
			solids.box(top+Vector3.UP*.26,Vector3(w+1.4,.19,d+1.4),Color("88554a"))
			detail.line(top,top+Vector3.UP*4,.095,Color("564f50"))
			detail.line(top+Vector3(0,3,1.5),top+Vector3(0,3,-1.5),.08,Color("564f50"))
		return
	var ring=Vector3(w+1.4,.27,d+1.4)
	solids.box(pos+Vector3.UP*3.28,ring,col.lightened(.3))
	glow.box(pos+Vector3.UP*3.48,ring*Vector3(1.003,.6,1.003),accent)
	if beach:
		for level in range(6,int(h),3):
			detail.box(pos+Vector3.UP*level,ring,Color("fff1df"))
		for i in [-1,1]:
			solids.box(pos+Vector3(a*w*.495,h*.5,d*.48*i),Vector3(.8,h,.9),col)
		glow.box(top+Vector3.UP*.29,ring,accent)
		if a==1 and pos.x>450 and b==1:
			var sign=pick(["AZURE","VISTA","LUNA","OASIS","TIDAL"])
			if pos.z>0 and pos.z<100:sign="MIRAGE"
			var s=pos+Vector3(w*.5+.51,5.03,0)
			solids.box(s,Vector3(.56,2.9,11.),Color("152540"))
			label3(sign,s+Vector3(.34,0,0),PI/2,accent,.041)
			for j in range(-2,3):
				detail.box(pos+Vector3(w*.5+1.4,1.52,j*4),Vector3(.45,3,.45),col)
func container(pos):
	var col=Color(pick(["ab4b37","bd6840","3f7393","346363","ce9b44"]))
	solids.box(pos+Vector3.UP*1.58,Vector3(5.5,3.12,13),col)
	for j in 7:
		detail.box(pos+Vector3(0,1.58,j*1.9-5.7),Vector3(5.65,3.1,.14),col.darkened(.19))
	register(pos.x,pos.z,5.5,13,pos.y+3.13)
func lamp(p,side):
	var metal=Color("354455")
	var end=p+Vector3(side*3,7.5,0)
	solids.line(p,p+Vector3.UP*7,.15,metal)
	solids.line(p+Vector3.UP*7,end,.13,metal)
	solids.box(end,Vector3(1.32,.26,.56),metal)
	glow.box(end-Vector3.UP*.16,Vector3(1.3,.11,.5),Color("ffdfab"))
func label3(txt,p,rot,col,sz):
	var n=Label3D.new()
	n.font=TITLE
	n.text=txt
	n.font_size=74
	n.outline_size=0
	n.modulate=col
	n.position=p
	n.rotation.y=rot
	n.pixel_size=sz
	n.visibility_range_end=clampf(6400.*sz,132.,505.)
	# Keep sign lettering in the opaque pass used by the screen effects.
	n.alpha_cut=SpriteBase3D.ALPHA_CUT_DISCARD
	n.alpha_scissor_threshold=.36
	n.shaded=false
	n.double_sided=false
	add_child(n)
func make_palm(i):
	var g=Geo.new()
	var h=7.7+1.35*i
	var prev=Vector3.ZERO
	for j in range(1,6):
		var end=Vector3(.039*j*j,h*j/5.,-.035*j*j)
		var drift=end-prev
		var ring=Basis.looking_at(drift.normalized(),Vector3.RIGHT)
		g.box((prev+end)*.5,Vector3(.51-j*.04,.53-j*.04,drift.length()+.06),Color("80563c") if j%2 else Color("936746"),ring)
		prev=end
	for j in 11:
		var dir=Vector3(cos(j*2.4),0,sin(j*2.4))
		var side=Vector3(-dir.z,0,dir.x)
		var lift=1.55-2.4*float(j)/12.
		var col=Color(pick(["2b8262","147855","388967","5fa649","22715a"]))
		var start=prev
		for k in 4:
			var t=(k+1)*.25
			var end=prev+dir*(3.45+j*.069)*t+Vector3.UP*(lift*t+sin(t*PI)*1.18-.76*t*t)
			var f=side*(.11+.4*sin((t-.1)*PI))
			var u=side*(.05+.4*sin(t*PI))
			g.face(start-f,start+f,end+u,end-u,col)
			if k==1 or k==2:
				for s in [-1,1]:
					var edge=start.lerp(end,.41)+f*s*.75
					g.face(edge,edge+dir*.44,edge+dir*.72+f*.78*s-Vector3.UP*.49,edge,col)
			start=end
	return g.mesh(plain)
func palm(x,z):
	var i=rng.randi_range(0,2)
	var basis=Basis(Vector3.UP,rng.randf()*TAU).scaled(Vector3.ONE*rng.randf_range(.78,1.28))
	palm_transforms[i].append(Transform3D(basis,Vector3(x,0,z)))
	register(x,z,.51,.51,2.6)
func coast():
	var ivory=Color("fff2d5")
	for i in range(-25,26):
		if i%8==0:flush()
		var z=20*i+7
		palm(516+rng.randf_range(-1.,2.),z)
		if i%2==0:
			palm(535+rng.randf_range(-5.,6.),z+2)
			lamp(Vector3(511,0,z),-1)
		if abs(z-50)>10 and abs(z+250)>10:
			var seat=Vector3(rng.randf_range(543,558),0,z)
			detail.tube(seat,seat+Vector3.UP*2.2,.065,.065,ivory,5)
			var col=Color(pick(NEON))
			for j in 10:
				var l=Vector3(cos(j*TAU/10.),0,sin(j*TAU/10.))
				var r=Vector3(cos((j+1)*TAU/10.),0,sin((j+1)*TAU/10.))
				var mid=seat+Vector3.UP*2.1
				detail.face(mid+l*1.8,mid+r*1.8,mid+Vector3.UP*.75,mid+Vector3.UP*.75,ivory if j%2 else col)
			detail.box(seat+Vector3(.7,.04,1.95),Vector3(2.3,.12,1.),col)
		if i%6!=2:
			var p=Vector3(513,.46,z)
			solids.box(p,Vector3(.56,.94,16),ivory)
			register(p.x,p.z,.56,16,.93)
	flush()
	for m in MARINAS:
		var horizontal=m.x>530
		var size=Vector3(35,.35,6) if horizontal else Vector3(6,.35,21)
		var pos=Vector3(m.x,-.12,m.y)-(Vector3.RIGHT*21 if horizontal else Vector3.BACK*14)
		solids.box(pos,size,Color("b78e69"))
		for s in [-1,1]:
			var pole=Vector3(m.x-6 if horizontal else m.x+s*2.6,0,m.y+s*2.6 if horizontal else m.y-6)
			solids.box(pole+Vector3.UP*1.9,Vector3(.25,3.8,.25),Color("704653"))
			glow.box(pole+Vector3.UP*3.8,Vector3(.42,.55,.42),Color("4fffe4"))
	for i in range(-4,5):
		var base=Vector3(i*100+49,0,520)
		var gold=Color("f2a541")
		for s in [-1,1]:
			solids.line(base+Vector3(s*6,0,-3),base+Vector3(0,30,0),1.16,gold)
			detail.line(base+Vector3(0,30,0),base+Vector3(0,21,22*s),.22,Color("353e4d"))
		solids.box(base+Vector3.UP*22,Vector3(2,2,63),gold)
		solids.box(base+Vector3(0,20,-18),Vector3(5,5,7),Color("596481"))
		detail.line(base+Vector3(0,22,25),base+Vector3(0,9,25),.16,Color("3f4a54"))
		glow.box(base+Vector3.UP*30,Vector3(.6,.6,.6),Color("ff3647"))
	flush()
	for i in 7:
		var pos=Vector3(450-i*100,0,-300)
		for s in [-1,1]:
			solids.box(pos+Vector3(0,3.65,s*12),Vector3(.38,7.3,.38),Color("757582"))
		solids.box(pos+Vector3.UP*7,Vector3(.6,.48,25),Color("596577"))
		solids.box(pos+Vector3(0,7.7,0),Vector3(.78,3.45,18),Color("17626a"))
		label3("WEST    /    TIN ROW",pos+Vector3(.46,7.7,0),PI/2,Color.WHITE,.032)
		label3("EAST    /    CORAL BEACH",pos+Vector3(-.46,7.7,0),-PI/2,Color.WHITE,.03)
	flush()
func landmarks():
	var post=Color("2f4160")
	wheel=Node3D.new()
	add_child(wheel)
	wheel.position=Vector3(541,24,-88)
	var rim=Geo.new()
	var leds=Geo.new()
	for j in 24:
		var p=Vector3(sin(j*TAU/24.),cos(j*TAU/24.),0)*20
		var q=Vector3(sin((j+1)*TAU/24.),cos((j+1)*TAU/24.),0)*20
		leds.line(p,q,.31,Color("ffa16f"))
		leds.line(p*.915,q*.915,.15,Color("f87cc8"))
		rim.line(Vector3.ZERO,p,.17,post)
		if not j%2:
			rim.box(p,Vector3(2.2,2.,2.85),Color("fc5377"))
			leds.box(p+Vector3(0,.2,0),Vector3(2.22,.69,2.88),Color("73ffee"))
	rim.put(wheel,plain)
	leds.put(wheel,lights,false)
	for s in [-1,1]:
		solids.line(wheel.position,wheel.position+Vector3(s*10,-24,0),1.05,post)
	for p in SHOPS:
		var a=Vector3(p.x,0,p.y)
		solids.box(a+Vector3.UP*1.25,Vector3(1.5,2.5,1.5),post)
		glow.box(a+Vector3.UP*2.64,Vector3(2.25,.3,2.25),Color("37ffce"))
		for j in 4:
			var offset=Vector3.BACK.rotated(Vector3.UP,j*PI/2)*.78
			label3("$",a+Vector3.UP*1.4+offset,j*PI/2,Color("46ffdf"),.032)
	# Low promenade crates are vaultable on foot.
	var crate=Vector3(-411,.73,-85)
	solids.box(crate,Vector3(3.3,1.46,3.3),Color("32b78f"))
	register(-411,-85,3.3,3.3,1.46)
	for j in 6:
		var p=Vector3(523,.69,25+j*2)
		solids.box(p,Vector3(2,1.4,1.94),Color("c77745"))
		solids.box(p+Vector3.UP*.51,Vector3(2.08,.09,1.93),Color("6d5156"))
		register(p.x,p.z,2,1.94,1.4)

func island_shop(base,style):
	# Striped canvas shades, a glazed ticket counter, railings and a pavement bench.
	var color=Color(["ed516e","00aba2","ff824e","3377a6"][style])
	var trim=Color("faebc8")
	var ink=Color("173047")
	var a=base+Vector3(-1.2,0.,0.)
	hotel_mesh.box(a+Vector3.UP*.6,Vector3(2.,1.18,4.4),color)
	hotel_mesh.box(a+Vector3.UP*1.24,Vector3(2.38,.14,4.77),trim)
	hotel_mesh.box(a+Vector3(-.81,1.98,0),Vector3(.16,1.58,4.28),ink)
	for i in [-1,1]:
		hotel_mesh.box(a+Vector3(.9,1.56,i*2.1),Vector3(.1,2.82,.1),ink)
		hotel_mesh.box(a+Vector3(-.69,2.01,i*1.21),Vector3(.12,.68,1.36),color)
	for j in 11:
		var p=a+Vector3(0,2.96,(j-5)*.46)
		hotel_mesh.box(p,Vector3(2.85,.12,.463),trim if j%2 else color,Basis(Vector3.FORWARD,.21))
		hotel_mesh.box(p+Vector3(1.35,-.42,0),Vector3(.058,.26,.462),trim if j%2 else color)
	for j in 5:
		hotel_mesh.box(a+Vector3(.59,1.44,.342*j-.66),Vector3(.21,.33,.19),Color(NEON[j]))
	register(a.x,a.z,2.,4.4,2.85)
	var b=a+Vector3(1.,0.,6.2)
	for i in [-1.,1.]:
		hotel_mesh.box(b+Vector3(0,.3,i*.91),Vector3(.53,.57,.11),ink)
	for i in 4:
		hotel_mesh.box(b+Vector3(.17*i-.23,.635,0),Vector3(.132,.115,2.36),Color("9e5c3e"))
	hotel_mesh.box(b+Vector3(-.35,.9,0),Vector3(.13,.36,2.36),Color("ad6845"))
	register(b.x,b.z,.66,2.35,.74)
