extends RefCounted
# Spawn at the take-off point, then use only steering and pedals through all the splits.
func run(g):
	g.set_physics_process(false)
	g.set_process(false)
	g.volume=0.
	g.music=0.
	g.play()
	g.p=Vector2(-1199.,197.)
	g.drive.traffic(0.)
	g.jobs.start("circuit")
	g.interact()
	g.do_action("view")
	var ok=g.chase_view==1
	g.do_action("view")
	ok=ok and g.chase_view==2
	g.do_action("view")
	ok=ok and g.chase_view==0
	var start=g.cash
	var dist=0.
	var stage=0
	var pos=g.p
	for i in 60*148:
		if g.jobs.stage!=stage:
			stage=g.jobs.stage
			print("Crown split ",stage," ",snappedf(g.t,.01)," s   ",g.p)
		var turn=g.jobs.target-g.p
		var delta=angle_difference(g.heading,g.drive.yaw(turn))
		var steer=clampf(delta*1.8,-1.,1.)
		var want=clampf(sqrt(24.*turn.length()),8.,33.)
		if abs(delta)>.62:want=9.
		var gas=clampf((want-g.drive.fast)*.5,-1.,1.)
		g.ui.stick=Vector2(steer,-gas).limit_length(1.)
		g._physics_process(1./60.)
		dist+=pos.distance_to(g.p)
		pos=g.p
		if g.jobs.active=="" or g.mode!="play":break
	ok=ok and g.cash==start+1650 and dist>1500.
	print("CIRCUIT TEST ","PASS" if ok else "FAIL","  ",roundi(dist)," m in ",snappedf(g.t,.01)," s at ",g.p," payout ",g.cash-start)
	for pl in g.audio.get_children():pl.stop()
	for suffix in ["",".bak",".new"]:
		if FileAccess.file_exists(g.path()+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(g.path()+suffix))
	await g.get_tree().create_timer(.28).timeout
	g.get_tree().quit(0 if ok else 1)
