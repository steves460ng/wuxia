"""게임에서 쓰는 글자만 남긴 웹폰트를 만든다.
사용: python3 tools/build-fonts.py <원본 폰트 폴더>   (필요: fonttools, brotli)
원본: GowunBatang-Regular.ttf, GowunBatang-Bold.ttf, NotoSerifTC[wght].ttf (모두 SIL OFL 1.1)"""
import sys, glob, os, re
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
src, root = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
text = ''.join(open(f, encoding='utf8').read() for f in glob.glob(root + '/src/**/*.js', recursive=True) + [root + '/index.html', root + '/tools/build-manual.mjs'] if 'vendor' not in f)
ks = {bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
base = {chr(c) for c in range(32, 127)} | {c for c in text if ord(c) > 126}
han = {c for c in text if '\u4e00' <= c <= '\u9fff'}
def make(font, chars, out):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga']; o.hinting = False; o.name_IDs = ['*']
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(font); subset.save_font(font, f'{root}/fonts/{out}', o); print(out, os.path.getsize(f'{root}/fonts/{out}') // 1024, 'KB')
make(TTFont(f'{src}/GowunBatang-Regular.ttf'), base | ks, 'gowun-400.woff2')
make(TTFont(f'{src}/GowunBatang-Bold.ttf'), base | ks, 'gowun-700.woff2')
tc = [f for f in glob.glob(src + '/NotoSerifTC*')][0]
make(instantiateVariableFont(TTFont(tc), {'wght': 900}), han | {' ', '＋', '☰'}, 'hanja-900.woff2')
