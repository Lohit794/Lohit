extends Node
# Each beat contains its trigger, world position, display text and optional time or enemy count.
const STORY=[
	["A stolen frequency","Mara","The radio went silent when they took my brother. His last broadcast is on a tape.","Take my orange Vela. Pick up the tape at the end of the strip and find Sol.",350,[
		["car",505.85,50,"Enter the orange coupe"],
		["drive",500,-98,"Collect the tape on Coral Beach"],
		["drive",400,-100,"Deliver the tape to Sol"]]],
	["Needle drop","Sol","Listen under that bass line. Someone read a list of names into the mic.","My decoder is across town. Take the bike before they shut the highway.",475,[
		["bike",393,-93,"Pick up the Bolt bike"],
		["sprint",400,-300,"Ride north to the expressway",52],
		["sprint",5,-303,"Cross the expressway by bike",58],
		["sprint",0,-192,"Bring the decoder to Central",38]]],
	["Over the line","Sol","Those names belong to families on Tin Row. The port wants their land.","Find the warehouse ledgers. Look for the green crate by the west gate.",550,[
		["go",-400,-100,"Reach the west gate in Tin Row"],
		["climb",-411,-85,"On foot, face the green crate and climb"],
		["go",-400,100,"Take the ledgers to the print shop"]]],
	["The ink runs red","Mara","The proof is printed but Vale sent his crew to stop the presses.","Clear the loading bay. The guards wear red. Get the first edition out.",760,[
		["go",-390,200,"Approach the loading bay"],
		["fight",-375,200,"Disarm the red crew on foot",3],
		["go",-200,300,"Deliver the papers to Harbor Road"]]],
	["Dead air","Inez","Vale bought every transmitter in town. Only our offshore relay still works.","Borrow my launch and reset the two buoys. Come back to the south pier.",900,[
		["boat",0,538,"Board the launch at the south pier"],
		["sail",45,645,"Reset the inner relay by boat"],
		["sail",265,673,"Reset the outer relay"],
		["sail",400,542,"Return to the east pier"]]],
	["Night fare","Mara","A whistleblower is ready to talk. Vale has eyes on every hotel.","Drive the yellow cab. She will be waiting under the beach lights.",1000,[
		["taxi",402,495,"Take the cab beside the pier"],
		["fare",500,200,"Pick up the witness in the cab"],
		["fare",500,-100,"Take the witness north"],
		["fare",300,-100,"Drop her at the studio"]]],
	["Against the dial","Inez","The port gates cycle every minute. I timed the fastest route yesterday.","Beat my splits in a car. Stay on the highway until the north exit.",1150,[
		["car",308,-93,"Take a car or keep the cab"],
		["race",300,-300,"Hit the north ramp",29],
		["race",-297,-303,"Race west on the expressway",39],
		["race",-303,295,"Turn south and beat the split",41],
		["race",-100,300,"Reach the port gate",27]]],
	["Open ledger","Sol","We need Vale's signed deed. The original is in a lockbox on Pier Nine.","Step out at the lockbox. Once the alarm trips, keep moving and lose the patrols.",1450,[
		["go",-100,400,"Reach Pier Nine"],
		["heist",-91,412,"On foot, hold near the lockbox",3],
		["escape",0,0,"Lose the police. Break sight and keep moving."],
		["go",100,300,"Deliver the signed deed"]]],
	["The last transmitter","Inez","The relay has power. The studio does not. Vale's crew cut the generator.","Get inside their cordon. Clear the guards and turn on the backup.",1800,[
		["go",0,100,"Go to the downtown studio"],
		["fight",0,78,"Clear the studio entrance",4],
		["foot",10,59,"Activate backup power on foot"],
		["go",400,100,"Meet Mara on the strip"]]],
	["City on the air","Mara","We are live. The whole city can hear the names now, including my brother's.","Vale's patrols are coming. Carry the master tape out to the relay, then come home.",3000,[
		["foot",489,25,"Collect the master tape on foot"],
		["alarm",500,50,"Trigger the decoy on Coral Beach",5],
		["boat",572,50,"Escape on the beach launch"],
		["sail",720,40,"Transmit the tape from the bay"],
		["escape",0,0,"Stay out of patrol range"],
		["sail",575,-250,"Dock at the north pier for the finale"]]]
]
const SIDE={
	"circuit":["Crown Circuit",1650,[
		["car",-1199,198,"Take a car to Palm Keys"],
		["drive",-1200,200,"Cross the checkered line at Crown Circuit"],
		["race",-1000,200,"Race east to Sunset Turn",24],
		["race",-1000,-200,"Accelerate to the north stand",31],
		["race",-1400,-200,"Turn left at the wind farm",31],
		["race",-1400,200,"Run south to the grandstand",31],
		["race",-1200,200,"Cross the finish line",25]]],
	"airlift":["Last flight",1220,[
		["taxi",493,47,"Take a cab to Mirage"],
		["fare",400,-100,"Pick up the flight crew at Mirage"],
		["fare",300,-500,"Reach the east airport bridge"],
		["fare",300,-800,"Cross to Azul International"],
		["fare",0,-900,"Drop the crew at Terminal 01"]]],
	"channel":["Offshore express",1850,[
		["boat",0,538,"Board a launch in South Harbor"],
		["sail",0,649,"Collect the dispatch at the outer buoy"],
		["sail",-626,682,"Cross the shipping channel"],
		["sail",-1020,649,"Turn north-west toward Palm Keys"],
		["sail",-1200,564,"Reach the Palm Keys marina"]]],

	"race":["Coastal time trial",625,[["car",505,49,"Get a car at the beach"],["race",500,-200,"Reach the beach split",27],["race",300,-200,"Turn west at the lights",22],["race",300,0,"Run south to Mirage",23],["race",500,0,"Finish on the strip",24]]],
	"taxi":["Late checkout",420,[["taxi",493,47,"Take the cab at Mirage"],["fare",500,0,"Collect your fare in the cab"],["fare",200,0,"Deliver the passenger downtown"]]],
	"heist":["Harbor lockbox",1250,[["go",100,400,"Reach the harbor vault"],["heist",109,412,"On foot, stand by the lockbox",3],["escape",0,0,"Escape the patrols"],["go",300,300,"Deliver the haul"]]]
}
var g
var done=0
var active=""
var stage=0
var seconds=0.
var held=0.
var elapsed=0.
var best=0.
var cinematic=0.
var finale=false
var target=Vector2.ZERO
var prop=null
var trigger=""
var guidance=""
var intro=false
var reward=0
var ride_ref=null
var beacon
var beacon2
func setup(game):
	g=game
	var geo=preload("res://src/geometry.gd").new()
	var mat=StandardMaterial3D.new()
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color=Color("ffd259")
	mat.cull_mode=BaseMaterial3D.CULL_DISABLED
	for j in 36:
		var a=Vector3(sin(j*TAU/36),0,cos(j*TAU/36))*3.55
		var b=Vector3(sin((j+1)*TAU/36),0,cos((j+1)*TAU/36))*3.55
		geo.face(a,b,b*1.065,a*1.065,Color.WHITE)
	beacon=geo.put(g,mat,false)
	var arrow=preload("res://src/geometry.gd").new()
	for s in [-1,1]:
		arrow.line(Vector3.ZERO,Vector3(s*.64,.6,0),.19,Color.WHITE)
	beacon2=arrow.put(g,mat,false)
	beacon.hide()
	beacon2.hide()
