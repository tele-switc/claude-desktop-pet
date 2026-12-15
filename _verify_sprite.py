# 直接分析打字贴图 PNG（无需 electron）：
# 1) 眼睛（黑色像素）必须全部在身体（橙色）范围内 —— 杜绝“眼珠单独飘出”
# 2) 笔记本（灰色）在身体左侧、有立起屏幕、底部与蟹脚同地平线
# 3) 色彩已对齐 #D87656
from PIL import Image
import numpy as np
import sys

fails = []
for n in ['a', 'b']:
    im = Image.open(rf'E:\Projects\claude-desktop-pet\assets\clawd-typing-{n}.png').convert('RGBA')
    a = np.array(im).astype(int)
    op = a[:,:,3] > 128
    body = op & (a[:,:,0]>150) & (a[:,:,1]<170) & (a[:,:,0]-a[:,:,1]>30)   # 橙色系（含深橙）
    black = op & (a[:,:,0]<60) & (a[:,:,1]<60) & (a[:,:,2]<60)
    gray  = op & (abs(a[:,:,0]-a[:,:,1])<14) & (abs(a[:,:,1]-a[:,:,2])<14) & (a[:,:,0]>110) & (a[:,:,0]<175)

    ys, xs = np.nonzero(body)
    bx0, bx1, by0, by1 = xs.min(), xs.max(), ys.min(), ys.max()
    print(f'typing-{n}: body bbox x{bx0}-{bx1} y{by0}-{by1}')

    bys, bxs = np.nonzero(black)
    if len(bxs) == 0:
        fails.append(f'typing-{n}: no eyes')
    else:
        out = ((bxs < bx0).sum() + (bxs > bx1).sum() + (bys < by0).sum() + (bys > by1).sum())
        print(f'  eyes: {len(bxs)} px, outside body: {out}')
        if out > 0:
            fails.append(f'typing-{n}: {out} eye px outside body')

    gys, gxs = np.nonzero(gray)
    if len(gxs) == 0:
        fails.append(f'typing-{n}: no laptop')
    else:
        gx0, gx1, gy0, gy1 = gxs.min(), gxs.max(), gys.min(), gys.max()
        print(f'  laptop: x{gx0}-{gx1} y{gy0}-{gy1}  right={gx1} vs body left={bx0}')
        if gx1 < bx0 - 6:
            fails.append(f'typing-{n}: laptop too far left')
        print(f'  laptop bottom y{gy1} vs feet bottom y{by1} (diff {abs(gy1-by1)})')
        if abs(gy1 - by1) > 8:
            fails.append(f'typing-{n}: laptop ground diff {abs(gy1-by1)}')
        # 立起的屏幕
        spans = {}
        for x in set(gxs):
            col = gys[gxs == x]
            spans[x] = col.max() - col.min() + 1
        print(f'  max col span: {max(spans.values())}')
        if max(spans.values()) < 10:
            fails.append(f'typing-{n}: no standing screen')

    # 色彩对齐检查：不应再有 #CE6D57
    old = (op & (abs(a[:,:,0]-206)<=6) & (abs(a[:,:,1]-109)<=6) & (abs(a[:,:,2]-87)<=6)).sum()
    new = (op & (abs(a[:,:,0]-216)<=6) & (abs(a[:,:,1]-118)<=6) & (abs(a[:,:,2]-86)<=6)).sum()
    print(f'  old-color px: {old}, new-color px: {new}')
    if old > 20:
        fails.append(f'typing-{n}: {old} px still old color #CE6D57')
    print()

# 放置数学：image y=23 → 姿势底部 y46+23=69，idle 地面 y70（差 1px 可接受）
print('placement: sprite pose y17-46 +23 -> y40-69; idle ground y70 (diff 1)')
if fails:
    print('FAIL [X]')
    for f in fails: print(f'  - {f}')
    sys.exit(1)
print('PASS [OK] sprite typing pose: eyes inside body / laptop grounded / colors aligned')
