extends Control
const Suit=preload("res://art/body.ttf")
const Poster=preload("res://art/title.ttf")
const WHITE=Color("fff5dc")
const GOLD=Color("ffcc69")
const AQUA=Color("5af0d1")
const PINK=Color("ff5979")
const DARK=Color("091528")
const DIM=Color("9baec5")
const PANEL=Color(.035,.069,.14,.91)
const SHIELD=Color("6cbaff")
var g
var w=1280.
var h=720.
var margin=33.
var held={}
var touch={}
var zones=[]
var stick=Vector2.ZERO
var joy_id=-1
var joy_origin=Vector2.ZERO
var view_id=-1
var previous=Vector2.ZERO
var big_map=Rect2()
var pad=Vector2.ZERO
var phone_area=Rect2()
var star_points=PackedVector2Array()
func setup(game):
	g=game
	mouse_filter=Control.MOUSE_FILTER_IGNORE
	for j in 10:
		var a=j*PI/5
		star_points.append(Vector2(sin(a),-cos(a))*(12.4 if j%2==0 else 5.95))
func release_all():
	held.clear()
	touch.clear()
	stick=Vector2.ZERO
	joy_id=-1
	view_id=-1
	zones.clear()
func key_down(action):
	if g.mode!="play":return false
	match action:
		"attack":return Input.is_key_pressed(KEY_F) or (view_id==98 and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT))
		"aim":return Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT) or Input.is_key_pressed(KEY_SHIFT)
		"drift":return Input.is_key_pressed(KEY_SPACE)
	return false
func move_input():
	var k=Vector2(float(Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT))-float(Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT)),float(Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN))-float(Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP)))
	return (stick+k).limit_length(1.)
func _input(e):
	if not g or not g.started:return
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode==KEY_ESCAPE:
			g.back()
			return
		if g.mode=="title" and e.keycode==KEY_ENTER:g.do_action("play")
		elif g.mode=="scene" and e.keycode in [KEY_ENTER,KEY_SPACE]:g.jobs.skip_scene()
		elif g.mode=="down" and e.keycode==KEY_ENTER:g.respawn()
		elif g.mode in ["phone","play"] and e.keycode in [KEY_TAB,KEY_P]:g.do_action("phone")
		elif g.mode=="play":
			var map={KEY_E:"enter",KEY_R:"reload",KEY_Q:"weapon",KEY_SPACE:"jump",KEY_M:"page_map",KEY_J:"page_jobs",KEY_V:"view",KEY_C:"weapon"}
			if map.has(e.keycode):g.do_action(map[e.keycode])
	if e is InputEventScreenTouch:press(e.index,e.position,e.pressed)
	elif e is InputEventScreenDrag:drag(e.index,e.position,e.relative)
	elif e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT:press(98,e.position,e.pressed)
	elif e is InputEventMouseMotion:
		if Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):g.look(e.relative)
		else:drag(98,e.position,e.relative)
func press(id,pos,pressed):
	if not pressed:
		if id==joy_id:
			joy_id=-1
			stick=Vector2.ZERO
		if id==view_id:view_id=-1
		if touch.has(id):
			var a=touch[id]
			touch.erase(id)
			if not touch.values().has(a):held.erase(a)
		return
	for i in range(zones.size()-1,-1,-1):
		var zone=zones[i]
		if not zone[0].has_point(pos):continue
		var key=zone[1]
		touch[id]=key
		held[key]=true
		g.do_action(key)
		return
	if g.mode=="phone" and g.page=="map" and big_map.has_point(pos):
		g.pin=((pos-big_map.position)/big_map.size-Vector2(.5,.5))*g.city.MAP_SIZE+g.city.MAP_CENTER
		g.notify("Waypoint set")
		return
	if g.mode!="play":return
	if (pos.x>w*.62 if g.lefty else pos.x<w*.38) and pos.y>h*.42 and joy_id==-1:
		joy_id=id
		joy_origin=pad if pos.distance_to(pad)<108. else pos
		stick=((pos-joy_origin)/68.).limit_length(1.)
	elif view_id==-1:
		view_id=id
		previous=pos
