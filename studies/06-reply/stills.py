"""Render a filmstrip of eight chapter buttons and one high-resolution frame."""
from PIL import Image
from film import Renderer, timeline, HERE


def draw():
    scene = timeline([1.1,5.52,10.82,13.27,16.82,21.15,23.94,28.94])
    mini = Renderer(scene, 240,108,4)
    sheet = Image.new('RGB',(8*240,108))
    for i, frame in enumerate(scene['frames']):
        sheet.paste(Image.frombytes('RGB',mini.size,mini.draw(frame),'raw','RGB',0,-1),(240*i,0))
    sheet.save(HERE/'shots.jpg',quality=94,subsampling=0)
    big = Renderer(scene, 1920,864,4)
    frame = scene['frames'][5]
    Image.frombytes('RGB',big.size,big.draw(frame),'raw','RGB',0,-1).save(HERE/'poster.png')


if __name__ == '__main__':
    draw()
