"""Use the viewer's procedural sound generator to render a reproducible stereo WAV."""
import subprocess
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent


def write_audio(path):
    files = [HERE.parent / '05-red-scarf' / 'motion.js', HERE / 'direction.js', HERE / 'foley.js']
    source = '\n'.join(p.read_text(encoding='utf-8') for p in files)
    source += """
const tracks=soundField();
const stereo=Buffer.alloc(tracks[0].length*4);
tracks.forEach((c,k)=>c.forEach((v,i)=>stereo.writeInt16LE(Math.round(v*32767),4*i+2*k)));
process.stdout.write(stereo);
"""
    raw = subprocess.check_output(['node'], input=source.encode())
    assert len(raw) == 32000*30*4
    with wave.open(str(path), 'wb') as f:
        f.setparams((2,2,32000,0,'NONE','not compressed'))
        f.writeframes(raw)
