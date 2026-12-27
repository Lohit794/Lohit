"""Breaktide Overdrive original 26-second score and effects mix. Run from project root."""
from pathlib import Path
import numpy as np
from scipy import signal

rate = 48000
n = rate * 26
tau = np.pi * 2
rng = np.random.default_rng(4837)
music, room, bass, drums, action = [np.zeros((n, 2)) for _ in range(5)]
s = np.sin


def time(d):
    return np.arange(round(rate * d)) / rate


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def osc(f, t, phase=0):
    return s(tau*f*t+phase)


def noise(t, lo, hi):
    filt = signal.butter(3, (lo, hi), 'bandpass', fs=rate, output='sos')
    y = signal.sosfilt(filt, rng.normal(size=t.size))
    return y / (np.std(y)+1e-6)


def env(t, attack, release):
    return np.clip(np.minimum(t/attack, (t[-1]-t)/release), 0, 1)


def add(target, sec, y, vol, pan=0.0):
    start = round(rate*sec)
    i, j = max(0, -start), min(len(y), n-start)
    if i >= j:
        return
    x = y[i:j] * vol
    p = np.clip(pan, -1, 1)
    if np.ndim(p):
        p = p[i:j]
    target[start+i:start+j, 0] += x*np.sqrt(1-p)
    target[start+i:start+j, 1] += x*np.sqrt(1+p)


def kick(at, strength=1):
    t = time(.48)
    p = tau*(47*t+1.23*(1-np.exp(-83*t))+.65*(1-np.exp(-20*t)))
    boom = np.tanh(1.67*s(p)) * np.exp(-8.5*t)
    click = noise(t, 1200, 7000)*np.exp(-242*t)
    add(drums, at, env(t,.0005,.09)*(.72*boom+.24*click), strength)


def snare(at, vol=1):
    t = time(.34)
    ring = s(tau*(184*t+.56*(1-np.exp(-84*t)))) + .27*osc(321,t)
    y = ring*np.exp(-25*t)*.39 + noise(t, 850, 8200)*np.exp(-16*t)*.32
    add(drums, at, y*env(t,.001,.04), vol)
    for p in (-.5,.5):
        add(room, at+.009+.007*p, noise(t,1300,5300)*np.exp(-14*t)*env(t,.002,.025), .14*vol,p)


def hat(at, vol, pan, opened=False):
    t = time(.32 if opened else .105)
    hiss = noise(t, 5800, 14800)*np.exp(-(13 if opened else 55)*t)
    add(drums, at, hiss*env(t,.001,.03), vol,pan)


def sub(at, midi, length=.22, weight=1):
    # Detuned mid-bass with a clean, mono fundamental for the low end.
    t = time(length)
    f = hz(midi)
    p = tau*(f*t + .056*(1-np.exp(-110*t)))
    bite = s(2*p)+.53*s(3*p)+.23*s(5*p)+.23*s(4.018*p)
    y = .36*s(p)+.22*np.tanh(bite*2.1)+.10*s(p*2.01)
    add(bass, at, y*env(t,.011,min(length*.28,.078)), weight)


def pluck(at, m, vol, p, length=.53):
    t = time(length)
    f = hz(m)
    w = osc(f,t, 1.54*osc(2*f,t)*np.exp(-23*t))
    y = (.56*w+.37*osc(f*1.005,t)+.27*osc(2.001*f,t)+.25*osc(f*.5,t))
    add(room, at, y*np.exp(-6.5*t)*env(t,.004,.075), vol,p)


def chord(at, notes, d, level, hard=False):
    t = time(d)
    for k,m in enumerate(notes):
        for p in (-.72,.72):
            f = hz(m)*(1+p*rng.uniform(.0015,.007))
            phase = rng.uniform(0,tau)
            v = tau*f*t + phase + .095*osc(3.+k*.12,t)
            body = s(v)+.48*s(2*v)+.29*s(3*v)+.21*s(4*v)+.12*s(6*v)
            if hard:
                body = np.tanh(1.8*body) + .22*s(5*v)
            swell = env(t, .027 if hard else .36, min(.78,d*.5))
            shape = (.45+.55*np.exp(-t*2.5)) if hard else (.7+.26*t/d)
            add(music, at, body*swell*shape, level, p)


