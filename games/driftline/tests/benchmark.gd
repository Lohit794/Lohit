extends SceneTree
# Run with --script res://tests/benchmark.gd in a desktop editor executable.
func _initialize():
	call_deferred("run")
func run():
	var g=load("res://PortAzul.tscn").instantiate()
	root.add_child(g)
	while not g.started:await process_frame
	g.set_process(false)
	g.set_physics_process(false)
	g.testing=true
	g.volume=0.
	g.music=0.
	g.play()
	g.drive.enter(g.drive.cars[0])
	var samples=[]
	# Exercise AI and world collision at the original starting location.
	for n in 5:
		var t0=Time.get_ticks_usec()
		for i in 240:g._physics_process(1./60.)
		var dt=Time.get_ticks_usec()-t0
		samples.append(dt/240.)
	g.ui.queue_redraw()
	samples.sort()
	print("Median simulation us per tick ",samples[2]," trials ",samples)
	if DisplayServer.get_name()!="headless":
		for q in range(4 if g.get("frame_limit")!=null else 3):
			g.set_quality(q)
			g.update_camera(.016,true)
			g.sky.light(17.4,0.,0.)
			g.sky.lens(0.,0.)
			g.ui.queue_redraw()
			for i in 6:await RenderingServer.frame_post_draw
			var t0=Time.get_ticks_msec()
			for i in 12:await RenderingServer.frame_post_draw
			print("Preset ",q," render ms ", (Time.get_ticks_msec()-t0)/12., " calls ",RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)," prim ",RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
	for pl in g.audio.get_children():pl.stop()
	await create_timer(.3).timeout
	quit()
