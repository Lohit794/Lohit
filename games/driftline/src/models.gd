extends RefCounted
const Geo=preload("res://src/geometry.gd")
const TIRE=Color("15192a")
const STEEL=Color("a3b4c3")
const GLASS=Color("233851")
const INK=Color("111b30")
const GOLD=Color("fcab44")
const RED=Color("ff294d")
const IVORY=Color("fff1d3")
const PAINT=["ff5837","2bc2c4","efeede","ffc339","495ca9","d44e83","87c757","3c4258"]
const SHIRTS=["19bcae","e65473","f4c959","273b5d","fff2cc","966fcd"]
var city
var shadow_mat=StandardMaterial3D.new()
var fleet={}
var bodies={}
var distant={}
var vela=preload("res://src/vela.gd").new()
func _init(world):
	city=world
	vela.setup(city)
	shadow_mat.albedo_color=Color(.025,.026,.06,.42)
	shadow_mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	shadow_mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
func shadow(parent,w,d):
	var g=Geo.new()
	for j in 12:
		var a=Vector3(sin(j*TAU/12.)*w*.59,.075,cos(j*TAU/12.)*d*.56)
		var b=Vector3(sin((j+1)*TAU/12.)*w*.59,.075,cos((j+1)*TAU/12.)*d*.56)
		g.face(Vector3.UP*.075,a,b,Vector3.UP*.075,Color.WHITE)
	g.put(parent,shadow_mat,false)
func mount(parent,mesh):
	var node=MeshInstance3D.new()
	node.mesh=mesh
	parent.add_child(node)
	return node
func tire(g,center,r,width):
	var edge=Vector3.RIGHT*width*.5
	g.tube(center-edge,center+edge,r,r,TIRE,12)
	var hub=edge*1.04
	g.tube(center-hub,center+hub,r*.66,r*.66,STEEL,10)
	g.tube(center-hub*1.04,center+hub*1.04,r*.48,r*.48,INK,10)
	g.tube(center-hub*1.07,center+hub*1.07,r*.23,r*.23,GOLD,8)
func ring(y,w,front,rear,bevel=.2):
	var x=w/2.
	return PackedVector3Array([Vector3(-x+bevel,y,front),Vector3(x-bevel,y,front),Vector3(x,y,front+bevel),Vector3(x,y,rear-bevel),Vector3(x-bevel,y,rear),Vector3(-x+bevel,y,rear),Vector3(-x,y,rear-bevel),Vector3(-x,y,front+bevel)])
