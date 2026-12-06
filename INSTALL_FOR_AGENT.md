# Memory Harness (`agy-memory-harness`) — Antigravity Agent 自动安装指引

当你收到本插件仓库（`https://github.com/antigravity-plugins/agy-memory-harness`）或本地克隆目录时，请严格按以下步骤在用户本机完成安装与热加载验证。

## 安全与边界约束（必须遵守）
1. **绝对不要**在用户其他打开的项目工作区内修改代码；默认安装目标是 `~/.gemini/config/plugins/memory-harness/`（同时兼容用户通过 `agy plugin install` 安装至 `~/.gemini/config/plugins/agy-memory-harness/`）。
2. **绝对不要**手动修改 `~/.gemini/config/config.json`，也不要调用受限状态变更 RPC（`JetboxWriteState`、`InstallCustomization`）。将插件放到 `~/.gemini/config/plugins/memory-harness/` 后，Antigravity 会自动发现并启用。
3. 仓库已预置零运行时依赖构建产物 `dist/`（`mcp-server.mjs`、`hook.mjs`、`app.html`），仅需 **Node.js >= 20** 即可直接安装与运行，无需执行 `npm install`。

## 安装与热加载步骤

1. 确认本机已安装 Node.js >= 20：
   ```bash
   node -v
   ```
2. 若尚未获取仓库，可执行浅克隆：
   ```bash
   git clone --depth 1 https://github.com/antigravity-plugins/agy-memory-harness.git
   cd agy-memory-harness
   ```
   *(若本地源码有改动且需重新打包，再执行 `npm install && npm run build`。)*
3. 运行一键安装器（自动拷贝产物到 `~/.gemini/config/plugins/memory-harness/`，保留既有 `rules/AGENTS.local.md`，并向本地 Language Server 发送只读 `GetAllPlugins`、`RefreshMcpServers` 与 `GetMcpServerStates` 完成热刷新）：
   ```bash
   node scripts/install.mjs install
   ```
   *(如需按项目隔离安装，可传 `--project <repoDir>`；如需自定义目标路径，可传 `--target-dir <dir>`。)*
4. 运行诊断并确认输出中 `installed: true`、`hasDist: true`，且 `mcpState` 处于已连接/就绪状态，包含 `open_memory_harness`、`memory`、`skill_manage`、`dtodo` 工具：
   ```bash
   node scripts/install.mjs doctor
   ```
5. 向用户汇报安装路径、管理页面链接 `[memory-harness](customization://memory-harness)`，并可直接调用一次 `open_memory_harness({})` 展示右侧面板。
