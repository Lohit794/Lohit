extends SceneTree
# Standalone runner for comparing the same trip on different game versions.
func _initialize():
	call_deferred("run")
func run():
	var g=load("res://PortAzul.tscn").instantiate()
	root.add_child(g)
	while not g.started:await process_frame
	g.testing=true
	g.saved=false
	g.set_physics_process(false)
	g.set_process(false)
	g.volume=0.
	g.do_action("play")
	g.do_action("skip")
	g.do_action("enter")
	var dt=1./60.
	var points=[Vector2(505,5),Vector2(505,-80),Vector2(503,-99),Vector2(484,-102),Vector2(400,-102)]
	var leg=0
	var usec=0
	var steps=0
	for frame in range(60*60):
		var d=points[leg]-g.p
		var delta=angle_difference(g.heading,g.drive.yaw(d))
		var steer=clampf(delta*2.5,-1.,1.)
		var want=minf(19.,sqrt(20.*d.length())) if leg in [2,3,4] else 21.
		if abs(delta)>.6:want=7.
		var gas=clampf((want-g.drive.fast)*.4,-1.,1.)
		g.ui.stick=Vector2(steer,-gas).limit_length(1.)
		var start=Time.get_ticks_usec()
		g._physics_process(dt)
		usec+=Time.get_ticks_usec()-start
		steps+=1
		if g.jobs.done==1 or g.mode!="play":break
		if d.length()<5.5 and leg<points.size()-1:leg+=1
	print("TRIP  ",steps," ticks  ",g.p,"  ",snappedf(float(usec)/steps,.1)," us per tick")
	for pl in g.audio.get_children():pl.stop()
	for suffix in ["",".bak",".new"]:
		if FileAccess.file_exists(g.path()+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(g.path()+suffix))
	await create_timer(.28).timeout
	quit(0 if g.jobs.done==1 else 1)