func coupe(g,l,c,police,taxi):
	var paint=Color("ecefe6") if police else (Color("ffbb2a") if taxi else c)
	var top=1.47 if police or taxi else 1.28
	g.slab(ring(.21,1.95,-2.21,2.17),ring(.44,2.04,-2.32,2.22),INK)
	g.slab(ring(.36,2.06,-2.31,2.22),ring(.72,2.03,-2.24,2.23),paint)
	g.slab(ring(.718,2.03,-2.24,2.23),ring(.864,1.89,-1.27,2.04),paint)
	g.slab(ring(.844,1.91,-1.19,1.64),ring(top,1.57,-.47,1.01),GLASS)
	g.slab(ring(top,1.6,-.5,1.04),ring(top+.063,1.55,-.43,1.),paint)
	g.box(Vector3(0,.62,2.22),Vector3(1.72,.22,.05),INK)
	g.box(Vector3(0,.35,-2.306),Vector3(1.35,.175,.05),TIRE)
	g.box(Vector3(0,.438,2.248),Vector3(.45,.185,.024),IVORY)
	g.box(Vector3(0,.428,2.268),Vector3(.33,.084,.021),INK)
	for s in [-1,1]:
		g.line(Vector3(s*.851,.84,-1.17),Vector3(s*.73,top,-.45),.066,paint)
		g.line(Vector3(s*.96,.84,.57),Vector3(s*.78,top,.52),.069,INK)
		g.line(Vector3(s*.88,.84,1.71),Vector3(s*.71,top,.97),.095,paint)
		g.box(Vector3(s*1.013,.542,0),Vector3(.05,.087,2.26),INK)
		g.box(Vector3(s*1.047,.907,-.69),Vector3(.248,.114,.197),paint)
		g.box(Vector3(s*1.022,.746,.54),Vector3(.04,.046,.25),STEEL)
		for z in [-1.44,1.43]:
			tire(g,Vector3(s*.961,.369,z),.36,.272)
		l.box(Vector3(s*.615,.607,-2.306),Vector3(.487,.136,.042),IVORY)
		l.box(Vector3(s*.56,.636,2.25),Vector3(.606,.117,.037),RED)
		for j in 3:g.box(Vector3(s*(.34+j*.168),.634,2.272),Vector3(.031,.134,.013),INK)
		g.tube(Vector3(s*.674,.285,2.13),Vector3(s*.674,.285,2.325),.079,.079,STEEL,8)
		g.tube(Vector3(s*.674,.285,2.31),Vector3(s*.674,.285,2.34),.058,.058,TIRE,8)
		if police:
			g.box(Vector3(s*1.021,.673,0),Vector3(.068,.345,1.66),INK)
			g.box(Vector3(s*1.06,.682,0),Vector3(.024,.235,.192),GOLD)
	if police:
		g.box(Vector3(0,top+.12,0),Vector3(1.35,.11,.37),TIRE)
		l.box(Vector3(.34,top+.22,0),Vector3(.61,.18,.31),Color("2793ff"))
		l.box(Vector3(-.34,top+.22,0),Vector3(.61,.18,.31),RED)
	elif taxi:l.box(Vector3(0,top+.17,0),Vector3(.68,.23,.36),IVORY)
	else:
		for s in [-1,1]:
			g.box(Vector3(s*.65,.924,1.94),Vector3(.095,.19,.29),INK)
		g.box(Vector3(0,1.04,1.94),Vector3(2.03,.086,.324),paint)
		for i in 4:g.box(Vector3(0,.887,1.68+i*.081),Vector3(1.25,.018,.051),INK)
