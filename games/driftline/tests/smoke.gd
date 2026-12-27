extends RefCounted
# Integration checks. All writes go to test_azul.cfg.
var g
var checks=0
var errors=0
func check(ok,message):
	checks+=1
	if not ok:
		printerr("FAIL ",message)
		errors+=1
func run(game):
	g=game
	g.set_physics_process(false)
	g.set_process(false)
	g.audio.tick()
	g.audio.tick()
	g.ui.zones=[[Rect2(0,0,100,100),"play"]]
	g.ui.press(0,Vector2(50,50),true)
	g.ui.press(0,Vector2(50,50),false)
	check(g.mode=="scene","touch start")
	g.jobs.skip_scene()
	check(g.mode=="play" and g.jobs.trigger=="car","start")
	check(g.drive.nearest()!=null and g.drive.nearest().kind=="car","coupe in reach")
	g.interact()
	g._physics_process(1./60.)
	check(g.jobs.stage==1,"car objective")
	g.ui.held["gas"]=true
	for i in 100:g._physics_process(1./60.)
	g.ui.held.clear()
	check(g.p.y<44. and g.drive.fast>7.,"coupe can move away from spawn")
	g.drive.leave()
	check(g.drive.ride!=null,"exit safety")
	g.armor=25.
	g.hurt(27.)
	check(g.armor==0 and g.hp==98,"armor spill")
	g.pin=Vector2(-12,0)
	check(g.save_game(),"write save")
	var saved_pos=g.p
	g.p=Vector2(17,34)
	g.load_game()
	check(g.drive.ride!=null and g.p.is_equal_approx(saved_pos) and g.jobs.stage==1 and g.hp==98. and g.pin==Vector2(-12,0),"restore car, mission, vitals and waypoint")
	g.drive.leave(true)
	g.jobs.cancel()
	g.p=Vector2(488,25)
	check(g.nearby_shop(),"shop in range")
	g.cash=1200
	g.buy("engine")
	g.buy("shirt1")
	g.buy("armor")
	g.buy("heal")
	g.buy("ammo")
	check(g.upgrade==1 and g.outfit==1 and g.armor==100 and g.hp==100 and g.cash==460,"shop receipts")
	g.buy("shirt1")
	check(g.cash==460,"owned clothing is free")
	g.weapon=2
	g.rounds[2]=4
	g.reserve[2]=33
	g.reload_weapon()
	for j in 102:g._physics_process(1./60.)
	check(g.rounds[2]==30 and g.reserve[2]==7,"reload conserves ammunition")
	g.p=Vector2(500,0)
	g.angle=0.
	g.crowd.guards(Vector2(503,-10),1)
	var enemy=g.crowd.rivals[0]
	check(g.crowd.target()==enemy,"aim assist")
	for k in [1,2,3]:
		g.weapon=k
		var before=g.rounds[k]
		g.fire_timer=0.
		g.attack()
		check(g.rounds[k]==before-1,"fire "+str(k))
	check(g.crowd.rivals.is_empty(),"damage hostile")
	g.weapon=0
	g.fire_timer=0.
	g.crowd.guards(Vector2(503,-1),1)
	g.attack()
	check(g.crowd.rivals[0].life<70.,"punch")
	g.crowd.clear_guards()
	g.heat=0.
	for j in range(1,6):
		g.crime(1.)
		check(g.drive.stars()==j,"wanted "+str(j))
	g.drive.police(.05)
	check(g.drive.units.size()>0 and g.drive.barriers.size()>0,"chase and barricades")
	g.p=Vector2(700,700)
	for i in 1100:g.drive.police(1./60.)
	check(g.heat==0,"wanted decays when out of view")
	g.drive.clear_law()
	g.p=Vector2(500,0)
	g.y=0.
	g.vy=0.
	g.jump()
	check(g.vy>0.,"jump")
	g.vy=0.
	g.p=Vector2(-411,-82.3)
	g.heading=0.
	g.jump()
	check(g.climb_timer>0.,"vault detected")
	for i in 31:g.move_player(1./60.,Vector2.ZERO)
	check(g.y>=1.23,"vault landing")
	g.y=0.
	g.p=Vector2(566,50)
	g.drive.traffic(0.)
	var b=g.drive.nearest()
	check(b!=null and b.kind=="boat","boat boarding range")
	if b!=null:
		g.drive.enter(b)
		for i in 90:g.drive.drive(1./60.,Vector2.UP)
		check(g.p.x>574. and g.city.water(g.p),"boat moves")
		g.drive.leave(true)
	g.p=Vector2(509,52)
	g.drive.traffic(0.)
	var bike=g.drive.nearest()
	check(bike!=null and bike.kind=="bike","bike")
	if bike!=null:
		g.drive.enter(bike)
		for i in 30:g.drive.drive(1./60.,Vector2.UP)
		check(g.drive.fast>1.,"bike moves")
		g.drive.leave(true)
	for k in 4:
		g.set_quality(k)
		check(g.quality==k,"quality "+str(k))
	for k in 4:
		g.station=k
		g.page="radio"
		g.audio.tick()
		check(g.audio.active==k,"station "+str(k))
	g.page=""
	g.jobs.done=0
	for j in 10:
		g.jobs.start("story")
		check(g.jobs.intro and g.jobs.done==j,"intro "+str(j))
		g.jobs.skip_scene()
		run_beats("story "+str(j+1))
		check(g.jobs.done==j+1,"job "+str(j+1))
		if g.jobs.finale:g.jobs.skip_scene()
		await g.get_tree().process_frame
	for key in ["race","taxi","heist","circuit","airlift","channel"]:
		g.jobs.start(key)
		run_beats(key)
		check(g.jobs.active=="","completed "+key)
	for fps in [90,120,30,60]:
		g.set_rate(fps)
		check(g.frame_limit==fps and Engine.max_fps==fps,"frame ceiling "+str(fps))
	g.heat=0.
	for idx in [1,2,0]:
		g.fast_travel(idx)
		check(g.p==g.city.FAST_STOPS[idx] and not g.city.water(g.p),"travel "+str(idx))
		check(g.drive.nearest()!=null,"vehicle within reach at stop "+str(idx))
	g.heat=1.
	g.fast_travel(2)
	check(g.p==g.city.FAST_STOPS[0],"travel blocked during chase")
	g.heat=0.
	for side in [-1.,1.]:
		var road_clear=true
		for j in range(495,805):
			for pos in [Vector2(-j,300*side+3),Vector2(300*side+3,-j)]:
				if g.city.water(pos) or g.city.height(pos,1.)>.42:
					road_clear=false
					printerr("Road obstruction ",pos)
					break
		check(road_clear,"island links "+str(side))
	g.jobs.start("race")
	g.fast_travel(2)
	check(g.p==g.city.FAST_STOPS[0],"travel blocked during job")
	g.jobs.stage=1
	g.jobs.prepare()
	g.jobs.tick(100.)
	check(g.jobs.active=="","race timeout")
	g.respawn()
	check(g.hp==100. and g.p==g.START,"respawn")
	g.volume=.2
	g.save_game()
	g.save_game()
	var f=FileAccess.open(g.path(),FileAccess.WRITE)
	f.store_string("[file]\nversion=0\n")
	f.close()
	g.volume=.9
	g.load_game()
	check(absf(g.volume-.2)<.001,"read backup save")
	for suffix in ["",".bak",".new"]:
		if FileAccess.file_exists(g.path()+suffix):DirAccess.remove_absolute(ProjectSettings.globalize_path(g.path()+suffix))
	for pl in g.audio.get_children():pl.stop()
	await g.get_tree().create_timer(.32).timeout
	print("TEST RESULTS ",checks," checks  ",errors," failures")
	await g.get_tree().process_frame
	g.get_tree().quit(1 if errors>0 else 0)
