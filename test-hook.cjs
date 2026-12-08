// agent-hook.cjs 单元测试：纯 Node，不需要 Electron 和显示器，任何平台都能跑
// 验证目标：hook 写进 Claude Code 真正读的 settings.json（JSON hooks 格式），且不破坏用户已有 hooks
// 用法: node test-hook.cjs
const fs = require('fs');
const os = require('os');
const path = require('path');
const { ensureAgentHook, removeAgentHook, hookEntry, isPetEntry, EVENTS, MARK } = require('./agent-hook.cjs');

let failures = 0;
function checkTrue(name, cond, detail = '') {
  if (!cond) failures++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
}

// 造一个隔离环境：临时目录当 fake Claude Code 家目录 + 假 hook 源文件 + 内存 settings
function makeEnv({ settings = {}, withClaudeHome = true, preHooks = null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pet-hook-test-'));
  const claudeHome = path.join(dir, '.claude');
  if (withClaudeHome) fs.mkdirSync(claudeHome, { recursive: true });
  const hookSrc = path.join(dir, 'src', MARK);
  fs.mkdirSync(path.dirname(hookSrc), { recursive: true });
  fs.writeFileSync(hookSrc, '// hook 源文件 v1\n');
  if (preHooks) {
    fs.writeFileSync(path.join(claudeHome, 'settings.json'),
      JSON.stringify({ env: { NO_PROXY: 'a' }, hooks: preHooks }, null, 2));
  }
  return {
    claudeHome, hookSrc, settings,
    run() {
      ensureAgentHook({
        claudeHome: this.claudeHome, hookSrc: this.hookSrc,
        loadSettings: () => this.settings,
        patchSettings: (p) => { this.settings = { ...this.settings, ...p }; },
        log: () => {},
      });
    },
    readJson() {
      const p = path.join(claudeHome, 'settings.json');
      try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return {}; }
    },
    hookDst: () => path.join(claudeHome, 'hooks', MARK),
  };
}

// 从 settings.json 抽出所有 pet hook 的 command
function petCommands(json) {
  const out = [];
  for (const evName of Object.keys(json.hooks || {})) {
    for (const group of (json.hooks[evName] || [])) {
      for (const h of (group.hooks || [])) {
        if (isPetEntry(h)) out.push(h.command);
      }
    }
  }
  return out;
}

// T1: hookEntry 路径统一正斜杠（JSON 无需转义反斜杠，也跨平台）
const e1 = hookEntry('C:\\Users\\小明\\.claude\\hooks\\pet-hook.cjs');
checkTrue('T1 路径转正斜杠且命令完整', e1.command === 'node "C:/Users/小明/.claude/hooks/pet-hook.cjs"', e1.command);

// T2: isPetEntry 靠标记或命令识别，别人的条目不误判
checkTrue('T2a 带 _pet_marker 的条目被识别', isPetEntry({ _pet_marker: 'claude-desktop-pet', command: 'x' }));
checkTrue('T2b pet-hook.cjs 命令被识别', isPetEntry({ command: 'node "/a/pet-hook.cjs"' }));
checkTrue('T2c 用户自己的 hook 不误判', !isPetEntry({ command: 'powershell -File guard-bash.ps1' }));

// T3: 首次安装：全部事件落进 settings.json + hook 文件复制 + 设置打标
let env = makeEnv({ settings: { scale: 0.4 } });
env.run();
const j3 = env.readJson();
checkTrue('T3 全部事件已安装', EVENTS.every(e => Array.isArray(j3.hooks?.[e]) && j3.hooks[e].length === 1));
checkTrue('T3 hook 文件已复制', fs.readFileSync(env.hookDst(), 'utf8') === '// hook 源文件 v1\n');
checkTrue('T3 设置已标记且保留原键', env.settings.agentLinkInstalled === true && env.settings.scale === 0.4);
const cmds3 = petCommands(j3);
checkTrue('T3 command 路径正确', cmds3.length === EVENTS.length && cmds3.every(c => c === `node "${env.hookDst().replace(/\\/g, '/')}"`));

// T4: 幂等：再跑一次不重复
env.run();
const j4 = env.readJson();
checkTrue('T4 重复运行不重复安装', petCommands(j4).length === EVENTS.length, `条目数=${petCommands(j4).length}`);