func steps():
	return STORY[done][5] if active=="story" else SIDE[active][2]
func title_text():
	if finale:return "The city answers"
	if active=="story" and done<10:return STORY[done][0]
	return SIDE[active][0] if SIDE.has(active) else "Free roam"
func start(key):
	if active!="":return
	if key=="story" and done>=10:
		g.notify("All ten broadcasts complete")
		return
	active=key
	stage=0
	elapsed=0.
	finale=false
	g.pin=null
	reward=STORY[done][4] if key=="story" else SIDE[key][1]
	g.play()
	if key=="story":
		cinematic=0.
		g.mode="scene"
		intro=true
		g.ui.release_all()
		if done==5:g.hour=20.
		if done==8:g.weather=1
		if done==9:
			g.hour=17.3
			g.weather=0
	else:prepare()
func skip_scene():
	if g.mode!="scene":return
	g.play()
	g.angle=g.heading
	if finale:
		finale=false
		g.notify("Port Azul is yours to explore")
		g.save_game()
	elif intro:
		intro=false
		prepare()
func presentation(dt):
	cinematic+=dt
	if cinematic>8.8:skip_scene()
func clean():
	g.crowd.clear_guards()
	g.crowd.hide_fare()
	if prop:
		prop.queue_free()
		prop=null
	ride_ref=null
	beacon.hide()
	beacon2.hide()
	trigger=""
