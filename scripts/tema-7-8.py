# CHI6 · renders public/chi/tema-7-8.mp3, the theme behind «Suona» on /chi/oltre/ (spec docs/spec/CHI6-seconda-pagina.md,
# findings of 2026-12-29). Four bars of 7/8 grown from the bar on the page: theme, sequence, inversion, retrograde, all in
# its rhythm (RT/LT and the first line of RH/LH must match src/lib/chi/pentagramma.ts; tests/pentagramma.test.ts checks).
# Theremin on the top line, vibraphone below, programmed breaks, pad, pulse and sub bass. All synthesised: no samples.
# Run: pip install numpy scipy, then python3 scripts/tema-7-8.py (needs ffmpeg). Not part of the build.
import numpy as np, subprocess, os
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR=44100; BPM=105; E8=60/BPM; S16=E8/2; BAR=14*S16; LOOP=4*BAR; N=int(round(LOOP*SR))
rng=np.random.default_rng(65)
SEMI=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def midi(p):
    a=0; q=p[1:]
    if q[0] in '#b': a=1 if q[0]=='#' else -1; q=q[1:]
    return 12*(int(q)+1)+SEMI[p[0]]+a
hz=lambda m:440*2**((m-69)/12)
RT=[(0,3),(3,.5),(3.5,.5),(4,2),(6,1),(7,1),(8,.5),(8.5,.5),(9,2),(11,1),(12,1),(13,1)]
LT=[(0,2),(2,2),(4,2),(6,1),(7,1),(8,2),(10,1),(11,1),(12,1),(13,1)]
RH=["A4 F4|C5 A4|D5 Bb4|F5 D5|D5 Bb4 F4|C5 G4|Bb4 G4|C5 A4|D5 Bb4 G4|F5 C5 A4|E5 A4|C#5 G4",      # 1 theme
    "C5 A4|E5 C5|F5 D5|A5 F5|F5 D5 A4|E5 C5|D5 Bb4|E5 C5|F5 D5 Bb4|A5 E5 C5|G5 C5|E5 Bb4",          # 2 sequence, a third up, F major
    "A5 F5|F5 D5|E5 C5|C5 A4|E5 C5 A4|F5 C5|G5 C5|F5 C5|E5 C5 G4|C5 A4 E4|D5 Bb4|F5 D5",            # 3 inversion
    "C#5 G4|E5 A4|F5 A4|D5 F4|C5 A4 F4|Bb4 G4|C5 A4|D5 Bb4|F5 D5 Bb4|D5 Bb4 G4|C5 G4|A4 E4"]        # 4 retrograde
LH=["D2|C4 A3 F3|A3 F3 Bb2|A3 F3 D3|E3 A2|G2|A3 F3 D3 Bb2|A2|G3 E3 D3|G3 E3 C#3",
    "F2|E4 C4 A3|C4 A3 D3|C4 A3 F3|G3 C3|Bb2|C4 A3 F3 D3|C3|Bb3 G3 F3|Bb3 G3 E3",
    "Bb2|D4 A3 F3|A3 F3 A2|C4 A3 F3|F3 A2|C3|C4 Bb3 G3 E3|A2|Bb3 G3 D3|Bb3 F3 D3",
    "A2|G3 E3 C#3|A3 F3 D3|A3 F3 C3|D3 Bb2|F2|A3 F3 D3 Bb2|G2|E3 D3 A2|G3 C#3 A2"]
RH=[[c.split() for c in b.split('|')] for b in RH]; LH=[[c.split() for c in b.split('|')] for b in LH]
for b in range(4):
    assert [len(c) for c in RH[b]]==[len(c) for c in RH[0]] and [len(c) for c in LH[b]]==[len(c) for c in LH[0]], b
PED=[0,4,7,8,11,14]
def events():
    for b in range(4):
        for hand,T,H in (('r',RT,RH[b]),('l',LT,LH[b])):
            for (at,d),ch in zip(T,H):
                lift=next(p for p in PED if p>at)
                for i,p in enumerate(ch):
                    beat=1 if at==0 else .92 if at in(4,8) else .82 if at%2==0 else .74
                    yield dict(t=(b*14+at)*S16,dur=d*S16,ring=max(d,lift-at)*S16,m=midi(p),hand=hand,top=hand=='r' and i==0,beat=beat,bar=b,at=at)
