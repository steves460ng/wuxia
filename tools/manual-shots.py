"""설명서의 그림(manual/img)을 모두 다시 찍는다. 손으로 넣은 그림은 없다. 서버를 먼저 띄운다: node tools/test/serve.mjs
사용: python3 tools/manual-shots.py [a b c d e f w v0 v1 v2 x y k0 … k4]   (필요: pillow, playwright. 주소가 다르면 URL=)
게임 화면(u_*)은 폭 500, 나머지는 찍은 화면과 같은 폭으로 줄여 담는다"""
import glob, os, subprocess, sys, tempfile
from PIL import Image
PHONE = (390, 780, 1, 500); SETS = {**{s: ('manual-shots', PHONE) for s in 'abcd'}, 'e': ('manual-world', PHONE), 'f': ('manual-world', PHONE), 'w': ('manual-world', (1000, 533, 0, 1000)), **{s: ('manual-world', (880, 469, 0, 880)) for s in ('v0', 'v1', 'v2')}, **{s: ('manual-world', (750, 400, 0, 750)) for s in 'xy'}, **{f'k{i}': ('manual-world', (760, 419, 0, 760)) for i in range(5)}}
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); todo = sys.argv[1:] or list(SETS); bad = total = 0
for i in range(0, len(todo), 3):  # 한꺼번에 띄우면 느려져 찍는 순간이 어긋난다
    run = []
    for s in todo[i:i + 3]:
        n, (w, h, t, W) = SETS[s]; out = tempfile.mkdtemp(); run.append((subprocess.Popen(['node', root + '/tools/test/play.mjs', str(w), str(h), str(t), n, s], env={**os.environ, 'OUT': out, 'DSF': '2'}), out, W))
    for p, out, W in run:
        bad += p.wait() != 0
        for f in glob.glob(out + '/*.png'):
            im = Image.open(f).convert('RGB'); im.resize((W, round(im.height * W / im.width)), Image.LANCZOS).save(f"{root}/manual/img/{os.path.basename(f)[:-4]}.webp", quality=78, method=5); total += 1
print(total, '장', '실패 있음' if bad else ''); sys.exit(bool(bad))
