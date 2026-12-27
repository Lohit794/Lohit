extends Node3D
var g
var cars=[]
var cache_age=0.
var local_vehicles=[]
var moving=[]
var scan=0
var units=[]
var barriers=[]
var headlight=SpotLight3D.new()
var next_unit=0.
var next_wall=0.
var quiet=0.
var lock=0.
var spin=0.
var lean=0.
var camera_free=0.
var patrol_timer=0.
var fast=0.
var motion=Vector2.ZERO
var ride=null
var traffic_limit=14
var fleet_rng=RandomNumberGenerator.new()
func fwd(h):
	return Vector2(sin(h),-cos(h))
func yaw(dir):
	return dir.angle()+PI/2.
func v3(p,y=0.):
	return Vector3(p.x,y,p.y)
func setup(game):
	g=game
	fleet_rng.seed=10419
	add_child(headlight)
	headlight.visible=false
	headlight.light_color=Color("ffebbf")
	headlight.light_energy=3.4
	headlight.spot_range=34.
	headlight.spot_angle=32.
	headlight.spot_angle_attenuation=1.4
	headlight.shadow_enabled=false
	spawn("car",Vector2(505.85,50),-.068,0)
	spawn("bike",Vector2(510,52),-.25,1)
	spawn("taxi",Vector2(493,47),PI,3)
	for p in g.city.MARINAS:
		spawn("boat",p,PI/2 if p.x>530 else PI,1)
	for i in range(-4,5):
		for j in range(-4,6):
			var point=Vector2(100*i+34,100*j-7.3)
			if j==-3:point.y+=1.
			spawn(["car","car","bike","taxi"][posmod(i+j,4)],point,-PI/2,fleet_rng.randi_range(0,7))
	for i in 18:
		var v=spawn("car",Vector2.ZERO,0.,i%8,true)
		reseed(v)
	for j in 9:
		spawn("car",Vector2(-1593+j*100,393.),PI/2,j%7)
		spawn("car",Vector2(-1593+j*100,-292.),PI/2,(j+2)%7)
	for item in [["car",-895,299],["car",-1199,198],["bike",-902,302],["taxi",292,-790],["car",303,-782],["car",-400,-1182],["bike",201,-795],["bike",-1406,-300]]:
		spawn(item[0],Vector2(item[1],item[2]),PI/2 if item[1]< -1000 else 0.,1)
	refresh_cache()
func spawn(kind,p,h,idx,ai=false):
	var node=g.models.vehicle(kind,idx)
	add_child(node)
	node.physics_interpolation_mode=Node.PHYSICS_INTERPOLATION_MODE_ON
	var v={"coach":null,"kind":kind,"p":p,"h":h,"idx":idx,"node":node,"ai":ai,"speed":0.,"cool":0.,"hp":105.,"siren":null,"target":Vector2.ZERO,"timer":0.}
	cars.append(v)
	if ai:moving.append(v)
	cache_age=0.
	sync(v)
	v.node.reset_physics_interpolation()
	return v
func sync(v):
	v.node.position=v3(v.p)
	v.node.rotation.y=-v.h
	if v.kind=="boat":
		v.node.position.y=.071*sin(g.t*2.4+v.p.x)
		v.node.rotation.x=.022*cos(g.t*2.8)
func reseed(v):
	var horiz=fleet_rng.randf()<.5
	var along=fleet_rng.randf_range(-160,160)
	if abs(along)<45:along+=95.
	var bounds=g.city.road_bounds(g.p)
	var lane=snappedf(g.p.y if horiz else g.p.x,100.)+fleet_rng.randi_range(-1,1)*100.
	lane=clampf(lane,bounds.position.y,bounds.end.y) if horiz else clampf(lane,bounds.position.x,bounds.end.x)
	# Keep through traffic clear of the grandstands and terminal buildings.
	if bounds.position.x< -1000.:
		var center=0. if horiz else -1200.
		if absf(lane-center)<300.:
			lane=center+(-300. if lane<center else 300.)
	elif bounds.position.y< -600. and not horiz:
		lane=-300. if lane<0. else 300.
	var s=1 if fleet_rng.randf()>.5 else -1
	var axis=clampf(g.p.x+along,bounds.position.x+13,bounds.end.x-13) if horiz else clampf(g.p.y+along,bounds.position.y+13,bounds.end.y-13)
	v.h=s*PI/2. if horiz else (0. if s>0 else PI)
	v.p=Vector2(axis,lane+2.62*s) if horiz else Vector2(lane+2.62*s,axis)
	v.speed=fleet_rng.randf_range(7.,13.)
	sync(v)
	v.node.reset_physics_interpolation()
