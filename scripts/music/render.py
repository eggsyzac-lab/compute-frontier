#!/usr/bin/env python3
"""Glass Relay • custom offline instrument rack and stereo renderer."""
from pathlib import Path
import argparse
from functools import lru_cache
import os, re, subprocess, time

for key in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS', 'NUMEXPR_NUM_THREADS'):
    os.environ[key] = '1'
import numpy as np
from scipy import signal
from score import SCORE

ROOT=Path(__file__).resolve().parents[2]
SR=48000
TAU=2*np.pi
SINE=np.sin
NOTE={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
SHAPE={'':(0,4,7,12),'6':(0,4,7,9),'7':(0,4,7,10),'9':(0,4,7,14),'m':(0,3,7,12),
       'm7':(0,3,7,10),'m9':(0,3,7,10,14),'s':(0,5,7,12),'ms':(0,2,7,12),'h':(0,3,6,10)}

def pitch(code):
    ltr, accidental, suffix=re.fullmatch('([A-G])([b#]?)(.*)',code).groups()
    return NOTE[ltr]+{'b':-1,'#':1,'':0}[accidental],suffix

def midi(name):
    n,octave=pitch(name)
    return int(octave)*12+12+n

def chord(name):
    plain,*low=name.split('/')
    n,shape=pitch(plain)
    root=(pitch(low[0])[0] if low else n)+36
    if root>42: root-=12
    keys=np.array([n+48+i for i in SHAPE[shape]])
    if keys[0]>55: keys[2:]-=12
    keys.sort()
    # Keep harmonic extensions audible in the treble even after inversion.
    if keys[0]==keys[1]:keys[0]-=12
    return root,keys

def tvec(sec): return np.arange(max(2,round(sec*SR)),dtype=np.float32)/SR

def noise(rng, t, band):
    raw=rng.standard_normal(len(t),dtype='f')
    sos=signal.butter(2,band,btype='bandpass',fs=SR,output='sos')
    out=signal.sosfilt(sos,raw).astype('f')
    return out/(np.std(out)+1e-5)

def fade(t, attack, hold, tail):
    return np.minimum(1.,t/attack)*np.maximum(1.-np.maximum(t-hold,0)/tail,0)**2

@lru_cache(maxsize=180)
def patch(tag,key,length):
    """Each voice is rendered at most once per note and articulation per cue."""
    hz=440*2**((key-69)/12)
    t=tvec(length+(.45 if tag in ['pulse','sub'] else 1.9))
    p=TAU*hz*t
    rng=np.random.default_rng(int(hz*193+length*11))
    wave=SINE(p)
    if tag in ['silk','strings','air','vox','brass','reed']:
        a={'silk':.66,'strings':.38,'air':.8,'vox':.31,'brass':.085,'reed':.043}[tag]
        env=fade(t,min(.55*length,a),length,1.8)
        trem=.93+.07*SINE(t*8.3+.04*key)
        vib=.003*hz*np.minimum(t,.52)*SINE(t*29+key)
        detune=.004*t*SINE(2.45*t+hz)
        harmonics={'silk':[.77,.14,.088,.11,.023,.016],
                   'strings':[.68,.26,.16,.08,.077,.056,.043,.03,.017],
                   'air':[.67,.23,.033,.06,.01],
                   'vox':[.45,.34,.18,.074,.08,.03],
                   'brass':[.63,.32,.24,.14,.102,.082,.048,.022,.018],
                   'reed':[.74,.05,.29,.03,.13,.032,.064,.01,.012]}[tag]
        y=np.zeros_like(t)
        for i,v in enumerate(harmonics,1):
            y+=v*SINE((p*(1.0015 if i%2==0 else 1)+vib+SINE(t*.96+hz)*.37)*i)
        y+=.27*SINE(p*.997-vib+.51*key)+.14*SINE(p*1.004+detune-vib*.4)
        y+=.015*noise(rng,t,[800,3800])
        if tag=='air': y+=.11*SINE(p*4.005+.8*SINE(t*1.87))
        if tag=='vox': y+=.23*SINE(p*(round(810/hz))+.6*SINE(t*7.8)+vib)
        return y*trem*env
    if tag in ['sub','pulse']:
        env=fade(t,.019,length,.3)
        body=.79*wave+.31*SINE(2*p)+.104*SINE(3*p)
        bite=SINE(p*2+.82*SINE(p))*np.exp(-t*12)
        return (body+.17*bite+(.07*SINE(4*p) if tag=='pulse' else 0))*env
    if tag=='bell':
        body=.68*wave+.35*SINE(2.008*p)+.14*SINE(2.913*p)+.07*SINE(4.22*p)
        return (body+.11*SINE(6.51*p)*np.exp(-9*t))*np.exp(-1.32*t)*fade(t,.008,length+.31,1.56)
    if tag in ['harp','nylon','pluck']:
        attack=np.exp(-6*t)
        shimmer=.2*SINE(t*29)*np.minimum(t,.35)
        wave=SINE(p+shimmer)
        body=.81*wave+.32*SINE(1.998*p)+.22*SINE(3.009*p)+.063*SINE(4.014*p)
        pluck=.12*noise(rng,t,[1800,4600])*np.exp(-t*68)
        if tag=='nylon':
            body=.73*body+.13*SINE(p*5.016)+.27*SINE(p*.997)
        elif tag=='pluck':
            body=.8*SINE(p+attack*1.34*SINE(p*2))+.32*SINE(p*2.006)
        return (body*(.64+.36*attack)+pluck)*fade(t,.003,length+.054,.74)*np.exp(-t*2.36)
    if tag in ['metal','plink']:
        index=np.exp(-t*9.5)
        return fade(t,.002,length,.69)*np.exp(-t*3.2)*(
            .78*SINE(p+.67*index*SINE((3.36 if tag=='metal' else 2.01)*p))+
            .19*SINE(p*2.006)+.16*SINE(p*5.73)*index)
    if tag=='keys':
        return fade(t,.004,length,.73)*np.exp(-t*1.8)*(
            .85*SINE(p+(1.45*np.exp(-7*t)+.23)*SINE(p*2.003))+.19*SINE(p*.998))
    if tag=='felt':
        attack=np.exp(-16*t)
        return fade(t,.009,length,.72)*np.exp(-1.46*t)*(
            .62*wave+.32*SINE(p*1.003)+.19*SINE(p*2.004)+.11*SINE(p*3.012)
            +(.051*noise(rng,t,[1200,3400])+.13*SINE(p*5.045))*attack)
    raise ValueError(tag)

@lru_cache(maxsize=36)
def drum(voice,seed):
    gen=np.random.default_rng(seed*907)
    t=tvec(1.3)
    if voice=='kick':
        hz=46+seed%16
        return (SINE(TAU*(hz*t+2.23*(1-np.exp(-40*t))))+.06*noise(gen,t,[800,4400])*np.exp(-119*t))*np.exp(-8*t)*fade(t,.0009,.27,.2)
    if voice=='snare':
        ring=SINE(TAU*(167*t+.57*(1-np.exp(-35*t))))
        shhh=noise(gen,t,[1390,8050])*.44
        clap=(np.exp(-t*18)+np.exp(-np.abs(t-.025)*106)*.5)
        return (.51*ring*np.exp(-t*27)+shhh*clap)*fade(t,.0015,.18,.34)
    if voice=='hiss':
        return noise(gen,t,[5200,11600])*.36*np.exp(-13*t)*fade(t,.003,.18,.26)
    if voice=='tick':
        return noise(gen,t,[5500,12900])*.35*np.exp(-53*t)*fade(t,.0011,.06,.083)
    if voice=='bolt':
        return (SINE(TAU*389*t)+.42*SINE(TAU*1431*t)+.1*noise(gen,t,[800,8450]))*fade(t,.0008,.05,.32)*np.exp(-19*t)
    if voice=='tom':
        return SINE(TAU*((109+seed%27)*t+.86*(1-np.exp(-25*t))))*np.exp(-10*t)*fade(t,.002,.29,.3)
    if voice=='swell':
        return noise(gen,t,[400,3200])*.46*fade(t,.95,.95,.34)**2

def render(index,dest):
    q=SCORE[index]
    patch.cache_clear()
    drum.cache_clear()
    start=time.time()
    print('render',q.title,flush=True)
    bpm,bars,bar=q.bpm,len(q.form)*8,q.meter
    lead,reply,arp,bed=q.timbre.split()
    progression=q.keys.split()
    assert len(progression)==28 and len(q.walk)==bar*2
    beat=60/bpm
    gen=np.random.default_rng(10207+index*111)
    size=round(SR*(bars*bar*beat+5))
    dry=np.zeros((2,size),'f')
    room=np.zeros_like(dry)
    heat={'calm':.49,'lab':.31,'build':.84,'risk':.64}[q.mode]
    def write(b,sample,vol,pan=0,send=.17):
        t=.24+b*beat+gen.normal(0,.0065)
        i=round(t*SR)
        end=min(size,i+len(sample))
        if i<0 or end<=i:return
        pan=min(.96,max(-.96,pan))
        a=sample[:end-i]*(vol*gen.uniform(.92,1.05))
        for c,v in enumerate([np.sqrt(.5-pan*.5),np.sqrt(.5+pan*.5)]):
            dry[c,i:end]+=a*v
            if send:room[c,i:end]+=a*(v*send)
    def instrument(b,tag,key,dur,v,pan,send):
        write(b,patch(tag,int(key),round(dur*beat,4)),v,pan,send)
    for si,letter in enumerate(q.form):
        part=letter.lower()
        full=letter.isupper()
        opening=part=='i'
        ending=part=='o'
        column='abco'.index(part) if part in 'abco' else 0
        startbar=si*8
        # Motifs return in different registers and trade instruments in the reprise.
        for barno in range(8):
            tick=bar*(startbar+barno)
            h=progression[column*8+(barno if not ending else min(3,barno//2))]
            root,ch=chord(h)
            guide=np.r_[ch,[v+12 for v in ch]]
            for j in range(1,len(guide)):
                while guide[j]<=guide[j-1]: guide[j]+=12
            density=.55 if opening else (1 if full else .75)
            if ending: density=(8-barno)/8
            if ending and barno==7:break
            # Keep voicings compact enough for a phone's small speaker.
            for j,n in enumerate(ch):
                if opening and j==len(ch)-1 and barno<3:continue
                if j==3 and n==ch[0]+12:continue
                p=[-.55,.51,-.3,.39,.22][j]+gen.uniform(-.13,.13)
                instrument(tick+.028*j,bed,n,bar*.95,.117*(.82+.32*density),p,.35)
                if barno%2==0 and (part=='c' or opening):
                    instrument(tick+.25*j,reply,n+12,1.25,.07,p,.46)
            if not opening or barno>=4:
                instrument(tick,'sub',root,bar*.9,.32 if full else .25,0,0)
                if (full and not ending) or (part=='c' and q.mode!='lab'):
                    for pos,step in [(1.5,12),(bar-.75,7 if barno%2==1 else 12)]:
                        instrument(tick+pos,'pulse',root+step,.39,.12,0,.08)
            # Independent string counterline, sustained from the top voice.
            if full and barno>=2 and barno%2==0:
                instrument(tick+.34, 'silk',ch[2]+12,bar*1.77,.07,-.4,.44)
            if (not ending or barno<4) and (not opening or barno>=2):
                for ei,name in enumerate(q.walk):
                    if name=='-':continue
                    if opening and ei%2>0:continue
                    if (part=='b' or ending) and ei%3==1:continue
                    if not full and gen.random()<.14:continue
                    phase=tick+ei*.5+(q.swing if ei%2 else 0)
                    pitch=guide[int(name)+(1 if part=='c' and barno>3 else 0)]
                    instrument(phase,arp,pitch+(12 if (barno>=4 and part=='b') else 0),
                               .49 if heat>.5 else .79,(.099 if ei%2==0 else .076)*density,
                               np.sin(phase*.81)*.53,.35)
                    if full and ei%4==1:
                        instrument(phase+.25,'plink',pitch+12,.25,.041,-.43,.45)
            # Written melody, expressed in two-bar cells. A small ornament answers on odd bars.
            if barno%2==0 and not opening and (not ending or barno==0):
                cell=q.lines[column].split()
                assert len(cell)==bar*4
                voice=lead if barno!=4 or full else reply
                for ei,name in enumerate(cell):
                    if name in ['.','+']:continue
                    if barno==6 and part=='c' and ei>=bar*2:break
                    n=midi(name)
                    if barno==2 and not full and ei>=bar*3:continue
                    if barno==4 and si>=len(q.form)//2 and n<72 and full:n+=12
                    hold=1
                    while ei+hold<len(cell) and cell[ei+hold]=='+': hold+=1
                    startpoint=tick+.5*ei+(q.swing if ei%2 else 0)
                    amp=(.199 if voice in ['reed','brass','vox'] else .215)*(.86 if ei%2 else 1)
                    instrument(startpoint,voice,n,hold*.45,amp,.07,.42)
                    # Dotted delay with opposing pans.
                    instrument(startpoint+.75,voice,n,hold*.45,amp*.23,-.51,.43)
                    instrument(startpoint+1.5,voice,n,hold*.45,amp*.105,.58,.44)
            if barno in [3,7] and not ending:
                for j in range(3):
                    instrument(tick+bar-1+j*.25,reply,guide[4-j],.37,.112,.41,.45)
            if not ending and not opening and (full or part!='c' or q.mode=='build'):
                for slot,line in enumerate(q.drums):
                    for si16,mark in enumerate(line):
                        if mark=='.':continue
                        if not full and (slot==1 or (slot==2 and si16%4==0)):continue
                        if barno==7 and si16>bar*4-5:continue
                        if not full and mark=='x' and gen.random()<.23:continue
                        at=tick+si16*.25+(q.swing if si16%4>1 else 0)
                        voice=['kick','snare','hiss' if si16%8==6 and full else 'tick'][slot]
                        amp=[.59,.36,.172][slot]*heat*(1 if mark=='X' else .67)
                        write(at,drum(voice,index+si16%3),amp,[0,-.1,.38][slot],[0,.33,.28][slot])
                if full and barno%4==3:
                    for j,v in enumerate(['tom','bolt','tom']):
                        write(tick+bar-1+j*.37,drum(v,index+j),.145*heat,(-1+j)*.4,.25)
                if not full and barno%2==0:
                    write(tick+1.25,drum('bolt',index),.058,-.52,.42)
            if barno==7 and si<len(q.form)-2:
                write(tick+bar-1/beat,drum('swell',index+si),.081,-.29,.54)

    # Three-dimensional plate tail. An asymmetric early reflection cluster
    # precedes dense, decaying reflections. Stereo bleed keeps mono devices clear.
    for c in range(2):
        rt=tvec(2.8)
        impulse=gen.standard_normal(len(rt),dtype='f')*np.exp(-rt*(2.54+heat*.85))*np.minimum(1,rt*13)
        impulse[rt<.03]=0
        impulse*=.64/np.linalg.norm(impulse)
        for i,t in enumerate([.044,.084,.116,.182]):
            impulse[round((t+.007*c)*SR)]+=.42/(1+i)
        send=room[c]+room[1-c]*.25
        reflections=signal.oaconvolve(send,impulse,mode='full')[:size]
        dry[c]+=signal.sosfilt(signal.butter(2,[180,7800],btype='bandpass',output='sos',fs=SR),reflections)
    del room
    # Gentle tape saturation and peak limiting. Keep headroom for brief FX overlays.
    hp=signal.butter(2,31,fs=SR,btype='highpass',output='sos')
    for c in range(2):
        dry[c]=signal.sosfilt(hp,dry[c])
    dry*=.15/np.sqrt(np.mean(dry**2))
    np.tanh(dry*1.14,out=dry)
    dry*=.85/max(.71,float(np.max(np.abs(dry))))
    dry[:,:SR//2]*=np.linspace(0,1,SR//2,dtype='f')
    dry[:,-SR*5:]*=np.linspace(1,0,SR*5,dtype='f')**1.55
    dest.mkdir(exist_ok=True,parents=True)
    path=dest/(q.slug+'.ogg')
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-nostdin','-y',
                    '-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0','-map_metadata','-1',
                    '-c:a','libopus','-b:a','208k','-vbr','constrained','-application','audio',
                    '-metadata','title='+q.title, '-metadata','artist=DETECH', '-metadata','album=Glass Relay',
                    '-fflags','+bitexact','-flags:a','+bitexact',str(path)],input=dry.T.tobytes(), check=True)
    print(f'{q.slug}: {size/SR:.2f}s, {path.stat().st_size/1e6:.3f} MB, built in {time.time()-start:.1f}s',flush=True)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description='Rebuild the original ambient score without network or instrument packs.')
    cli.add_argument('pieces',nargs='*',help='Cue slugs. Omit to render the entire score.')
    cli.add_argument('--dest',type=Path,default=ROOT/'public'/'sound')
    args=cli.parse_args()
    unknown=set(args.pieces)-{q.slug for q in SCORE}
    if unknown:cli.error(f'Unknown cues: {unknown}')
    for i,piece in enumerate(SCORE):
        if not args.pieces or piece.slug in args.pieces:
            render(i,args.dest)
