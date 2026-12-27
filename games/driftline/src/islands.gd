extends RefCounted

const Geo=preload("res://src/geometry.gd")
const IVORY=Color("f8efdc")
const NIGHT=Color("172b41")
const AQUA=Color("38efd1")
const ORANGE=Color("fc7344")
const GOLD=Color("ffd255")
const RED=Color("e44551")
const SLATE=Color("66758a")
const REDWOOD=Color("aa5744")
var w
var jet
var rotor
var spinners=[]
var rng=RandomNumberGenerator.new()
var road=Geo.new()
var paint=Geo.new()
var lawn=Geo.new()
var stone=Geo.new()
var siding=Geo.new()
var strip=Geo.new()
var glass=Geo.new()
var solid=Geo.new()
var neon=Geo.new()
var near=Geo.new()

func build(world):
	w=world
	rng.seed=1928179
	crossings()
	keys()
	speedway()
	terminal()
	var inland=Geo.new()
	inland.plane(-1200,0,1040,1110,-.05,IVORY)
	inland.plane(0,-1055,1138,750,-.05,IVORY)
	inland.put(w,w.surfaces.stack.sand,false)
	plane_fleet()
func flush():
	road.put(w,w.asphalt,false)
	strip.put(w,w.surfaces.stack.runway,false)
	paint.put(w,w.plain,false,600.)
	neon.put(w,w.lights,false,568.)
	lawn.put(w,w.surfaces.stack.lawn,false)
	stone.put(w,w.surfaces.stack.stone)
	siding.put(w,w.surfaces.stack.stucco)
	glass.put(w,w.windows)
	solid.put(w,w.plain)
	var item=near.put(w,w.plain,false,220.)
	if item:w.street_details.append(item)
	road=Geo.new()
	strip=Geo.new()
	paint=Geo.new()
	neon=Geo.new()
	lawn=Geo.new()
	stone=Geo.new()
	siding=Geo.new()
	glass=Geo.new()
	solid=Geo.new()
	near=Geo.new()
func path(x,z,length,ew,width=18.):
	var pos=Vector3(x,0,z)
	var lateral=Vector3.BACK if ew else Vector3.RIGHT
	var axis=Vector3.RIGHT if ew else Vector3.BACK
	var d=axis*length+lateral*width
	road.plane(x,z,d.x,d.z,.005 if ew else .007,Color.WHITE)
	for s in [-1.,1.]:
		var p=pos+lateral*(width*.5-.49)*s
		var line=axis*length+lateral*.165
		paint.plane(p.x,p.z,line.x,line.z,.022,IVORY)
		p=pos+lateral*.18*s
		paint.plane(p.x,p.z,line.x,line.z,.025,GOLD)
		for i in int(length/11.):
			var m=pos+axis*(i*11-length/2.+6)+lateral*width*.25*s
			var mark=axis*4.5+lateral*.18
			paint.plane(m.x,m.z,mark.x,mark.z,.022,IVORY)
func crossings():
	for idx in 4:
		var ew=idx<2
		var s=-1 if idx%2==0 else 1
		var center=Vector3(-630,0,300*s) if ew else Vector3(300*s,0,-605)
		var dir=Vector3.RIGHT if ew else Vector3.BACK
		var side=Vector3.BACK if ew else Vector3.RIGHT
		var distance=340 if ew else 223
		var mid=center+dir*(-30 if ew else -5)
		path(mid.x,mid.z,distance,ew,23.9)
		for lr in [-1.,1.]:
			var offset=center+side*11.53*lr
			var finish=89 if ew else 92
			var cap=Color("f49259") if ew else Color("77d8d6")
			var rail=dir*finish*2+side*.56+Vector3.UP*.95
			solid.box(offset+Vector3.UP*.4,rail,IVORY)
			w.register(offset.x,offset.z,rail.x,rail.z,1.03)
			for j in 27:
				var point=offset+dir*(j*6.6-85.8)
				neon.box(point+Vector3.UP*.92,Vector3(.32,.15,.32),AQUA)
			for q in [-1.,1.]:
				var base=offset+dir*48*q
				solid.line(base,base+Vector3.UP*42,1.3,cap)
				neon.box(base+Vector3.UP*42.1,Vector3(1.38,.46,1.38),RED)
				for j in range(-5,6):
					var aim=base+dir*j*7.9
					solid.line(base+Vector3.UP*(39-abs(j)*2.25),aim+Vector3.UP, .113,IVORY)
				if lr==1.:
					solid.box(base-side*11.53+Vector3.UP*33,side*24.+dir*1.7+Vector3.UP*2.1,cap)
					neon.box(base-side*11.53+Vector3.UP*31.91,side*24.+dir*1.75+Vector3.UP*.21,AQUA)
		flush()