func drag(id,pos,delta):
	if id==joy_id:stick=((pos-joy_origin)/68.).limit_length(1.)
	elif id==view_id:
		g.look(delta)
		previous=pos
func box(r,c,radius=0.,border=0.,edge=WHITE):
	if radius==0.:
		draw_rect(r,c)
		if border>0:draw_rect(r,edge,false,border)
		return
	var style=StyleBoxFlat.new()
	style.bg_color=c
	style.set_corner_radius_all(int(radius))
	style.set_border_width_all(int(border))
	style.border_color=edge
	style.anti_aliasing=true
	draw_style_box(style,r)
func txt(s,x,y,sz=20,c=WHITE,align=0,font=Suit,outline=0):
	var pos=Vector2(x,y)
	if align!=0:pos.x-=font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,sz).x*align*.5
	if outline:draw_string_outline(font,pos,s,HORIZONTAL_ALIGNMENT_LEFT,-1,sz,outline,Color("101729"))
	draw_string(font,pos,s,HORIZONTAL_ALIGNMENT_LEFT,-1,sz,c)
func stroke(a,b,c,width=2.):
	draw_line(a,b,c,width,true)
func disc(p,r,c,edge=Color.TRANSPARENT,thick=1.):
	draw_circle(p,r,c,true,-1,true)
	if edge.a>0:draw_arc(p,r,0,TAU,50,edge,thick,true)
func hit(r,key):
	zones.append([r,key])
func button(r,key,title,accent=false,sub="",ink=AQUA):
	var color=ink if accent else (Color("2d4962") if held.has(key) else Color("192c45"))
	box(r,color,12)
	var mid=r.get_center()
	if sub=="":
		txt(title,mid.x,mid.y+8,22,DARK if accent else WHITE,1)
	else:
		txt(title,r.position.x+18,mid.y+7,20,DARK if accent else WHITE)
		txt(sub,r.end.x-19,mid.y+7,19,DARK if accent else ink,2)
	hit(r,key)
func triangle(p,angle,c,scale_f):
	var pts=PackedVector2Array()
	for v in [Vector2(0,-1.),Vector2(.71,.78),Vector2.ZERO+Vector2(0,.48),Vector2(-.71,.78)]:
		pts.append(p+v.rotated(angle)*scale_f)
	draw_colored_polygon(pts,c)
func _draw():
	if not g:return
	w=size.x
	h=size.y
	margin=32.
	if OS.has_feature("mobile"):
		var safe_area=DisplayServer.get_display_safe_area()
		var screen=DisplayServer.screen_get_size()
		if screen.x>0 and safe_area.size.x>0:margin=maxf(32.,maxf(safe_area.position.x,screen.x-safe_area.end.x)*w/screen.x+10.)
	zones.clear()
	if not g.started:
		draw_rect(Rect2(0,0,w,h),DARK)
		txt("DRIFTLINE",w*.5,h*.52,87,WHITE,1,Poster)
		txt("BUILDING PORT AZUL",w*.5,h*.52+49,17,AQUA,1)
		return
	if g.rain>.02 and g.mode!="title":show_rain()
	match g.mode:
		"title":
			if g.page=="":title()
			else:phone()
		"play":hud()
		"phone":phone()
		"scene":scene()
		"down":
			draw_rect(Rect2(0,0,w,h),Color(.12,.014,.065,.79))
			txt("BLACKOUT",w*.5,h*.48,92,PINK,1,Poster)
			txt("Recover at Coral Beach for up to $100",w*.5,h*.48+57,23,WHITE,1)
			button(Rect2(w*.5-139,h*.48+102,278,64),"respawn","Return to the city",true)
	if g.toast>0 and g.mode in ["play","phone"]:
		var width=Suit.get_string_size(g.banner,HORIZONTAL_ALIGNMENT_LEFT,-1,19).x+52
		var yy=h-80 if g.mode=="play" else h-51
		box(Rect2((w-width)*.5,yy,width,43),PANEL,21)
		txt(g.banner,w*.5,yy+28,19,AQUA,1)
	if g.fps:txt("%d FPS    /    %d%% 3D"%( [Engine.get_frames_per_second(),roundi(get_viewport().scaling_3d_scale*100)]),w-margin,21,16,AQUA,2,Suit,4)