def bp(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo,'hp',fs=SR,output='sos'),x)
    if hi: x=sosfilt(butter(o,min(hi,20000),'lp',fs=SR,output='sos'),x)
    return x
def env_end(n,r=.03): e=np.ones(n);k=int(r*SR);e[-k:]=np.linspace(1,0,k)**2;return e
# --- instruments: one note, mono
def vibes(m,ring,v):
    f=hz(m);n=int((ring+.9)*SR);t=np.arange(n)/SR
    y=np.exp(-t/1.5)*np.sin(2*np.pi*f*t)+.28*v*np.exp(-t/.35)*np.sin(2*np.pi*4*f*t)+.10*v*np.exp(-t/.07)*np.sin(2*np.pi*9.9*f*t)
    y*=(1+.18*np.sin(2*np.pi*5.2*t))*(1-np.exp(-t/.0015)); r=int(ring*SR); y[r:]*=np.exp(-np.arange(n-r)/(SR*.3)); return y/np.abs(y).max()*env_end(n)
def add(buf,x,t,pan=0,g=1):
    """circular, so the loop has no seam"""
    i=(int(round(t*SR))+np.arange(len(x)))%N; th=(pan+1)*np.pi/4
    np.add.at(buf[0],i,x*g*np.cos(th)); np.add.at(buf[1],i,x*g*np.sin(th))
def ccirc(x,ir):
    k=len(ir); K=int(np.ceil(k/N)); w=np.zeros(N*K); w[:k]=ir; w=w.reshape(K,N).sum(0)
    return np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(w),N)
def room(sec,lo,hi,seed):
    r=np.random.default_rng(seed);n=int(sec*3*SR);return bp(r.normal(size=n)*np.exp(-np.arange(n)/SR/sec*2.3)*np.minimum(1,np.arange(n)/(SR*.012)),lo,hi)
def reverb(x,sec=2.2,lo=250,hi=6500,wet=.2):
    out=[]
    for c in(0,1):
        ir=room(sec,lo,hi,40+c); ir/=np.sqrt((ir**2).sum()); out.append(x[c]+wet*ccirc(x[c],ir))
    return np.array(out)
def delay(x,sec,fb=.42,wet=.28,hi=3200):
    out=x.copy(); d=x[::-1].copy(); g=wet
    for k in range(1,6): d=np.array([bp(np.roll(c,int(sec*SR)),180,hi,1) for c in d])[::-1]; out+=g*d; g*=fb
    return out
def circ(f,x): return np.array([f(np.concatenate([c,c]))[N:] for c in x])   # filter settled on the previous lap
def lead(inst):
    b=np.zeros((2,N))
    for e in events():
        v=e['beat']*(1 if e['top'] else .55 if e['hand']=='r' else .48)
        add(b,inst(e['m'],e['ring'] if e['hand']=='l' or e['dur']<2*S16 else e['dur']*1.1,v),e['t']+rng.uniform(0,.004)+(0 if e['top'] else .006),.12 if e['hand']=='r' else -.22,v)
    return reverb(delay(b,3*S16/2,.35,.2),2.8,wet=.24)
# --- drums. A bar is 28 thirty-seconds; numbers may be fractional (64ths, 128ths)
def kick(v=1):
    t=np.arange(int(.32*SR))/SR; f=46+150*np.exp(-t/.018)+40*np.exp(-t/.06); return v*np.tanh(2.2*(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.13)+.35*np.exp(-t/.0025)*rng.normal(size=len(t))))*env_end(len(t))
