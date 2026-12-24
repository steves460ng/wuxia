"""설명서의 게임 화면(u_*.webp)을 다시 만든다. 서버를 먼저 띄운다: node tools/test/serve.mjs
사용: python3 tools/manual-shots.py [a b c d]   (필요: pillow, playwright)"""
import glob, os, subprocess, sys, tempfile
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = tempfile.mkdtemp(); env = {**os.environ, 'OUT': out, 'DSF': '2'}
P = [subprocess.Popen(['node', root + '/tools/test/play.mjs', '390', '780', '1', 'manual-shots', s], env=env) for s in sys.argv[1:] or 'abcd']
bad = [p.wait() for p in P]
for f in glob.glob(out + '/u_*.png'):
    i = Image.open(f).convert('RGB'); i.resize((500, round(i.height * 500 / i.width)), Image.LANCZOS).save(f"{root}/manual/img/{os.path.basename(f)[:-4]}.webp", quality=78, method=5)
print(len(glob.glob(out + '/u_*.png')), '장', '실패 있음' if any(bad) else '')
