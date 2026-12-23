import subprocess,sys
S='/CAMINHO/DA/PASTA-DE-TRABALHO';A='public/audio/'
ins=[];f=[];
def add(p,at,vol,ss=0,d=None,fi=0,fo=0,extra=''):
    i=len(ins)//2;ins.extend(['-i',A+p]);c=f'[{i}:a]aresample=44100,aformat=channel_layouts=stereo'
    if d:c+=f',atrim={ss}:{ss+d},asetpts=PTS-STARTPTS'
    if fi:c+=f',afade=t=in:d={fi}'
    if fo:c+=f',afade=t=out:st={d-fo}:d={fo}'
    f.append(c+f'{extra},volume={vol},adelay={int(at*1000)}:all=1[a{i}]')
add('bgm/gothic_castle.mp3',0,.75,0,5.7,1.2,.25)
add('bgm/crimson_citadel.mp3',5.6,.95,0,26.1,.03,.35)
add('bgm/gothic_castle.mp3',31.6,.8,20,2.8,.3,.2)
add('bgm/crimson_citadel.mp3',34.2,1,26,8.8,.03,2)
boom=',asetrate=26000,aresample=44100'
for t in (2.9,5.6,32.95,38.4):add('sfx/hit_heavy.mp3',t,1.5,extra=boom)
for t in (9.15,10.25):add('sfx/hit_light.mp3',t,.5)
for t in (8.2,10.7,17.6,18.1,18.6,19.1,19.6,22.7,25.8,31.6):add('sfx/dash.mp3',t,.7)
for t in (11.65,14,21.5,24.6,27.7,29.8,30.7,34.2,35.1,36,36.9):add('sfx/hit_heavy.mp3',t,.9)
for t,n in ((21.3,'fx_curupira'),(24.4,'fx_sludge'),(27.5,'fx_lava'),(35.2,'fx_scythe'),(37,'fx_curupira')):add(f'sfx/{n}.mp3',t,1)
add('sfx/parry.mp3',29.9,1);add('announcer/fight.mp3',13.5,1.5);add('announcer/final_round.mp3',34.1,1.4)
n=len(ins)//2
f.append(''.join(f'[a{i}]' for i in range(n))+f'amix=inputs={n}:normalize=0,alimiter=limit=.9,loudnorm=I=-15:TP=-1.5,atrim=0:43,apad=whole_dur=43[o]')
subprocess.run(['ffmpeg','-y','-v','error',*ins,'-filter_complex',';'.join(f),'-map','[o]','-ar','44100',S+'/tr/som.wav'],check=True)
