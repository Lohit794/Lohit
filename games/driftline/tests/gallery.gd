extends RefCounted
var g
func shot(label):
	for j in 3:await RenderingServer.frame_post_draw
	var img=g.get_viewport().get_texture().get_image()
	img.save_png(ProjectSettings.globalize_path("res://../build/"+label+".png"))
	print(label," drawn. Draw calls ",RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)," prim ",RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
func run(game):
	g=game
	g.set_quality(1)
	await shot("title")
	g.play()
	g.jobs.start("story")
	await shot("cinema")
	g.jobs.skip_scene()
	g.hour=17.42
	g.update_camera(0.,true)
	await shot("walk")
	g.interact()
	g.hour=17.43
	g.update_camera(0.,true)
	await shot("drive")
	g.do_action("view")
	g.update_camera(0.,true)
	await shot("close")
	g.chase_view=0
	g.update_camera(0.,true)
	g.menu("map")
	await shot("map")
	g.menu("home")
	await shot("phone")
	g.menu("settings")
	await shot("settings")
	g.jobs.cancel()
	g.play()
	g.set_quality(2)
	g.hour=21.
	g.weather=1
	g.rain=1.
	g.drive.ride.p=Vector2(3,42)
	g.p=g.drive.ride.p
	g.drive.ride.h=0.
	g.angle=0.
	g.crime(4.)
	g.update_camera(0.,true)
	await shot("night")
	g.weather=2
	g.hour=8.5
	g.rain=0.
	g.fog=1.
	await shot("fog")
	g.heat=0.
	g.drive.leave(true)
	g.drive.clear_law()
	g.p=Vector2(563,50)
	g.hour=14.
	g.set_quality(0)
	g.weather=0
	g.fog=0.
	g.drive.tick(.016,Vector2.ZERO)
	g.drive.enter(g.drive.nearest(15.))
	g.angle=-.85
	g.drive.camera_free=10.
	g.update_camera(0.,true)
	await shot("boat")
	g.drive.leave(true)
	g.set_quality(2)
	g.fast_travel(1)
	g.menu("jobs")
	await shot("jobs")
	g.play()
	g.set_process(false)
	g.set_physics_process(false)
	g.ui.hide()
	g.sky.light(16.8,0.,0.)
	g.sky.lens(0.,0.)
	for view in [
		["crown",Vector3(-1226,4.,190),Vector3(-1197,4.,201)],
		["airport",Vector3(32,36,-794),Vector3(-12,9,-981)],
		["runway",Vector3(212,26,-1135),Vector3(16,3.,-1033)],
		["span",Vector3(-731,5.,303.3),Vector3(-540,24.,300)],
		["island",Vector3(-932,128,334),Vector3(-1320,12,-119)]]:
		g.p=Vector2(view[1].x,view[1].z)
		g.drive.traffic(0.)
		g.drive.refresh_cache()
		g.cam.position=view[1]
		g.cam.look_at(view[2])
		await shot(view[0])
	for pl in g.audio.get_children():pl.stop()
	await g.get_tree().create_timer(.3).timeout
	g.get_tree().quit()
