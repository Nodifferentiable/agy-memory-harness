<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/logo-light.svg" />
  <img src="assets/logo.svg" alt="agy-memory-harness logo" width="84" />
</picture>

# agy-memory-harness

**Google Antigravity 实时会话跟随增强伴侣 — 五轨零污染记忆、项目 ⇄ 全局技能工坊、第 0 行规则预算仪与轨迹中文透视**

[![Antigravity Plugins & Skills Suite](https://img.shields.io/badge/Part%20of-Antigravity%20Plugins%20%26%20Skills%20Suite-818CF8?style=flat-square&labelColor=0F172A)](https://github.com/antigravity-plugins/antigravity-plugins)
[![30s 在线体验](https://img.shields.io/badge/Live_Playground-30s_Interactive_Demo-0052FF?style=flat-square&labelColor=0F172A)](https://antigravity-plugins.github.io/#memory-harness)
[![版本](https://img.shields.io/github/v/tag/antigravity-plugins/agy-memory-harness?label=version&sort=semver&style=flat-square&color=38BDF8&labelColor=0F172A)](CHANGELOG.md)
[![CI](https://img.shields.io/github/actions/workflow/status/antigravity-plugins/agy-memory-harness/ci.yml?branch=main&label=CI&style=flat-square&logo=githubactions&logoColor=white&labelColor=0F172A)](https://github.com/antigravity-plugins/agy-memory-harness/actions/workflows/ci.yml)
[![Suite Stars](https://img.shields.io/github/stars/antigravity-plugins/antigravity-plugins?style=flat-square&label=Suite%20Stars&color=FACC15&labelColor=0F172A)](https://github.com/antigravity-plugins/antigravity-plugins)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-22C55E?style=flat-square&logo=node.js&logoColor=white&labelColor=0F172A)](#快速开始)
[![零运行期依赖](https://img.shields.io/badge/runtime%20deps-0-38BDF8?style=flat-square&labelColor=0F172A)](#架构原理与方案对比)
[![支持平台](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-64748B?style=flat-square&labelColor=0F172A)](#快速开始)
[![MIT 协议](https://img.shields.io/badge/license-MIT-22C55E?style=flat-square&labelColor=0F172A)](LICENSE)
[![Glama MCP Server](https://glama.ai/mcp/servers/antigravity-plugins/agy-memory-harness/badges/score.svg)](https://glama.ai/mcp/servers/antigravity-plugins/agy-memory-harness)

[English](README.md) · 简体中文 · [五大标签页工作台](#五大标签页可视化工作台-open_memory_harness) · [快速开始](#快速开始) · [架构对比](#架构原理与方案对比) · [工具与钩子](#mcp-工具清单与生命周期钩子) · [命令行与开发](#命令行与开发指南) · [插件矩阵](#antigravity-plugins--skills-suite)

</div>

<br />

> **所属生态：[Antigravity Plugins & Skills Suite](https://github.com/antigravity-plugins/antigravity-plugins)** — 专为 **Google Antigravity**（Desktop 2.0、IDE 与 CLI `agy`）打造，与原生 **Overview (`Ctrl+Alt+O`)**、**Orchestrator**、`/swarm`、`/learn` 深度互补而不重复造轮子。欢迎免安装直接进入 [**30 秒交互工作台**](https://antigravity-plugins.github.io/#memory-harness) 体验，并前往总仓 **[antigravity-plugins/antigravity-plugins](https://github.com/antigravity-plugins/antigravity-plugins)** 点亮 ⭐ **Star**。

**`agy-memory-harness`**（`memory-harness` v0.4.0）集成了**零运行时依赖的 Node.js MCP 服务端 + 五标签页 MCP App 可视化工作台**（`dist/mcp-server.mjs`、`dist/app.html`）以及**零工具阻塞的生命周期钩子**（`dist/hook.mjs`）。当你在 Antigravity 中点击运行中会话或左侧栏历史闲置会话时，工作台自动随焦点与项目工作区同步切换——一体化呈现**第 0 行生效规则与 `20,000` Token 预算计量**、**带内置中文翻译的三泳道轨迹透视**、**项目 ⇄ 全局双栏技能与规则工坊**、**零 Git 污染五轨记忆**以及**跨会话四轨待办（`dtodo`）**。

| 可视化 MCP App | 五轨隔离记忆 | 工具前后钩子延迟 | 原生规则预算计量 |
| :---: | :---: | :---: | :---: |
| **5 大标签页**<br><sub>轨迹 · 技能 · 记忆与规则 · 待办 · 设置</sub> | **零 Git 污染**<br><sub>`USER` · `MEMORY` · 分支 `KEY` · `PROJECT_LOG` · `daily/`</sub> | **0 ms**<br><sub>无 `PreToolUse` / `PostToolUse`；`PreInvocation` 无变更输出 `{}`</sub> | **24 KB / 20k Token**<br><sub>实时透视 `AGENTS.md`、`.agents/rules` 与已启用插件规则</sub> |

---

## 五大标签页可视化工作台 (`open_memory_harness`)

在对话中调用 `open_memory_harness({})` 即可在 Antigravity 右侧 **辅助面板 (`aux_pane`)** 打开工作台（也可从左侧边栏全屏入口 **Memory Harness** 启动）。顶栏内置**自动跟随**开关：结合窗口标题识别、`active_session.json`、Hook 事件与 `visibilitychange` 实时追踪活跃与历史会话，也支持随时点击**固定会话**锁定视角。

### 1. 轨迹透视与第 0 行上下文快照 (`轨迹透视`)

- **第 0 行生效规则全景快照**：自动汇总当前生效的层级 `AGENTS.md`、`<project>/.agents/rules/*.md`、`~/.gemini/config/rules/*.md` 与已启用插件规则，实时展示单文件 **`24 KB` 截断上限**与总计 **`20,000` Token 规则预算条**、`SessionStart` 注入片段、`<CONTEXT_SUMMARY>` 及已识别工具集合。
- **主从手风琴 + 三泳道耗时时间轴**：直读 `transcript.jsonl` 原生 `Created At / Completed At` 时间戳与 Hook 耗时，绘制 `输入 / 模型 / 工具` 三泳道；自动过滤嵌套子代理杂项列表并保留可跳转子代理链接，支持从 `transcript_full.jsonl` 弹出完整未截断载荷。
- **内置英文一键译中文与书签**：模型 `Thinking` 思考链、原生规则和系统上下文均支持一键译为简体中文（内置 Google GTX 或自定义 OpenAI 兼容接口，并缓存于 `translations_cache.json`）。

### 2. 项目 ⇄ 全局双栏技能工坊 (`技能工坊` · `skill_manage`)

- **双栏对照视图**：并排管理 `<project>/.agents/skills/`（项目专属）与 `~/.gemini/config/skills/`（全局通用），自动过滤 `config.json` 中已停用插件的技能。
- **完整可视生命周期**：向导模板一键新建、`SKILL.md` 及 `scripts/` / `references/` 多文件在线编辑、启停开关、安全删除、项目 ⇄ 全局一键**升级/降级**、将只读插件或内置技能一键 **Fork** 为可定制技能，以及集中审校 Agent 通过 `skill_manage` 提交的待确认技能。

### 3. 零 Git 污染五轨记忆 ⇄ 原生规则双向桥 (`记忆与规则` · `memory`)

| 记忆轨道 | 存储文件与隔离粒度 | 开局注入策略 | 写入与审校策略 |
| :--- | :--- | :--- | :--- |
| **`key`** | `${PLUGIN_DATA}` 内 `KEY.md`（**项目 + Git 分支隔离**） | `SessionStart` 按当前分支过滤固定注入 | `propose` 进入隔离区审批（可配直写） |
| **`memory`** | `MEMORY.md`（**跨项目全局公知**） | `SessionStart` 固定注入 | `propose` 进入隔离区审批 |
| **`user`** | `USER.md`（**开发者个人习惯偏好**） | `SessionStart` 固定注入 | `propose` 进入隔离区审批 |
| **`project`** | `PROJECT_LOG.md`（单项目每轮工作流水） | `SessionStart` 带出近期 3 条 + 按需 `list` | `Stop` 钩子 0 Token 自动记录 |
| **`daily`** | `daily/YYYY-MM-DD.md`（跨项目每日汇总） | 按需 `memory(action="list")` 检索 | `Stop` 钩子 0 Token 自动记录 |

- **Bigram-Jaccard 自动去重与 Drift Guard 漂移保护**：写入隔离区前自动去重相似条目，覆写被外部手动修改的记忆文件前自动生成备份以防误覆盖。
- **原生 Rules 双向迁移**：任意 `KEY.md` 或 `MEMORY.md` 条目可一键导出为 `.agents/rules/*.md` 或 `~/.gemini/config/rules/*.md`，支持工作台内直接编辑原生规则、项目/全局互迁及旧规则回导干净记忆。

### 4. 跨会话四轨持久化待办 (`跨会话待办` · `dtodo`)

- 提供**四象限看板（`q1`–`q4`）**与列表视图，严格按 **`project`（当前项目）**、**`work`（全局工作）**、**`life`（生活）**、**`daily`（今日）** 四轨持久化追踪，让跨天多会话任务不再随单轮对话结束而遗失。

### 5. 设置、便携备份与指令速查 (`设置与指南`)

- 所有开关保存即热生效（界面语言、主题、自动流水、开局带入项目进展、分支过滤、行内提示模式、自定义翻译接口）。
- **便携导入导出与可选 Git 同步**：支持整包 JSON 导出导入与原始 Markdown 目录去重导入，并可选同步至独立孤儿分支 `memory-harness/<projectId>`。

---

## 快速开始

**环境要求**：**Node.js >= 20**（零第三方运行时依赖，仓库自带预构建产物 `dist/`）。

### Windows（PowerShell）

```powershell
irm https://raw.githubusercontent.com/antigravity-plugins/agy-memory-harness/main/install.ps1 | iex
```

### macOS / Linux

```bash
curl -fsSL https://raw.githubusercontent.com/antigravity-plugins/agy-memory-harness/main/install.sh | sh
```

<details>
<summary>更多安装方式（本地克隆、按项目目录安装、自定义目标目录、独立 MCP 客户端、<code>agy</code> CLI、让 Antigravity 自动安装）</summary>

#### 本地克隆安装（全平台通用）

```bash
git clone https://github.com/antigravity-plugins/agy-memory-harness.git
cd agy-memory-harness
node scripts/install.mjs install
```

#### 按项目仓库隔离安装（`.agents/plugins/memory-harness`）

```bash
node scripts/install.mjs install --project /path/to/your-repo
```

#### 指定自定义目标目录

```bash
node scripts/install.mjs install --target-dir /path/to/plugins/memory-harness --no-ls
```

#### 输出独立 MCP 配置（Claude Code、Codex、Cursor 等）

```bash
node scripts/install.mjs mcp-config
```

#### 使用 `agy` 官方 CLI

```bash
agy plugin install /path/to/agy-memory-harness
agy plugin enable agy-memory-harness
```

*(说明：`hooks.json` 与 `mcp-server.mjs` 同时兼容 `~/.gemini/config/plugins/memory-harness` 与 `~/.gemini/config/plugins/agy-memory-harness` 双路径，且 `plugin.json` 保持 `name: "memory-harness"` 以无缝兼容既有 `plugin_data` 数据目录。)*

#### 让 Antigravity Agent 全自动安装

详细热加载与验收步骤见 [INSTALL_FOR_AGENT.md](INSTALL_FOR_AGENT.md)。

</details>

> **Glama MCP 目录与在线调试：** 可前往 [agy-memory-harness Glama 主页](https://glama.ai/mcp/servers/antigravity-plugins/agy-memory-harness) 浏览在线工具 Schema 与质量评分（TDQS），并通过 [MCP Inspector](https://glama.ai/mcp/inspector) 在线预览与调试。

### 在 Antigravity 中验证

终端运行 `node ~/.gemini/config/plugins/memory-harness/scripts/install.mjs doctor`，或在对话中调用 `open_memory_harness({})` / 输入 `/memory-harness`，即可打开右侧辅助面板。

---

## 架构原理与方案对比

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-zh-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/architecture-zh-light.svg" />
    <img alt="agy-memory-harness 实时会话跟随、五轨隔离记忆与轨迹透视架构图" src="assets/architecture-zh-light.svg" width="100%" />
  </picture>
</p>

| 对比维度 | 无状态独立会话 | 手动 `/learn` 与仓库内写 MD | **`agy-memory-harness` `v0.4.0`** |
| :--- | :--- | :--- | :--- |
| **Git 工作区洁净度** | 干净 | 笔记文件频繁污染 `git status` | **集中存于 `${PLUGIN_DATA}`（零 Git 污染；可选孤儿分支同步）** |
| **跨会话项目衔接** | 新对话丢失进度 | 需手动翻找或重复提问 | **`Stop` 0 Token 自动流水 + `SessionStart` 带出近期 3 条进展** |
| **Prompt 缓存命中率** | — | 每轮重复注入破坏缓存前缀 | **`PreInvocation` 无变更输出 `{}` 保缓存；短摘要压缩首行体积** |
| **规则预算与技能管理** | 黑盒不可见 | 手工翻目录比对 `.md` | **第 0 行 `24 KB / 20k Token` 预算仪 + 项目 ⇄ 全局双栏技能工坊** |
| **轨迹与思考链排障** | 截断且全英文 | 手动 grep `transcript.jsonl` | **三泳道耗时轴、`transcript_full.jsonl` 全量查看与一键中文翻译** |

---

## MCP 工具清单与生命周期钩子

### 模型可见工具（`mcp_config.json`）

| 工具名 | 核心职责 | 关键参数 |
| :--- | :--- | :--- |
| **`open_memory_harness`** | 在 `aux_pane` 或左侧 `global` 全屏入口打开/刷新 5 标签页工作台 | `tab` (`trace \| skills \| memory \| todos \| settings`), `conversationId`, `workspacePath` |
| **`memory`** | 检索、提议（隔离区）、写入、归档或周期复核五轨记忆 | `action` (`list \| propose \| add \| archive \| review_status`), `target`, `content`, `summary`, `branches`, `branch`, `limit` |
| **`skill_manage`** | 列表、读取、新建提议、修改或启停项目与全局技能 | `action` (`list \| read \| create \| patch \| toggle`), `name`, `targetScope` (`project \| global`), `content`, `enabled` |
| **`dtodo`** | 管理四轨跨会话持久化待办与智能优先级视图 | `action` (`list \| add \| done \| update \| remove`), `target` (`project \| work \| life \| daily`), `quadrant` (`q1..q4`), `due`, `status`, `all` |

*(此外还提供 11 个 `visibility: ["app"]` 面板专属后端方法，仅供前端 UI 调用而不占用模型上下文工具 Schema。)*

### 生命周期钩子（`hooks.json`）

- **`SessionStart`**：开局注入 `USER.md`、`MEMORY.md`、按分支过滤的 `KEY.md`、近期 `PROJECT_LOG.md` 摘要及高优待办（受 `snapshotMaxBytes` 预算约束，兜底输出 `{}`）。
- **`PreInvocation`**：若记忆自开局以来无变更则直接输出 `{}`（零额外前缀破坏，最大化 Prompt 缓存命中），仅在审批通过新记忆时注入增量 delta。
- **`PostInvocation`**：默认 `"event"` 模式下保持静默 `{}`，减少对话干扰。
- **`Stop`**：恒定输出 `{"decision":"allow"}` 安全放行，同时 0 Token 自动归纳本轮对话并写入 `PROJECT_LOG.md` 与 `daily/YYYY-MM-DD.md`。
- **无元字符双路径加载器**：`hooks.json` 严格零 Shell 元字符，同步探测 `memory-harness` 与 `agy-memory-harness` 双安装目录。

---

## 命令行与开发指南

### 安装与维护 CLI (`scripts/install.mjs`)

```bash
# 安装或升级（自动保留 rules/AGENTS.local.md 并清理旧版残留目录）
node scripts/install.mjs install
node scripts/install.mjs update

# 诊断插件安装状态、dist 完整性与 Antigravity Language Server 连接状态
node scripts/install.mjs doctor

# 输出独立 MCP 客户端配置或直接启动 stdio MCP 服务
node scripts/install.mjs mcp-config
node scripts/install.mjs mcp

# 干净卸载
node scripts/install.mjs uninstall
```

### 本地开发与测试验证

```bash
npm install
npm run typecheck
npm run build
npm test
```

配套常驻路由规范见 [rules/AGENTS.md](rules/AGENTS.md)，`/memory-harness` 操作手册见 [skills/memory-harness/SKILL.md](skills/memory-harness/SKILL.md)。

---

## Antigravity Plugins & Skills Suite

欢迎探索 **[Antigravity Plugins & Skills Suite](https://github.com/antigravity-plugins/antigravity-plugins)** 全家桶 — 面向 Google Antigravity 的零核心修改原生增强套件：

| 插件 | 核心定位 | 关键能力 |
| :--- | :--- | :--- |
| **[antigravity-plugins](https://github.com/antigravity-plugins/antigravity-plugins)** | 套件总仓与索引 | 全矩阵插件导航、统一工程规范与跨插件协同实践 |
| **[agy-memory-harness](https://github.com/antigravity-plugins/agy-memory-harness)** | 记忆、技能与轨迹工作台 | 5 标签页 MCP App、实时会话跟随、第 0 行 `20k` 规则预算、项目 ⇄ 全局技能、五轨记忆与 `dtodo` |
| **[agy-context-monitor](https://github.com/antigravity-plugins/agy-context-monitor)** | 上下文与缓存遥测 | 上下文窗口占比、缓存命中率、等效额度消耗、`tok/s` 速率与顶栏悬浮胶囊 |
| **[agy-cua-desktop](https://github.com/antigravity-plugins/agy-cua-desktop)** | 后台优先桌面自动化 | `<150 ms` COM 快速内省、精简两层 Cua Driver MCP、已登录 `browser_*` 与 `Turbo` 安全护栏 |
| **[agy-github](https://github.com/antigravity-plugins/agy-github)** | 零明文 GitHub 管理 | 系统凭据库 OAuth 代理官方远程 MCP（46+ 工具）、沙盒证书兼容 `github_api` 与四级 `PreToolUse` 护栏 |

## 参与贡献、安全与开源协议

如果 `agy-memory-harness` 提升了你的长程开发记忆体验，欢迎免安装体验 [antigravity-plugins.github.io/#memory-harness](https://antigravity-plugins.github.io/#memory-harness) 并前往旗舰总仓 **[antigravity-plugins/antigravity-plugins](https://github.com/antigravity-plugins/antigravity-plugins)** 点亮 ⭐ **Star** 支持整个套件！

- [贡献指南](CONTRIBUTING.md) · [行为准则](CODE_OF_CONDUCT.md) · [安全策略](SECURITY.md) · [更新日志](CHANGELOG.md) · [MIT 许可证](LICENSE)