func run_beats(label):
	# Relocate to mission waypoints to test triggers independently from driving.
	var j=g.jobs
	var cash=g.cash
	var reward=j.reward
	var limit=j.steps().size()
	for stage in limit:
		var a=j.trigger
		var pos=j.target
		if a=="":break
		if a in ["car","taxi","bike","boat"]:
			g.drive.leave(true)
			g.drive.enter(j.ride_ref)
		elif a=="fight":
			check(g.crowd.rivals.size()>0,label+" guards spawned")
			for v in g.crowd.rivals.duplicate():g.crowd.damage(v,100.)
		elif a=="escape":
			check(g.heat>0,label+" police alerted")
			g.heat=0.
		else:
			if a in ["foot","climb","heist"]:g.drive.leave(true)
			g.p=pos
			g.y=g.city.height(g.p,.1)
			if g.drive.ride!=null:g.drive.ride.p=pos
			if a=="climb":check(g.y>=1.23,label+" climb platform")
			elif a=="sail":check(g.city.water(pos),label+" water waypoint")
			else:check(g.y<.4,label+" objective terrain "+str(stage))
		j.tick(2.75 if a=="heist" else .016)
		var ok=j.stage==stage+1 or j.active==""
		check(ok,label+" stage "+str(stage)+" "+a)
		if not ok:
			j.cancel()
			break
	check(g.cash>=cash+reward,label+" paid")
	print("CHECKED ",label," beats ",limit)