func keys():
	lawn.plane(-1200,0,922,906,-.026,Color("caffed"))
	for j in range(-4,5):
		path(-1200,j*100,819,true)
		path(-1200+j*100,0,819,false)
	flush()
	for x in range(-1550,-800,100):
		for z in range(-350,400,100):
			if abs(x+1200)<200 and abs(z)<200:continue
			var center=Vector3(x,0,z)
			siding.box(center-Vector3.UP*.097,Vector3(79,.295,79),IVORY)
			lawn.plane(x,z,73,73,.07,Color("c9fbaa"))
			if z<-240:ridge_block(center)
			elif x< -1400 or x>-1000:villa_block(center)
			else:hotel_block(center)
			if z>0 and z!=350:
				for i in [-1.,1.]:w.palm(x+i*36,z+28.)
		flush()
	for s in [-1,1]:
		for n in 11:
			var x=-1690+95*n
			var p=Vector3(x,0,s*502)
			var h=rng.randf_range(12.,42.) if s<0 else rng.randf_range(3.,8.)
			stone.tube(p-Vector3.UP*4,p+Vector3(6,h,-6),47,15,Color("94a193"),7,1.06)
			w.register(x,p.z,76,73,h)
		flush()
	for j in 26:
		var z=-427+j*34
		w.palm(-1623,z)
		if j%2==0:w.palm(-761,z)
	for tower in [Vector3(-1655,0,-330),Vector3(-1645,0,296)]:
		solid.tube(tower,tower+Vector3.UP*35,5.3,2.88,IVORY,14)
		for i in 3:solid.tube(tower+Vector3.UP*(i*9+7),tower+Vector3.UP*(i*9+11),5.-i*.61,4.72-i*.61,RED,14)
		solid.tube(tower+Vector3.UP*34,tower+Vector3.UP*35.,4.6,4.6,NIGHT)
		neon.tube(tower+Vector3.UP*35,tower+Vector3.UP*39.,2.52,2.52,GOLD,12)
		solid.tube(tower+Vector3.UP*39,tower+Vector3.UP*42.5,3.31,.2,RED,12)
		w.register(tower.x,tower.z,10.21,10.21,36)
	flush()
func ridge_block(c):
	for j in 2:
		var base=c+Vector3(-18+j*36,0,0)
		var top=rng.randf_range(15.,54.)
		stone.tube(base,base+Vector3(0,top,-4),17.,9.,Color("aeb09f"),7,1.81)
		w.register(base.x,base.z,30.,54.,top)
		var root=base+Vector3(0,top,-4)
		solid.tube(root,root+Vector3.UP*25,1.24,.56,IVORY,7)
		var hub=root+Vector3.UP*25+Vector3.BACK*2.
		var g=Geo.new()
		for k in 3:
			var blade=Vector3.UP.rotated(Vector3.BACK,k*TAU/3.)
			g.line(Vector3.ZERO,blade*10.2,1.13,IVORY,.38)
			g.line(blade*10.2,blade*12.6,.82,ORANGE,.38)
		g.box(Vector3.ZERO,Vector3(2.6,2.6,2.),SLATE)
		var n=g.put(w,w.plain,false,410.)
		n.position=hub
		if j==0:spinners.append(n)
		else:n.rotation.z=.7