func bike(g,l,c):
	for i in [-1,1]:
		tire(g,Vector3(0,.362,i*.843),.36,.24)
		g.line(Vector3(i*.16,.362,-.843),Vector3(i*.16,1.22,-.53),.082,STEEL)
		g.line(Vector3(i*.16,.362,.843),Vector3(i*.16,.638,.041),.092,STEEL)
		g.line(Vector3(i*.196,.352,.1),Vector3(i*.22,.569,.947),.093,INK)
	# Rear-set pegs, brake discs, frame, valve covers, twin angled silencers.
		for j in [-1,1]:
			var hub=Vector3(i*.134,.362,j*.843)
			g.tube(hub,hub+Vector3.RIGHT*i*.028,.17,.17,STEEL,12)
			g.tube(hub+Vector3.RIGHT*i*.03,hub+Vector3.RIGHT*i*.036,.139,.139,TIRE,10)
			for k in 6:
				var radial=Vector3(0,sin(TAU*k/6.),cos(TAU*k/6.))
				g.line(hub+radial*.037,hub+radial*.219,.025,STEEL)
			g.box(hub+Vector3(0,.077,.111),Vector3(.071,.126,.072),RED)
			g.line(hub-Vector3.BACK*.17+Vector3.UP*.35,hub+Vector3.BACK*.17+Vector3.UP*.35,.079,c)
		var exhaust=Vector3(i*.322,.495,.976)
		g.line(Vector3(i*.18,.341,.16),exhaust,.097,STEEL)
		g.tube(exhaust-Vector3(0,.095,.53),exhaust,.063,.091,GLASS,9)
		g.tube(exhaust,exhaust+Vector3(0,.002,.013),.071,.071,TIRE,9)
		g.line(Vector3(i*.245,.88,-.23),Vector3(i*.22,.37,.1),.077,c)
		g.line(Vector3(i*.271,1.226,-.522),Vector3(i*.417,1.43,-.659),.028,STEEL)
		g.box(Vector3(i*.417,1.43,-.659),Vector3(.184,.106,.079),TIRE)
		g.box(Vector3(i*.417,1.43,-.614),Vector3(.161,.088,.01),STEEL)
		g.line(Vector3(i*.21,.43,.13),Vector3(i*.355,.43,.13),.067,STEEL)
		for k in 5:g.box(Vector3(i*.201,.395+k*.048,-.1),Vector3(.095,.021,.34),STEEL)
		l.box(Vector3(.238*i,.918,.962),Vector3(.078,.046,.102),GOLD)
	g.box(Vector3(0,1.29,-.745),Vector3(.405,.336,.06),GLASS,Basis(Vector3.RIGHT,.33))
	g.box(Vector3(0,.797,.984),Vector3(.293,.104,.051),IVORY)
	g.box(Vector3(0,.79,1.013),Vector3(.203,.035,.02),INK)
	g.box(Vector3(0,.54,.055),Vector3(.42,.47,.64),TIRE)
	g.box(Vector3(0,.72,.309),Vector3(.49,.238,1.31),c,Basis(Vector3.RIGHT,-.17))
	g.box(Vector3(0,.882,.31),Vector3(.49,.146,.787),INK)
	g.tube(Vector3(0,.68,-.263),Vector3(0,1.075,-.294),.364,.213,c,8,1.24)
	g.box(Vector3(0,1.226,-.522),Vector3(.927,.084,.108),INK)
	g.box(Vector3(0,1.09,-.749),Vector3(.466,.342,.236),c)
	l.box(Vector3(0,1.12,-.887),Vector3(.38,.183,.06),IVORY)
	l.box(Vector3(0,.922,.998),Vector3(.405,.115,.065),RED)
func launch(g,l,c):
	var lower=ring(-.47,1.88,-3.03,2.78,.8)
	var gunwale=ring(.704,2.61,-3.54,2.85,1.06)
	g.slab(lower,gunwale,IVORY)
	g.slab(ring(.33,2.45,-3.38,2.865,1.),ring(.63,2.63,-3.55,2.875,1.06),c)
	g.slab(gunwale,ring(.78,2.61,-3.54,2.85,1.06),INK)
	g.slab(ring(.78,2.48,-3.4,2.72,1.),ring(.83,2.48,-3.39,2.72,1.),IVORY)
	g.box(Vector3(0,.841,.94),Vector3(1.92,.046,2.76),GLASS)
	g.box(Vector3(0,1.079,-.484),Vector3(2.,.597,.086),GLASS,Basis(Vector3.RIGHT,.49))
	# Split helm, foredeck, twin outboards, teak inlay and navigation rails.
	g.box(Vector3(0,1.384,-.625),Vector3(2.071,.048,.061),STEEL)
	for j in range(-5,6):g.box(Vector3(.102*j,.842,-1.915),Vector3(.093,.028,1.89),Color("bf734a"))
	g.box(Vector3(0,.887,-1.91),Vector3(.24,.062,.455),STEEL)
	g.box(Vector3(0,.922,-1.91),Vector3(.199,.023,.381),GLASS)
	g.box(Vector3(0,1.,-.317),Vector3(1.99,.299,.236),IVORY)
	for j in range(-5,6):
		g.box(Vector3(.173*j,.923,2.42),Vector3(.165,.112,.426),Color("ab5d40"))
	for side in [-1,1]:
		var start=Vector3(.206*side,1.12,-3.33)
		var middle=Vector3(1.222*side,1.165,-2.58)
		var end=Vector3(1.222*side,1.09,-1.09)
		g.line(start,middle,.048,STEEL)
		g.line(middle,end,.048,STEEL)
		for dot in [start,middle,end]:
			g.line(dot,Vector3(dot.x,.785,dot.z),.041,STEEL)
		g.line(Vector3(side,.833,-.362),Vector3(side,1.384,-.625),.053,IVORY)
		g.line(Vector3(side*.94,1.37,-.592),Vector3(side*1.131,.87,.272),.061,STEEL)
		g.box(Vector3(side*.687,.956,2.98),Vector3(.58,.387,.67),GLASS)
		l.box(Vector3(side*.687,.93,3.32),Vector3(.47,.073,.028),Color("5bf4ed"))
		for j in 3:g.box(Vector3(side*.687,.819-.058*j,3.307),Vector3(.39,.024,.033),STEEL)
		g.box(Vector3(side*.52,1.19,.754),Vector3(.604,.303,.15),IVORY)
		g.box(Vector3(side*.52,1.393,.923),Vector3(.44,.219,.197),GLASS)
		g.box(Vector3(side*.52,1.07,.939),Vector3(.734,.636,.265),c)
		g.box(Vector3(side*.69,.477,2.859),Vector3(.534,.753,.578),TIRE)
		l.box(Vector3(side*.83,.84,-2.774),Vector3(.212,.15,.261),RED if side<0 else Color("29ffdc"))
