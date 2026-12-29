from pathlib import Path
from math import sin, cos, pi, sqrt

out = Path("lab-output")
out.mkdir(exist_ok=True)
def save(name, data):
    (out / name).write_text(data, encoding="utf-8")

# 1 + 2. 固定脚底和地平线，改变人物高度。月亮的倒影每 3 秒循环。
def scene(height, frame):
    wave = sin(2*pi*(frame % 90)/90)
    ripples = "".join(
        f'<ellipse cx="{156+wave*i:.2f}" cy="{425+i*13}" rx="{60-4*i}" ry="2" fill="#ffc88c"/>'
        for i in range(12))
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640" width="360" height="640">
    <defs><linearGradient id="sky" x2="0" y2="1">
    <stop stop-color="#192443"/><stop offset="1" stop-color="#f08071"/></linearGradient></defs>
    <path fill="url(#sky)" d="M0 0H360V412H0Z"/>
    <circle cx="156" cy="363" r="65" fill="#ffe0a6"/>
    <path fill="#393858" d="M0 340L83 395L112 390L170 412L310 350L360 367V420H0Z"/>
    <path fill="#294265" d="M0 412H360V640H0Z"/>{ripples}
    <path fill="#10192d" d="M0 610L230 556L360 549V640H0Z"/>
    <g transform="translate(258 560) scale({height*640/100})" fill="#10192d">
    <circle cy="-90" r="10"/><path d="M-6 -82L6 -82L16 -28H8V0H3L0 -27L-4 0H-9V-28H-17Z"/>
    <path fill="#ed6148" d="M8 -82L-9 -82L-35 -75L-49 -78L-36 -70L8 -77Z"/></g></svg>"""

for percent in (18, 30, 42):
    save(f"still-{percent}.svg", scene(percent/100, 0))
for i in range(90):
    save(f"frame-{i:03}.svg", scene(.18, i))
assert scene(.18, 0) == scene(.18, 90) != scene(.18, 22)

# 3. 三条航道，先移动再判碰撞。返回存活回合、是否通关。
def play(moves):
    lane = 1
    for i, obstacle in enumerate([1, 0, 2, 1]):
        lane = max(0, min(2, lane + moves[i]))
        if lane == obstacle:
            return i, False
    return 4, True
assert play([0]*4) == (0, False)
assert play([-1, 1, 0, 1]) == (4, True)

# 4. 生成四段测试信号，计算均方根振幅并画图，不输出声音。
levels = []
for amplitude in (0, .25, 1, 0):
    samples = [amplitude*sin(2*pi*100*i/8000) for i in range(800)]
    levels.append(round(sqrt(sum(x*x for x in samples)/len(samples)), 4))
assert levels == [0, .1768, .7071, 0]
bars = "".join(f'<rect x="{i*50+5}" y="{80-v*100}" width="40" height="{v*100}"/>'
               for i, v in enumerate(levels))
save("levels.svg", '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="84">'
     '<rect width="200" height="84" fill="#142338"/><g fill="#79dfcf">'+bars+'</g></svg>')

# 5. 沿 Y 轴堆叠三个方形截面，构成封闭的灯塔白模。
vertices, faces = [], []
for y, r in [(0, 1), (3, .6), (4, .6)]:
    vertices.extend([(x*r,y,z*r) for x,z in [(-1,-1),(1,-1),(1,1),(-1,1)]])
for base in (1, 5):
    for i in range(4):
        a, b = base+i, base+(i+1)%4
        faces.append((a, a+4, b+4, b))
faces.extend([(1,2,3,4), (12,11,10,9)])
edges = [(a,b) for f in faces for a,b in zip(f, f[1:]+f[:1])]
assert len(set(edges)) == 40 and all((b,a) in edges for a,b in edges)
save("tower.obj", "".join(f"v {x} {y} {z}\n" for x,y,z in vertices)
     + "".join("f "+" ".join(map(str,f))+"\n" for f in faces))
print("PASS", levels, len(vertices), len(faces))