func villa_block(c):
	for x in [-1.,1.]:
		for z in [-1.,1.]:
			var base=c+Vector3(x*18,0,z*18)
			var h=5.2 if z>0 else 8.3
			var color=[Color("ffc290"),Color("fce5bf"),Color("8fe1d1"),Color("dcedef")][rng.randi_range(0,3)]
			siding.box(base+Vector3.UP*h*.5,Vector3(24,h,17),color)
			w.register(base.x,base.z,24,17,h)
			solid.slab(solid.rectring(base+Vector3.UP*h,26,20),solid.rectring(base+Vector3.UP*(h+3.),17,4),REDWOOD)
			glass.box(base+Vector3(x*11.9,h*.51,0),Vector3(.41,h*.76,13.5),IVORY)
			near.box(base+Vector3(0,1.42,z*8.63),Vector3(7,2.9,.23),NIGHT)
			near.box(base+Vector3(6.,1.8,z*8.65),Vector3(3.8,2.14,.22),Color("5d9bb5"))
			solid.box(base+Vector3(0,3.2,z*10),Vector3(16,.28,4.),IVORY)
			w.palm(base.x+x*15.6,base.z+z*9.)
func hotel_block(c):
	var high=rng.randf_range(19.,65.)
	glass.box(c+Vector3.UP*high*.5,Vector3(59,high,42),Color("79afc1"))
	w.register(c.x,c.z,59.,42.,high)
	for j in range(4,int(high),6):
		near.box(c+Vector3.UP*j,Vector3(61,.36,43),IVORY)
	solid.box(c+Vector3.UP*high,Vector3(62,1.1,45),IVORY)
	neon.box(c+Vector3.UP*(high+.62),Vector3(62,.175,45),AQUA)
	for s in [-1,1]:
		var p=c+Vector3(s*22,0,0)
		solid.box(p+Vector3.UP*high*.5,Vector3(4,high+7,44),Color("fd9276"))
func speedway():
	var c=Vector3(-1200,0,0)
	strip.plane(-1200,0,438,438,.031,Color.WHITE)
	lawn.plane(-1200,0,355,355,.038,Color("9ce781"))
	for s in [-1.,1.]:
		for vertical in [true,false]:
			var dir=Vector3.BACK if vertical else Vector3.RIGHT
			var side=Vector3.RIGHT if vertical else Vector3.BACK
			var p=c+side*200*s
			for j in range(-27,28):
				var loc=p+dir*j*6.5
				var size=dir*6.48+side*2.2
				paint.plane(loc.x-side.x*21*s,loc.z-side.z*21*s,size.x,size.z,.05,IVORY if j%2==0 else RED)
				if j%2==0:
					var mark=dir*3.8+side*.34
					paint.plane(loc.x,loc.z,mark.x,mark.z,.04,IVORY)
			var stand=p-side*s*62
			for j in 6:
				var size=dir*101+side*4.8+Vector3.UP*(2.6+j*2.87)
				solid.box(stand-side*(j*4.68)*s+Vector3.UP*size.y*.5,size,AQUA if j%3==0 else (ORANGE if j%3==1 else IVORY))
			var roof=dir*108+side*32+Vector3.UP*1.35
			solid.box(stand-side*s*13+Vector3.UP*23,roof,NIGHT)
			for f in [-1.,1.]:
				var pole=stand+dir*f*47-side*s*24
				solid.line(pole,pole+Vector3.UP*22.3,1.41,SLATE)
			# Narrow advertising bands, rows of seats and the officials' booth.
			neon.box(stand-side*13*s+Vector3.UP*22.23,dir*108+side*32+Vector3.UP*.23,GOLD if vertical else AQUA)
			for row in 5:
				var base=stand-side*row*4.68*s+Vector3.UP*(2.91+row*2.87)
				for col in range(-15,16):
					if rng.randf()<.26:continue
					var fan=base+dir*(3.12*col+rng.randf_range(-.63,.63))
					near.box(fan,dir*.75+side*.52+Vector3.UP, [NIGHT,GOLD,RED,IVORY,SLATE,AQUA][rng.randi_range(0,5)])
					near.box(fan+Vector3.UP*.75,Vector3(.41,.52,.41),REDWOOD)
			for e in [-1,1]:
				var edge=stand+dir*96*e+side*31*s
				for i in 7:
					var anchor=edge+dir*4.5*i
					near.box(anchor+Vector3.UP*.67,dir*4.39+side*1.1+Vector3.UP*1.32,IVORY if i%2==0 else RED)
				var flag=edge+dir*33.
				solid.line(flag,flag+Vector3.UP*12.,.17,SLATE)
				solid.box(flag+Vector3.UP*10.+dir*2.2,dir*4.38+side*.09+Vector3.UP*3.,ORANGE if vertical else AQUA)
			var seat=stand-side*12*s
			w.register(seat.x,seat.z,roof.x-3,roof.z-3,19.)
			for i in range(-3,4):
				var lamp=p+dir*i*55+side*22*s
				solid.line(lamp,lamp+Vector3.UP*16,.28,SLATE)
				neon.box(lamp+Vector3.UP*16,dir*3.+side*.91+Vector3.UP*1.26,IVORY)
	for side in [-1.,1.]:
		neon.box(Vector3(-1200,10.1+side*2.1,200),Vector3(1.31,.23,42.25),GOLD)
		for m in range(-3,4):
			neon.box(Vector3(-1200,7.56,200+m*1.21),Vector3(1.08,.55,.91),AQUA)
		for i in 5:
			var x=-1212-11*i+side*2.8
			paint.plane(x,200+side*5,.14,3.6,.074,IVORY)
			for edge in [-1,1]:paint.plane(x-1.7,200+side*5+edge*1.8,3.4,.16,.074,IVORY)
	for j in 26:
		for k in 3:
			var color=IVORY if ((j+k)%2==0) else NIGHT
			paint.plane(-1200+k*1.44,200+(j-12.5)*1.44,1.44,1.44,.069,color)
	solid.box(Vector3(-1200,10.1,200),Vector3(1.23,4.4,42),NIGHT)
	for z in [179,221]:
		solid.box(Vector3(-1200,5.,z),Vector3(.81,10.,.74),SLATE)
		w.register(-1200,z,.81,.74,10.)
	w.label3("CROWN   /   MOTOR CLUB",Vector3(-1199.26,10.,200),PI/2,AQUA,.063)
	# Drivers can read the gantry from either direction.
	w.label3("CROWN   /   MOTOR CLUB",Vector3(-1200.75,10.,200),-PI/2,GOLD,.063)
	flush()