func nearest(radius=7.2):
	var near=null
	for v in local_vehicles:
		if is_same(v,ride) or v.kind=="patrol" or not v.node.visible:continue
		var dist=g.p.distance_to(v.p)
		if dist<radius and g.city.clear_ray(g.p,v.p):
			radius=dist
			near=v
	return near
func enter(v):
	if v==null:return
	if v.ai:
		g.crime(1)
		v.ai=false
		moving.erase(v)
		var fresh=spawn("car",Vector2.ZERO,0.,v.idx,true)
		reseed(fresh)
	ride=v
	detail_car(v)
	v.node.visible=true
	v.node.reset_physics_interpolation()
	cache_age=0.
	g.y=0.
	g.vy=0.
	g.p=v.p
	g.angle=v.h
	g.heading=v.h
	motion=fwd(v.h)*v.speed
	spin=0.
	lean=0.
	g.tilt=0.
	g.reload_time=0.
	g.audio.effect("tap")
	g.notify({"boat":"Marlin  •  powerboat","car":"Vela  •  sport coupe","taxi":"Sola  •  cab","bike":"Bolt  •  sport bike"}[v.kind])
func leave(forced=false):
	if ride==null:return
	if not forced and abs(ride.speed)>8.:
		g.notify("Brake to exit")
		return
	var found=false
	var result=g.p
	for s in [1.,-1.,0.,2.]:
		var test=g.p+fwd(ride.h+s*PI/2.)*(2.17 if abs(s)==1 else 3.5)
		if ride.kind=="boat":
			for m in g.city.MARINAS:
				if g.p.distance_to(m)<15.:
					test=m-(Vector2(6,0) if m.x>530 else Vector2(0,6))
					break
		if g.city.height(test,.35)<.26:
			found=true
			result=test
			break
	if not found and not forced:
		g.notify("Leave space beside the vehicle")
		return
	g.p=result
	ride.speed=0.
	ride.node.rotation.z=0.
	ride.node.rotation.x=0.
	if ride.kind=="boat":g.city.sea.set_shader_parameter("wake",0.)
	ride=null
	headlight.visible=false
	fast=0.
	g.angle=g.heading
	g.tilt=0.
	g.audio.effect("tap")
func tick(dt,stick):
	lock=maxf(0.,lock-dt)
	camera_free=maxf(0.,camera_free-dt)
	if ride!=null:drive(dt,stick)
	headlight.visible=ride!=null and g.quality>0 and (g.sky.night>.32 or g.fog>.35)
	if headlight.visible:
		var lead=3.6 if ride.kind=="boat" else (1.24 if ride.kind=="bike" else 2.31)
		headlight.position=v3(ride.p+fwd(ride.h)*lead,1.08)
		headlight.rotation=Vector3(-.129,-ride.h,0.)
	traffic(dt)
	police(dt)
