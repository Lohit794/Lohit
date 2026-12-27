extends Node
const STATIONS=["Pulse FM   96.4","Velvet   88.1","Orbit   104.7","Radio off"]
var g
var radio
var motor
var rain
var siren
var pool=[]
var fx={}
var active=-1
func setup(game):
	g=game
	radio=player()
	motor=player("motor")
	rain=player("rain")
	siren=player("siren")
	for i in 8:pool.append(player())
	for name_fx in ["tap","cash","gun","shot","punch","horn","step","crash","reload"]:
		fx[name_fx]=load("res://audio/"+name_fx+".wav")
func player(clip=""):
	var pl=AudioStreamPlayer.new()
	if clip!="":pl.stream=load("res://audio/"+clip+".wav")
	add_child(pl)
	return pl
func effect(s,gain=.88):
	if g.volume<=0 or not fx.has(s):return
	var node=pool.pop_front()
	pool.append(node)
	node.stream=fx[s]
	node.volume_db=linear_to_db(maxf(.001,g.volume*gain*.52))
	node.pitch_scale=randf_range(.94,1.055)
	node.play()
func loop(node,vol):
	if vol<.002:
		if node.playing:node.stop()
	else:
		node.volume_db=linear_to_db(vol)
		if not node.playing:node.play()
func tick():
	if active!=g.station:
		active=g.station
		radio.stop()
		if active<3:radio.stream=load("res://audio/radio%d.ogg"%active)
	var moving=g.mode=="play"
	var in_ride=g.drive.ride!=null
	var music_on=in_ride or g.mode=="title" or g.mode=="scene" or g.page=="radio"
	loop(radio,g.music*.47 if active<3 and music_on else 0.)
	loop(motor,g.volume*.31 if moving and in_ride else 0.)
	motor.pitch_scale=.76+fmod(g.drive.fast,13.)*.067+floorf(g.drive.fast/13.)*.15
	loop(siren,g.volume*.2 if moving and g.drive.units.size()>0 else 0.)
	loop(rain,g.rain*.33*g.volume if moving else 0.)

func _exit_tree():
	for pl in get_children():
		pl.stop()
		pl.stream=null
