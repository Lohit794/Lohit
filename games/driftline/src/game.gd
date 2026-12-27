extends Node3D
const City=preload("res://src/city.gd")
const Models=preload("res://src/models.gd")
const Hud=preload("res://src/hud.gd")
const Geo=preload("res://src/geometry.gd")
const WPN=["Fists","Pistol","SMG","Shotgun"]
const MAG=[0,12,30,6]
const FIRE=[.41,.29,.088,.72]
const DAMAGE=[26,40,17,88]
const START=Vector2(505.8,55.3)
const SAVE="user://port_azul.cfg"
var city=City.new()
var sky=preload("res://src/sky.gd").new()
var cam=Camera3D.new()
var drive=preload("res://src/drive.gd").new()
var crowd=preload("res://src/crowd.gd").new()
var jobs=preload("res://src/contracts.gd").new()
var audio=preload("res://src/sound.gd").new()
var ui=Hud.new()
var models
var actor
var mode="title"
var page=""
var p=START
var y=0.
var vy=0.
var heading=0.
var angle=0.
var pitch=.153
var clock=0.
var t=0.
var walk=0.
var was_step=false
var climb_timer=0.
var climb_from
var climb_to
var floor_height=0.
var hp=100.
var armor=40.
var heat=0.
var cash=500
var upgrade=0
var outfit=0
var owned=[0]
var weapon=1
var rounds=[0,12,30,6]
var reserve=[0,72,160,30]
var fire_timer=0.
var reload_time=0.
var hit_timer=0.
var damage_flash=0.
var shake=0.
var punch=0.
var target=null
var pin=null
var hour=17.45
var weather=0
var rain=0.
var fog=0.
var forecast=88.
var quality=1
var chase_view=0
var volume=.7
var music=.58
var station=0
var gyro=false
var tilt=0.
var baseline=0.
var assist=true
var sensitivity=1.
var lefty=false
var fps=false
var frame_limit=60
var adaptive=true
var hud_clock=0.
var exposure_clock=0.
var interpolation_origin=Vector3.ZERO
var banner=""
var toast=0.
var autosave=0.
var camera_rec=true
var saved=false
var frame_cost=.0167
var budget_clock=0.
var testing=false
var args
var beams=[]
var last_sky=-1.
var started=false
func _ready():
	physics_interpolation_mode=Node.PHYSICS_INTERPOLATION_MODE_OFF
	args=OS.get_cmdline_user_args()
	testing=args.has("--capture") or args.has("--test")
	RenderingServer.set_default_clear_color(Color("081020"))
	var layer=CanvasLayer.new()
	add_child(layer)
	layer.add_child(ui)
	ui.setup(self)
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	if DisplayServer.get_name()!="headless":await get_tree().process_frame
	add_child(city)
	city.setup()
	models=Models.new(city)
	add_child(cam)
	cam.current=true
	cam.near=.109
	cam.far=1080.
	cam.fov=62.
	add_child(sky)
	sky.setup(city,cam)
	for n in [drive,crowd,jobs,audio]:
		add_child(n)
		n.setup(self)
	change_outfit(0)
	if not testing:
		var data=read_save()
		saved=data!=null
		if saved:read_options(data)
	set_quality(quality)
	sky.light(hour,0,0)
	sky.lens(0,0)
	update_actor(0.)
	update_camera(.016,true)
	started=true
	ui.queue_redraw()
	print("Port Azul ready  ",Time.get_ticks_msec()," ms, ",city.footprint.size()," solids")
	if args.has("--capture"):call_deferred("captures")
	if args.has("--test"):call_deferred("test_suite")
func change_outfit(index):
	if actor!=null:actor.queue_free()
	outfit=index
	actor=models.human(outfit,true)
	actor.physics_interpolation_mode=Node.PHYSICS_INTERPOLATION_MODE_ON
	add_child(actor)
func set_quality(index):
	quality=clampi(index,0,3)
	sky.quality(quality)
	drive.traffic_limit=[9,14,18,18][quality]
	set_rate(frame_limit)
	last_sky=-1.
	drive.cache_age=0.
	crowd.limit=[14,22,28,31][quality]
func set_rate(limit):
	frame_limit=limit if limit in [30,60,90,120] else 60
	Engine.max_fps=frame_limit
	frame_cost=1./frame_limit
	budget_clock=0.
