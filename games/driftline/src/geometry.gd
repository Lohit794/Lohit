extends RefCounted
# Batches colored, flat-shaded geometry into a single indexed surface.
var vertices:=PackedVector3Array()
var normals:=PackedVector3Array()
var colors:=PackedColorArray()
var indices:=PackedInt32Array()

func face(a:Vector3,b:Vector3,c:Vector3,d:Vector3,tint:Color):
	var n=(c-a).cross(b-a).normalized()
	if n.length_squared()<0.1:
		n=(d-a).cross(c-a).normalized()
	var k=vertices.size()
	vertices.append_array(PackedVector3Array([a,b,c,d]))
	for j in 4:
		normals.append(n)
		colors.append(tint)
	indices.append_array(PackedInt32Array([k,k+1,k+2,k,k+2,k+3]))

func slab(lo:PackedVector3Array,hi:PackedVector3Array,tint:Color,cap=true):
	var count=lo.size()
	for j in count:
		var nxt=(j+1)%count
		face(lo[j],lo[nxt],hi[nxt],hi[j],tint)
	if cap:
		for j in range(1,count-1):
			face(hi[0],hi[j],hi[j+1],hi[0],tint)
			face(lo[0],lo[j+1],lo[j],lo[0],tint)

func rectring(p:Vector3,sx:float,sz:float,b:Basis=Basis.IDENTITY):
	var x=b.x*sx*0.5
	var z=b.z*sz*0.5
	return PackedVector3Array([p-x-z,p+x-z,p+x+z,p-x+z])

func box(p:Vector3,size:Vector3,tint:Color,b:Basis=Basis.IDENTITY):
	var h=b.y*size.y*0.5
	var a=rectring(p-h,size.x,size.z,b)
	var u=rectring(p+h,size.x,size.z,b)
	for j in 4:
		var nxt=(j+1)%4
		face(a[j],a[nxt],u[nxt],u[j],tint)
	face(u[0],u[1],u[2],u[3],tint)
	face(a[3],a[2],a[1],a[0],tint)

func plane(x:float,z:float,w:float,d:float,y:float,tint:Color):
	var a=rectring(Vector3(x,y,z),w,d)
	face(a[0],a[1],a[2],a[3],tint)

func line(a:Vector3,b:Vector3,width:float,tint:Color,height:float=-1):
	var v=b-a
	if v.length()<0.001: return
	var up=Vector3.UP if absf(v.normalized().y)<0.96 else Vector3.RIGHT
	box((a+b)*0.5,Vector3(width,height if height>0 else width,v.length()),tint,Basis.looking_at(v.normalized(),up))

func tube(a:Vector3,b:Vector3,r1:float,r2:float,tint:Color,count=8,ratio=1.0):
	var y=(b-a).normalized()
	if y.length_squared()<0.1:return
	var x=y.cross(Vector3.BACK if abs(y.z)<0.95 else Vector3.RIGHT).normalized()
	var z=x.cross(y)*ratio
	var lower=PackedVector3Array()
	var upper=PackedVector3Array()
	for j in count:
		var ang=j*TAU/count
		var off=x*cos(ang)+z*sin(ang)
		lower.append(a+off*r1)
		upper.append(b+off*r2)
	slab(lower,upper,tint)

func mesh(mat:Material):
	if vertices.is_empty():return null
	var m=ArrayMesh.new()
	var arrays=[]
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX]=vertices
	arrays[Mesh.ARRAY_NORMAL]=normals
	arrays[Mesh.ARRAY_COLOR]=colors
	arrays[Mesh.ARRAY_INDEX]=indices
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
	m.surface_set_material(0,mat)
	return m

func put(parent:Node,mat:Material,shadows=true,limit=0.0):
	if vertices.is_empty():return null
	var node=MeshInstance3D.new()
	node.mesh=mesh(mat)
	if not shadows:node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	node.visibility_range_end=limit
	parent.add_child(node)
	return node