def rush(at, duration, amp, side=1):
    t = time(duration)
    x = t/duration
    wave = np.sin(np.pi*x)**1.7
    air = (.20*noise(t,280,3800)+.07*noise(t,5000,12500))*wave
    jet = (.14*noise(t,65,280)+.15*s(tau*(165*t-49*t*x)))*wave
    add(action,at-duration*.58,air+jet,amp,side*(x*1.76-.88))


def hit(at, power):
    t = time(1.66)
    p = tau*(36.7*t+2.23*(1-np.exp(-t*25)))
    low = (s(p)+.34*s(2*p))*np.exp(-3.68*t)
    dust = noise(t,115,1100)*np.exp(-5*t)*.32
    add(action,at,(low+dust)*env(t,.003,.13),power)
    for side in [-.68,.68]:
        air = noise(t,3200,11300)*np.exp(-4.8*t)*env(t,.011,.21)
        add(room,at,air,.108*power,side)


# A rush of air and the paired clicks of rail joints lead into the pulse.
t = time(2.68)
rail = noise(t,75,540)*.097 + noise(t,1100,6200)*.028
rail += (.051*osc(146.83,t)+.025*osc(220,t)+.02*osc(440,t))
add(action,0,rail*env(t,.04,.48),1, .7-.55*t)
for j in range(10):
    for offset,level in [(0,.11),(.068,.07)]:
        t=time(.12)
        clank = (.70*osc(219,t)+.48*osc(890,t)+.5*noise(t,620,4700))
        add(action,j*.25+offset,clank*np.exp(-40*t)*env(t,.0015,.01),level,.41-j*.095)
rush(1.57,1.35,.57,-1)
for j in (0,.5,1,1.5,1.875,2.125):
    sub(j,26,.31 if j<1.8 else .21,.76)
    kick(j,.7)
chord(0,[50,57,62,64],2.61,.032)
for a,m in [(1,69),(1.25,74),(1.875,76),(2.125,77)]:
    pluck(a,m,.16,.48 if m%2==0 else -.5)

# Each musical phrase corresponds to a shot, with a break before each impact.
phrases = [
    (2.5,5,22, [46,53,57,62], [65,69,74,76,77,74,69,65]),
    (5,7.5,26, [50,57,60,65], [62,69,72,77,76,72,69,65]),
    (7.5,9.5,24,[48,55,62,64], [64,67,74,79,76,74,67,64]),
    (9.5,12,26,[50,53,57,64], [62,69,77,74,69,76,77,76]),
    (12,14.5,22,[46,53,57,62],[65,69,74,76,77,74,69,65]),
    (14.5,17,29,[53,57,60,67],[65,72,77,81,79,77,72,69]),
    (17,19.5,24,[48,55,60,64],[67,72,76,79,76,72,69,67]),
    (19.5,21.5,26,[50,53,60,65],[62,69,72,77,81,79,77,74]),
]
for idx,(a,b,root,keys,run) in enumerate(phrases):
    d = b-a
    strong = idx in [3,4,5,6,7]
    chord(a, keys, d+.22, .057 if strong else .049, hard=strong)
    for k in range(round(d*4)):
        when = a+k*.25
        if when >= b-.20 or (a==7.5 and k>=5) or (a==19.5 and k>=5):
            continue
        note = run[k%8]
        pluck(when, note, (.155 if k%3==0 else .095), .38 if k%2 else -.41)
        if strong and k in [2,5,7]:
            pluck(when+.125, note-12, .087, .15)
        hat(when, .066 if k%2 else .035, .42 if k%2 else -.54, k in (3,7))
        if strong or k%2==0:
            hat(when+.125,.032,-.37)
        if k%4 in (0,3) or (strong and k%4==1):
            kick(when,.93 if k%4==0 else .68)
        if k%4==2:
            snare(when,.81 if strong else .65)
        sub(when+.016, root+(12 if k in (3,7) else 0),.223, .74 if k%2 else .86)
    if a in (5,9.5,14.5,17):
        snare(b-.25,.45)
        snare(b-.125,.6)
    if strong:
        chord(a+.75,[keys[0],keys[1],keys[-1]],.56,.082,True)