func adapt_frame_time(dt):
	if not OS.has_feature("mobile") or not adaptive or mode!="play":return
	var refresh=DisplayServer.screen_get_refresh_rate()
	var goal=1./minf(frame_limit,refresh if refresh>20. else float(frame_limit))
	frame_cost=lerpf(frame_cost,minf(dt,.075),.045)
	budget_clock+=dt
	if budget_clock<2.45:return
	budget_clock=0.
	var vp=get_viewport()
	var change=-.058 if frame_cost>goal*1.19 else (.03 if frame_cost<goal*1.033 else 0.)
	if change!=0.:
		vp.scaling_3d_scale=clampf(vp.scaling_3d_scale+change,sky.MINIMA[quality],sky.SCALES[quality])
func notify(message):
	toast=3.3
	banner=message
func down(action):
	return ui.held.has(action) or ui.key_down(action)
func play():
	mode="play"
	page=""
	ui.release_all()
	camera_rec=true
func menu(which="home"):
	mode="phone"
	ui.release_all()
	page=which
	ui.queue_redraw()
func back():
	if mode=="title":
		if page!="":page=""
		else:get_tree().quit()
	elif mode=="scene":jobs.skip_scene()
	elif mode=="phone":
		if page=="home":play()
		else:menu()
	elif mode=="play":menu()
	elif mode=="down":respawn()
func _notification(what):
	if not started or testing:return
	if what==NOTIFICATION_WM_GO_BACK_REQUEST:back()
	if what==NOTIFICATION_APPLICATION_PAUSED or what==NOTIFICATION_WM_CLOSE_REQUEST:
		if mode in ["play","phone","scene"]:
			save_game()
			if mode=="play":menu()
func _process(dt):
	if not started:return
	clock+=dt
	hud_clock+=dt
	if hud_clock>=.029 or mode=="scene" or not ui.held.is_empty():
		hud_clock=0.
		ui.queue_redraw()
	adapt_frame_time(dt)
	city.frame(clock)
	toast=maxf(0.,toast-dt)
	if mode=="title":
		update_camera(dt)
	elif mode=="scene":
		jobs.presentation(dt)
		update_camera(dt)
	elif mode=="play":
		update_camera(dt)
	city.wheel.rotation.z=(clock+t)*.039
	audio.tick()
	exposure_clock+=dt
	if absf(hour-last_sky)>.015 or (exposure_clock>.16 and (rain>.01 or fog>.01)):
		exposure_clock=0.
		last_sky=hour
		sky.light(hour,rain,fog)
		models.vela.enamel.set_shader_parameter("night",sky.night)
	sky.lens(drive.fast if mode=="play" else 0.,fog)
func _physics_process(dt):
	if not started or mode!="play":return
	t+=dt
	hour=fposmod(hour+dt*.022,24.)
	forecast-=dt
	if forecast<=0.:
		weather=(weather+1+randi_range(0,1))%3
		forecast=randf_range(58.,146.)
	rain=move_toward(rain,1. if weather==1 else 0.,dt*.24)
	fog=move_toward(fog,1. if weather==2 else 0.,dt*.205)
	shake=maxf(0.,shake-dt)
	hit_timer=maxf(0.,hit_timer-dt)
	damage_flash=maxf(0.,damage_flash-dt)
	fire_timer=maxf(0.,fire_timer-dt)
	punch=maxf(0.,punch-dt)
	if reload_time>0.:
		reload_time-=dt
		if reload_time<=0.:
			var diff=mini(MAG[weapon]-rounds[weapon],reserve[weapon])
			rounds[weapon]+=diff
			reserve[weapon]-=diff
	for trace_node in beams.duplicate():
		if t>=trace_node[1]:
			trace_node[0].queue_free()
			beams.erase(trace_node)
	var stick=ui.move_input()
	if gyro and drive.ride!=null:
		var gr=Input.get_gravity()
		var rate=Input.get_gyroscope().z
		var measured=clampf((gr.x-baseline)/4.2,-1.,1.)
		tilt=lerpf(clampf(tilt-rate*dt*1.8,-1.,1.),measured,dt*4.)
	else:tilt=0.
	if drive.ride==null:
		move_player(dt,stick)
		target=crowd.target(weapon==0)
		if down("attack"):attack()
	else:target=null
	drive.tick(dt,stick)
	crowd.tick(dt)
	if hp<=0.:
		mode="down"
		ui.release_all()
		return
	jobs.tick(dt)
	if pin!=null and p.distance_to(pin)<5.:pin=null
	update_actor(stick.length())
	autosave+=dt
	if autosave>=22.:save_game()