func show_rain():
	for i in 105 if g.quality>0 else 43:
		var p=Vector2(fposmod(i*571.-g.clock*147.,w),fposmod(i*311.+g.clock*(756.+i%9*37),h))
		stroke(p,p+Vector2(-3,16+i%11),Color(.76,.89,1.,.33*g.rain),1.5)
func title():
	var dark=Color(.019,.035,.087,.91)
	var fade=Color(.019,.035,.087,0.)
	draw_polygon(PackedVector2Array([Vector2.ZERO,Vector2(w*.69,0),Vector2(w*.69,h),Vector2(0,h)]),PackedColorArray([dark,fade,fade,dark]))
	var x=margin+44
	var y=h*.5-242
	for i in 3:
		var a=Vector2(x+7+i*13,y+26)
		stroke(a,a+Vector2(9,-21),[PINK,GOLD,AQUA][i],7)
	txt("PORT  AZUL    /    AFTERGLOW",x+63,y+25,23,WHITE)
	txt("DRIFTLINE",x-2,y+169,151,PINK,0,Poster)
	txt("DRIFTLINE",x-6,y+162,151,WHITE,0,Poster)
	var a=Rect2(x,y+243,308,68)
	box(a,AQUA,11)
	txt("Continue" if g.saved else "Start story",x+25,a.position.y+44,27,DARK)
	stroke(Vector2(x+252,y+277),Vector2(x+282,y+277),DARK,3)
	for s in [-1,1]:stroke(Vector2(x+270,y+277+s*11),Vector2(x+282,y+277),DARK,3)
	hit(a,"play")
	button(Rect2(x,y+324,308,60),"free","Free roam")
	button(Rect2(x,y+397,147,56),"page_settings","Settings")
	button(Rect2(x+160,y+397,148,56),"page_help","Controls")
	txt("01   /   CORAL BEACH",x,h-36,16,WHITE,0,Suit,3)
	txt("AFTERGLOW    /    2.0",w-margin,h-36,16,WHITE,2,Suit,3)
func map_rect(area,origin,zoom,rect,color):
	var r=Rect2(origin+rect.position*zoom,rect.size*zoom)
	if r.intersects(area):draw_rect(r.intersection(area),color)