SNARE='pieno'
def snare(v=1,p=1,L=.2):
    """Tuned shell first (two modes falling onto their pitch), stick crack, then the wires: short, band-limited, under the shell."""
    dry=SNARE=='secco'; k=L/.2; n=int((.16 if dry else .30)*k*SR); t=np.arange(n)/SR
    f0=(212 if dry else 178)*p; f=f0*(1+(1.1 if dry else .75)*np.exp(-t/.011)); ph=2*np.pi*np.cumsum(f)/SR
    shell=np.sin(ph)*np.exp(-t/((.045 if dry else .085)*k))+.55*np.sin(1.593*ph+.4)*np.exp(-t/((.028 if dry else .05)*k))+.22*np.sin(2.14*ph)*np.exp(-t/(.03*k))
    crack=bp(rng.normal(size=n),700,3200)*np.exp(-t/.0045)
    w=rng.normal(size=n); w=bp(w,900*p,7000 if dry else 6200,2); d=int(SR/(f0*2.02)); w=w+.55*np.concatenate([np.zeros(d),w[:-d]])   # wires rattle with the shell
    wires=w*(.65*np.exp(-t/(.02*k))+.35*np.exp(-t/((.035 if dry else .07)*k)))*(1-np.exp(-t/.0015))
    x=np.tanh(1.9*(1.0*shell+1.1*crack+(1.25 if dry else 1.35)*wires)); return v*x/np.abs(x).max()*env_end(n,.012)
def hat(v=1,d=.028):
    t=np.arange(int(d*6*SR))/SR; s=sum(np.sign(np.sin(2*np.pi*f*t+k)) for k,f in enumerate((3170,4211,5333,6427,7919))); return v*bp(.12*s+.35*rng.normal(size=len(t)),7000,15000)*np.exp(-t/d)*env_end(len(t),.005)