func move_player(dt,input):
	if climb_timer>0.:
		climb_timer=maxf(0.,climb_timer-dt)
		var progress_ratio=1.-climb_timer/.48
		p=climb_from.lerp(climb_to,smoothstep(.26,1.,progress_ratio))
		y=lerpf(floor_height,city.height(climb_to,.33),smoothstep(0.,.72,progress_ratio))+.29*sin(progress_ratio*PI)
		vy=0.
		return
	var water=city.water(p)
	var dir=input.rotated(angle)
	var speed=(3.85 if water else (3.26 if down("aim") else 7.95))
	if down("aim") or (down("attack") and weapon>0):heading=angle
	elif dir.length()>.07:
		heading=lerp_angle(heading,drive.yaw(dir),minf(1.,dt*14.))
	if dir.length()>.05:
		var change=dir*speed*dt
		for axis in [Vector2(change.x,0),Vector2(0,change.y)]:
			var np=p+axis
			if city.height(np,.33)>maxf(0.,y)+.23 or city.blocked_edge(np):continue
			var blocked=false
			for v in drive.local_vehicles:
				if not v.node.visible or v.p.distance_squared_to(np)>10. or v.kind=="boat":continue
				var rel=(np-v.p).rotated(-v.h)
				if absf(rel.x)<(.48 if v.kind=="bike" else 1.18) and absf(rel.y)<(1.11 if v.kind=="bike" else 2.36):
					blocked=true
					break
			if not blocked:p=np
		walk+=dt*speed*1.73*dir.length()
		var on_step=sin(walk)>0.
		if was_step!=on_step and not water and vy==0.:audio.effect("step",.24)
		was_step=on_step
	floor_height=city.height(p,.33)
	if water:floor_height=-1.16+.064*sin(t*4.)
	vy-=20.8*dt
	y+=vy*dt
	if y<=floor_height:
		y=floor_height
		vy=0.
func jump():
	if drive.ride!=null or climb_timer>0. or city.water(p) or absf(vy)>.01:return
	var dir=drive.fwd(heading)
	for d in [1.08,1.49,1.89,2.23]:
		var probe=p+dir*d
		var rise=city.height(probe,.26)-y
		if rise>.36 and rise<=2.12:
			climb_from=p
			climb_to=probe
			climb_timer=.48
			return
	vy=6.69
func update_actor(moving):
	actor.visible=drive.ride==null or drive.ride.kind in ["bike","boat"]
	var base=Vector3(p.x,y+.064,p.y)
	if drive.ride!=null:
		if drive.ride.kind=="boat":
			base=drive.ride.node.position+Vector3(0,.65,0)+Vector3.BACK.rotated(Vector3.UP,-heading)*.36
		elif drive.ride.kind=="bike":base.y+=.01
	actor.position=base
	actor.rotation=Vector3(0,-heading,drive.lean if drive.ride!=null else 0.)
	var jump_ratio=1. if vy!=0. or climb_timer>0. else 0.
	models.animate(actor,walk,moving,jump_ratio,punch/.37,(down("aim") or fire_timer>.04) and weapon>0,weapon,drive.ride!=null)
func look(delta):
	if mode!="play":return
	angle+=delta.x*.0057*sensitivity
	pitch=clampf(pitch+delta.y*.0037*sensitivity,-.31,.85)
	drive.camera_free=1.72
