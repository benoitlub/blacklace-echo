"""Rotas Christmas arrangement: original synthesis, traditional 1857 melody."""
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.io.wavfile import write
from pathlib import Path
rng=np.random.default_rng(20261223)
SR=32000; bpm=104; beat=60/bpm; bars=32; duration=bars*4*beat
M=np.zeros((int(duration*SR),2),np.float64)
def add(t,y,amp=.2,pan=0):
    i=round(t*SR); j=(i+np.arange(len(y)))%len(M)
    M[j,0]+=y*amp*np.sqrt((1-pan)/2);M[j,1]+=y*amp*np.sqrt((1+pan)/2)
def freq(n):return 440*2**((n-69)/12)
def note(n,seconds,voice):
    f=freq(n);t=np.arange(round(SR*seconds))/SR
    if voice=='piano':
        y=np.zeros_like(t)
        for k,a,d in [(1,1,1.8),(2,.48,2.4),(3,.24,3.8),(4,.13,5.5),(5,.08,7),(6,.037,10),(7,.025,13)]:
            j=2*np.pi*f*k*np.sqrt(1+.00007*k*k)*t
            y+=a*np.exp(-d*t)*(.68*np.sin(j)+.32*np.sin(j*1.0019+.4*k))
        y*=1-np.exp(-300*t)
        dur=seconds; y*=np.clip((dur-t)/.10,0,1)
        return y*.52
    if voice=='bass':
        y=(np.sin(2*np.pi*f*t)+.25*np.sin(4*np.pi*f*t)+.11*np.sin(6*np.pi*f*t)+.06*np.sin(8*np.pi*f*t))*np.exp(-2.2*t)
        y*=1-np.exp(-65*t);y*=np.clip((seconds-t)/.075,0,1);return y
    if voice=='bell':
        y=sum(a*np.sin(2*np.pi*f*r*t+phase)*np.exp(-d*t) for a,r,d,phase in [(1,1,7,0),(.32,2.01,12,.1),(.2,2.74,16,.4),(.16,4.05,19,.3)])
        return y*(1-np.exp(-320*t))
def dry_noise(seconds,low,high,decay):
    t=np.arange(round(SR*seconds))/SR
    noise=sosfilt(butter(2,[low,high],btype='bandpass',fs=SR,output='sos'),rng.normal(0,1,len(t)))
    return noise*np.exp(-decay*t)*(1-np.exp(-95*t))
# C major refrain of Jingle Bells, James Lord Pierpont (1857), instrumental arrangement.
mel=[
[(0,64,.55),(1,64,.55),(2,64,1.66)],
[(0,64,.55),(1,64,.55),(2,64,1.65)],
[(0,64,.55),(1,67,.62),(2,60,.75),(3,62,.7)],
[(0,64,3.3)],
[(0,65,.65),(1,65,.65),(2,65,.65),(3,65,.65)],
[(0,65,.65),(1,64,.65),(2,64,.55),(2.66,64,.29)],
[(0,64,.55),(1,62,.58),(2,62,.58),(2.66,64,.28),(3,62,.55)],
[(0,67,3.0)],
[(0,64,.55),(1,64,.55),(2,64,1.7)],
[(0,64,.55),(1,64,.55),(2,64,1.7)],
[(0,64,.55),(1,67,.6),(2,60,.7),(3,62,.7)],
[(0,64,3.2)],
[(0,65,.55),(1,65,.55),(2,65,.55),(3,65,.55)],
[(0,65,.55),(1,64,.55),(2,64,.55),(2.66,64,.29)],
[(0,67,.55),(1,67,.55),(2,65,.55),(3,62,.55)],
[(0,60,2.7)]
]
# root, compact jazz voicing, walking bass. Split chords every two beats.
harm=[
(36,[55,59,64,69],[36,40,43,47]),(33,[55,59,60,64],[33,36,40,42]),
(38,[53,57,60,64],[38,41,43,47]),(36,[55,57,64,69],[36,40,43,40]),
(41,[52,57,60,64],[41,45,48,50]),(41,[53,56,60,62],[41,44,43,40]),
(36,[52,55,59,64],[36,40,33,37]),(38,[53,60,62,69],[38,41,43,47]),
(36,[55,59,64,69],[36,40,43,47]),(40,[55,59,62,66],[40,43,33,37]),
(38,[53,57,60,64],[38,41,43,47]),(36,[55,57,64,69],[36,40,43,40]),
(41,[52,57,60,64],[41,45,42,45]),(36,[52,55,59,64],[40,43,33,37]),
(38,[53,57,60,64],[38,41,43,47]),(36,[52,55,57,64],[36,40,43,47])]
alt={2:[53,59,62,65],5:[53,56,60,62],6:[55,58,61,64],7:[53,59,62,65],9:[55,58,61,64],10:[53,59,62,65],12:[53,57,60,63],13:[55,58,61,64],14:[53,59,62,65],15:[53,59,62,65]}
for bar in range(bars):
    i=bar%16;start=bar*4*beat;variant=bar//16;root,voicing,walking=harm[i]
    for j,key in enumerate(walking):
        add(start+j*beat+rng.uniform(-.007,.007),note(key,.52,'bass'),.265+rng.uniform(-.035,.035),-.08)
    for pos,chord in [(0.66,voicing),(2.66,alt.get(i,voicing))]:
        for k,key in enumerate(chord):
            add(start+pos*beat+k*.009,note(key,.98,'piano'),.071, -.28+k*.14)
    for pos,key,length in mel[i]:
        add(start+pos*beat+rng.uniform(-.009,.009),note(key+.0,min(2.4,length*beat+.25),'piano'),.32 if variant==0 else .30,.12)
        if variant==1 and pos in (0,2):
            add(start+pos*beat+.012,note(key+12,.8,'bell'),.075,.26)
    # brushes and light sleigh bells, never a dominant beat
    for j in range(4):
        add(start+j*beat,dry_noise(.24,900,4500,14),.031 if j in (1,3) else .017,.26)
        add(start+(j+.66)*beat,dry_noise(.13,3000,9500,24),.012,.38)
        add(start+(j+.66)*beat,note(91+(j%2)*2,.19,'bell'),.012,.4)
    if i in (3,7,11,15):
        add(start+3.33*beat,note(72 if i!=7 else 71,.37,'piano'),.11,.12)
# Compact plaza reflections; wrap-around delay keeps the loop continuous.
dry=M.copy()
for delay,amount in [(.041,.10),(.078,.08),(.127,.055),(.186,.04),(.239,.026)]:
    M+=np.roll(dry[:,::-1],round(SR*delay),axis=0)*amount
# Soft saturation, peak reserve, no foreign audio or samples.
M=np.tanh(M*1.05);M*=.78/max(np.max(np.abs(M)),1e-8)
write(Path(__file__).with_name('rotas-noel.wav'),SR,np.int16(M*32767))
print('seconds',duration,'rms',20*np.log10(np.sqrt(np.mean(M*M))),'peak',np.max(np.abs(M)))