func draw_map(area,big=false):
	var full=g.city.MAP_SIZE if big else (323. if g.drive.fast>20 else 235.)
	var zoom=area.size.x/full
	var origin=area.get_center()-(g.city.MAP_CENTER if big else g.p)*zoom
	draw_rect(area,Color("195574"))
	for rect in g.city.AREAS:
		var island=Rect2(origin+rect.position*zoom,rect.size*zoom)
		if island.intersects(area):
			draw_rect(island.intersection(area),Color("364854"))
	for br in g.city.BRIDGES:
		map_rect(area,origin,zoom,br,Color("b1c3bf"))
	map_rect(area,origin,zoom,Rect2(510,-535,59,1070),Color("dbad74"))
	map_rect(area,origin,zoom,Rect2(-1420,-220,440,440),Color("c67261"))
	map_rect(area,origin,zoom,Rect2(-1376,-176,352,352),Color("468e79"))
	for bounds in [Rect2(-500,-500,1000,1000),Rect2(-1600,-400,800,800),Rect2(-400,-900,800,200)]:
		var start=bounds.position
		var end=bounds.end
		var viewbox=Rect2(origin+start*zoom,bounds.size*zoom)
		if not viewbox.grow(32.).intersects(area):continue
		for x in range(int(start.x),int(end.x)+1,100):
			if start.y==-900 and x in [-200,-100,0,100,200]:continue
			if start.x==-1600 and abs(x+1200)<200:
				for oz in [-410,215]:map_rect(area,origin,zoom,Rect2(x-8,oz,16,195),Color("899bab"))
			else:map_rect(area,origin,zoom,Rect2(x-8,start.y-9,16,bounds.size.y+18),Color("99b4bf") if abs(x)==300 else Color("788e9c"))
		for z in range(int(start.y),int(end.y)+1,100):
			if start.x==-1600 and abs(z)<200:
				for ox in [-1610,-985]:map_rect(area,origin,zoom,Rect2(ox,z-8,195,16),Color("899bab"))
			else:map_rect(area,origin,zoom,Rect2(start.x-9,z-8,bounds.size.x+18,16),Color("99b4bf") if abs(z)==300 else Color("788e9c"))
	map_rect(area,origin,zoom,Rect2(-512,-1210,1024,56),Color("8ba4aa"))
	map_rect(area,origin,zoom,Rect2(-205,-982,410,57),GOLD)
	if big:
		for info in [[-1200,-312,"SUNSET RIDGE"],[-1200,29,"CROWN"],[-1230,430,"PALM KEYS"],[0,-1260,"AZUL AIRPORT"],[0,55,"DOWNTOWN"],[0,-418,"NORTH HEIGHTS"],[-175,464,"HARBOR"],[344,300,"BEACH"]]:
			var center=origin+Vector2(info[0],info[1])*zoom
			txt(info[2],center.x,center.y,13,WHITE,1,Suit,4)
	for store_position in g.city.SHOPS:
		var pt=origin+store_position*zoom
		if area.grow(-6.).has_point(pt):
			disc(pt,7 if big else 9,AQUA)
			txt("$",pt.x,pt.y+4,11 if big else 14,DARK,1)
	for boat in g.city.MARINAS:
		var pt=origin+boat*zoom
		if area.grow(-5.).has_point(pt):disc(pt,4,WHITE)
	for v in g.drive.units+g.crowd.rivals:
		var pt=origin+v.p*zoom
		if area.grow(-5.).has_point(pt):disc(pt,5,PINK,WHITE)
	for goal in [g.pin,g.jobs.target if g.jobs.beacon.visible else null]:
		if goal==null:continue
		var pt=(origin+goal*zoom).clamp(area.position+Vector2.ONE*8,area.end-Vector2.ONE*8)
		var ink=AQUA if goal==g.pin else GOLD
		disc(pt,7,ink,DARK,2)
		disc(pt,11.,Color.TRANSPARENT,ink,1.5)
	var player=(origin+g.p*zoom).clamp(area.position+Vector2.ONE*7,area.end-Vector2.ONE*7)
	triangle(player,g.angle,DARK,15.)
	triangle(player,g.angle,WHITE,10.5)
func pointer(goal,col):
	var rel=goal-g.p
	var dist=rel.length()
	if dist<5.:return
	var relative_angle=wrapf(rel.angle()+PI/2.-g.angle,-PI,PI)
	var x=clampf(w*.5+relative_angle*w*.48,margin+239,w-margin-171.)
	var y=154.
	var p0=Vector2(x,y)
	var a=relative_angle if absf(relative_angle)<.55 else signf(relative_angle)*1.57
	box(Rect2(x-54,y-18,108,36),PANEL,18)
	triangle(p0+Vector2(-33,0),a,col,9.)
	txt(str(roundi(dist))+" m",x+10,y+6,17,col,1)
func mirror(x):
	return w-x if g.lefty else x
func control(key,pos,r,label,highlight=false):
	var p0=Vector2(mirror(pos.x),pos.y)
	var fill=Color(.04,.08,.16,.68)
	var ring=Color(1.,1.,1.,.56)
	if highlight:
		fill=AQUA
		ring=Color("c8fff0")
	if held.has(key):fill=GOLD
	var ink=DARK if highlight or held.has(key) else WHITE
	disc(p0,r,fill,ring,2.)
	if key in ["attack","aim","gas","jump","brake","reload"]:
		if key in ["attack","aim"]:
			disc(p0,r*.37,Color.TRANSPARENT,ink,3.)
			disc(p0,4.1,ink)
			if key=="attack":
				for j in 4:
					var d=Vector2.RIGHT.rotated(PI*j*.5)
					stroke(p0+d*r*.28,p0+d*r*.57,ink,3.3)
		elif key=="reload":
			draw_arc(p0,14,-PI*.5,PI,24,ink,3.,true)
			triangle(p0+Vector2(-14,-3),.1,ink,7)
		else:
			var d=-1. if key=="brake" else 1.
			for i in [-1.,1.]:
				var mid=p0+Vector2(0,(-8+i*6)*d)
				for side in [-1,1]:
					stroke(mid,mid+Vector2(14*side,11*d),ink,3.9)
		if label!="":txt(label,p0.x,p0.y+r+18,15,WHITE,1,Suit,4)
	else:txt(label,p0.x,p0.y+6,18,ink,1)
	hit(Rect2(p0-Vector2.ONE*(r+4.),Vector2.ONE*(2*r+8.)),key)