func terminal():
	lawn.plane(0,-1055,1052,705,-.026,IVORY)
	for x in [-400,-300,300,400]:
		path(x,-810,229,false)
	for z in [-700,-800,-900]:path(0,z,857,true)
	strip.plane(0,-1182,1045,68,.016,IVORY)
	strip.plane(0,-1076,993,34,.012,IVORY)
	strip.plane(0,-1240,940,23,.014,IVORY)
	for x in range(-450,451,150):
		strip.plane(x,-1099,34,287,.012,IVORY)
		paint.plane(x,-1077,.37,147,.041,GOLD)
	for n in range(-21,22):
		paint.plane(n*23,-1182,13,.63,.04,IVORY)
		for side in [-1.,1.]:
			neon.box(Vector3(n*23,.12,-1182+side*32),Vector3(.44,.29,.44),GOLD if abs(n)>16 else AQUA)
	for side in [-1.,1.]:
		paint.plane(0,-1182+side*31.,1024,.51,.04,IVORY)
		for i in 12:paint.plane(side*461,-1207+i*4.6,28.,2.52,.047,IVORY)
		for j in 3:
			var base=Vector3(side*(272+82*j),0,-1344)
			siding.box(base+Vector3.UP*9,Vector3(72,18,90),IVORY)
			solid.box(base+Vector3(0,7.6,45.),Vector3(56,15.2,.8),SLATE)
			solid.box(base+Vector3.UP*18,Vector3(75,1.7,93),NIGHT)
			w.register(base.x,base.z,72,90,20)
	strip.plane(0,-1016.,644.,101.,.026,Color("dfdfdf"))
	for x in [-245,-80,80,245]:
		var stand=Vector3(x,0,-1015)
		paint.plane(x,-1040,.34,66,.079,GOLD)
		for s in [-1.,1.]:
			paint.plane(x+s*24,-1015,.21,52,.079,IVORY)
			for k in range(3):
				var cart=stand+Vector3(19.*s,0,-14.+k*3.45)
				near.box(cart+Vector3.UP*.68,Vector3(1.5,1.32,2.38),ORANGE)
				near.box(cart+Vector3.UP*1.48,Vector3(1.63,.21,2.45),IVORY)
				for t in [-1.,1.]:near.box(cart+Vector3(0,.23,.93*t),Vector3(1.7,.49,.57),NIGHT)
		var ramp=stand+Vector3(-9.,4.8,24.)
		solid.box(ramp,Vector3(5.36,4.5,25.8),SLATE)
		solid.box(ramp,Vector3(5.59,2.62,25.92),NIGHT)
		neon.box(ramp+Vector3.UP*2.16,Vector3(5.74,.19,26.),AQUA)
		for i in 12:near.box(ramp+Vector3(0,0,-11+i*2.),Vector3(5.79,3.95,.12),IVORY)
		for i in [-1.,1.]:solid.box(ramp+Vector3(i*2.27,-2.3,0),Vector3(.5,5.,.51),SLATE)
	var c=Vector3(0,0,-953)
	glass.box(c+Vector3.UP*13.5,Vector3(410,27.,57),Color("a8d8e4"))
	w.register(0,-953,410,57,27)
	solid.box(c+Vector3.UP*27.,Vector3(442,2.,67.),IVORY)
	neon.box(c+Vector3.UP*28.,Vector3(440,.47,65.),AQUA)
	solid.box(c+Vector3(0,7,35),Vector3(423,1.2,26),NIGHT)
	for i in range(-10,11):
		var p=c+Vector3(i*20,0,44)
		solid.line(p,p+Vector3.UP*7.,.72,IVORY)
		var top=c+Vector3(20*i,0,30)
		solid.line(top,top+Vector3.UP*28.,.52,IVORY)
		if i%2==0:w.palm(p.x+5,p.z+11.)
	for i in range(-5,6):
		var x=i*39.
		var anchor=Vector3(x,0,-923.9)
		near.box(anchor+Vector3.UP*2.96,Vector3(14,5.92,.54),NIGHT)
		for k in [-1,1]:
			near.box(anchor+Vector3(k*2.15,2.,.3),Vector3(4.18,4.,.29),SLATE)
			neon.box(anchor+Vector3(k*2.15,1.55,.53),Vector3(4.15,.19,.08),AQUA)
		solid.box(Vector3(x,5.4,-907),Vector3(11.9,2.8,.5),NIGHT)
		w.label3("GATE   %02d" % (i+6),Vector3(x,5.48,-906.65),0,GOLD,.024)
		paint.plane(x,-890.,14.,.31,.084,IVORY)
		for b in range(-3,4):paint.plane(x+b*1.11,-901.,.67,14.5,.085,IVORY)
		neon.box(Vector3(x,6.3,-916),Vector3(31.,.13,.23),IVORY)
	# Check-in frontage, two bays of short-stay parking and an access lane.
	strip.plane(0,-862.,455,116,.053,Color("bcd0dd"))
	paint.plane(0,-898.,445,.18,.081,GOLD)
	for x in [-118.,118.]:
		for lane in [0,1]:
			var z=-875.+lane*29.
			siding.box(Vector3(x,.14,z),Vector3(181,.32,2.3),IVORY)
			for i in range(-18,19):
				var dx=x+i*4.9
				for side in [-1.,1.]:paint.plane(dx,z+side*4.5,.127,6.51,.088,IVORY)
				if i%6==0:
					var pole=Vector3(dx,.29,z)
					solid.line(pole,pole+Vector3.UP*8.3,.21,SLATE)
					neon.box(pole+Vector3.UP*8.28,Vector3(.67,.23,3.2),IVORY)
				if i%4!=0:continue
				# Parked fleet silhouettes in the same geometry batch as the terminal.
				var park=Vector3(dx+2.48,0.,z+4.27)
				var tone=[GOLD,RED,SLATE,AQUA,IVORY][rng.randi_range(0,4)]
				near.box(park+Vector3.UP*.6,Vector3(2.04,.85,4.57),tone)
				near.box(park+Vector3.UP*1.28,Vector3(1.85,.58,2.48),NIGHT)
				near.box(park+Vector3.UP*1.56,Vector3(1.85,.11,2.43),tone)
				for tire in [-1.49,1.49]:near.box(park+Vector3(0,.34,tire),Vector3(2.11,.61,.72),NIGHT)
				w.register(park.x,park.z,2.11,4.57,1.56)
	for i in [-1.,1.]:
		solid.box(c+Vector3(i*154,17,30),Vector3(76,8.8,1.5),NIGHT)
		w.label3("ARRIVALS" if i<0 else "DEPARTURES",c+Vector3(i*154,17,31.),0,AQUA,.11)
	solid.box(c+Vector3(0,17,30),Vector3(122,9.,1.5),NIGHT)
	w.label3("AZUL   INTERNATIONAL     /     01",c+Vector3(0,17,31.),0,IVORY,.127)
	var tower=Vector3(258,0,-958)
	solid.tube(tower,tower+Vector3.UP*61,8.,5.,IVORY,12)
	solid.tube(tower+Vector3.UP*56,tower+Vector3.UP*64,6.,16.,SLATE,12)
	solid.tube(tower+Vector3.UP*64,tower+Vector3.UP*71.,14.,16.,NIGHT,12)
	neon.tube(tower+Vector3.UP*64,tower+Vector3.UP*64.7,14.3,14.7,AQUA,12)
	solid.tube(tower+Vector3.UP*71,tower+Vector3.UP*72.3,18.,18.,IVORY,12)
	solid.tube(tower+Vector3.UP*72,tower+Vector3.UP*87,.5,.21,RED)
	neon.box(tower+Vector3.UP*87,Vector3.ONE,RED)
	w.register(258,-958,16,16,62)
	for j in range(-2,3):
		var p=Vector3(88*j,0,-817)
		solid.box(p+Vector3.UP*4,Vector3(57,8.,18.),IVORY)
		solid.box(p+Vector3(0,4,9),Vector3(54,5.6,.67),NIGHT)
		w.register(p.x,p.z,57.,18.,8.)
	flush()
