extends SceneTree
var game
var count=0
func _initialize():
	call_deferred("check")
func touch(action):
	for z in game.ui.zones:
		if z[1]==action:
			for press in [true,false]:
				var e=InputEventScreenTouch.new()
				e.position=z[0].get_center()
				e.index=1
				e.pressed=press
				root.push_input(e,true)
			count+=1
			return
	push_error("No touch zone "+action)
	quit(1)
func walk_from_kiosk():
	# Palm Keys drops the player beside the supply kiosk. Walk north to the coupe.
	var motion=InputEventScreenTouch.new()
	motion.position=game.ui.pad+Vector2(0.,-72.)
	motion.index=2
	motion.pressed=true
	root.push_input(motion,true)
	for i in 73:
		await physics_frame
		if not game.nearby_shop() and game.drive.nearest()!=null:break
	motion.pressed=false
	root.push_input(motion,true)
	await settle()
	print("By the coupe ",game.p," ",game.nearby_shop())
func settle():
	await process_frame
	await process_frame
func check():
	game=load("res://PortAzul.tscn").instantiate()
	root.add_child(game)
	await settle()
	await settle()
	for a in ["free","page_map","travel2","page_map","travel1","enter","view","phone","page_settings","quality","quality","fps","frame_limit","frame_limit","back","page_jobs","circuit","phone","save","restore"]:
		if a=="enter":await walk_from_kiosk()
		print("CHECK ",a," mode ",game.mode," ",game.page)
		touch(a)
		await settle()
	print("EXPANSION ",count," taps. Job ",game.jobs.active," beat ",game.jobs.stage," graphics ",game.quality," limit ",game.frame_limit," camera ",game.chase_view," at ",game.p)
	if not (game.chase_view==1 and game.quality==3 and game.fps and game.frame_limit==120 and game.jobs.active=="circuit" and game.jobs.stage==1 and game.drive.ride!=null):
		quit(2)
		return
	game.set_process(false)
	game.set_physics_process(false)
	for pl in game.audio.get_children():pl.stop()
	await create_timer(.44).timeout
	quit(0)