func drive(dt,input):
	var v=ride
	var boat=v.kind=="boat"
	var bike=v.kind=="bike"
	var ds=fwd(v.h)
	var right=Vector2(-ds.y,ds.x)
	var longitudinal=motion.dot(ds)
	var slip=motion.dot(right)
	var throttle=clampf(-input.y+float(g.down("gas"))-float(g.down("brake")),-1.,1.)
	var steer=clampf(input.x+g.tilt,-1.,1.)
	var drift=g.down("drift")
	var grip=(2.45 if boat else (12.6 if bike else 10.9))*(1.-g.rain*.27)
	if drift:grip*=.23
	var boost=1.+g.upgrade*.115
	var accel=(7.7 if boat else (12.6 if bike else 10.5))*boost
	var max_v=(30. if boat else (48. if bike else 42.))*boost
	var braking=throttle*longitudinal<-.12
	if abs(throttle)>.04:
		longitudinal+=throttle*(19. if braking else accel)*dt
	else:longitudinal=move_toward(longitudinal,0.,dt*(2.84 if boat else 1.86))
	if drift:longitudinal=move_toward(longitudinal,0.,dt*5.1)
	longitudinal-=longitudinal*abs(longitudinal)*dt*(accel/(max_v*max_v))
	longitudinal=clampf(longitudinal,-max_v*.29,max_v)
	slip*=exp(-grip*dt)
	var steer_cap=(.81 if bike else .65)/(1.+abs(longitudinal)*.067)
	var wheelbase=1.93 if bike else (4.28 if boat else 2.69)
	var turn=clampf(longitudinal*tan(steer*steer_cap)/wheelbase,-1.99,1.99)
	spin=lerpf(spin,turn*(1.35 if drift else 1.),minf(1.,dt*(4. if boat else 8.5)))
	v.h=wrapf(v.h+spin*dt,-PI,PI)
	motion=ds*longitudinal+right*slip
	var np=v.p+motion*dt
	var radius=.51 if bike else (1.27 if boat else 1.02)
	var contact=false
	var bumper=.57 if bike else (1.85 if boat else 1.21)
	for side in [0.,1.,-1.]:
		var test=np+fwd(v.h)*side*bumper
		if g.city.water(test)!=boat or g.city.blocked_edge(test) or g.city.height(test,radius)>.12:
			var moving_away=side*longitudinal<0. and side!=0.
			if moving_away:continue
			contact=true
			break
	for other in local_vehicles:
		if is_same(other,v) or not is_instance_valid(other.node) or not other.node.visible or other.p.distance_squared_to(np)>21.:continue
		var separation=other.p-np
		if abs(separation.dot(right))<radius+.91 and abs(separation.dot(ds))<bumper+1.87:
			if motion.dot(separation)>.1:
				# Only the initial impact interrupts cross traffic. A resting
				# contact must not extend the other driver's reaction timer.
				if lock<=0. and motion.length()>4.:
					other.speed=0.
					other.cool=.46
					if other.ai:
						var step=motion.normalized()*minf(.95,motion.length()*.055)
						if g.city.height(other.p+step,1.)==0.:
							other.p+=step
				contact=true
				if other.kind=="patrol" and lock<=0.:g.crime(1)
				break
	for barrier in barriers:
		if barrier.p.distance_to(np)<3.8 and lock<=0.:
			contact=true
			barrier.node.queue_free()
			barriers.erase(barrier)
			break
	if contact:
		if lock<=0. and motion.length()>5.5:
			g.audio.effect("crash")
			g.shake=.24
			g.hurt(maxf(0.,motion.length()-9.)*.64)
			lock=.63
		motion*=-.21
		longitudinal*=-.21
	else:v.p=np
	g.p=v.p
	g.heading=v.h
	v.speed=longitudinal
	fast=absf(v.speed)
	sync(v)
	lean=lerpf(lean,spin*minf(1.,fast/9.)*(-.31 if bike else (.098 if boat else .041)),minf(1.,dt*7.))
	v.node.rotation.z=lean
	if v.coach!=null:g.models.vela.spin(v.coach,longitudinal,steer,dt)
	if boat:
		v.node.rotation.x+=fast*.003
		g.city.sea.set_shader_parameter("wake",smoothstep(1.,25.,longitudinal))
		g.city.sea.set_shader_parameter("launch",Vector4(v.p.x,v.p.y,ds.x,ds.y))
	if camera_free<=0.:g.angle=lerp_angle(g.angle,v.h,dt*(3.8 if fast>2. else .88))
func detail_car(v):
	if v.kind!="car":return
	var distance=v.p.distance_squared_to(g.p)
	var close=is_same(v,ride) or (distance<[49.,529.,1190.,2025.][g.quality] and (not v.ai or distance<185.))
	if close and v.coach==null:
		v.coach=g.models.vela.install(v.node,Color(g.models.PAINT[v.idx%8]))
	if v.coach!=null and v.coach.visible!=close:
		v.node.get_child(0).visible=not close
		v.node.get_child(1).visible=not close
		v.coach.visible=close
func refresh_cache():
	cache_age=.21
	local_vehicles.clear()
	for v in cars:
		if not v.ai and not is_same(v,ride) and v.kind!="patrol":
			v.node.visible=v.p.distance_squared_to(g.p)<[157.,195.,223.,259.][g.quality]**2
		if v.node.visible or v.ai:
			local_vehicles.append(v)
			detail_car(v)
func traffic(dt):
	cache_age-=dt
	if cache_age<=0. or dt==0.:refresh_cache()
	var bounds=g.city.road_bounds(g.p).grow(8.)
	var open_sea=g.city.water(g.p) and not bounds.grow(130.).has_point(g.p)
	scan+=1
	for idx in moving.size():
		var v=moving[idx]
		var active=idx<traffic_limit and not open_sea
		if v.node.visible!=active:v.node.visible=active
		if not active:continue
		var dir=fwd(v.h)
		var rel=g.p-v.p
		var dist2=rel.length_squared()
		if dist2>50625. or not bounds.has_point(v.p):
			if scan%18==idx or dist2<150000. or dt==0.:reseed(v)
			else:v.node.visible=false
			continue
		var slow=dist2<160. and rel.dot(dir)>0. and rel.dot(dir)<12 and absf(rel.cross(dir))<2.45
		if not slow:
			for o in local_vehicles:
				if is_same(o,v) or not o.node.visible:continue
				var delta=o.p-v.p
				if delta.length_squared()<40. and delta.dot(dir)>0. and absf(delta.cross(dir))<1.9:
					slow=true
					break
		v.cool=maxf(0.,v.cool-dt)
		if slow and v.speed>5. and dist2<100. and v.cool==0.:
			g.audio.effect("horn",.45)
			v.cool=1.35
		v.speed=move_toward(v.speed,0. if slow or v.cool>0. else 12.+v.idx*.42,dt*(18. if slow else 3.4))
		v.p+=dir*v.speed*dt
		if v.coach!=null and v.coach.visible:g.models.vela.spin(v.coach,v.speed,0.,dt)
		sync(v)
	for v in local_vehicles:
		if v.kind=="boat" and not is_same(v,ride):sync(v)