func update_camera(dt,force=false):
	if mode=="title":
		cam.fov=56.
		cam.position=Vector3(500.9+.55*sin(clock*.135),1.32+.12*sin(clock*.17),56.98)
		cam.look_at(Vector3(503.25,1.27,45.))
		return
	if mode=="scene":
		var u=jobs.cinematic
		var spot=Vector3(p.x,1.2,p.y)
		if not jobs.finale:
			var act=jobs.steps()[0]
			spot=Vector3(act[1],.9,act[2])
		cam.fov=54.
		if u<4.4:
			var focus=Vector3(p.x,y+1.,p.y)
			var dir=Vector3(2.5,1.05,-3.6).rotated(Vector3.UP,-heading+u*.27)
			cam.position=focus+dir
			cam.look_at(focus)
		else:
			cam.position=spot+Vector3(7.,6.+sin(u),11.-(u-4.4)*1.67)
			cam.look_at(spot)
		return
	var car=drive.ride!=null
	var aim=down("aim") and not car
	var dir=drive.fwd(angle)
	var side=Vector3(-dir.y,0,dir.x)
	var distance=3.18 if aim else (float([8.23,6.94,10.82][chase_view]) if car else 4.43)
	if car and drive.ride.kind=="boat":distance+=1.54
	var loc=Vector3(p.x,y,p.y)
	if not testing and not force and not camera_rec:
		var n=drive.ride.node if car else actor
		var interp=n.get_global_transform_interpolated().origin
		if loc.distance_squared_to(interp)<5.:
			loc=interp
			if not car:loc.y-=.064
	var anchor=Vector3(loc.x,maxf(loc.y,-.56)+(1.54 if car else 1.331),loc.z)
	if aim:anchor+=side*.62
	var back_vec=Vector3(-dir.x*cos(pitch),sin(pitch)+(float([.16,.091,.27][chase_view]) if car else .074),-dir.y*cos(pitch))
	var offset=back_vec*distance
	for j in range(1,14):
		var a=anchor+offset*(j/13.)
		if city.height(Vector2(a.x,a.z),.16)>a.y-.09:
			offset*=maxf(.06,(j-1)/13.)
			break
	var dest=anchor+offset
	dest.y=maxf(dest.y,.34)
	if shake>0.:dest+=Vector3(randf(),randf(),randf())*.57*shake
	cam.position=dest
	var aim_point=anchor+Vector3(dir.x,-sin(pitch-.11),dir.y)*6.
	if car and chase_view==1:aim_point.y-=.43
	cam.look_at(aim_point)
	cam.fov=lerpf(cam.fov,(46. if aim else (float([63.,55.,65.][chase_view])+drive.fast*.29 if car else 59.)),1. if force or camera_rec else minf(1.,dt*9.))
	camera_rec=false
func attack():
	if fire_timer>0. or reload_time>0. or climb_timer>0 or drive.ride!=null:return
	if weapon>0 and rounds[weapon]<=0:
		reload_weapon()
		return
	fire_timer=FIRE[weapon]
	if weapon==0:
		punch=.37
		audio.effect("punch",.62)
	else:
		rounds[weapon]-=1
		audio.effect("shot" if weapon==3 else "gun")
		shake=.11 if weapon==3 else .059
		crowd.scare(p,30.)
	var enemy=crowd.target(weapon==0)
	var dir=drive.fwd(angle)
	var end_point=Vector3(p.x+dir.x*56.,y+1.23-12.*sin(pitch-.12),p.y+dir.y*56.)
	if enemy!=null:
		end_point=Vector3(enemy.p.x,1.12,enemy.p.y)
		heading=drive.yaw(enemy.p-p)
		hit_timer=.22
		if enemy.has("role"):crowd.damage(enemy,DAMAGE[weapon])
		else:
			enemy.hp-=DAMAGE[weapon]
			crime(1.)
	elif weapon>0 and heat<1.:crime(.48)
	if weapon>0:
		var start=Vector3(p.x,y+1.38,p.y)+Vector3(.26,0,-.69).rotated(Vector3.UP,-heading)
		trace(start,end_point,Color("ffcc6d"))
func trace(a,b,c):
	var geo=Geo.new()
	geo.line(a,b,.026,c)
	geo.box(a,Vector3(.15,.107,.162),c)
	beams.append([geo.put(self,city.lights,false),t+.076])
func cycle():
	if drive.ride!=null:
		station=(station+1)%4
		notify(audio.STATIONS[station])
	else:
		weapon=(weapon+1)%4
		reload_time=0.
		notify(WPN[weapon])
func reload_weapon():
	if weapon==0 or reload_time>0. or rounds[weapon]==MAG[weapon]:return
	if reserve[weapon]<=0:
		notify("Out of ammo. Visit a $ kiosk.")
		return
	reload_time=[0.,1.17,1.58,1.92][weapon]
	audio.effect("reload")
func crime(amount):
	heat=minf(5.,heat+amount)
	drive.quiet=0.
func hurt(amount):
	if amount<=0.:return
	var absorb=minf(amount,armor)
	armor-=absorb
	hp=maxf(0.,hp-amount+absorb)
	damage_flash=.24
