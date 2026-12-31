"""Create the Telugu story narration for Vakyavanam with Indic Tiny TTS.
Use Python 3, numpy, onnxruntime, and the config.json and onnx/ files from
https://huggingface.co/sulabhkatiyar/indic-tiny-tts-telugu (see notices/).
"""
from pathlib import Path
import sys, json, wave, unicodedata, hashlib
import numpy as np
import onnxruntime as ort
ort.disable_telemetry_events()
folder=Path('assets/telugu')
cfg=json.loads((folder/'config.json').read_text())
manifest=json.loads((folder/'onnx'/'onnx_manifest.json').read_text())
symbols={name[2:]:i for i,name in enumerate(cfg['vocab']['symbols']) if name.startswith('c:')}
opts=ort.SessionOptions()
opts.intra_op_num_threads=1
opts.inter_op_num_threads=1
def model(name):
    desc=manifest['graphs'][name]
    f=folder/desc['file']
    assert hashlib.sha256(f.read_bytes()).hexdigest()==desc['sha256']
    return ort.InferenceSession(str(f),sess_options=opts,providers=['CPUExecutionProvider'])
enc,flow,vocoder=map(model,('text_encoder','flow_decoder','vocoder'))
sr=cfg['sample_rate']
def render(s,seed=0,speed=1,maximum=None):
    s=' '.join(unicodedata.normalize('NFC',s).translate(str.maketrans({'“':'','”':'',';':',',':':',','–':' ','—':' ','\u200c':'','\u200d':''})).split())
    ids=np.zeros(2*len(s)+1,dtype=np.int64)
    ids[1::2]=[symbols[c] for c in s]
    features,durations,cond=enc.run(None,{'tokens':ids[None,:], 'token_lengths':np.array([len(ids)]),'language':np.array([6]),'speaker':np.array([12]),'style':np.array([0])})
    scale=cfg['synthesis']['length_scale']['te_F']/speed
    boundary=np.cumsum(np.ceil(np.exp(durations.ravel()))*scale)
    if maximum and boundary[-1]*256>maximum*sr:
        boundary*=maximum*sr/256/boundary[-1]
    n=int(boundary[-1])
    assert n>1
    frames=np.arange(n+n%2)
    indices=np.searchsorted(boundary,frames,side='right').clip(max=len(ids)-1)
    mask=(frames<n).astype(np.float32).reshape(1,1,-1)
    target=features[:,:,indices]*mask
    state=np.random.default_rng(seed).standard_normal(target.shape,dtype=np.float32)*np.float32(cfg['synthesis']['temperature'])
    for t in [0,.25,.5,.75]:
        change=flow.run(None,{'mask':mask,'mu':target,'x':state,'t':np.array([t],dtype=np.float32),'cond':cond})[0]
        state+=change*.25
    mean,sd=cfg['mel_stats']
    re,im=vocoder.run(None,{'mel':state[:,:,:n]*sd+mean})
    window=np.hanning(1025)[:-1]
    chunks=np.fft.irfft((re[0]+1j*im[0]).T)*window
    waveout=np.zeros((len(chunks)+3,256))
    factor=np.zeros_like(waveout)
    for i in range(4):
        waveout[i:i+len(chunks)]+=chunks[:,i*256:(i+1)*256]
        factor[i:i+len(chunks)]+=window[i*256:(i+1)*256]**2
    out=(waveout[2:-2]/factor[2:-2]).ravel()
    assert np.isfinite(out).all() and np.max(abs(out))>.003
    return out*(min(.86/np.max(abs(out)),.099/np.sqrt(np.mean(out*out))))
def save(path,samples):
    with wave.open(str(path),'wb') as w:
        w.setparams((1,2,sr,0,'NONE','not compressed'))
        w.writeframes((np.clip(samples,-1,1)*32767).astype('<i2').tobytes())
import os,subprocess as sp,random
work=Path(os.environ.get("FILM_DIR","out/render"))
work.mkdir(exist_ok=True,parents=True)
def movie(i,f):
    name=f['id']
    out=Path('assets/films/'+name+'.mp4')
    if out.is_file():return
    sec=f['ms']/1000; count=len(f['frames']); dur=sec*count
    track=np.zeros(round(sr*dur))
    args=['ffmpeg','-hide_banner','-v','error','-nostdin','-y','-filter_complex_threads','1']
    ff=[];fps=18;h=540 if i<8 else 432;w=h*16//9
    for j,(im,words,_) in enumerate(f['frames']):
        x=render(words.replace("’","").replace("‘",""),i*6+j,.935,sec-.42)
        offset=int((sec*j+.18)*sr)
        track[offset:offset+len(x)]=x
        args+=['-threads','1','-i','assets/'+im]
        n=int(sec*fps)+(4 if j==0 or j==count-1 else 8)
        z='1.002+0.092*on/'+str(n) if (j+i)%2==0 else '1.095-0.092*on/'+str(n)
        y=.24 if 'covers/' in im else .37
        ff.append(f"[{j}:v]scale=1920:1080:force_original_aspect_ratio=increase:flags=bicubic,crop=1920:1080:(iw-ow)*.5:(ih-oh)*{y},format=yuv444p,zoompan=z='{z}':x='(iw-iw/zoom)*.51':y='(ih-ih/zoom)*{y}':d={n}:s={w}x{h}:fps={fps},setsar=1,format=yuv444p[v{j}]")
    wav=work/(name+".wav"); save(wav,track)
    last='v0'
    for j in range(1,count):
        ff.append('[%s][v%d]xfade=transition=fade:duration=%.6f:offset=%.6f[m%d]'%(last,j,8/fps,j*sec-4/fps,j))
        last='m'+str(j)
    header="""[Script Info]
ScriptType: v4.00+
PlayResX: 768
PlayResY: 432
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Light,Arial,10,&H37B3F8FF,&H37FFFFFF,&H9E67D9FF,&HFF000000,0,0,0,0,100,100,0,0,1,1,0,7,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    rng=random.Random(i)
    for k in range(round(dur*3.5)):
        x,y=rng.randint(0,735),rng.randint(30,432)
        start=rng.uniform(0,dur-4);end=start+rng.uniform(2.5,4)
        r=rng.choice([1,1,2,2,3])
        header+=f"Dialogue: 0,0:00:{start:05.2f},0:00:{end:05.2f},Light,,0,0,0,,{{\\move({x},{y},{x+rng.randint(6,62)},{y-rng.randint(30,95)})\\fad(960,940)\\blur1.1\\p1}}m 0 {r} l {r} 0 {2*r} {r} {r} {2*r}\n"
    fx=work/(name+".ass");fx.write_text(header)
    ff.append(f"[{last}]ass={fx},fade=in:d=0.28,fade=out:st={dur-.35}:d=0.35,format=yuv420p[vid]")
    temp=out.with_suffix('.tmp.mp4')
    args+=['-i',str(wav),'-filter_complex',';'.join(ff),'-map','[vid]','-map',f'{count}:a','-c:v','libx264','-profile:v','main','-level:v','3.1','-preset','veryfast','-threads','2','-g',str(fps*2),'-crf','25','-t',str(dur),'-c:a','aac','-ar','24000','-b:a','80k','-metadata:s:a:0','language=tel','-metadata','title='+f['te'],'-movflags','+faststart',str(temp)]
    sp.run(args,check=True);temp.replace(out);print(i,name,out.stat().st_size,flush=True)
films=json.load(open("assets/catalog/stories.json"))
for i in range(int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])):movie(i,films[i])
