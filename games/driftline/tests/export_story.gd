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
func settle():
	await process_frame
	await process_frame
func check():
	game=load("res://PortAzul.tscn").instantiate()
	root.add_child(game)
	await settle()
	await settle()
	touch("play")
	await settle()
	assert(game.mode=="scene")
	touch("skip")
	await settle()
	touch("enter")
	await settle()
	assert(game.drive.ride!=null)
	touch("phone")
	await settle()
	touch("page_settings")
	await settle()
	touch("quality")
	await settle()
	touch("back")
	await settle()
	touch("save")
	await settle()
	touch("restore")
	await settle()
	print("PACK TEST ",count," touch targets. Job ",game.jobs.active," beat ",game.jobs.stage," ride ",game.drive.ride.kind," graphics ",game.quality," active ",game.mode)
	game.set_process(false)
	game.set_physics_process(false)
	for pl in game.audio.get_children():pl.stop()
	await create_timer(.44).timeout
	quit(0)
