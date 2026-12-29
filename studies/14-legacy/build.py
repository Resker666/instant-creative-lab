"""Recover the shared raster tools and portraits, then inline the new game."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def text(name):
        return (HERE / name).read_text(encoding="utf-8")
    art=text('../10-pact/art.js')
    base=art[:art.index('function sky(night)')]
    boat=art[art.index('function sailboat('):art.index('function lamp(')]
    script='\n'.join([base,boat,text('legacy.js'),text('study.js'),text('ui.js')])
    return text('viewer.in').replace('__STYLE__',text('style.css')).replace('__CODE__',script)


if __name__=='__main__':
    (HERE/'legacy.html').write_text(page(),encoding='utf-8')
