import json,subprocess as sp,time
from pathlib import Path
films=json.loads(Path('assets/catalog/stories.json').read_text())
for n,film in enumerate(films):
 p=Path('assets/films/'+film['id']+'.mp4')
 for i in range(160):
    if p.is_file():break
    time.sleep(1)
 info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(p)]))
 v,a=info["streams"]
 assert v['codec_name']=='h264' and v['height'] in (432,540) and v['width']*9==16*v['height']
 assert a['codec_name']=='aac' and a['tags']['language']=='tel'
 d=len(film['frames'])*film['ms']/1000
 assert abs(float(v['duration'])-d)<.09 and abs(float(a['duration'])-d)<.09
 sp.run(['ffmpeg','-nostdin','-v','error','-xerror','-threads','2','-i',str(p),'-f','null','-'],check=True)
 print(p.name, d, 'decoded OK',flush=True)
print(len(films),'films passed')
