extends RefCounted
# Use steering / throttle inputs at 60 simulation ticks per second. No warping in this route.
func run(g):
	g.set_physics_process(false)
	g.set_process(false)
	g.volume=0.
	g.do_action("play")
	g.do_action("skip")
	g.do_action("enter")
	var dt=1./60.
	var points=[Vector2(505,5),Vector2(505,-80),Vector2(503,-99),Vector2(484,-102),Vector2(400,-102)]
	var leg=0
	var nearest=INF
	var last=0
	var travelled=0.
	for frame in range(60*60):
		var d=points[leg]-g.p
		var delta=angle_difference(g.heading,g.drive.yaw(d))
		var steer=clampf(delta*2.5,-1.,1.)
		var want=minf(19.,sqrt(20.*d.length())) if leg in [2,3,4] else 21.
		if abs(delta)>.6:want=7.
		var gas=clampf((want-g.drive.fast)*.4,-1.,1.)
		g.ui.stick=Vector2(steer,-gas).limit_length(1.)
		var pos=g.p
		g._physics_process(dt)
		travelled+=g.p.distance_to(pos)
		if frame%120==0:print("Route ",leg," ",g.p," m/s ",g.drive.fast," job ",g.jobs.stage)
		if g.jobs.done==1 or g.mode!="play":break
		if d.length()<5.5 and leg<points.size()-1:
			leg+=1
			nearest=INF
			last=frame
		elif d.length()<nearest-.1:
			nearest=d.length()
			last=frame
		if frame-last>300:break
	for car in g.drive.cars:
		if car.p.distance_to(g.p)<9:print("near ",car.kind," ",car.p," ",car.ai," ",car.speed, " h ",car.h)
	var ok=g.jobs.done==1
	print("ROAD TEST ", "PASS" if ok else "FAIL","  travelled ",roundi(travelled)," m in ",snappedf(g.t,.01)," s at ",g.p)
	for pl in g.audio.get_children():pl.stop()
	for suffix in ["",".bak",".new"]:
		if FileAccess.file_exists(g.path()+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(g.path()+suffix))
	await g.get_tree().create_timer(.28).timeout
	g.get_tree().quit(0 if ok else 1)