func vehicle(kind,idx):
	var k=kind+str(idx)
	var car=Node3D.new()
	if not fleet.has(k):
		var g=Geo.new()
		var l=Geo.new()
		var c=Color(PAINT[idx%PAINT.size()])
		if kind=="bike":bike(g,l,c)
		elif kind=="boat":launch(g,l,c)
		else:coupe(g,l,c,kind=="patrol",kind=="taxi")
		fleet[k]=[g.mesh(city.enamel),l.mesh(city.lights)]
	mount(car,fleet[k][0])
	mount(car,fleet[k][1]).cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if kind!="boat":shadow(car,.5 if kind=="bike" else 2.1,2.34 if kind=="bike" else 4.54)
	return car
func torso(g,skin,cloth,pants,hero):
	g.tube(Vector3(0,.79,0),Vector3(0,.985,0),.201,.192,pants,8,.665)
	g.tube(Vector3(0,.927,0),Vector3(0,1.379,0),.208,.269,cloth,8,.68)
	g.tube(Vector3(0,1.375,0),Vector3(0,1.468,0),.266,.148,cloth,8,.67)
	g.tube(Vector3(0,1.42,0),Vector3(0,1.574,0),.092,.107,skin,8)
	g.tube(Vector3(0,1.515,-.033),Vector3(0,1.708,0),.113,.149,skin,8,1.06)
	g.tube(Vector3(0,1.69,0),Vector3(0,1.789,.007),.151,.141,Color("211a27"),9,1.026)
	g.box(Vector3(0,1.628,.102),Vector3(.204,.176,.086),Color("251d2b"))
	g.box(Vector3(0,1.65,-.145),Vector3(.264,.053,.041),INK)
	g.box(Vector3(0,1.614,-.171),Vector3(.044,.052,.046),skin)
	if hero:
		g.tube(Vector3(0,1.785,0),Vector3(-.029,1.838,-.021),.143,.098,INK,9)
		g.box(Vector3(0,.965,0),Vector3(.393,.051,.25),INK)
		g.tube(Vector3(0,1.437,0),Vector3(0,1.5,0),.125,.138,cloth.lightened(.3),8)
		g.box(Vector3(0,1.167,-.135),Vector3(.109,.513,.053),IVORY)
		# Embroidered sunset and a sailor's stripe across the back of the jacket.
		for s in [-1,1]:
			g.box(Vector3(.145*s,1.628,-.01),Vector3(.037,.069,.043),skin)
			g.box(Vector3(.141*s,1.601,-.02),Vector3(.024,.023,.024),GOLD)
			g.line(Vector3(.216*s,1.394,-.105),Vector3(.216*s,1.394,.105),.028,IVORY)
			g.line(Vector3(.129*s,1.361,.147),Vector3(.11*s,1.033,.11),.024,cloth.darkened(.27))
			g.box(Vector3(.097*s,.859,.116),Vector3(.147,.103,.038),Color("354358"))
			g.box(Vector3(.097*s,.896,.142),Vector3(.117,.009,.014),Color("b68b5c"))
			g.box(Vector3(.115*s,1.636,-.147),Vector3(.065,.024,.019),GLASS)
		g.tube(Vector3(0,1.259,.158),Vector3(0,1.259,.186),.103,.103,Color("fc834b"),20)
		for j in 4:
			g.box(Vector3(0,1.193+j*.024,.189),Vector3(.212,.009,.011),cloth)
		for j in 3:
			g.line(Vector3(-.086+j*.056,1.207,.199),Vector3(-.037+j*.056,1.297,.199),.019,IVORY)
		g.box(Vector3(0,1.099,.139),Vector3(.255,.019,.022),IVORY)
		g.tube(Vector3(0,.977,0),Vector3(0,1.025,0),.221,.221,cloth.darkened(.28),12,.675)
		g.tube(Vector3(0,1.008,0),Vector3(0,1.021,0),.224,.224,IVORY,12,.68)
		# Textured hair silhouette, sideburns and sunglasses.
		for j in 10:
			var h=Vector3(.103*cos(j*2.4),1.77,.1*sin(j*2.4))
			g.tube(h,h+Vector3(-.022,.042+.011*(j%4),.018),.043,.029,Color("201d28"),7)
		g.tube(Vector3(0,1.516,-.022),Vector3(0,1.573,-.022),.106,.125,Color("392926"),10,1.08)
		g.box(Vector3(0,1.577,-.154),Vector3(.081,.011,.015),Color("763835"))