func respawn():
	jobs.cancel()
	drive.leave(true)
	drive.clear_law()
	cash=maxi(cash-100,0)
	hp=100.
	armor=20.
	heat=0.
	p=START
	vy=0.
	y=0.
	heading=0.
	angle=0.
	climb_timer=0.
	rounds=[0,12,30,6]
	reserve[1]=maxi(reserve[1],36)
	play()
	save_game()
	notify("Back at Coral Beach")
func nearby_shop():
	for shop in city.SHOPS:
		if p.distance_to(shop)<7.6:return true
	return false
func interact():
	if drive.ride!=null:drive.leave()
	elif nearby_shop():menu("shop")
	else:
		var car=drive.nearest()
		if car!=null:drive.enter(car)
		else:notify("Move closer to a vehicle or $ kiosk")
func locate_shop():
	var nearest=city.SHOPS[0]
	for point in city.SHOPS:
		if p.distance_to(point)<p.distance_to(nearest):nearest=point
	pin=nearest
	play()
	notify("Nearest kiosk marked in cyan")
func buy(key):
	var price=0
	var index=0
	match key:
		"heal":
			if hp>=100.:return
			price=55
		"armor":
			if armor>=100.:return
			price=100
		"ammo":price=85
		"engine":
			if upgrade>=3:return
			price=350*(1+upgrade)
		_:
			index=int(key.right(1))
			price=0 if owned.has(index) else 150
	if cash<price:
		notify("Need $%d more"%(price-cash))
		return
	cash-=price
	match key:
		"heal":hp=100.
		"armor":armor=100.
		"ammo":
			for i in range(1,4):reserve[i]+=MAG[i]*4
		"engine":upgrade+=1
		_:
			if not owned.has(index):owned.append(index)
			change_outfit(index)
	audio.effect("cash")
	save_game()
const OPTIONS=["chase_view","frame_limit","adaptive","quality","volume","music","station","gyro","assist","sensitivity","lefty","fps"]
const STATS=["p","y","heading","angle","hp","armor","heat","cash","upgrade","outfit","owned","weapon","rounds","reserve","hour","weather","pin"]
func path():
	return "user://test_azul.cfg" if testing else SAVE
func read_save():
	for suffix in ["",".bak"]:
		var f=ConfigFile.new()
		if f.load(path()+suffix)!=OK:continue
		if f.get_value("file","version",0)!=1:continue
		if not f.has_section_key("player","p") or typeof(f.get_value("player","p"))!=TYPE_VECTOR2:continue
		var completed=int(f.get_value("job","done",-1))
		if completed<0 or completed>10:continue
		return f
	return null
func read_options(f):
	for k in OPTIONS:set(k,f.get_value("options",k,get(k)))
	quality=clampi(quality,0,3)
	station=clampi(station,0,3)
	baseline=Input.get_gravity().x
func save_game():
	if mode=="title" or hp<=0.:return false
	var f=ConfigFile.new()
	f.set_value("file","version",1)
	for k in OPTIONS:f.set_value("options",k,get(k))
	for k in STATS:
		if get(k)!=null:f.set_value("player",k,get(k))
	if drive.ride!=null:
		var r=drive.ride
		f.set_value("player","vehicle",[r.kind,r.idx,r.h])
	for k in ["done","best","active","stage","seconds","elapsed","intro","reward"]:
		f.set_value("job",k,jobs.get(k))
	var name_abs=ProjectSettings.globalize_path(path())
	if f.save(name_abs+".new")!=OK:
		notify("Could not write save")
		return false
	if FileAccess.file_exists(name_abs):
		if DirAccess.rename_absolute(name_abs,name_abs+".bak")!=OK:return false
	if DirAccess.rename_absolute(name_abs+".new",name_abs)!=OK:return false
	saved=true
	autosave=0.
	return true