# Magnetic lift and throw, tower impact, falling debris, drone pass and tram.
for at,duration,level,side in [
        (2.5,.47,.94,1),(5,.60,.78,-1),(5.46,.47,.53,1),(7.38,.82,1,-1),
        (8.25,.42,.62,1),(9.5,.56,1.03,1),(11.2,1.1,.54,-1),
        (12.45,.92,.88,1),(14.5,.62,.95,1),(16.98,.72,.78,-1),
        (18.20,.65,.75,1),(19.5,.52,.88,-1),(21.7,.62,.5,1),(22.54,.68,1.05,1)]:
    rush(at,duration,level,side)
for at,level in [(0,.37),(2.5,.55),(5,.45),(7.32,.38),(9.5,.63),(10.04,.32),
                 (12.7,.6),(14.5,.48),(15.07,.52),(17,.36),(18,.4),(20.1,.64),
                 (21.66,.62),(22.55,.69)]:
    hit(at,level)
t = time(2.02)
hum = s(tau*(137*t+9*t*t))+.46*s(tau*(277*t+18*t*t))
add(action,5.3,hum*env(t,.12,.18)*(.63+.29*osc(6.1,t)),.12,-.38)
for at, m in [(8.39,86),(8.51,81),(8.61,74)]:
    pluck(at,m,.15,-.25)
for at in (9.5,14.5,17,22.5):
    t=time(1.52)
    swell = (noise(t,1450,9400)*.10+.055*s(tau*(146.83*t+48.3*t*t)))
    add(action,at-1.5,swell*(t/1.52)**2*env(t,.21,.055),.79,.1)
# End signature. The bottom note and open fifth decay under the title.
kick(22.55)
chord(22.55,[38,45,50,57,64,65],3.4,.059,True)
chord(22.69,[50,57,62,65,69],3.12,.033)
sub(22.6,26,2.38,.74)
for at,m,p in [(22.56,62,-.3),(22.75,69,.2),(22.94,76,.35),(23.15,77,-.35),(23.34,74,.05)]:
    pluck(at,m,.235,p,1.12)


# Crossed stereo delay and short, diffuse reflections.
for ms, amp in [(187.5,.24),(375,.23),(562.5,.13),(750,.067)]:
    k=round(rate*ms*.001)
    music[k:] += room[:-k,::-1]*amp
music += room
for k, p in [(0,1),(1,0)]:
    t = time(.97)
    impulse = rng.normal(size=t.shape)*np.exp(-6.65*t)*env(t,.031,.125)
    impulse[:int(.012*rate)]=0
    impulse /= np.linalg.norm(impulse)
    wet = signal.fftconvolve(music[:,p]+drums[:,p]*.20+action[:,p]*.35,impulse)[:n]
    music[:,k] += .18*signal.sosfilt(signal.butter(2,(210,6000),'bandpass',fs=rate,output='sos'),wet)

fx = np.fromfile(Path('build/fx.f32'),'<f4')
if fx.size != n:
    raise RuntimeError('Render the entire film first. Expected %d effects samples, got %d.' % (n,fx.size))
# Suppress the interface chime at the start of each scene.
for at in [0,2.5,5,9.5,14.5,17,19.5,22.5]:
    a = round(rate*at)
    b = a+round(.55*rate)
    fx[a:b] *= .085+.915*np.clip((time(.55)-.11)*2.75,0,1)
fx = signal.sosfilt(signal.butter(2,[50,12400],fs=rate,btype='bandpass',output='sos'),fx)
add(action,0,fx, .86, .18*osc(.207,time(26)))

# Bass and pads yield to drum transients.
det = signal.sosfilt(signal.butter(1,9,fs=rate,output='sos'),np.abs(drums[:,0]))
mix = ((music*.93+bass*.82)/(1+det[:,None]*1.63)+.84*drums+action*.86)
mix = signal.sosfilt(signal.butter(2,27,fs=rate,btype='highpass',output='sos'),mix,axis=0)
# Slow level riding leaves the dynamics inside each cut intact.
det = signal.sosfiltfilt(signal.butter(1,.68,fs=rate,output='sos'),np.mean(mix**2,axis=1))
mix *= (.271/np.sqrt(.033+np.maximum(0,det)))[:,None]
mix = .813*np.tanh(mix*1.08)
mix *= env(time(26),.035,.81)[:,None]
mix.astype('<f4').tofile('build/score.f32')
print('Stereo mix RMS and peak dBFS',20*np.log10([np.sqrt(np.mean(mix**2)),np.max(np.abs(mix))]))