func limb(g,arm,skin,cloth,pants,hero=false):
	if arm:
		g.tube(Vector3.ZERO,Vector3(0,-.272,.026),.095,.083,cloth,7)
		g.tube(Vector3(0,-.251,.026),Vector3(0,-.32,.014),.087,.087,cloth.lightened(.33),7)
		g.tube(Vector3(0,-.317,.014),Vector3(0,-.553,-.096),.071,.048,skin,7)
		g.box(Vector3(0,-.577,-.105),Vector3(.102,.137,.123),skin)
		if hero:
			g.tube(Vector3(0,-.206,.016),Vector3(0,-.235,.014),.092,.092,IVORY,9)
			g.tube(Vector3(0,-.25,.017),Vector3(0,-.278,.016),.092,.092,cloth.darkened(.29),9)
			g.tube(Vector3(0,-.461,-.053),Vector3(0,-.509,-.076),.07,.065,INK,9)
			g.box(Vector3(0,-.48,.003),Vector3(.061,.054,.031),GOLD)
			g.box(Vector3(0,-.545,-.104),Vector3(.116,.095,.131),INK)
	else:
		g.tube(Vector3.ZERO,Vector3(0,-.39,-.041),.109,.089,pants,7)
		g.tube(Vector3(0,-.38,-.041),Vector3(0,-.747,.021),.091,.072,pants.lightened(.068),7)
		g.box(Vector3(0,-.77,-.035),Vector3(.177,.11,.29),IVORY)
		g.box(Vector3(0,-.824,-.035),Vector3(.18,.033,.296),INK)
		if hero:
			g.box(Vector3(0,-.738,.063),Vector3(.16,.083,.129),cloth)
			g.box(Vector3(0,-.777,.127),Vector3(.102,.022,.018),INK)
			g.tube(Vector3(0,-.641,.009),Vector3(0,-.71,.017),.087,.086,Color("192639"),9)
			g.box(Vector3(0,-.315,-.016),Vector3(.199,.125,.173),Color("344052"))
			for j in 3:g.box(Vector3(0,-.709,-.106+j*.028),Vector3(.093,.014,.015),Color("b2b8bb"))