def crush(x,hold,bits=5): y=x[(np.arange(len(x))//hold)*hold]; q=2**bits; return np.round(y*q)/q
BEAT=[ # kick, snare, ghost snare, closed hat, open hat, stutters (start, length, hits, kind, pitch from→to)
 dict(k=[0,6,10,17,19],s=[4,12,22],g=[7,9,15,25],h=[0,2,3,6,8,10,11,14,16,18,20,21,24,26],o=[13],r=[(26,2,6,'s',1,1.5)]),
 dict(k=[0,3,8,11,18,24],s=[4,14,20],g=[6,9,13,17,23],h=[0,1,2,5,8,10,12,15,16,18,19,22,24],o=[7],r=[(21,1,4,'h',1,1),(25,3,12,'s',1.6,.7)]),
 dict(k=[0,2,9,13,16,21,23],s=[5,12,20],g=[3,7,10,18,26],h=[0,3,4,6,8,10,11,14,17,18,22,24,25],o=[27],r=[(14,2,8,'k',1,1),(18.5,1,3,'s',1.2,1.2)]),
 dict(k=[0,10,13,16],s=[4,7,12,18],g=[2,9,15],h=[0,2,5,6,8,11,14,16,17],o=[3],r=[(20,2,3,'s',.8,.9),(22,2,5,'s',.95,1.15),(24,2.5,12,'s',1.2,2.1)])]  # rush, then a hole before the loop
def theremin():
    """One continuous voice for the top line: glides into every note, vibrato that opens on the long ones, never a hard attack."""
    ev=[e for e in events() if e['top']]; M=N*2; mt=np.zeros(M); am=np.zeros(M); vib=np.zeros(M)
    seq=[(e['t']+l*LOOP,e) for l in(0,1) for e in ev]; prev=seq[len(ev)-1][1]['m']
    for i,(t,e) in enumerate(seq):
        a=int(t*SR); z=int(seq[i+1][0]*SR) if i+1<len(seq) else M; n=z-a; u=np.arange(n)/SR; gl=min(.055,.32*n/SR); last=prev
        mt[a:z]=e['m']+(last-e['m'])*np.exp(-u/(gl/2.6)); prev=e['m']
        dip=.45 if last==e['m'] else .72; lev=(.80+.2*e['beat'])*(1 if e['dur']>=1.5*S16 else .92)
        body=lev*(1+.14*np.sin(np.pi*np.minimum(1,u/(n/SR)))); am[a:z]=body*(1-(1-dip)*np.exp(-u/.022))*(1-.22*np.clip((u-(n/SR-.05))/.05,0,1))
        vib[a:z]=np.clip((u-.10)/.22,0,1)
    k=int(.006*SR); sm=lambda x:np.convolve(np.pad(x,(k,k),'wrap'),np.ones(2*k+1)/(2*k+1),'valid'); am=sm(am); vib=sm(sm(vib)); mt=sm(mt)
    t=np.arange(M)/SR; rate=round(5.6*LOOP)/LOOP; drift=.05*np.sin(2*np.pi*3*t/LOOP)+.03*np.sin(2*np.pi*7*t/LOOP+1)
    f=hz(mt+drift+.34*vib*np.sin(2*np.pi*rate*t)); c=f[N:].sum()/SR; f*=round(c)/c; ph=2*np.pi*np.cumsum(f)/SR   # whole cycles per lap: no click at the seam
    y=sum(g*np.sin(h*ph+q) for h,g,q in((1,1,0),(2,.42,.5),(3,.20,1.1),(4,.085,.2),(5,.04,.9),(6,.018,0)))*am*(1+.05*vib*np.sin(2*np.pi*rate*t+.6))
    y=y+.35*bp(y,650,1500,1); y=y[N:]
    return y
def lead_theremin():
    v=np.zeros((2,N))
    for e in events():
        if e['top']: add(v,vibes(e['m'],e['ring'],.5),e['t'],.05,.16); continue   # a trace of mallet marks each onset
        g=.62 if e['hand']=='r' else .55; add(v,vibes(e['m'],e['ring'],e['beat']),e['t']+.004,.25 if e['hand']=='r' else -.3,g*e['beat'])
    v=reverb(delay(v,3*S16/2,.3,.14),2.6,wet=.22); y=theremin(); th=np.array([y,y])*.72
    return th,v
def drums():
    b=np.zeros((2,N)); ks=[]
    for i,p in enumerate(BEAT):
        T=lambda s:i*BAR+s*S16/2
        for s in p['k']: add(b,kick(1 if s in(0,16) else .86),T(s),0,.8); ks.append(T(s))
        for s in p['s']: add(b,snare(1),T(s)+.004,.04,1.0)
        for s in p['g']: add(b,snare(1,1.15,.09),T(s)+rng.uniform(0,.007),-.15,.24+.12*rng.random())
        for s in p['h']: add(b,hat(1,.02+.02*rng.random()),T(s)+rng.uniform(0,.004),.3,.34+.16*(s%4==0)+.08*rng.random())
        for s in p['o']: add(b,hat(1,.09),T(s),.3,.38)
        for s,l,n,kind,p0,p1 in p['r']:
            for j in range(n):
                u=j/max(1,n-1); L=l/n*S16/2; q=p0*(p1/p0)**u
                x=snare(1,q,min(.12,L*1.5)) if kind=='s' else hat(1,.012) if kind=='h' else crush(kick(1)[:int(L*1.2*SR)],18)*np.linspace(1,0,int(L*1.2*SR))
                if j%3==1 or kind=='h': x=crush(x,int(6+10*u),4)
                add(b,x,T(s+l*j/n),np.sin(j*1.9)*.6,(.26+.3*u) if kind!='h' else .22)
    c=np.array([np.tanh(1.6*x)/1.25 for x in b]); return reverb(c,.5,300,9000,.10),ks
# --- synths: sub bass, wide pad, quiet pulse; ducked by the kick and by the melody
def saw(f,n,ph):  # band-limited
    t=np.arange(n)/SR; K=int(min(24,7000//f)); return sum(np.sin(2*np.pi*f*k*t+ph*k)/k for k in range(1,K+1))*.6
SPAN=[(0,4,(0,1)),(4,4,(2,3)),(8,3,(5,6)),(11,3,(8,9))]
def synth(ks,ld):
    pad=np.zeros((2,N)); sub=np.zeros((2,N)); arp=np.zeros((2,N))
    for b in range(4):
        for (at,l,idx) in SPAN:
            ps=sorted({midi(p) for i in idx for p in LH[b][i]}); t0=(b*14+at)*S16; d=l*S16
            for m in {48+p%12 for p in ps}:
                n=int((d+.7)*SR)
                for det,pan in((-7,-.8),(6,.8),(0,0)):
                    x=saw(hz(m)*2**(det/1200),n,rng.uniform(0,6)); e=np.minimum(1,np.arange(n)/(SR*.35)); r=int(d*SR); e[r:]*=np.linspace(1,0,n-r)**1.5
                    add(pad,x*e,t0,pan,.10)
        for at,l,j in((0,4,0),(4,3,2),(7,1,4),(8,3,5),(11,1,7),(12,2,8)):
            m=min(midi(p) for p in LH[b][j]); 
            if at==12: m=midi({0:'A2',1:'C3',2:'Bb2',3:'A2'}[b])
            while m>41: m-=12
            n=int(l*S16*SR*.96); t=np.arange(n)/SR; x=np.tanh(1.7*np.sin(2*np.pi*hz(m)*t)+.35*np.sin(4*np.pi*hz(m)*t)); e=np.minimum(1,t/.012)*np.minimum(1,(n/SR-t)/.04); add(sub,x*e,(b*14+at)*S16,0,.34)
        for s in range(14):   # pulse on chord tones an octave above the pad, off the melody's onsets
            if s in(0,3,4,9) : continue
            idx=next(i for a,l,i in SPAN if a<=s<a+l); ps=sorted({60+midi(p)%12 for i in idx for p in LH[b][i]}); m=ps[(s*3+b)%len(ps)]
            n=int(.2*SR);t=np.arange(n)/SR; add(arp,bp(np.sign(np.sin(2*np.pi*hz(m)*t)),200,1500)*np.exp(-t/.06)*env_end(n),(b*14+s)*S16,.7*(-1)**s,.10)
    lfo=.5-.5*np.cos(2*np.pi*np.arange(N)/N); lo=circ(lambda c:bp(c,150,480),pad); hi=circ(lambda c:bp(c,150,1500),pad); pad=reverb(lo*(1-.6*lfo)+hi*.6*lfo,3,200,5000,.35)
    arp=delay(arp,S16*1.5,.5,.4)
    duck=np.ones(N)
    for t in ks: i=(int(t*SR)+np.arange(int(.28*SR)))%N; duck[i]=np.minimum(duck[i],.35+.65*np.linspace(0,1,len(i))**.8)
    a=np.abs(ld).max(0); e=lfilter([.0006],[1,-.9994],np.concatenate([a,a]))[N:]; mel=1-.35*e/e.max()
    return 1.7*(pad+arp)*mel*(.45+.55*duck)+.75*sub*duck
def write(name,x,q=None):
    x=np.clip(x,-1,1); p=f'{OUT}/{name}'
    subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-',*(q or []),p],input=x.T.astype(np.float32).tobytes(),check=True)
rms=lambda x:np.sqrt((x**2).mean())
def midband(x): return 20*np.log10(rms(circ(lambda c:bp(c,350,3000),x)))
if __name__=='__main__':
    OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','chi'); os.makedirs(OUT,exist_ok=True)
    lim=lambda x:np.where(np.abs(x)>.7,np.sign(x)*(.7+.25*np.tanh((np.abs(x)-.7)/.25)),x)
    DR={}
    for SNARE in('pieno','secco'):
        rng=np.random.default_rng(65); d,ks=drums(); DR[SNARE]=d*.115/rms(d)
    th,vb=lead_theremin(); vb*=.075/rms(vb); th*=.10/rms(th); th=reverb(delay(th,3*S16/2,.3,.16,2600),2.6,wet=.24)
    L={'theremin':th+vb,'vibrafono':(lambda x:x*.125/rms(x))(lead(vibes))}
    Y=synth(ks,L['theremin']); Y*=.075/rms(Y); G=min(1,min(.95/np.abs(L[k]+DR[d]+Y).max() for k in L for d in DR)*1.25)
    print('G',round(G,2),'theremin over its vibraphone %.1f dB'%(midband(th)-midband(vb)))
    for k in L: print(k,'vs synth %.1f dB, vs drums %s'%(midband(L[k])-midband(Y),[round(float(midband(L[k])-midband(DR[d])),1) for d in DR]),'peak %.2f'%np.abs(G*(L[k]+DR['pieno']+Y)).max())
    D=DR['pieno']
    pad=int(.1*SR); x=G*(L['theremin']+D+Y)   # 0.1 s of the neighbouring laps at both ends: the page loops 0.1 → 16.1 s
    x=lim(x); write('tema-7-8.mp3',np.concatenate([x[:,-pad:],x,x[:,:pad]],1),['-b:a','160k'])
