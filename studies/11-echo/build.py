"""Bundle Episode 11. Read the original portraits and drawing primitives from Episode 10."""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent


def page():
    def text(name):
        return (HERE/name).read_text(encoding='utf-8')
    art = text('../10-pact/art.js').split('function sky(night)')[0]
    code = '\n'.join([art] + [text(name+'.js') for name in ('network','sky','ui')])
    functions = re.findall(r'^function (\w+)\(', code, re.MULTILINE)
    if len(functions) != len(set(functions)):
        raise ValueError('Duplicate function in offline bundle')
    return (text('viewer.in').replace('__STYLE__',text('style.css'))
            .replace('__CODE__',code))


if __name__ == '__main__':
    (HERE/'echo.html').write_text(page(),encoding='utf-8')
