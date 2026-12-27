"""Original, sample-free roots/dub instrumental. No external recordings or melodies."""
import numpy as np
from scipy import signal
from scipy.io.wavfile import write
from pathlib import Path
SR=44100
BPM=78
BT=60/BPM
BARS=16
N=round(BARS*4*BT*SR)
rng=np.random.default_rng(20261228)
mix=np.zeros((N,2),dtype=np.float64)
guitar=np.zeros_like(mix); organ=np.zeros_like(mix); percussion=np.zeros_like(mix)
def place(bus,x,beat,pan=0,level=1):
    at=round(beat*BT*SR)%N
    g=np.sqrt(np.array([(1-pan)/2,(1+pan)/2]))*level
    end=min(len(x),N-at)
    bus[at:at+end]+=x[:end,None]*g
    if end<len(x):bus[:len(x)-end]+=x[end:,None]*g
def env(t,attack=.006,decay=.18,release=.03):
    return np.minimum(t/attack,1)*np.exp(-t/decay)*np.minimum((t[-1]-t)/release,1).clip(0,1)
def hz(m): return 440*2**((m-69)/12)
def note(m,d,kind):
    t=np.arange(round(SR*d))/SR; f=hz(m); p=2*np.pi*f*t
    if kind=='bass':
        # soft finger-like pluck with fundamental and a couple of decaying harmonics
        x=np.sin(p)+.31*np.sin(2*p)*np.exp(-t*5)+.095*np.sin(3*p)*np.exp(-t*10)
        return x*env(t,.009,.42,.045)
    if kind=='guitar':
        # short muted string, independent phase and per-note harmonic damping
        x=np.zeros_like(t)
        for k in range(1,12):
            x+=np.sin(k*p+rng.uniform(-.17,.17))*np.exp(-t*(8+3*k))/(k**.85)
        pick=signal.sosfilt(signal.butter(2,[900,4700],btype='bandpass',fs=SR,output='sos'),rng.normal(size=len(t)))
        return (x*.47+pick*.055*np.exp(-t*90))*env(t,.003,.12,.02)
    # organ bubble, a restrained synthetic drawbar sound
    return (np.sin(p)+.36*np.sin(2*p)+.14*np.sin(3*p)+.1*np.sin(4*p))*.56*env(t,.014,.21,.03)
def noise(d,f1,f2):
    t=np.arange(round(d*SR))/SR
    return t,signal.sosfilt(signal.butter(2,[f1,f2],btype='bandpass',fs=SR,output='sos'),rng.normal(size=len(t)))
def kick():
    t=np.arange(round(.3*SR))/SR
    phase=2*np.pi*(44*t+34*(1-np.exp(-t*34))/34)
    return (np.sin(phase)+.17*np.sin(phase*2))*env(t,.003,.075,.025)
def rim():
    t,n=noise(.19,1600,7900)
    return (.43*np.sin(2*np.pi*965*t)*np.exp(-t*85)+.22*np.sin(2*np.pi*1731*t)*np.exp(-t*72)+n*.53*np.exp(-t*36))*env(t,.001,.12,.013)
def hat(opened=False):
    t,n=noise(.16 if opened else .075,6500,13500)
    return n*env(t,.001,.048 if opened else .017,.01)
# Dorian harmonic palette, newly arranged. Root/fifth/stepwise bass variations.
chords=[(45,[55,59,60,64]),(50,[54,57,60,64]),(43,[54,55,59,62]),(40,[55,59,62,64]),
        (45,[55,59,60,64]),(50,[55,57,60,64]),(43,[52,55,59,62]),(40,[55,59,62,66])]
for b in range(BARS):
    root,voicing=chords[b%len(chords)]; off=b*4
    # one-drop drum at beat three plus sparse syncopated kick pickups
    place(percussion,kick(),off+2,0,.37);place(percussion,rim(),off+2+.006,.04,.32)
    if b%4 in (1,3):place(percussion,kick(),off+3.46,0,.16)
    for k in range(8):
        swing=.035 if k%2 else 0
        place(percussion,hat(k==7 and b%2==1),off+k*.5+swing,-.28,.085*(1 if k%2 else .65))
    if b%4 in (2,3):
        t,n=noise(.095,1200,4800);place(percussion,n*env(t,.002,.023,.015),off+3.27,.45,.045)
    # Guitar offbeats, short upstrokes. Small velocity variations humanize.
    for beat in [.52,1.52,2.52,3.52]:
        if beat>3 and b in (3,7,11,15): continue
        v=.083*(.82+.30*rng.random())
        for j,m in enumerate(voicing):place(guitar,note(m,.17,'guitar'),off+beat+j*.007,-.44,v)
    # organ bubble opposite hand, never plays a recognizable melodic hook
    vv=voicing[1:]
    for beat in [.23,1.25,2.23,3.25]:
        if b%4==3 and beat>3:continue
        for j,m in enumerate(vv):place(organ,note(m,.19,'organ'),off+beat,.39,.035)
    bass=[(0,root,.70),(.88,root+12,.28),(1.37,root+7,.36),(2.07,root,.60),(3.00,root+3 if b%2==0 else root+7,.30)]
    if b%4==3: bass=[(0,root,.84),(1.48,root+7,.32),(2.08,root,.57),(3.49,chords[(b+1)%len(chords)][0]-2,.28)]
    for beat,m,d in bass:place(mix,note(m,d*BT,'bass'),off+beat,0,.24)
# Stereo circular delays: tails wrap exactly into the same loop. No samples.
def echo(bus,delays):
    out=bus.copy()
    for beats,gain,cross in delays:
        source=bus[:,::-1] if cross else bus
        filtered=signal.sosfilt(signal.butter(2,3400,fs=SR,output='sos'),source,axis=0)
        out+=np.roll(filtered,round(beats*BT*SR),axis=0)*gain
    return out
mix+=percussion+echo(guitar,[(.75,.22,True),(1.5,.105,False),(2.25,.04,True)])+echo(organ,[(.5,.16,True),(1,.075,False)])
# Very gentle saturation and center-safe stereo; circular high-pass removes DC.
mix=np.tanh(1.05*mix)
mix-=mix.mean(axis=0)
peak=np.max(np.abs(mix));mix*=.88/peak
out=Path(__file__).parent/'feuchroll-roots-original.wav'
write(out,SR,np.int16(np.clip(mix,-1,1)*32767))
print(f'{N/SR:.3f}s | {BPM} BPM | peak {np.max(np.abs(mix)):.3f} | rms {20*np.log10(np.sqrt(np.mean(mix**2))):.2f} dBFS | loop seam {np.max(abs(mix[0]-mix[-1])):.5f}')
