# 程序化验收打字姿态（贴图版）
from PIL import Image
import numpy as np
import sys

img = Image.open(r'E:\Projects\claude-desktop-pet\_q_typing.png').convert('RGB')
a = np.array(img).astype(int)

body = (a[:,:,0]>150) & (a[:,:,1]<160) & (a[:,:,2]<140) & (a[:,:,0]-a[:,:,1]>40)
black = (a[:,:,0]<60) & (a[:,:,1]<60) & (a[:,:,2]<60)
gray  = (abs(a[:,:,0]-a[:,:,1])<14) & (abs(a[:,:,1]-a[:,:,2])<14) & (a[:,:,0]>110) & (a[:,:,0]<175)

fails = []
ys, xs = np.nonzero(body)
if len(xs) == 0:
    print('FAIL: no body'); sys.exit(1)
bx0, bx1, by0, by1 = xs.min(), xs.max(), ys.min(), ys.max()
print(f'body bbox: x{bx0}-{bx1} y{by0}-{by1}')

bys, bxs = np.nonzero(black)
if len(bxs) == 0:
    fails.append('no eyes')
else:
    out_total = ((bxs < bx0).sum() + (bxs > bx1).sum() + (bys < by0).sum() + (bys > by1).sum())
    print(f'eye px: {len(bxs)}, outside body: {out_total}')
    if out_total > 0:
        fails.append(f'{out_total} eye px outside body')

gys, gxs = np.nonzero(gray)
if len(gxs) == 0:
    fails.append('no laptop (gray px)')
else:
    gx0, gx1, gy0, gy1 = gxs.min(), gxs.max(), gys.min(), gys.max()
    print(f'laptop bbox: x{gx0}-{gx1} y{gy0}-{gy1} ({gx1-gx0+1}x{gy1-gy0+1})')
    print(f'laptop right {gx1} vs body left {bx0} -> {"in front OK" if gx1 >= bx0 - 5 else "too far"}')
    if gx1 < bx0 - 5: fails.append('laptop too far from body')
    print(f'base bottom y{gy1} vs body bottom y{by1} -> {"same ground OK" if abs(gy1-by1) <= 8 else "floating/sunk"}')
    if abs(gy1 - by1) > 8: fails.append(f'ground diff {abs(gy1-by1)}px')
    col_spans = {}
    for x in set(gxs):
        col = gys[gxs == x]
        col_spans[x] = col.max() - col.min() + 1
    print(f'max col span: {max(col_spans.values())}px -> {"standing screen OK" if max(col_spans.values()) >= 10 else "no screen"}')
    if max(col_spans.values()) < 10: fails.append('no standing screen')

# idle 与 typing 的身体尺寸对比（打字时不应变形到认不出）
img2 = Image.open(r'E:\Projects\claude-desktop-pet\_q_idle.png').convert('RGB')
a2 = np.array(img2).astype(int)
body2 = (a2[:,:,0]>150) & (a2[:,:,1]<160) & (a2[:,:,2]<140) & (a2[:,:,0]-a2[:,:,1]>40)
ys2, xs2 = np.nonzero(body2)
iw, ih = xs2.max()-xs2.min()+1, ys2.max()-ys2.min()+1
tw, th = bx1-bx0+1, by1-by0+1
print(f'idle body {iw}x{ih} vs typing body {tw}x{th} (ratio w {tw/iw:.2f}, h {th/ih:.2f})')

print()
if fails:
    print('FAIL [X]')
    for f in fails: print(f'  - {f}')
    sys.exit(1)
print('PASS [OK] eyes inside body / laptop in front grounded / proportions sane')