func stars():
	return clampi(ceili(g.heat),0,5)
func patrol():
	var start=g.p+fwd(g.angle+fleet_rng.randf_range(2.,4.3))*52.
	start=g.city.clamp_land(start,g.city.road_bounds(g.p))
	start.x=snappedf(start.x,100.)+3.
	if g.city.height(start,1.)>.1:return
	var v=spawn("patrol",start,yaw(g.p-start),0)
	v.siren=OmniLight3D.new()
	v.siren.omni_range=10.
	v.siren.position=Vector3(0,2,0)
	v.node.add_child(v.siren)
	units.append(v)
func roadblock():
	var v=fwd(g.heading)
	var a=g.p+v*57.
	var horiz=abs(v.x)>abs(v.y)
	if horiz:a.y=snappedf(a.y,100.)
	else:a.x=snappedf(a.x,100.)
	for j in [-1,0,1]:
		var p=a+(Vector2(0,4.75*j) if horiz else Vector2(4.75*j,0))
		if g.city.water(p) or g.city.height(p,1.)>0:continue
		var n=g.models.vehicle("patrol",0)
		add_child(n)
		n.position=v3(p)
		n.rotation.y=0. if horiz else PI/2
		barriers.append({"p":p,"node":n})
	g.notify("Police roadblock ahead")
func retire(v):
	v.node.queue_free()
	cars.erase(v)
	local_vehicles.erase(v)
	units.erase(v)
func clear_law():
	for v in units.duplicate():retire(v)
	for b in barriers:b.node.queue_free()
	barriers.clear()
	quiet=0.
	next_unit=0.
	next_wall=0.
func police(dt):
	if g.heat<=0.:
		if units.size()+barriers.size()>0:clear_law()
		return
	next_unit-=dt
	next_wall-=dt
	patrol_timer-=dt
	var level=stars()
	if next_unit<=0. and units.size()<level+1:
		patrol()
		next_unit=3.1
	if level>=3 and next_wall<=0. and not g.city.water(g.p):
		roadblock()
		next_wall=14.
	for b in barriers.duplicate():
		if b.p.distance_to(g.p)>152.:
			b.node.queue_free()
			barriers.erase(b)
	var nearby=false
	for v in units.duplicate():
		var dist=v.p.distance_to(g.p)
		if dist>170. or v.hp<=0:
			retire(v)
			continue
		v.siren.visible=g.quality>0 and dist<50.
		v.siren.light_energy=3.8 if fmod(g.t,.4)<.14 else .35
		v.siren.light_color=Color("ff2346") if fmod(g.t,.8)<.4 else Color("208fff")
		v.timer-=dt
		if v.timer<=0.:
			v.timer=.41
			var node=v.p.snapped(Vector2(100,100))
			var goal=g.p.snapped(Vector2(100,100))
			if dist<45. and g.city.clear_ray(v.p,g.p):v.target=g.p
			elif v.p.distance_to(node)<9. or v.target.distance_to(v.p)<6. or v.target==Vector2.ZERO:
				var diff=goal-node
				if goal==node:v.target=g.p
				elif absf(diff.x)>absf(diff.y):v.target=node+Vector2(signf(diff.x)*100.,-3.)
				else:v.target=node+Vector2(3.,signf(diff.y)*100.)
			elif v.target.distance_to(v.p)>109.:v.target=node
		if dist<25. and g.city.clear_ray(v.p,g.p):
			nearby=true
			v.target=g.p
			if dist<13. and patrol_timer<=0.:
				g.hurt(3.+level)
				patrol_timer=1.6
				g.trace(v3(v.p,1.53),v3(g.p,g.y+1.1),Color("ff495c"))
				g.audio.effect("gun",.44)
		var want=yaw(v.target-v.p)
		v.h=lerp_angle(v.h,want,minf(1.,dt*5.6))
		var cap=16.+level*2.1
		if dist<13.:cap=clampf((dist-4.)*1.88,0.,cap)
		v.speed=move_toward(v.speed,cap,dt*12.)
		var target=v.p+fwd(v.h)*v.speed*dt
		if g.city.height(target,1.)<=.1 and not g.city.water(target):v.p=target
		else:
			v.speed=0.
			v.target=v.p.snapped(Vector2(100,100))
		sync(v)
	if nearby:quiet=0.
	else:quiet+=dt
	if quiet>6.:
		g.heat=maxf(0.,g.heat-dt*.42)
		if g.heat<=0.:g.notify("All clear")