func human(idx,hero=false,role="local"):
	var person=Node3D.new()
	var key=role+str(idx)+str(hero)
	if not bodies.has(key):
		var skin=Color(["a06045","db9769","734339","ecaf81"][idx%4] if not hero else "bb7552")
		var shirt=Color(SHIRTS[idx%6])
		if role=="guard":shirt=Color("ad3046")
		if role=="cop":shirt=Color("3554ab")
		var pants=Color("283249") if hero or idx%2==0 else Color("5c5462")
		var torso_mesh=Geo.new()
		torso(torso_mesh,skin,shirt,pants,hero)
		var upper=Geo.new()
		var lower=Geo.new()
		limb(upper,true,skin,shirt,pants,hero)
		limb(lower,false,skin,shirt,pants,hero)
		bodies[key]=[torso_mesh.mesh(city.plain),upper.mesh(city.plain),lower.mesh(city.plain)]
	var body=mount(person,bodies[key][0])
	for side in [-1,1]:
		var arm=mount(body,bodies[key][1])
		arm.position=Vector3(.253*side,1.357,0)
		var leg=mount(body,bodies[key][2])
		leg.position=Vector3(.109*side,.867,0)
	if hero:
		for kind in range(1,4):
			var g=Geo.new()
			var barrel=[0.,.221,.383,.75][kind]
			g.box(Vector3(0,-.599,-.159),Vector3(.086,.165,.095),TIRE)
			g.box(Vector3(0,-.62,-.141),Vector3(.093,barrel,.082),STEEL if kind==1 else INK)
			if kind==3:g.box(Vector3(0,-.82,-.145),Vector3(.11,.33,.122),Color("794329"))
			var gun=g.put(body.get_child(2),city.enamel,false)
			gun.visible=false
	shadow(person,.65,.41)
	if not hero:
		if not distant.has(key):
			var cheap=Geo.new()
			var tint=Color(SHIRTS[idx%6]) if role!="guard" else Color("ad3046")
			cheap.box(Vector3(0,1.11,0),Vector3(.45,.68,.273),tint)
			cheap.box(Vector3(0,1.602,0),Vector3(.235,.284,.23),Color("ae7864"))
			cheap.box(Vector3(0,1.747,0),Vector3(.241,.13,.24),INK)
			for s in [-1.,1.]:
				cheap.line(Vector3(s*.24,1.331,0),Vector3(s*.283,.809,s*.076),.136,tint)
				cheap.line(Vector3(s*.11,.836,0),Vector3(s*.127,.052,-s*.12),.167,Color("2b3549"))
			distant[key]=cheap.mesh(city.plain)
		var proxy=mount(person,distant[key])
		proxy.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		proxy.hide()
	return person
func animate(actor,t,walk,jump=0.,punch=0.,aim=false,gun=0,riding=false):
	var body=actor.get_child(0)
	var f=sin(t)*walk
	body.position.y=.046*absf(f)
	body.rotation.y=f*.079
	body.rotation.x=-.13*walk
	body.get_child(1).rotation.x=f*.65+.47*jump
	body.get_child(3).rotation.x=-f*.65-.52*jump
	body.get_child(0).rotation.x=-f*.61+.71*jump
	body.get_child(2).rotation.x=f*.61
	if punch>0:body.get_child(2).rotation.x=1.55*sin(punch*PI)
	if aim:
		body.get_child(2).rotation.x=1.46
		body.get_child(0).rotation.x=1.18
	if riding:
		body.position.y=.075
		body.rotation.x=-.24
		for j in [0,2]:
			body.get_child(j).rotation.x=1.48
			body.get_child(j+1).rotation.x=.37
	for j in body.get_child(2).get_child_count():
		body.get_child(2).get_child(j).visible=(j+1==gun and not riding)
