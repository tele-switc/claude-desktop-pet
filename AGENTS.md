# AGENTS.md

非官方 Claude 小螃蟹桌宠（Electron）。透明无边框置顶窗，矢量绘制的像素螃蟹形象，联动 Claude Code hooks 显示工作状态。

## 测试

```bash
npm test   # 纯 Node 单测（hook 安装 + 多会话聚合 + pet-hook 事件桥 + 多显示器几何），跨平台
set CLAUDE_PET_ALLOW_MULTI=1 && set CLAUDE_PET_STATE_DIR=%TEMP%\claude-pet-test-state && set CLAUDE_PET_REMIND_MIN=1
node_modules\.bin\electron . --remote-debugging-port=9223
node test-cdp.mjs   # CDP 行为回归（需上一条实例在跑）
```

CI 里单测和 CDP 都跑（macOS + Windows 双 runner 真 GUI），push 即拦。

## 约定

- 主进程 `main.js` 单实例运行；测试实例必须带 `CLAUDE_PET_ALLOW_MULTI=1` 和独立 `CLAUDE_PET_STATE_DIR`
- Claude Code 联动逻辑在纯 Node 模块里（`agent-hook.cjs` 安装、`agent-state.cjs` 多会话聚合、`pet-hook.cjs` 事件桥），可单测，不依赖 Electron
- 多显示器几何在 `display-areas.cjs`（纯函数，拓扑无关）；macOS 原生窗口行为在 `mac-window.cjs`（koffi FFI + SkyLight，仅 mac 惰性加载）
- koffi 是运行时依赖；Windows 上 `mac-window.cjs` 全部走 isMac 守卫直接返回
- 形象定义在 `index.html` 的 `orbSvg()`，像素坐标严格对应源图 112×73 画布；改动前先看 `DESIGN.md`
- 改完必须跑 `npm test` + `node test-cdp.mjs` 两套
