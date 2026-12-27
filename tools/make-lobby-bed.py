"""Original quiet procedural lobby bed, not based on any song.
A small loop for the native sound settings. Requires NumPy and ffmpeg."""
import numpy as np, subprocess, wave, tempfile, pathlib
sr=22050
beat=60/100
N=round(8*4*beat*sr)
out=np.zeros(N,np.float64)
# original harmony in D major, airy plucked synthetic sound
chords=[[50,57,62,66],[47,54,59,62],[55,62,67,71],[45,52,57,61],
        [50,57,64,66],[47,54,59,64],[55,62,67,69],[45,52,61,64]]
motifs=[[78,None,76,None,74,71,None,69],[None,74,71,None,76,None,73,None],
        [74,None,79,76,None,71,74,None],[76,73,None,69,None,73,None,76],
        [78,None,81,None,76,74,None,69],[71,None,74,76,None,None,73,71],
        [79,76,None,74,None,71,None,74],[73,None,76,69,None,73,76,None]]
def note(m,t,d,amp,voice):
    length=int(d*sr);x=np.arange(length)/sr;f=440*2**((m-69)/12)
    if voice=='bass':
      env=np.minimum(x/.025,1)*np.exp(-x*4)
      y=np.sin(2*np.pi*f*x)+.15*np.sin(4*np.pi*f*x)
    else:
      env=np.minimum(x/.007,1)*np.exp(-x*(5 if voice=='melody' else 7))
      y=np.sin(2*np.pi*f*x)+.37*np.exp(-2*x)*np.sin(4.003*np.pi*f*x)+.09*np.exp(-4*x)*np.sin(6.02*np.pi*f*x)
    env*=np.minimum((d-x)/.08,1)
    idx=(np.arange(length)+round(t*sr))%N
    np.add.at(out,idx,y*env*amp)
for bar,(chord,melody) in enumerate(zip(chords,motifs)):
  t=bar*4*beat
  for i,b in enumerate([0,2]):note(chord[[0,1][i]],t+b*beat,1.08,.13,'bass')
  for i,m in enumerate([chord[2],chord[3],chord[1]+12,chord[2],chord[3],chord[2],chord[1]+12,chord[3]]):
    note(m,t+i*beat/2,.48,.043,'arpeggio')
  for i,m in enumerate(melody):
    if m is not None:note(m,t+i*beat/2,.72,.065,'melody')
out=(out+np.roll(out,int(.137*sr))*.15+np.roll(out,int(.227*sr))*.07)*.8
with tempfile.TemporaryDirectory() as tmp:
  p=pathlib.Path(tmp)/'bed.wav'
  with wave.open(str(p),'wb') as w:w.setparams((1,2,sr,0,'NONE','not compressed'));w.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes())
  subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(p),'-c:a','libmp3lame','-b:a','48k','assets/resources/sfx/music.mp3'],check=True)