func plane_fleet():
	var model=Geo.new()
	model.tube(Vector3(0,0,-15),Vector3(0,0,13),2.42,2.15,IVORY,14)
	model.tube(Vector3(0,0,-15),Vector3(0,-.38,-17),2.42,1.85,IVORY,14)
	model.tube(Vector3(0,-.38,-17),Vector3(0,-.84,-19.),1.85,.46,IVORY,14)
	model.tube(Vector3(0,0,13),Vector3(0,1.19,21.),2.15,.34,IVORY,14)
	model.line(Vector3(0,1.,14),Vector3(0,8.,19.),2.18,ORANGE,.59)
	model.box(Vector3(0,.46,-17.),Vector3(3.15,.71,.72),NIGHT)
	for i in [-1.,1.]:
		model.line(Vector3(i*1.21,0.,-1.3),Vector3(i*17.64,.41,6.8),3.35,SLATE,.47)
		model.line(Vector3(i*1.21,0.,.1),Vector3(i*17.64,.41,6.8),3.62,IVORY,.41)
		model.line(Vector3(i*16.8,.43,6.8),Vector3(i*18.4,2.5,7.),1.26,ORANGE,.26)
		model.line(Vector3(i,1.4,15.),Vector3(i*7.51,1.86,18.6),2.17,IVORY,.29)
		model.tube(Vector3(i*7,-1.42,-1.66),Vector3(i*7,-1.42,3.),1.28,1.03,ORANGE,12)
		model.tube(Vector3(i*7,-1.42,-1.74),Vector3(i*7,-1.42,-1.69),1.09,1.09,NIGHT,12)
		model.line(Vector3(i*1.6,-1.,2.),Vector3(i*2.8,-3.64,2.),.43,SLATE)
		model.tube(Vector3(i*2.4,-3.5,2.),Vector3(i*3.18,-3.5,2.),.68,.68,NIGHT,10)
		for j in 21:model.box(Vector3(i*(2.31-.012*j),.41,-12.+j*1.16),Vector3(.23,.54,.55),NIGHT)
	model.line(Vector3(0,-1,-12),Vector3(0,-3.63,-12),.35,SLATE)
	model.tube(Vector3(-.36,-3.68,-12),Vector3(.36,-3.68,-12),.5,.5,NIGHT)
	jet=model.put(w,w.enamel,true)
	for x in [-245,-80,80,245]:
		var n=MeshInstance3D.new()
		n.mesh=jet.mesh
		n.position=Vector3(x,4.2,-1015)
		n.rotation.y=.42
		w.add_child(n)
		w.register(x,-1015,7.,32.,6.)
func animate(t):
	var phase=fposmod(t,69.)/69.
	var lift=smoothstep(.18,.46,phase)
	jet.position=Vector3(-520+phase*2200.,4.27+lift*148.,-1182.+phase*140.)
	jet.rotation=Vector3(.23*sin(lift*PI),-PI*.52,-.14*lift)
	for i in spinners:i.rotation.z=t*.61+i.position.x