func cancel():
	clean()
	active=""
	guidance=""
	stage=0
	held=0.
	seconds=0.
	intro=false
	finale=false
func prepare(restore=false):
	clean()
	var beat=steps()[stage]
	trigger=beat[0]
	target=Vector2(beat[1],beat[2])
	guidance=beat[3]
	held=0.
	if not restore:seconds=float(beat[4]) if trigger in ["sprint","race"] else 0.
	if trigger in ["car","bike","boat","taxi"]:
		if valid_ride(trigger):
			ride_ref=g.drive.ride
		else:
			for v in g.drive.cars:
				if v.kind==trigger and not v.ai and v.p.distance_to(target)<5.:
					ride_ref=v
					break
		if ride_ref==null:
			ride_ref=g.drive.spawn(trigger,target,(PI/2 if target.x>530 or active=="circuit" else PI) if trigger=="boat" or active=="circuit" else 0.,0 if trigger=="car" else 1)
	if trigger=="fight":
		g.crowd.guards(target,beat[4])
		if g.weapon==0:g.weapon=1
		g.reserve[1]=maxi(36,g.reserve[1])
	if trigger=="fare" and steps()[stage-1][0]=="taxi":g.crowd.fare(target)
	if trigger in ["heist","sail"]:
		var geo=preload("res://src/geometry.gd").new()
		if trigger=="heist":
			geo.box(Vector3(0,.57,0),Vector3(1.31,1.14,1.07),Color("32445b"))
			geo.box(Vector3(0,.63,0),Vector3(1.39,.19,1.12),Color("ffc142"))
		else:
			geo.tube(Vector3.ZERO,Vector3.UP*1.3,.59,.24,Color("f05c45"),8)
			geo.tube(Vector3.UP*1.3,Vector3.UP*1.66,.24,.24,Color("ffe69e"),8)
		prop=geo.put(g,g.city.plain)
		prop.position=Vector3(target.x,0,target.y)
	if trigger!="escape":
		beacon.show()
		beacon2.show()
		beacon.position=Vector3(target.x,.152,target.y)
	if not restore:g.save_game()
func valid_ride(kind):
	if g.drive.ride==null:return false
	if kind=="car":return g.drive.ride.kind in ["car","taxi"]
	return g.drive.ride.kind==kind
func advance():
	stage+=1
	g.audio.effect("cash",.59)
	if stage<steps().size():
		prepare()
		return
	g.cash+=reward
	if active=="race":
		if best==0. or elapsed<best:best=elapsed
	if active=="story":
		done+=1
		g.hp=100.
		g.armor=maxf(35.,g.armor)
	g.notify("Job complete    +$%d"%reward)
	var win=done==10 and active=="story"
	cancel()
	if win:
		finale=true
		g.mode="scene"
		cinematic=0.
		g.ui.release_all()
	g.save_game()
func tick(dt):
	if active=="" or intro:return
	elapsed+=dt
	beacon2.position=Vector3(target.x,2.81+sin(g.t*3.)*.29,target.y)
	beacon2.rotation.y=-g.angle
	if seconds>0.:
		seconds-=dt
		if seconds<=0.:
			g.notify("Split missed. Restart in Jobs.")
			cancel()
			g.save_game()
			return
	var dist=g.p.distance_to(target)
	var in_zone=dist<6.6
	var ok=false
	match trigger:
		"car","bike","taxi","boat":ok=valid_ride(trigger)
		"go":ok=in_zone
		"foot":ok=dist<3. and not g.drive.ride
		"drive","race":ok=in_zone and valid_ride("car")
		"sprint":ok=in_zone and valid_ride("bike")
		"fare":ok=in_zone and valid_ride("taxi")
		"sail":ok=dist<10. and valid_ride("boat")
		"climb":ok=dist<2.5 and not g.drive.ride and g.y>=1.23
		"fight":ok=g.crowd.rivals.is_empty()
		"heist":
			held=held+dt if dist<3.4 and not g.drive.ride else 0.
			ok=held>2.6
			if ok:g.crime(3.)
		"alarm":
			ok=in_zone
			if ok:g.crime(5.)
		"escape":ok=g.heat<=0.
	if ok:advance()
