// Claude Code 联动自动安装：检测到 ~/.claude 就把 hook 装进 Claude Code 真正读的 settings.json。
// Claude Code 不读 config.toml（那是 Kimi Code 的机制）——照搬 Kimi 安装逻辑会让联动完全失效。
// Claude Code hooks 是 settings.json 顶层 "hooks" 键：{ "PreToolUse": [ { matcher, hooks: [...] } ], ... }
// 用户已有其他 hooks（guard-bash 等）时必须合并保留；用户手动卸载过则尊重不再装。
// 纯 Node 模块（不碰 Electron）：main.js 启动时调用，test-hook.cjs 单测直接驱动
const fs = require('fs');
const path = require('path');

const MARK = 'pet-hook.cjs';
const EVENTS = ['UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PermissionRequest', 'PermissionResult',
  'Stop', 'StopFailure', 'Interrupt', 'SessionStart', 'SessionEnd', 'Notification', 'SubagentStart', 'SubagentStop'];

// 生成一个 hook 条目（Claude Code settings.json 格式）
function hookEntry(hookDst) {
  // 路径统一用正斜杠，JSON 里无需转义反斜杠，也更跨平台
  const p = hookDst.replace(/\\/g, '/');
  return {
    type: 'command',
    command: `node "${p}"`,
    timeout: 10,
    // 自定义标记键：用于识别本桌宠装的条目（Claude Code 忽略未知键）
    _pet_marker: 'claude-desktop-pet'
  };
}

// 判断某个 hook 条目是不是本桌宠装的
function isPetEntry(h) {
  return h && (h._pet_marker === 'claude-desktop-pet' || /pet-hook\.cjs/.test(String(h.command || '')));
}

// opts: { claudeHome, hookSrc, loadSettings, patchSettings, log? }
function ensureAgentHook({ claudeHome, hookSrc, loadSettings, patchSettings, log = console.log }) {
  try {
    if (!fs.existsSync(claudeHome)) return; // 没装 Claude Code，跳过
    const hookDst = path.join(claudeHome, 'hooks', MARK);
    const settingsPath = path.join(claudeHome, 'settings.json');
    // settings.json 可能不存在（刚装 Claude Code 还没写过配置）
    let settings = {};
    try { settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8')); } catch {}
    const st = loadSettings();
    const hooks = settings.hooks && typeof settings.hooks === 'object' ? settings.hooks : {};

    // 收集现有配置里所有本桌宠的条目（跨事件扫一遍）
    const existing = [];
    for (const evName of Object.keys(hooks)) {
      for (const group of (Array.isArray(hooks[evName]) ? hooks[evName] : [])) {
        for (const h of (Array.isArray(group && group.hooks) ? group.hooks : [])) {
          if (isPetEntry(h)) existing.push({ evName, group, h });
        }
      }
    }

    if (existing.length) {
      // 已安装：同步脚本内容
      const src = fs.readFileSync(hookSrc, 'utf8');
      const dst = fs.existsSync(hookDst) ? fs.readFileSync(hookDst, 'utf8') : '';
      if (src !== dst) {
        fs.mkdirSync(path.dirname(hookDst), { recursive: true });
        fs.copyFileSync(hookSrc, hookDst);
      }
      // 补齐缺失事件：pet 条目所在的组挂在哪个事件名下就补哪
      const have = new Set(existing.map(x => x.evName));
      const missing = EVENTS.filter(e => !have.has(e));
      if (missing.length) {
        for (const ev of missing) {
          if (!Array.isArray(hooks[ev])) hooks[ev] = [];
          hooks[ev].push({ hooks: [hookEntry(hookDst)] }); // 全事件组：不带 matcher，对所有工具/消息生效
        }
        settings.hooks = hooks;
        fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
        log('[agent-link] 已补充 hook 事件:', missing.join(', '));
      }
      if (!st.agentLinkInstalled) patchSettings({ agentLinkInstalled: true });
      return;
    }

    if (st.agentLinkInstalled) {
      // 标记在但 settings.json 里一个 pet 条目都没有：多半是从旧机制（config.toml）迁移/用户清理过。
      // 自愈：检查旧位置 config.toml 是否还残留 pet 块——残留说明是旧机制安装（Claude Code 不读它），
      // 视为需要迁移重装；无残留说明用户真的手动卸载过，尊重不再装。
      const legacyCfg = path.join(claudeHome, 'config.toml');
      const legacy = fs.existsSync(legacyCfg) && /pet-hook\.cjs/.test(fs.readFileSync(legacyCfg, 'utf8'));
      if (!legacy) return;
      log('[agent-link] 检测到旧 config.toml 机制安装，迁移到 settings.json');
    }

    // 全新安装：拷 hook 脚本 + 往 settings.json 合并写入（保留用户已有 hooks，如 guard-bash）
    fs.mkdirSync(path.dirname(hookDst), { recursive: true });
    fs.copyFileSync(hookSrc, hookDst);
    for (const ev of EVENTS) {
      if (!Array.isArray(hooks[ev])) hooks[ev] = [];
      hooks[ev].push({ hooks: [hookEntry(hookDst)] });
    }
    settings.hooks = hooks;
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
    patchSettings({ agentLinkInstalled: true });
    log('[agent-link] hook 已自动安装到', settingsPath);
  } catch (e) {
    log('[agent-link] 自动安装跳过:', e.message);
  }
}

// 卸载：把本桌宠的条目从 settings.json 摘掉（test 用，也供用户手动清理）
function removeAgentHook({ claudeHome, log = console.log }) {
  try {
    const settingsPath = path.join(claudeHome, 'settings.json');
    let settings = {};
    try { settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8')); } catch {}
    const hooks = settings.hooks || {};
    let removed = 0;
    for (const evName of Object.keys(hooks)) {
      if (!Array.isArray(hooks[evName])) continue;
      hooks[evName] = hooks[evName].filter(group => {
        const arr = Array.isArray(group && group.hooks) ? group.hooks : [];
        const keep = arr.filter(h => !isPetEntry(h));
        removed += arr.length - keep.length;
        if (keep.length === 0) return false;     // 组里只剩 pet 条目：整组删
        group.hooks = keep;                       // 还有别人的条目：保留组
        return true;
      });
      if (hooks[evName].length === 0) delete hooks[evName];
    }
    settings.hooks = hooks;
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
    try { fs.rmSync(path.join(claudeHome, 'hooks', MARK), { force: true }); } catch {}
    log(`[agent-link] 已卸载 ${removed} 个 pet hook 条目`);
    return removed;
  } catch (e) {
    log('[agent-link] 卸载失败:', e.message);
    return 0;
  }
}

module.exports = { ensureAgentHook, removeAgentHook, hookEntry, isPetEntry, EVENTS, MARK };
