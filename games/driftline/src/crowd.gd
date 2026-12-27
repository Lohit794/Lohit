extends Node3D
var g
var locals=[]
var rivals=[]
var rng=RandomNumberGenerator.new()
var shot_delay=0.
var phase=0
var limit=22
var passenger=null
func setup(game):
	g=game
	rng.seed=973
	for i in 31:
		var npc=make(i,"local")
		locals.append(npc)
		reseed(npc)
func make(index,role):
	var n=g.models.human(index%6,false,role)
	add_child(n)
	n.physics_interpolation_mode=Node.PHYSICS_INTERPOLATION_MODE_ON
	return {"node":n,"idx":index,"role":role,"p":Vector2.ZERO,"dir":Vector2.RIGHT,"axis":Vector2.RIGHT,"life":70. if role=="guard" else 45.,"scared":0.,"walk":rng.randf_range(0.,6.),"cool":0.}
func place(v):
	v.node.position=Vector3(v.p.x,.052,v.p.y)
	v.node.rotation.y=-v.dir.angle()-PI/2.
func reseed(v):
	var hor=rng.randf()>.5
	var along=rng.randf_range(-76.,76.)
	var side=rng.randi_range(-1,1) if v.idx%3==0 else 0
	var off=(-11.6 if rng.randf()<.5 else 11.6)
	var point=g.p.snapped(Vector2(100,100))+Vector2(side,side)*100.
	var bounds=g.city.road_bounds(g.p)
	point=g.city.clamp_land(point,bounds)
	var pos=Vector2(g.p.x+along,point.y+off) if hor else Vector2(point.x+off,g.p.y+along)
	v.p=g.city.clamp_land(pos,bounds.grow(11.))
	v.axis=(Vector2.RIGHT if hor else Vector2.UP)*(1. if rng.randf()>.5 else -1.)
	v.dir=v.axis
	v.life=45.
	v.scared=0.
	place(v)
	v.node.reset_physics_interpolation()
func guards(at,count):
	clear_guards()
	for j in count:
		var v=make(j,"guard")
		v.p=at+Vector2((j-1)*3.,j%2*3.)
		if g.city.height(v.p,.36)>.1:v.p=at
		rivals.append(v)
		place(v)
func clear_guards():
	for v in rivals:v.node.queue_free()
	rivals.clear()
func fare(p):
	hide_fare()
	passenger=make(2,"local")
	passenger.p=p
	place(passenger)
func hide_fare():
	if passenger!=null:
		passenger.node.queue_free()
		passenger=null
func scare(p,size):
	for v in locals:
		if v.p.distance_squared_to(p)<size*size:
			v.scared=4.5
			v.dir=(v.p-p).normalized()
func damage(v,power):
	v.life-=power
	if v.role=="local":
		g.crime(.84)
		scare(v.p,28.)
	elif v.life<=0.:
		g.cash+=35
		rivals.erase(v)
		v.node.queue_free()
	if v.life<=0. and v.role=="local":
		v.node.hide()
		v.cool=8.
func tick(dt):
	shot_delay-=dt
	phase+=1
	for v in locals:
		if v.idx>=limit or v.cool>0.:
			v.node.hide()
			v.cool-=dt
			if v.cool<=0. and v.life<=0.:reseed(v)
			continue
		var dist=g.p.distance_to(v.p)
		if dist>98.:
			if (v.idx+phase)%12==0:reseed(v)
			v.node.hide()
			continue
		v.node.show()
		v.scared=maxf(0.,v.scared-dt)
		if g.drive.ride!=null and g.drive.fast>5. and dist<8.:
			if dist<1.75 and g.drive.lock==0.:
				damage(v,80.)
				g.drive.lock=.4
				g.audio.effect("punch")
				continue
			v.scared=3.2
			v.dir=(v.p-g.p).normalized()
		if dist<1.5 and g.drive.ride==null:
			v.scared=.82
			v.dir=(v.p-g.p).normalized()
		if v.scared==0.:v.dir=v.axis
		var speed=4.9 if v.scared>0. else 1.23+v.idx%5*.14
		var np=v.p+v.dir*speed*dt
		if g.city.height(np,.25)>.12 or g.city.water(np):
			v.axis=-v.axis
			v.dir=v.axis
			v.scared=0.
		else:v.p=np
		v.walk+=dt*speed*3.8
		if dist<26. or (phase+v.idx)%4==0:
			place(v)
			var low=dist>[18.,28.,41.,58.][g.quality]
			if v.node.get_child(2).visible!=low:
				v.node.get_child(0).visible=not low
				v.node.get_child(1).visible=not low
				v.node.get_child(2).visible=low
			if not low:g.models.animate(v.node,v.walk,.41 if v.scared==0. else 1.)
	for v in rivals.duplicate():
		var dist=v.p.distance_to(g.p)
		v.dir=(g.p-v.p).normalized()
		var speed=0.
		if dist<2. and g.drive.fast>7.:
			damage(v,90.)
			continue
		if dist<49. and dist>8.:
			speed=2.2
			var np=v.p+v.dir*dt*speed
			if g.city.height(np,.3)<.2:v.p=np
		v.walk+=speed*dt*3.6
		place(v)
		g.models.animate(v.node,v.walk,speed*.22,0.,0.,true)
		if dist<27. and shot_delay<=0. and g.city.clear_ray(v.p,g.p):
			g.hurt(7.)
			g.trace(Vector3(v.p.x,1.4,v.p.y),Vector3(g.p.x,g.y+1.1,g.p.y),Color("ff4e68"))
			shot_delay=1.94
			g.audio.effect("gun",.55)
func target(melee=false):
	var out=null
	var best=1e4
	var dir=g.drive.fwd(g.angle)
	for list in [rivals,g.drive.units,locals]:
		for v in list:
			if not v.node.visible:continue
			var rel=v.p-g.p
			var dist=rel.length()
			if dist>(2.6 if melee else (27. if g.weapon==3 else 62.)):continue
			var dot=dir.dot(rel.normalized())
			if dot<(.08 if melee else (.88 if g.assist else .997)) and dist>1.22:continue
			var score=dist+(1.-dot)*53.
			if list==locals:score+=18.
			if score<best and g.city.clear_ray(g.p,v.p,g.y+1.28):
				out=v
				best=score
	return out
