"""Check the actual compressed film, including the light rhythm, against the rig timeline."""
import json
import subprocess
import numpy as np
from build import evaluate, HERE

# Position the sampling windows using the animated lights, without using brightness values.
POSITIONS = """
const batch=[],control=[],rulers=[];
for(let i=0;i<RATE*LENGTH;i++){
 const s=stage(i/RATE),follow=stage(i/RATE,true);
 function data(take){
   const {eye,axis,up,forward,zoom}=take.uniforms;
   function screen(point){
     const v=sub(point,eye),k=zoom/(2*dot(v,forward));
     return [.5+dot(v,axis)*k*9/20,.5-dot(v,up)*k];
   }
   return {scene:take.shot,lamp:screen(take.uniforms.lamp),tower:screen(take.uniforms.beacon),gap:take.handGap};
 }
 if(i===402){
   const m=s.objects.find(([name])=>name==='handle')[1];
   const centre=add(m.slice(12,15),mul(m.slice(8,11),.207));
   for(const take of [s,follow]){
     const {eye,forward,zoom}=take.uniforms;
     rulers.push(.086*576*zoom/(2*dot(forward,sub(centre,eye))));
   }
 }
 const state=x=>[x.objects,x.uniforms.rain,x.uniforms.clearSky,x.uniforms.lampPower,x.uniforms.towerPower];
 if(JSON.stringify(state(s))!==JSON.stringify(state(follow)))throw Error('Take mismatch at frame '+i);
 batch.push(data(s));control.push(data(follow));
}
console.log(JSON.stringify({batch,control,rulers,shots,rate:RATE,delay:REPLY-SEND,duration:LENGTH}));
"""


def project_video(scene, path):
    streams = json.loads(subprocess.check_output(['ffprobe','-v','error','-of','json',
                         '-show_streams',str(path)]))['streams']
    video, sound = streams
    w,h = video['width'], video['height']
    fps = scene['rate']
    assert video['r_frame_rate'] == f'{fps}/1' and w*9 == h*20
    assert int(video['nb_frames']) == len(scene['batch'])
    assert sound['channels']==2 and int(sound['sample_rate'])==32000
    assert float(sound['duration']) == float(video['duration']) == scene['duration']
    cmd = ['ffmpeg','-loglevel','error','-i',str(path),'-an','-f','rawvideo','-pix_fmt','gray','pipe:1']
    samples = {'lamp':[], 'tower':[]}
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
        for i, item in enumerate(scene['batch']):
            data=proc.stdout.read(w*h)
            assert len(data)==w*h
            for key, start in [('lamp',8.0),('tower',8.0+scene['delay'])]:
                if not start <= i/fps < start+4.0:
                    continue
                x,y=[round(q*n) for q,n in zip(item[key],(w,h))]
                assert 3<=x<w-3 and 3<=y<h-3
                frame=np.frombuffer(data, dtype=np.uint8).reshape(h,w)
                mean=frame[y-2:y+3,x-2:x+3].mean()
                samples[key].append((i,float(mean)))
        assert not proc.stdout.read(1)
    assert proc.returncode==0
    audio=np.frombuffer(subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(path),
        '-vn','-f','f32le','pipe:1']),dtype='<f4').reshape(-1,2)
    peak=float(np.max(np.abs(audio)))
    assert .1<peak<1
    assert all((np.std(x,axis=0)>.002).all() for x in np.array_split(audio,30))
    return samples, dict(width=w,height=h,fps=fps,total_frames=len(scene['batch']),
                        seconds=scene['duration'],audio_channels=2,audio_peak=round(peak,4))


def pulses(samples):
    groups=[]
    on=False
    for i,mean in samples:
        bright=mean>=150
        if bright and not on:
            groups.append([i])
        if not bright and on:
            groups[-1].append(i)
        on=bright
    assert len(groups)==3 and not on,groups
    return [dict(first=a,stop=b,frames=b-a) for a,b in groups]


def run():
    scene=evaluate(POSITIONS)
    samples,report=project_video(scene,HERE/'reply.mp4')
    report['shots_start_frames']=[round(start*scene['rate']) for start,*_ in scene['shots']]
    report['both_cameras_matched']=len(scene['batch'])
    report['max_grip_error_m']=max(row['gap'] for i,row in enumerate(scene['batch'])
                                   if 15.5<=i/scene['rate']<18.25)
    assert report['max_grip_error_m']<1e-8
    for key,values in samples.items():
        report[key]=pulses(values)
    report['onset_delays_frames']=[b['first']-a['first'] for a,b in zip(report['lamp'],report['tower'])]
    assert max(abs(x-scene['delay']*scene['rate']) for x in report['onset_delays_frames'])<=1
    for key in samples:
        a,b,c=[x['frames'] for x in report[key]]
        assert abs(a-b)<=1 and c>2.7*max(a,b)
    report['handle_ruler_px_at_16_75'] = dict(zip(('cut','follow'), [round(x,2) for x in scene['rulers']]))
    follow_samples, follow_meta = project_video({**scene,'batch':scene['control']},HERE/'follow.mp4')
    assert follow_meta['total_frames']==report['total_frames']
    def soundtrack(path):
        return subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(path),'-vn','-f','s16le','pipe:1'])
    report['same_decoded_audio'] = soundtrack(HERE/'reply.mp4') == soundtrack(HERE/'follow.mp4')
    assert report['same_decoded_audio']
    report['follow'] = {key:pulses(values) for key,values in follow_samples.items()}
    print(json.dumps(report,indent=2))


if __name__ == '__main__':
    run()