func hud():
	if g.damage_flash>0:draw_rect(Rect2(0,0,w,h),Color(1.,.07,.15,.53*g.damage_flash))
	var car=g.drive.ride!=null
	var x=margin
	var r=Rect2(x,29,173,173)
	box(r.grow(5),DARK,10)
	draw_map(r)
	txt("N",r.end.x-14,r.position.y+20,15,WHITE,1,Suit,4)
	hit(r,"page_map")
	for i in 2:
		var bar=Rect2(x-3,211+i*13,180,9)
		box(bar,DARK,4)
		bar.size.x=maxf(0.,(g.hp if i==0 else g.armor)*1.8)
		box(bar,AQUA if i==0 else SHIELD,4)
	var details=g.city.district(g.p)
	txt(details,x,261,18,WHITE,0,Suit,5)
	var topx=x+207
	if g.jobs.active!="":
		var note=g.jobs.guidance
		if g.jobs.trigger=="fight":note+="   •   %d left"%g.crowd.rivals.size()
		var width=maxf(340.,Suit.get_string_size(note,HORIZONTAL_ALIGNMENT_LEFT,-1,19).x+48.)
		box(Rect2(topx,27,width,77),PANEL,12)
		box(Rect2(topx,42,5,47),GOLD,2)
		txt(g.jobs.title_text().to_upper(),topx+20,56,17,GOLD)
		txt(note,topx+20,86,19,WHITE)
		if g.jobs.seconds>0:txt("%.1f s"%g.jobs.seconds,topx+width-17,56,20,WHITE,2)
		if g.jobs.held>0:box(Rect2(topx,101,width*g.jobs.held/2.6,4),GOLD,2)
		hit(Rect2(topx,27,width,78),"page_jobs")
	elif g.jobs.done<10:
		button(Rect2(topx,27,189,55),"page_jobs","Jobs   /   %02d"%g.jobs.done)
	if g.pin!=null:
		pointer(g.pin,AQUA)
	elif g.jobs.beacon.visible:pointer(g.jobs.target,GOLD)
	var phone_x=w-margin-33.
	box(Rect2(phone_x-34,27,68,68),PANEL,18)
	for j in range(-1,2):stroke(Vector2(phone_x-14,61+j*9),Vector2(phone_x+14,61+j*9),WHITE,3.)
	hit(Rect2(phone_x-39,21,78,82),"phone")
	txt("$%d"%g.cash,phone_x-55,54,29,AQUA,2,Suit,5)
	txt("%02d:%02d   %s"%[int(g.hour),floori(fposmod(g.hour*60,60)),["Clear","Rain","Fog"][g.weather]],phone_x-55,82,16,WHITE,2,Suit,4)
	for j in 5:
		var pts=PackedVector2Array()
		var mid=Vector2(w-margin-139+j*30,119)
		for q in star_points:pts.append(q+mid)
		draw_colored_polygon(pts,GOLD if j<g.drive.stars() else Color(.042,.082,.16,.61))
	if g.heat>0 and g.drive.quiet>=2.:txt("Evading",w-margin,155,16,GOLD,2,Suit,3)
	var info=""
	var detail=""
	if car:
		info="%03d km/h"%roundi(g.drive.fast*3.6)
		detail=g.audio.STATIONS[g.station]
	else:
		info=g.WPN[g.weapon]
		if g.weapon:detail="Reloading" if g.reload_time>0 else "%d  /  %d"%[g.rounds[g.weapon],g.reserve[g.weapon]]
	var wp=Rect2(w-margin-184,171,184,74)
	box(wp,PANEL,12)
	txt(info,wp.get_center().x,200,22,WHITE,1)
	txt(detail if detail!="" else "Melee",wp.get_center().x,230,18,AQUA,1)
	hit(wp,"weapon")
	for foe in g.crowd.rivals:
		var top=foe.node.position+Vector3.UP*2.25
		if g.cam.is_position_behind(top) or g.p.distance_to(foe.p)>55.:continue
		var marker=g.cam.unproject_position(top)
		triangle(marker,PI,PINK,9.)
		box(Rect2(marker.x-17,marker.y-19,34,4),DARK)
		box(Rect2(marker.x-17,marker.y-19,34*foe.life/70.,4),PINK)
	if not car and g.weapon!=0:
		var aim=Vector2(w*.5,h*.5)
		var col=PINK if g.hit_timer>0 else WHITE
		if g.target!=null and is_instance_valid(g.target.node):
			var world=g.target.node.position+Vector3.UP*1.16
			if not g.cam.is_position_behind(world):
				aim=g.cam.unproject_position(world)
				col=PINK
		disc(aim,3,col,DARK,.8)
		for j in 4:
			var dir=Vector2.RIGHT.rotated(j*PI/2)
			stroke(aim+dir*8.,aim+dir*14.,col,2.)
	pad=Vector2(mirror(margin+120.),h-131.)
	var origin=joy_origin if joy_id!=-1 else pad
	disc(origin,84,Color(.04,.07,.14,.44),Color(1,1,1,.55),2.)
	for j in 4:
		var dir=Vector2.UP.rotated(j*PI/2)
		triangle(origin+dir*66,j*PI*.5,Color(1.,1.,1.,.65),6.)
	disc(origin+stick*58.,33,Color(.94,.98,1.,.77),WHITE,1.5)
	var right=w-margin-69
	if car:
		control("gas",Vector2(right,h-117),61,"GAS",true)
		control("brake",Vector2(right-133,h-93),47,"BRAKE")
		control("drift",Vector2(right-165,h-227),38,"SLIDE")
		control("enter",Vector2(right-18,h-268),44,"Exit")
		control("view",Vector2(right-152,h-333),39,"View")
	else:
		var close=g.drive.nearest()
		var key="Shop" if g.nearby_shop() else ("Board" if close!=null and close.kind=="boat" else "Enter")
		control("attack",Vector2(right,h-128.),60,"FIRE" if g.weapon else "PUNCH",true)
		control("aim",Vector2(right-129,h-100.),42,"AIM")
		control("jump",Vector2(right-150,h-228.),42,"CLIMB")
		control("reload",Vector2(right-29,h-273.),41,"RELOAD")
		if close!=null or g.nearby_shop():control("enter",Vector2(right-268,h-129),54,key,true)
