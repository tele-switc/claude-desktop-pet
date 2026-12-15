// 打字姿态改用官方视频提取的贴图（用户确认过“和视频一致”的版本）：
// idle 保持上午 SVG 形象不变；typing-a/b 用 clawd-typing-a/b.png（已色彩对齐 #D87656）
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'index.html');
let s = fs.readFileSync(file, 'utf8');

// 替换整个 typing-a / typing-b 组为贴图
function groupBounds(str, marker) {
  const start = str.indexOf(marker);
  if (start < 0) throw new Error(marker + ' not found');
  let depth = 0, i = start;
  while (i < str.length) {
    const open = str.indexOf('<g', i), close = str.indexOf('</g>', i);
    if (open !== -1 && open < close) { depth++; i = open + 2; }
    else { depth--; i = close + 4; if (depth === 0) return [start, i]; }
  }
  throw new Error('group end not found');
}

for (const cls of ['cw-typing-a', 'cw-typing-b']) {
  const [a, b] = groupBounds(s, `<g class="cw-pose ${cls}">`);
  const tag = `<g class="cw-pose ${cls}"><image href="__ASSETS__/clawd-typing-${cls.slice(-1)}.png" x="0" y="23" width="90" height="60" style="image-rendering:pixelated"/></g>`;
  s = s.slice(0, a) + tag + s.slice(b);
}

// viewBox 扩到能容纳贴图姿势（姿势落在 x10-70, y40-69）
s = s.replace('<svg viewBox="12 32 84 42"', '<svg viewBox="8 32 88 42"');

// 运行时把 __ASSETS__ 占位符解析为真实 assets 路径（保持仓库可移植）
if (!s.includes('__ASSETS__')) throw new Error('placeholder missing');
if (!s.includes("replace(/__ASSETS__/g")) {
  const anchor = 'squash.innerHTML = orbSvg();';
  if (!s.includes(anchor)) throw new Error('innerHTML anchor not found');
  s = s.replace(anchor,
    "squash.innerHTML = orbSvg().replace(/__ASSETS__/g, new URL('assets/', location.href).href);");
}

fs.writeFileSync(file, s);
console.log('typing 姿态已切换为官方视频贴图（idle 不变）');
