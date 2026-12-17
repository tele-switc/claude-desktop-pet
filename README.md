# 非官方 Claude 小螃蟹桌宠

**把一只会在桌面散步的像素小螃蟹带到电脑上。**

先让小螃蟹在桌面走一圈，再决定是否启用与桌面客户端的联动。像素表现由本项目维护，互动行为沿用小蓝球方案，形象出处见下文。

开源项目 · [GitHub 仓库](https://github.com/tele-switc/claude-desktop-pet) · [开发路线](ROADMAP.md)

**项目文件**　[package.json](package.json) · [DESIGN.md](DESIGN.md)

行为代码源自 Kimi 小蓝球桌宠，改用像素小螃蟹形象。

## 下载（Windows 免安装）

不想装 Node.js？直接下打包好的版本：

1. 打开 [Releases](https://github.com/tele-switc/claude-desktop-pet/releases/latest)，下载 `claude-desktop-pet-v1.0.0-win-x64.zip`
2. 解压到任意文件夹
3. 双击 `Claude桌宠.exe`

解压后体积约 261 MB，因为里面带了整个 Electron 运行时。想让它跟着 Claude 桌面端自动上线，再双击运行一次 `安装守护-桌宠随Claude.bat`（见下文）。

## 它会做什么（与原 Kimi 桌宠完全一致）

- **螃蟹横行（claw walk）**：散步时像真螃蟹一样贴地横着走——四腿交替摆动、身体左右颠簸、朝行进方向转身；**不像 Kimi 蓝球那样蹦跳**。这是 Clawd（Claude Code 像素螃蟹吉祥物）的招牌动作，灵感来自 clawd-on-desk 的 `crabWalk` 状态。
- **戳它**（左键）：会疼，会抗议，有概率冒爱心眼或吓得瞪眼
- **拎起来**（按住拖动）：惊恐脸 + 果冻拉伸；拎超过 3 秒会流汗，松手落地有 20% 概率头晕
- **说话**（右键菜单）：原地蹦跶 + 冒气泡
- **滚轮缩放**：96–600px 无级调节，以鼠标为中心，气泡始终固定大小贴头顶
- **眼睛看向鼠标**：你在它旁边晃，它会看你
- **记住状态**：大小、位置和模式重启后自动恢复
- **两种模式**：`stay` 乖乖待着 / `kolo` 到处乱跑 / `peek` 边缘探头 / `sleep` 睡觉 / `auto` 自由百变
- **联动 Claude Code**：给它派活时同步"上班"（见下）
- **托盘图标**：macOS 菜单栏 / Windows 系统托盘
- **超强提醒**：等批准/提问超时没人理，闪现到鼠标旁上蹿下跳
- **跟着 Claude 桌面端在线**（Windows）：装了守护后，Claude 桌面端一开，桌宠自动出现在桌面（见下）
- **写代码时掏出电脑敲键盘**：Claude Code 一调工具，螃蟹就转身面对电脑、拿出笔记本敲键盘；停下来就把电脑收起（见下）

## 写代码时的「敲电脑」姿态

Claude Code 一进入工作状态（调工具），桌宠会：

1. **掏出电脑**——灰色笔记本从左上方滑入（0.28s 弹性展开）
2. **转身敲键盘**——同一只螃蟹朝左转身、眼睛移到左缘盯着屏幕、钳子上下敲击（0.36s 循环）
3. **切状态即收起**——一旦 Claude 停下（思考/搜索/提问/完成等），笔记本向右上方滑出消失，螃蟹转回正面待机

这是形象之外唯一新增的姿态层，**像素形象本身完全没动**（仍是最初那张 112×73 原图的还原）。

## 跟着 Claude 桌面端自动上线（Windows）

桌宠不会凭空自己启动。想让「Claude 桌面端开着 = 宠物在线」，装一次守护即可：

```bat
安装守护-桌宠随Claude.bat
```

它会：
- 在 Windows 启动项放一个隐藏守护（`pet-watchdog.vbs`），开机自动运行、全程无黑窗
- 每 3 秒检测一次：Claude 桌面端进程在、且桌宠没在 → 自动拉起桌宠；桌宠被关了也会重新拉起
- Claude 桌面端没开时，守护空转，不会拉起桌宠

关闭方式：删除启动项里的 `ClaudePetWatchdog.vbs`，或在 `%APPDATA%\claude-desktop-pet\settings.json` 里设 `"petFollowDesktop": false`。

> 注：原 Kimi 桌宠只有「跟着 Windows 开机自启」（`setLoginItemSettings`），没有「跟着 Claude 在线」这层联动——这是 Claude 版新增的能力。

## 形象来源

珊瑚橙像素小螃蟹，严格按用户提供的 112×73 像素图坐标还原为矢量 SVG：

- 主色 `#D87656`（顶盖高光 `#EBC0AB`、四条小腿 `#DD876B`）
- 两只方形小黑眼
- 两侧钳臂、四条小腿
- 完整表情系统（开心/惊吓/生气/睡觉/爱心/晕眩/思考/专注/搜索/提问/流汗）

## 智能绑定（双击 / 菜单"打开 Claude"）

桌宠会**自动检测你电脑装了什么**，决定双击绑定谁，无需配置：

| 检测结果 | 绑定行为 |
|---|---|
| 装了 Claude 桌面端（WindowsApps 商店版 / 常规安装 / 桌面快捷方式 / macOS .app） | 双击唤醒/打开**桌面端**（走快捷方式时保留 `--proxy-server` 等启动参数） |
| 只装了 Claude Code CLI（`claude` 在 PATH / 本地 npm 全局） | 双击开一个**终端**跑 `claude` |
| 都没装 | 气泡提示未检测到 |

右键菜单 →「绑定目标」可手动切换 `自动检测 / 桌面端 / 终端`（未安装的项灰掉）。检测每次打开时现做，装了新东西立即可用。

> 本机实测：识别为 `Claude 桌面端`（`Claude (English).lnk`），CLI 也同时检测到。

## 从源码运行

需要 Node.js ≥ 18。

```bash
git clone https://github.com/tele-switc/claude-desktop-pet.git
cd claude-desktop-pet
npm install
npm start
```

或直接双击 `启动桌宠.bat` / `node_modules\electron\dist\electron.exe .`

> 浏览器预览：直接双击 `index.html`（动画都在，只是没有桌面窗口，不会满屏走）。

## 联动 Claude Code（可选，默认开启）

开箱自动安装：首次启动若检测到 `~/.claude`，会自动把 hook 脚本配好。

| Claude Code 状态 | 桌宠表情 |
| --- | --- |
| 你发出任务 / 工具间隙的思考 | 思考脸（眯眯眼 + 头顶大齿轮旋转） |
| 调用搜索类工具 | 默认眼 + 头顶大放大镜 |
| 调用其他工具 | 斜眼坚定 + 身前大键盘 |
| 向你提问 | 挑眉 + 头顶红色问号 |
| 请求权限 | 挑眉 + 头顶红色感叹号 |
| 回合完成 | 开心脸 + 气泡"搞定！" |
| 回合失败 | 晕眩脸 |
| 打断 / 会话结束 | 恢复默认 |

多会话按优先级汇总；脚下一排指示点数量 = 开着的会话窗口数。

## 自动化测试（开发用）

```bash
npm test
```

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `main.js` | 主进程：透明无边框窗口、置顶、托盘、右键菜单、窗口移动、大小位置模式持久化、联动轮询 |
| `agent-hook.cjs` | Claude Code hook 自动安装（写入 `~/.claude/settings.json` 的 JSON hooks 格式，合并保留用户已有 hooks） |
| `agent-state.cjs` | 多会话 agent 状态聚合 |
| `display-areas.cjs` | 多显示器几何 |
| `mac-window.cjs` | macOS 原生窗口行为 |
| `preload.js` | 预加载：只暴露桌宠需要的 IPC 通道 |
| `index.html` | 渲染层：Claude 像素螃蟹矢量形象 + 姿态系统（idle/typing）+ 行为状态机 |
| `pet-hook.cjs` | Claude Code hooks 桥接脚本（事件 → 按会话写状态文件） |
| `pet-watchdog.vbs` | Windows 守护：Claude 桌面端在线时自动拉起桌宠 |
| `gen-icon.cjs` | 图标生成 |
| `assets/` | 图标（Claude 蟹剪影） |

## 致谢

行为代码克隆自 [hhhzxyhhh/kimi-desktop-pet](https://github.com/hhhzxyhhh/kimi-desktop-pet)，仅替换形象与品牌文案。macOS 窗口行为部分借鉴 [Clawd On Desk](https://github.com/rullerzhou-afk/clawd-on-desk)。