func load_game():
	var f=read_save()
	if not f:
		notify("No saved game found")
		return
	jobs.cancel()
	drive.leave(true)
	drive.clear_law()
	read_options(f)
	pin=null
	for k in STATS:
		if f.has_section_key("player",k):set(k,f.get_value("player",k))
	vy=0.
	climb_timer=0.
	reload_time=0.
	fire_timer=0.
	punch=0.
	pitch=.153
	set_quality(quality)
	change_outfit(outfit)
	var v=f.get_value("player","vehicle",[])
	if not v.is_empty():
		var found=null
		for parked in drive.cars:
			if parked.kind==v[0] and not parked.ai and parked.p.distance_to(p)<5.:
				found=parked
				break
		if found==null:found=drive.spawn(v[0],p,v[2],v[1])
		found.h=v[2]
		found.p=p
		drive.sync(found)
		drive.enter(found)
	for k in ["done","best","active","stage","seconds","elapsed","intro","reward"]:
		jobs.set(k,f.get_value("job",k,jobs.get(k)))
	play()
	if jobs.active!="":
		if jobs.intro:
			mode="scene"
			jobs.cinematic=0.
		else:jobs.prepare(true)
	rain=1. if weather==1 else 0.
	fog=1. if weather==2 else 0.
	last_sky=-1.
	update_actor(0.)
	update_camera(0.,true)
	notify("Checkpoint restored")
func do_action(action):
	if not started:return
	if action not in ["attack","gas","aim","brake","drift"]:audio.effect("tap",.44)
	match action:
		"play":
			if saved:load_game()
			else:
				play()
				jobs.start("story")
		"free":
			if saved:load_game()
			else:play()
			jobs.cancel()
			play()
			notify("Swipe to look. Use the phone for jobs.")
		"back":back()
		"skip":jobs.skip_scene()
		"phone":
			if mode=="play":menu()
			else:play()
		"resume":play()
		"respawn":respawn()
		"enter":interact()
		"jump":jump()
		"weapon":cycle()
		"view":
			if drive.ride!=null:
				chase_view=(chase_view+1)%3
				notify(["Chase camera","Close camera","Wide camera"][chase_view])
				camera_rec=true
		"reload":reload_weapon()
		"attack":attack()
		"save":
			if save_game():notify("Saved on this device")
		"restore":load_game()
		"pin_shop":locate_shop()
		"clear_pin":pin=null
		"cancel":
			jobs.cancel()
			save_game()
			notify("Job abandoned")
		"story","race","taxi","heist","circuit","airlift","channel":jobs.start(action)
		"gyro":
			gyro=not gyro
			baseline=Input.get_gravity().x
			tilt=0.
			if gyro:notify("Tilt calibrated at this angle")
		"assist":assist=not assist
		"lefty":lefty=not lefty
		"fps":fps=not fps
		"quality":set_quality((quality+1)%4)
		"frame_limit":set_rate([60,90,120,30][[30,60,90,120].find(frame_limit)])
		"adaptive":
			adaptive=not adaptive
			set_quality(quality)
		"music":music=cycle_float(music)
		"volume":volume=cycle_float(volume)
		"sensitivity":sensitivity=.5 if sensitivity>=1.75 else sensitivity+.25
		"weather":
			weather=(weather+1)%3
			forecast=110.
		"time":
			hour=fposmod(hour+3.,24.)
			last_sky=-1.
		_:
			if action.begins_with("travel"):fast_travel(int(action.right(1)))
			if action.begins_with("page_"):
				if mode=="title":page=action.substr(5)
				else:menu(action.substr(5))
			if action.begins_with("radio"):station=int(action.right(1))
			if action.begins_with("buy_") and nearby_shop():buy(action.substr(4))
	if action in ["frame_limit","adaptive","gyro","assist","lefty","fps","quality","music","volume","sensitivity","time","weather"] or action.begins_with("radio"):
		if mode=="phone":save_game()
		elif mode=="title" and saved:
			var file=read_save()
			if file:
				for key in OPTIONS:file.set_value("options",key,get(key))
				file.save(path())
func cycle_float(v):
	return 0. if v>=.98 else minf(1.,(floorf(v*5.)+1.)/5.)
func fast_travel(which):
	if jobs.active!="" or heat>0.:
		notify("Fast travel needs free roam and no wanted stars")
		return
	drive.leave(true)
	p=city.FAST_STOPS[which]
	pin=null
	angle=0.
	heading=0.
	pitch=.15
	y=0.
	vy=0.
	climb_timer=0.
	drive.traffic(0.)
	update_actor(0.)
	actor.reset_physics_interpolation()
	play()
	notify(city.district(p))
	save_game()
func captures():
	if OS.has_feature("editor"):
		var harness=load("res://tests/"+"gallery.gd").new()
		await harness.run(self)
func test_suite():
	if OS.has_feature("editor"):
		var harness=load("res://tests/"+("rally.gd" if args.has("--circuit") else ("road_test.gd" if args.has("--drive") else "smoke.gd"))).new()
		await harness.run(self)
