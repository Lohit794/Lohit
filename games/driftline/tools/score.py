"""Rebuild the three original instrumentals and the game effects. No samples used."""
import numpy as np
from pathlib import Path
import subprocess, wave
root=Path(__file__).resolve().parents[1]/'audio'
root.mkdir(exist_ok=True)
rng=np.random.default_rng(828)
sr=24000
tau=np.pi*2
def emit(name,a):
    a=np.tanh(a*1.35)
    a=np.int16(a/max(.25,np.abs(a).max())*26800)
    fn=root/(name+'.wav')
    with wave.open(str(fn),'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(a.tobytes())
    if name.startswith('radio'):
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(fn),'-c:a','libvorbis','-q:a','3',str(fn.with_suffix('.ogg'))],check=True)
        fn.unlink()
def clock(s):
    return np.arange(round(sr*s))/sr
def osc(t,f):
    return np.sin(tau*t*f)
def note(n):
    return 440*2**((n-69)/12)
def shaped_noise(t,taps):
    return np.convolve(rng.normal(size=len(t)),np.ones(taps)/np.sqrt(taps),mode='same')
def chord(n,seconds,voice):
    t=clock(seconds); f=note(n)
    sig=osc(t,f)
    if voice=='pad': sig=(sig+osc(t,f*1.005)+.35*osc(t,f*2.003))/2
    if voice=='bass': sig+=.35*osc(t,f*2)+.25*osc(t,3*f)
    if voice=='bell': sig+=.55*osc(t,f*2.001)*np.exp(-t*9)+.2*osc(t,f*3.99)
    if voice=='pluck': sig+=.55*osc(t,f*1.004)+.4*osc(t,3*f+.7)
    return sig*np.minimum(1,t*(9 if voice=='pad' else 140))*np.minimum(1,(seconds-t)*19)*np.exp(-t*dict(pad=.35,bass=2,bell=5,pluck=7)[voice])
def drums(k):
    t=clock(.43)
    if k=='kick':return np.sin(tau*(50*t-1.95*np.exp(-t*43)))*np.exp(-t*12)
    if k=='rim':return (shaped_noise(t,3)*.44+.38*osc(t,197))*np.exp(-t*21)
    h=shaped_noise(t,1)
    return (h-np.roll(h,1))*.33*np.exp(-t*(18 if k=='open' else 79))
for k,(bpm,roots,mel) in enumerate([(108,[45,41,48,43,45,41,38,40],[0,2,4,6,5,4,2,1]),(88,[38,41,36,43,38,34,36,33],[4,2,0,1,2,5,4,2]),(128,[40,36,43,38,40,36,38,35],[0,4,3,2,6,5,2,4])]):
    beat=60/bpm; out=np.zeros(round(beat*4*32*sr))
    def mix(offset,sig,gain):
        a=round(offset*beat*sr)%len(out); n=min(len(sig),len(out)-a)
        out[a:a+n]+=sig[:n]*gain
        if n<len(sig):out[:len(sig)-n]+=sig[n:]*gain
    for bar in range(32):
        r=roots[bar%8]; b=bar*4
        maj=r%12 in ([5,0,7,4],[5,0,10,9],[0,7,2,11])[k]
        scale=[0,2,4 if maj else 3,5,7,9 if maj else 8,11 if maj else 10,12]
        for pitch in (0,scale[2],7,scale[6]):
            mix(b,chord(r+12+pitch,beat*4.15,'pad'),.1)
        for j in range(8):
            at=b+j*.5+(.067 if j%2 and k==1 else 0)
            if j in ([0,4,7],[0,3,5],[0,2,4,6])[k] and bar not in (15,24):mix(at,drums('kick'),.76)
            if j in (2,6):mix(at,drums('rim'),.41)
            mix(at,drums('hat' if j!=7 or bar%2 else 'open'),.12 if j%2 else .06)
            if bar in (15,24): continue
            if j in ([0,2,3,5,6],[0,3,6],[1,3,5,7])[k]:
                mix(at,chord(r-12+(12 if j==3 or j==5 else 0),beat*.71,'bass'),.39)
            if bar%8<2 and j%3:continue
            if j in (1,5) and bar%4!=3:continue
            p=r+24+scale[mel[(j+bar//4)%8]]+(12 if bar>23 and j%3==0 else 0)
            sig=chord(p,beat*1.4,'bell' if k==1 or j%3==0 else 'pluck')
            mix(at,sig,.16); mix(at+.75,sig,.054);mix(at+1.5,sig,.026)
        if bar%8==7:
            for j in range(4):mix(b+3+j/4,drums('rim'),.13+.035*j)
    emit('radio'+str(k),out)
for name,f,d in [('tap',830,.09),('cash',624,.6),('reload',1800,.3),('horn',340,.35),('step',120,.12)]:
    t=clock(d)
    if name in ('step','reload'): a=(shaped_noise(t,2 if name=='reload' else 17)*.36)*np.exp(-t*27)
    else:a=(osc(t,f)+.48*osc(t,1.26*f))*.4*np.exp(-t*3/d)
    if name in ('cash','reload'):a+=np.roll(a,len(a)//3)*.7
    emit(name,a*np.minimum(1,(d-t)*55))
for name,f,d in [('punch',90,.24),('gun',130,.43),('shot',80,.72),('crash',68,.7)]:
    t=clock(d)
    a=shaped_noise(t,10 if name in ('punch','crash') else 2)
    a=a*.84*np.exp(-t*6/d)+osc(t,f-22*t)*np.exp(-t*12/d)
    if name in ('shot','gun'):a+=np.roll(a,int(.09*sr))*.18+np.roll(a,int(.165*sr))*.11
    emit(name,a)
t=clock(2)
emit('motor',sum(osc(t,43*n)*.36/n**.7 for n in range(1,11))*(.76+.22*osc(t,21.5))+.035*shaped_noise(t,5))
emit('siren',np.sin(tau*740*t-158*np.cos(np.pi*t))*.38)
emit('rain',.2*shaped_noise(t,3)+.085*shaped_noise(t,13))