func phone():
	draw_rect(Rect2(0,0,w,h),Color(.006,.019,.048,.66))
	var area=Rect2((w-994)*.5,(h-618)*.5,994,618)
	phone_area=area
	box(area,Color("0b172d"),33,2,Color("3e5268"))
	var x=area.position.x+38.
	var y=area.position.y+87.
	var title_text={"home":"PORT AZUL","shop":"SUPPLY KIOSK","jobs":"JOBS","settings":"SETTINGS","radio":"RADIO","map":"CITY MAP","help":"CONTROLS"}[g.page]
	txt(title_text,x,y-23,47,WHITE,0,Poster)
	txt("$%d     /     %02d:%02d"%[g.cash,int(g.hour),floori(fposmod(g.hour*60.,60.))],x+822,y-29,18,AQUA,2)
	var center=Vector2(x+885,y-42)
	disc(center,26,Color("233450"))
	for side in [-1,1]:stroke(center+Vector2(-9,side*9),center+Vector2(9,side*-9),WHITE,2.5)
	hit(Rect2(center-Vector2.ONE*32,Vector2.ONE*64),"back")
	stroke(Vector2(x,y),Vector2(x+918,y),Color("273a54"))
	y+=23.
	match g.page:
		"home":
			var m=Rect2(x,y,402,402)
			draw_map(m,true)
			hit(m,"page_map")
			txt("Open map",x,y+440,21,AQUA)
			txt(g.city.district(g.p),x+400,y+440,17,DIM,2)
			var job=g.jobs.title_text() if g.jobs.active!="" else "%d / 10 completed"%g.jobs.done
			var actions=[["page_jobs","Jobs",job],["pin_shop","Find a shop","Mark nearest"],["page_radio","Radio",g.audio.STATIONS[g.station]],["page_settings","Settings","Display & sound"],["page_help","Controls","How to play"]]
			for j in actions.size():
				var row=actions[j]
				button(Rect2(x+430,y+j*67,488,57),row[0],row[1],j==0,row[2])
			button(Rect2(x+430,y+338,235,53),"save","Save")
			button(Rect2(x+680,y+338,238,53),"restore","Load save")
			button(Rect2(x+430,y+401,488,54),"resume","Resume",true)
		"settings":
			var actions=[
				["quality","Graphics",["Low • speed","Medium","High","Ultra"][g.quality]],["fps","FPS counter",onoff(g.fps)],
				["frame_limit","FPS target",str(g.frame_limit)],["adaptive","Adaptive resolution",onoff(g.adaptive)],
				["volume","Sound effects","%d%%"%roundi(g.volume*100.)],["music","Music","%d%%"%roundi(g.music*100.)],
				["sensitivity","Look speed","%.2f x"%g.sensitivity],["gyro","Gyro steering",onoff(g.gyro)],
				["lefty","Left-handed",onoff(g.lefty)],["assist","Aim assist",onoff(g.assist)],
				["weather","Weather",["Clear","Rain","Fog"][g.weather]],["time","Advance 3 hours","%02d:%02d"%[int(g.hour),floori(fposmod(g.hour*60.,60.))]]]
			for i in actions.size():
				var row=actions[i]
				button(Rect2(x+(i%2)*466,y+floori(i/2.)*65,452,55),row[0],row[1],false,row[2])
			txt("Tap to cycle. Use Low and adaptive resolution for speed. Ultra favors detail.",x,y+414,18,DIM)
			txt("FPS depends on the device and active display refresh rate. Hold level to calibrate gyro.",x,y+448,18,DIM)
		"jobs":
			txt("STORY    /    %02d OF 10"%g.jobs.done,x,y+25,18,GOLD)
			if g.jobs.active!="":
				txt(g.jobs.title_text(),x,y+92,44,WHITE,0,Poster)
				txt(g.jobs.guidance,x,y+145,23,WHITE)
				txt("Stage %d of %d    •    Reward $%d"%[g.jobs.stage+1,g.jobs.steps().size(),g.jobs.reward],x,y+191,20,AQUA)
				button(Rect2(x,y+241,430,72),"resume","Resume job",true)
				button(Rect2(x+456,y+241,462,72),"cancel","Abandon job")
				txt("Abandoning keeps completed missions. You can restart this job here.",x,y+379,19,DIM)
			else:
				if g.jobs.done<10:
					var next=g.jobs.STORY[g.jobs.done]
					button(Rect2(x,y+47,918,72),"story","%02d    /    %s"%[g.jobs.done+1,next[0]],true,"Start    +$%d"%next[4])
				else:txt("The city answers. All ten broadcasts are complete.",x,y+96,24,AQUA)
				txt("SIDE JOBS",x,y+171,18,GOLD)
				var i=0
				for key in ["race","taxi","heist","circuit","airlift","channel"]:
					var activity=g.jobs.SIDE[key]
					button(Rect2(x+floori(i/3.)*469,y+194+(i%3)*78,449,66),key,activity[0],false,"+$%d"%activity[1],AQUA if i<3 else GOLD)
					i+=1
				if g.jobs.best>0:txt("Best coastal run    %.1f s"%g.jobs.best,x,y+456,17,AQUA)
		"radio":
			var genres=["Night Ferry   /   synthwave","Sandbar   /   downtempo","Breakwater   /   house","Silence"]
			for j in 4:
				button(Rect2(x,y+10+j*88,918,72),"radio"+str(j),g.audio.STATIONS[j],j==g.station,genres[j])
			txt("Original instrumental loops play in vehicles and here. Tap the speedometer to switch.",x,y+421,18,DIM)
		"shop":
			button(Rect2(x,y,448,64),"buy_heal","First aid",false,"$55")
			button(Rect2(x,y+78,448,64),"buy_armor","Full armor",false,"$100")
			button(Rect2(x,y+156,448,64),"buy_ammo","Ammo pack",false,"$85")
			button(Rect2(x,y+234,448,64),"buy_engine","Engine   %d / 3"%g.upgrade,false,"MAX" if g.upgrade>=3 else "$%d"%(350+350*g.upgrade))
			txt("One upgrade boosts every vehicle.",x,y+342,18,DIM)
			for j in 6:
				var label=["Lagoon","Punch","Solar","Midnight","Ivory","Orchid"][j]
				button(Rect2(x+468,y+j*72,450,61),"buy_shirt"+str(j),label,g.outfit==j,"Wearing" if g.outfit==j else ("Owned" if g.owned.has(j) else "$150"),Color(g.models.SHIRTS[j]).lightened(.18))
			button(Rect2(x,y+374,448,61),"resume","Leave kiosk",true)
		"map":
			big_map=Rect2(x,y,462,462)
			draw_map(big_map,true)
			txt("Tap the map to set a waypoint.",x+497,y+35,22,WHITE)
			for j in 4:
				disc(Vector2(x+505+(j%2)*208,y+77+floori(j/2.)*32),6,[GOLD,AQUA,WHITE,PINK][j])
				txt(["Job","Waypoint / $","Marina","Hostile"][j],x+520+(j%2)*208,y+83+floori(j/2.)*32,18,DIM)
			txt("FAST TRAVEL   /   FREE ROAM",x+497,y+154,15,GOLD)
			for j in 3:
				button(Rect2(x+494,y+166+j*53,424,46),"travel"+str(j),["Coral Beach","Palm Keys","Azul International"][j])
			button(Rect2(x+494,y+336,424,55),"clear_pin","Clear waypoint")
			button(Rect2(x+494,y+405,424,55),"resume","Resume",true)
		"help":
			var rows=[
				["Move","Drag the stick to run. Swipe open space to look around."],
				["Interact","Tap Enter or Board near a ride. Stop to exit. $ marks a kiosk."],
				["Fight","Tap the weapon name to switch. Hold Aim or Fire to track."],
				["Climb","Face a low ledge and tap Climb. In the open this jumps."],
				["Drive","Steer with the stick. Hold Gas or Brake. Keep braking to reverse."],
				["Escape","Break sight and put distance between you and the police."],
				["Navigate","Gold marks the job. Tap the map to set a cyan waypoint."],
				["Keyboard","WASD • E interact • Q switch • F fire • R reload • Space jump"],
				["Desktop","Right drag to look. Tab opens the phone. J jobs. M map."]]
			for j in rows.size():
				txt(rows[j][0],x+5,y+30+j*49,19,AQUA)
				txt(rows[j][1],x+169,y+30+j*49,19,WHITE)
func onoff(v):
	return "On" if v else "Off"
func scene():
	var j=g.jobs
	var intro=j.cinematic<4.4
	draw_rect(Rect2(0,0,w,84),DARK)
	draw_rect(Rect2(0,h-158,w,158),DARK)
	txt("PORT AZUL     /     %02d  OF  10"%mini(10,j.done+1),margin+8,52,19,GOLD)
	txt(j.title_text().to_upper(),w*.5,59,41,WHITE,1,Poster)
	button(Rect2(w-margin-146,15,146,54),"skip","Skip")
	var who="Mara"
	var text_line=""
	if j.finale:
		text_line="I heard my brother call in from a fishing boat. He's coming home." if intro else "The port deal is off. Tonight every radio in the city belongs to us."
	else:
		var step=j.STORY[j.done]
		who=step[1]
		text_line=step[2 if intro else 3]
	txt(who.to_upper(),w*.5,h-111,19,AQUA,1)
	draw_multiline_string(Suit,Vector2(margin+60,h-68),text_line,HORIZONTAL_ALIGNMENT_CENTER,w-2*(margin+60),23,3,WHITE)
	box(Rect2(0,h-5,w*clampf(j.cinematic/8.8,0.,1.),5),AQUA)
