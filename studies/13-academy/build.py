"""Produce the offline edition. No package installation needed for the build."""
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def text(name):
        return (HERE / name).read_text(encoding="utf-8")
    base=text('../10-pact/art.js')
    parts=[base[:base.index('function sky(night)')],
           base[base.index('function sailboat('):base.index('function lamp(')],
           text('learn.js'),text('port.js'),text('ui.js')]
    return text('viewer.in').replace('__STYLE__',text('style.css')).replace('__CODE__','\n'.join(parts))


if __name__=='__main__':
    (HERE/'academy.html').write_text(page(),encoding='utf-8')
