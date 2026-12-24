import subprocess,json
S='/CAMINHO/DA/PASTA-DE-TRABALHO';A='/home/user/MYLEGEND-/public/audio/'
C=json.load(open(S+'/tools/cenas.json'));ins=[];f=[]
def add(p,at,vol,ss=0,d=None,fi=0,fo=0,extra=''):
    i=len(ins)//2;ins.extend(['-i',A+p]);c=f'[{i}:a]aresample=44100,aformat=channel_layouts=stereo'
    if d:c+=f',atrim={ss}:{ss+d},asetpts=PTS-STARTPTS'
    if fi:c+=f',afade=t=in:d={fi}'
    if fo:c+=f',afade=t=out:st={d-fo}:d={fo}'
    f.append(c+f'{extra},volume={vol},adelay={int(max(0,at)*1000)}:all=1[a{i}]')
add('bgm/gothic_castle.mp3',0,.75,0,5.7,1.2,.25);add('bgm/crimson_citadel.mp3',5.6,.8,0,33.2,.03,.35)
add('bgm/gothic_castle.mp3',38.8,.75,20,2.8,.3,.2);add('bgm/crimson_citadel.mp3',41.4,.85,33,12.2,.03,2.2)
boom=',asetrate=26000,aresample=44100'
for t in(2.9,5.6,40.15,49.0):add('sfx/hit_heavy.mp3',t,1.5,extra=boom)
for t in(9.15,10.25):add('sfx/hit_light.mp3',t,.5)
for t in(8.2,10.7,17.4,17.9,18.4,18.9,19.4,25.3,29.9,38.8):add('sfx/dash.mp3',t,.7)
add('sfx/hit_heavy.mp3',11.65,.8)
FX={'curupira':'fx_curupira','musg':'fx_sludge','cuca':'fx_lava','soul_reaper':'fx_scythe'}
def cena(k,t0,i0,dur):
    c=C[k];J=json.load(open(f'{S}/tr2/clips/{k}/foco.json'));kt=next((h[0] for h in J['hits'] if h[3]=='death'),None) if k=='fin' else None
    def T(i):
        x=(i-i0)/60
        return t0+(x if kt is None or i<=kt else (kt-i0)/60+(i-kt)/45)
    n=0;last=-9
    for h in J['hits']:
        t=T(h[0])
        if h[2]<=30 or not 0<=t-t0<dur or t-last<.05:continue
        last=t;n+=1;add('sfx/hit_heavy.mp3' if h[2]>=60 else 'sfx/hit_light.mp3',t,1.1 if h[2]>=60 else .9)
    for t,q,a in c['ev']:
        x=T(t+(24 if a=='special3' else 6))
        if a.startswith('special') and 0<=x-t0<dur:add(f"sfx/{FX[c[q] if q in c else c['p1']]}.mp3",x,.95)
        if a=='dash' and 0<=T(t)-t0<dur:add('sfx/dash.mp3',T(t),.6)
    print(k,n,'golpes com som',T(kt) if kt else '');return T(kt) if kt else 0
cena('hor',13.2,2,4.2);cena('cur',20.8,18,4.5);cena('cab',26.7,12,3.2);cena('cuc',31.3,26,3.6)
cena('esq',34.9,2,1.3);cena('def',36.2,10,1.3);cena('rev',37.5,3,1.3);ko=cena('fin',41.4,2,7)
add('sfx/parry.mp3',37.62,1);add('announcer/fight.mp3',13.3,1.4);add('announcer/ko.mp3',ko+.2,1.6);add('sfx/hit_heavy.mp3',ko,1.5,extra=boom)
n=len(ins)//2
f.append(''.join(f'[a{i}]' for i in range(n))+f'amix=inputs={n}:normalize=0,alimiter=limit=.9,loudnorm=I=-15:TP=-1.5,atrim=0:53.6,apad=whole_dur=53.6[o]')
subprocess.run(['ffmpeg','-y','-v','error',*ins,'-filter_complex',';'.join(f),'-map','[o]','-ar','44100',S+'/tr2/som.wav'],check=True)
