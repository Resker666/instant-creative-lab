"""Headless Mesa / EGL renderer. JS calculates the entire timeline once, in frame order."""
from pathlib import Path
import argparse
import json
import subprocess
import tempfile
import time

import moderngl as gl
import numpy as np
from PIL import Image

from build import evaluate, HERE


def timeline(frames=None, follow=False):
    selection = json.dumps(frames) if frames is not None else 'Array.from({length:RATE*LENGTH},(_,i)=>i/RATE)'
    return evaluate('const follow='+json.dumps(follow)+',times='+selection+""";
console.log(JSON.stringify({meshes,shaders:{commons,vertexSource,fragmentSource,quadSource,skySource,overlaySource},
  frames:times.map(t=>stage(t,follow)),rate:RATE,length:LENGTH,shots}));
""")


class Renderer:
    def __init__(self, scene, w, h, samples=0):
        self.size = (w, h)
        ctx = self.ctx = gl.create_standalone_context(backend='egl')
        print(ctx.info['GL_RENDERER'], flush=True)
        source = scene['shaders']

        def program(vs, fs):
            common = '#version 330\n' + source['commons']
            return ctx.program(vertex_shader=common+source[vs], fragment_shader=common+source[fs])

        self.model = program('vertexSource', 'fragmentSource')
        self.world = program('quadSource', 'skySource')
        self.glow = program('quadSource', 'overlaySource')
        self.background = ctx.vertex_array(self.world, [])
        self.lights = ctx.vertex_array(self.glow, [])
        self.vaos = {}
        for name, mesh in scene['meshes'].items():
            attrs = []
            for var, key, dim in [('position', 'p', '3f'), ('normal', 'n', '3f'), ('pigment', 'c', '4f')]:
                attrs.append((ctx.buffer(np.array(mesh[key], dtype='f4')), dim, var))
            self.vaos[name] = ctx.vertex_array(self.model, attrs, ctx.buffer(np.array(mesh['idx'], dtype='u4')))
        self.screen = ctx.simple_framebuffer(self.size, samples=samples)
        self.resolved = ctx.simple_framebuffer(self.size) if samples else None
        self.tex = ctx.texture((512, 256), 4)
        self.tex.repeat_x = self.tex.repeat_y = False
        self.mirror = ctx.framebuffer(self.tex, ctx.depth_renderbuffer(self.tex.size))
        self.world['water'] = 0

    def draw(self, frame):
        ctx, m = self.ctx, self.model
        for prog in (m, self.world, self.glow):
            for key, val in frame['uniforms'].items():
                if key in prog:
                    prog[key].value = tuple(val) if isinstance(val, list) else val
            prog['size'] = self.size

        def object_at(name, transform):
            m['bone'].write(np.array(transform, dtype='f4'))
            m['material'] = 2 if name == 'island' else int(name == 'jetty')
            self.vaos[name].render()

        self.mirror.use()
        self.mirror.clear()
        ctx.enable_only(gl.DEPTH_TEST)
        m['reflected'] = 1
        object_at(*frame['objects'][0])
        self.screen.use()
        self.screen.clear()
        ctx.disable(gl.DEPTH_TEST)
        self.tex.use(0)
        self.background.render(vertices=3)
        ctx.enable(gl.DEPTH_TEST)
        m['reflected'] = 0
        for name, transform in frame['objects']:
            object_at(name, transform)
        ctx.enable_only(gl.BLEND)
        ctx.blend_func = gl.ONE, gl.ONE_MINUS_SRC_ALPHA
        self.lights.render(vertices=3)
        if self.resolved:
            ctx.copy_framebuffer(self.resolved, self.screen)
        data = (self.resolved or self.screen).read(components=3, alignment=1)
        return data


def run():
    arg = argparse.ArgumentParser()
    arg.add_argument('--frames', type=float, nargs='+')
    arg.add_argument('--out', type=Path, default=HERE)
    arg.add_argument('--width', type=int, default=1280)
    arg.add_argument('--msaa', type=int, default=4)
    arg.add_argument('--follow', action='store_true', help='Keep a continuous tracking shot.')
    args = arg.parse_args()
    movie = 'follow.mp4' if args.follow else 'reply.mp4'
    scene = timeline(args.frames, args.follow)
    w, h = args.width, args.width*9//20
    rate = scene['rate']
    renderer = Renderer(scene, w, h, args.msaa)
    start = time.monotonic()
    if args.frames:
        for i, frame in enumerate(scene['frames']):
            raw = renderer.draw(frame)
            Image.frombytes('RGB', (w,h), raw, 'raw', 'RGB', 0, -1).save(args.out / f'frame{i}.png')
        print('seconds', time.monotonic()-start)
        return
    from sound import write_audio
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp)/'foley.wav'
        write_audio(wav)
        cmd = ['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24',
               '-s',f'{w}x{h}','-framerate',str(rate),'-i','pipe:0','-i',str(wav),'-vf','vflip',
               '-c:v','libx264','-threads','2','-crf','16','-preset','veryfast','-pix_fmt','yuv420p',
               '-c:a','aac','-b:a','160k','-movflags','+faststart',str(args.out / movie)]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as ff:
            for i, frame in enumerate(scene['frames']):
                raw = renderer.draw(frame)
                ff.stdin.write(raw)
                if i%48==0:
                    print(i, round(time.monotonic()-start,2),flush=True)
        assert ff.returncode == 0


if __name__ == '__main__':
    run()
