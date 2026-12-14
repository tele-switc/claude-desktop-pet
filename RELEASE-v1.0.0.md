# v1.0.0 — 第一个能直接双击用的版本

一只住在桌面上的像素小螃蟹，会看你、会怕痒、会翘着腿横行，还会跟着 Claude Code 一起上班。

## 下载

- `claude-desktop-pet-v1.0.0-win-x64.zip`（Windows，免安装，约 109 MB）
- 解压后双击 `Claude桌宠.exe`。不需要装 Node.js。

## 这个版本能做什么

- 透明无边框置顶小窗，像素螃蟹形象
- 戳它 / 拎起来 / 右键说话 / 滚轮缩放 96–600px
- 眼睛跟着鼠标，记住大小、位置和模式
- 五种模式：`stay` `kolo` `peek` `sleep` `auto`
- 联动 Claude Code：思考 / 搜索 / 敲代码 / 提问 / 请求权限 / 完成，各有表情
- Windows：装一次守护，Claude 桌面端一开，桌宠自动上线

## 安装说明

1. Windows 首次运行 `Claude桌宠.exe` 若出现 SmartScreen 提示，点「更多信息」→「仍要运行」（未做代码签名，属正常现象）。
2. 想要「Claude 桌面端开着 = 桌宠在线」，在解压目录里再双击一次 `安装守护-桌宠随Claude.bat`。
3. 关闭守护：删除启动项里的 `ClaudePetWatchdog.vbs`，或在 `%APPDATA%\claude-desktop-pet\settings.json` 设 `"petFollowDesktop": false`。

## 已知问题

- 未做代码签名，Windows 会弹 SmartScreen
- 打包只出了免安装 zip，没有安装包（electron-builder 的 portable 打包需要符号链接权限）
- macOS 未打包，只能从源码跑

## 致谢

行为代码来自 [hhhzxyhhh/kimi-desktop-pet](https://github.com/hhhzxyhhh/kimi-desktop-pet)，形象与品牌换成了 Claude 像素螃蟹。macOS 窗口行为部分借鉴 [Clawd On Desk](https://github.com/rullerzhou-afk/clawd-on-desk)。