// T5: 合并保护：用户已有 guard-bash 等 hooks → 安装后原样保留
env = makeEnv({
  preHooks: {
    PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'powershell guard-bash.ps1' }] }],
    SessionStart: [{ hooks: [{ type: 'command', command: 'powershell session-start.ps1' }] }],
    Stop: [{ hooks: [{ type: 'command', command: 'pwsh stop-hook-run.ps1' }] }],
  }
});
env.run();
const j5 = env.readJson();
const preBash = j5.hooks.PreToolUse.filter(g => (g.matcher === 'Bash'));
checkTrue('T5 用户 PreToolUse/Bash 组保留', preBash.length === 1 && preBash[0].hooks.length === 1 && /guard-bash/.test(preBash[0].hooks[0].command));
checkTrue('T5 用户 SessionStart 组保留', j5.hooks.SessionStart.some(g => (g.hooks || []).some(h => /session-start/.test(h.command || ''))));
checkTrue('T5 用户 Stop 组保留', j5.hooks.Stop.some(g => (g.hooks || []).some(h => /stop-hook-run/.test(h.command || ''))));
checkTrue('T5 全部 pet 事件也装上了', EVENTS.every(e => Array.isArray(j5.hooks[e])));
// PreToolUse 组数 = 用户 1 组 + pet 1 组
checkTrue('T5 PreToolUse 组数=2（用户+pet）', j5.hooks.PreToolUse.length === 2, `实际=${j5.hooks.PreToolUse.length}`);

// T6: 升级场景：旧版只装了部分事件 → 补齐，且不与已有 pet 条目重复
env = makeEnv({ preHooks: { Stop: [{ hooks: [hookEntry('C:/x/pet-hook.cjs')] }] } });
env.run();
const j6 = env.readJson();
checkTrue('T6 旧配置补齐缺失事件', EVENTS.every(e => Array.isArray(j6.hooks[e]) && j6.hooks[e].length >= 1));
checkTrue('T6 已有 Stop 不重复', petCommands(j6).filter(c => c.includes('pet-hook')).length === EVENTS.length,
  `pet 条目总数=${petCommands(j6).length}`);

// T7: 用户手动卸载过（标记在、settings 里没 pet 条目）→ 尊重不再装
env = makeEnv({ settings: { agentLinkInstalled: true } });
env.run();
checkTrue('T7 手动卸载后不再自动装', Object.keys(env.readJson().hooks || {}).length === 0 && !fs.existsSync(env.hookDst()));

// T8: 没装 Claude Code → 完全不动
env = makeEnv({ withClaudeHome: false });
env.run();
checkTrue('T8 无 Claude Code 目录则跳过', !fs.existsSync(env.claudeHome) && env.settings.agentLinkInstalled === undefined);

// T9: hook 文件过时 → 同步成最新
env = makeEnv({ preHooks: { Stop: [{ hooks: [hookEntry('C:/x/pet-hook.cjs')] }] } });
fs.mkdirSync(path.dirname(env.hookDst()), { recursive: true });
fs.writeFileSync(env.hookDst(), '// 旧版 hook\n');
env.run();
checkTrue('T9 过时 hook 文件被同步', fs.readFileSync(env.hookDst(), 'utf8') === '// hook 源文件 v1\n');

// T10: settings.json 不存在也能全新安装
env = makeEnv();
fs.rmSync(path.join(env.claudeHome, 'settings.json'), { force: true });
env.run();
checkTrue('T10 空 settings 也能安装', EVENTS.every(e => Array.isArray(env.readJson().hooks?.[e])));

// T11: removeAgentHook 只删自己的条目，用户的条目原样保留
env = makeEnv({
  preHooks: {
    PreToolUse: [
      { matcher: 'Bash', hooks: [{ type: 'command', command: 'powershell guard-bash.ps1' }] },
      { hooks: [hookEntry('C:/x/pet-hook.cjs')] },
    ],
    Stop: [{ hooks: [hookEntry('C:/x/pet-hook.cjs')] }],
  }
});
const removed = removeAgentHook({ claudeHome: env.claudeHome, log: () => {} });
const j11 = env.readJson();
checkTrue('T11 删掉 2 个 pet 条目', removed === 2, `removed=${removed}`);
checkTrue('T11 用户 guard-bash 保留', (j11.hooks.PreToolUse || []).some(g => (g.hooks || []).some(h => /guard-bash/.test(h.command || ''))));
checkTrue('T11 空组被清掉', !(j11.hooks.Stop));

console.log(failures === 0 ? '\n全部通过 ✅' : `\n${failures} 项失败 ❌`);
process.exit(failures === 0 ? 0 : 1);
