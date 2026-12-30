import os,subprocess,xml.etree.ElementTree as ET,concurrent.futures as cf, zipfile
todo=[('org.robolectric','robolectric','4.14.1'),('junit','junit','4.13.2'),('org.hamcrest','hamcrest-core','1.3'),('com.google.guava','failureaccess','1.0.2'),('org.robolectric','android-all-instrumented','15-robolectric-12650502-i7')]
seen=set()
os.makedirs('lib',exist_ok=True)
def get(x):
 g,a,v=x
 ext='aar' if g.startswith('androidx.') else 'jar'
 name=a+'-'+v
 url=('https://dl.google.com/dl/android/maven2/' if ext=='aar' else 'https://repo.maven.apache.org/maven2/')+g.replace('.','/')+'/'+a+'/'+v+'/'+name+'.'
 def dl(path,ext):
  if os.path.isfile(path) and os.path.getsize(path)>0:return True
  if subprocess.call(['curl','--max-time','180','-fsSL','--retry','2',url+ext,'-o',path+'.partial'])==0:
   os.replace(path+'.partial',path);return True
  raise RuntimeError('Download failed for '+url+ext)
 jar='lib/'+name+'.jar'
 if ext=='aar':
  if dl(name+'.aar','aar'):open(jar,'wb').write(zipfile.ZipFile(name+'.aar').read('classes.jar'))
  return []
 if not dl(jar,'jar') or a in ('android-all-instrumented','test-parameter-injector') or not dl(name+'.pom','pom'):return []
 root=ET.parse(name+'.pom')
 out=[]
 for d in root.findall('{*}dependencies/{*}dependency'):
  if d.findtext('{*}scope') in ['test','provided'] or d.findtext('{*}optional')=='true':continue
  vals=tuple(d.findtext('{*}'+k) for k in ['groupId','artifactId','version'])
  if all(vals) and '$' not in vals[2]:out.append(vals)
 print(name,flush=True)
 return out
with cf.ThreadPoolExecutor(8) as ex:
 while todo:
  batch=[t for t in set(todo)if t[:2] not in seen]
  seen.update(t[:2] for t in batch)
  todo=[i for arr in ex.map(get,batch)for i in arr]
