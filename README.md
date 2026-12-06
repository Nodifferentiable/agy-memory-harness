<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/logo-light.svg" />
  <img src="assets/logo.svg" alt="agy-memory-harness logo" width="84" />
</picture>

# agy-memory-harness

**Live Session-Following Companion Workbench for Google Antigravity — 5-Track Memory, Project ⇄ Global Skill Studio, Line-0 Rule Budget & Trajectory Inspector**

[![Antigravity Plugins & Skills Suite](https://img.shields.io/badge/Part%20of-Antigravity%20Plugins%20%26%20Skills%20Suite-818CF8?style=flat-square&labelColor=0F172A)](https://github.com/antigravity-plugins/antigravity-plugins)
[![30s Live Playground](https://img.shields.io/badge/Live_Playground-30s_Interactive_Demo-0052FF?style=flat-square&labelColor=0F172A)](https://antigravity-plugins.github.io/#memory-harness)
[![Version](https://img.shields.io/github/v/tag/antigravity-plugins/agy-memory-harness?label=version&sort=semver&style=flat-square&color=38BDF8&labelColor=0F172A)](CHANGELOG.md)
[![CI](https://img.shields.io/github/actions/workflow/status/antigravity-plugins/agy-memory-harness/ci.yml?branch=main&label=CI&style=flat-square&logo=githubactions&logoColor=white&labelColor=0F172A)](https://github.com/antigravity-plugins/agy-memory-harness/actions/workflows/ci.yml)
[![Suite Stars](https://img.shields.io/github/stars/antigravity-plugins/antigravity-plugins?style=flat-square&label=Suite%20Stars&color=FACC15&labelColor=0F172A)](https://github.com/antigravity-plugins/antigravity-plugins)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-22C55E?style=flat-square&logo=node.js&logoColor=white&labelColor=0F172A)](#quick-start)
[![Runtime Deps](https://img.shields.io/badge/runtime%20deps-0-38BDF8?style=flat-square&labelColor=0F172A)](#architecture--comparison)
[![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-64748B?style=flat-square&labelColor=0F172A)](#quick-start)
[![MIT License](https://img.shields.io/badge/license-MIT-22C55E?style=flat-square&labelColor=0F172A)](LICENSE)
[![Glama MCP Server](https://glama.ai/mcp/servers/antigravity-plugins/agy-memory-harness/badges/score.svg)](https://glama.ai/mcp/servers/antigravity-plugins/agy-memory-harness)

English · [简体中文](README.zh-CN.md) · [5-Tab Workbench](#5-tab-visual-workbench-open_memory_harness) · [Quick Start](#quick-start) · [Architecture](#architecture--comparison) · [MCP & Hooks](#mcp-tool-catalog--lifecycle-hooks) · [CLI & Storage](#cli--storage-reference) · [Suite](#antigravity-plugins--skills-suite)

</div>

<br />

> **Part of the [Antigravity Plugins & Skills Suite](https://github.com/antigravity-plugins/antigravity-plugins)** — built specifically to complement **Google Antigravity** (Desktop 2.0, IDE, and CLI `agy`) alongside native **Overview (`Ctrl+Alt+O`)**, **Orchestrator**, `/swarm`, and `/learn` without duplicating them. Try the zero-install 30-second interactive workbench at **[antigravity-plugins.github.io/#memory-harness](https://antigravity-plugins.github.io/#memory-harness)** and ⭐ **Star the flagship suite at [antigravity-plugins/antigravity-plugins](https://github.com/antigravity-plugins/antigravity-plugins)**.

**`agy-memory-harness`** (`memory-harness` v0.4.0) bundles a **zero-runtime-dependency Node.js MCP server + 5-tab MCP App UI** (`dist/mcp-server.mjs`, `dist/app.html`) and a **zero-tool-latency lifecycle hook pipeline** (`dist/hook.mjs`). Whenever you switch between active or historical Antigravity conversations, the workbench automatically follows your focused session and workspace—synchronizing **Line-0 active rules & `20,000`-token budget inspection**, **3-lane trajectory timelines with built-in Chinese translation**, **side-by-side Project ⇄ Global skill & rule management**, **zero-git-pollution 5-track memory**, and **4-track cross-session todos (`dtodo`)**.

| Visual MCP App | 5-Track Memory | Tool-Hook Overhead | Native Rules Budget Meter |
| :---: | :---: | :---: | :---: |
| **5 Interactive Tabs**<br><sub>Trace · Skills · Memory/Rules · Todos · Settings</sub> | **Zero Git Pollution**<br><sub>`USER` · `MEMORY` · Branch `KEY` · `PROJECT_LOG` · `daily/`</sub> | **0 ms**<br><sub>No `PreToolUse` / `PostToolUse`; `PreInvocation` emits `{}` on 0-delta</sub> | **24 KB / 20k Tokens**<br><sub>Live inspector across `AGENTS.md`, `.agents/rules` & plugins</sub> |

---

## 5-Tab Visual Workbench (`open_memory_harness`)

Open the interactive MCP App anytime in Antigravity's **Auxiliary Pane (`aux_pane`)** or **Full-Page Global Sidebar (`Memory Harness`)** by running `open_memory_harness({})`, or let the topbar **Auto-Follow** indicator sync automatically as you click between running and idle historical conversations (via window caption matching, `active_session.json`, hook events, and `visibilitychange`, with 1-click **Pin** override).

### 1. Trajectory Inspector & Line-0 Context Snapshot (`轨迹透视`)

- **Line-0 Initial Context Snapshot**: Inspects every hierarchical `AGENTS.md`, `<project>/.agents/rules/*.md`, `~/.gemini/config/rules/*.md`, and enabled plugin rule active in your session—complete with a live **`24 KB` per-file cap** and **`20,000`-token aggregate budget meter**, `SessionStart` injections, `<CONTEXT_SUMMARY>`, and discovered tools.
- **3-Lane Swimlanes & Master-Detail Accordion**: Parses `transcript.jsonl` directly using native `Created At / Completed At` timestamps and Hook timings (`In / Model / Tool` lanes), excludes nested subagent transcripts from top-level clutter while preserving clickable subagent links, and opens untruncated payloads from `transcript_full.jsonl`.
- **Built-in Chinese Translation & Bookmarks**: Translate `Thinking` blocks, native rules, and system messages into Simplified Chinese with one click (Google GTX or custom OpenAI-compatible endpoint, locally cached in `translations_cache.json`).

### 2. Project ⇄ Global Skill Workbench (`技能工坊` · `skill_manage`)

- **Side-by-Side Dual Scope View**: Displays `<project>/.agents/skills/` alongside `~/.gemini/config/skills/` and filters out skills from disabled plugins in `config.json`.
- **Full Visual Lifecycle**: Create skills via wizard templates, edit `SKILL.md` and multi-file subdirectories (`scripts/`, `references/`) inline, toggle enable/disable, safely delete, **Promote / Demote** between Project and Global scopes, **Fork** read-only builtin or plugin skills into editable local workflows, or approve agent-proposed skills from the **quarantine queue**.

### 3. Zero-Pollution 5-Track Memory ⇄ Native Rules Bridge (`记忆与规则` · `memory`)

| Track | File & Isolation | Injection Behavior | Write Policy |
| :--- | :--- | :--- | :--- |
| **`key`** | `KEY.md` in `${PLUGIN_DATA}` (**Project + Git Branch isolated**) | Pinned at `SessionStart` (branch-filtered) | `propose` -> Quarantine approval (or direct with setting) |
| **`memory`** | `MEMORY.md` (**Global shared knowledge** across repos) | Pinned at `SessionStart` | `propose` -> Quarantine approval |
| **`user`** | `USER.md` (**Developer habits & profile**) | Pinned at `SessionStart` | `propose` -> Quarantine approval |
| **`project`** | `PROJECT_LOG.md` (Per-project turn journal) | Recent 3 entries at `SessionStart` + `list` | Auto-journaled on `Stop` (`0` model tokens) |
| **`daily`** | `daily/YYYY-MM-DD.md` (Cross-project daily log) | On-demand via `memory(action="list")` | Auto-journaled on `Stop` (`0` model tokens) |

- **Bigram-Jaccard Deduplication & Drift Guard**: Automatically deduplicates proposed quarantine items and backs up drifted files before rewriting.
- **Bidirectional Native Rules Bridge**: Export any `KEY.md` or `MEMORY.md` entry into `.agents/rules/*.md` or `~/.gemini/config/rules/*.md` with one click, edit native rules inline, migrate rules between Project and Global scopes, or import legacy Markdown rules back into clean memory.

### 4. Cross-Session 4-Track Todos (`跨会话待办` · `dtodo`)

- Persistent **4-quadrant (`q1`–`q4`)** and list views scoped across **`project`**, **`work`**, **`life`**, and **`daily`** tracks—bridging multi-day engineering tasks that outlive single-conversation step checklists.

### 5. Settings, Portable Backup & Quick Guide (`设置与指南`)

- Hot-reloadable settings (`uiLang`, `uiTheme`, `autoJournalEnabled`, `injectRecentProjectLog`, `keyBranchFilter`, `inlineBadgeMode`, custom translation endpoint).
- **Portable Backup & Git Sync**: Export/import complete JSON bundles or raw Markdown directories with deduplication, plus optional orphaned Git branch sync (`memory-harness/<projectId>`).

---

## Quick Start

**Prerequisite**: **Node.js >= 20** (zero external runtime dependencies — prebuilt `dist/` ships ready to run).

### Windows (PowerShell)

```powershell
irm https://raw.githubusercontent.com/antigravity-plugins/agy-memory-harness/main/install.ps1 | iex
```

### macOS / Linux

```bash
curl -fsSL https://raw.githubusercontent.com/antigravity-plugins/agy-memory-harness/main/install.sh | sh
```

<details>
<summary>Alternative install options (local clone, per-project install, custom target, standalone MCP clients, <code>agy</code> CLI, or ask Antigravity)</summary>

#### Local clone (cross-platform)

```bash
git clone https://github.com/antigravity-plugins/agy-memory-harness.git
cd agy-memory-harness
node scripts/install.mjs install
```

#### Per-project install (repository-scoped `.agents/plugins/memory-harness`)

```bash
node scripts/install.mjs install --project /path/to/your-repo
```

#### Custom target directory

```bash
node scripts/install.mjs install --target-dir /path/to/plugins/memory-harness --no-ls
```

#### Standalone MCP clients (Claude Code, Codex, Cursor, etc.)

```bash
node scripts/install.mjs mcp-config
```

#### Native Antigravity CLI (`agy`)

```bash
agy plugin install /path/to/agy-memory-harness
agy plugin enable agy-memory-harness
```

*(Note: `hooks.json` and `mcp-server.mjs` probe both `~/.gemini/config/plugins/memory-harness` and `~/.gemini/config/plugins/agy-memory-harness`, keeping `plugin.json` `name: "memory-harness"` intact for seamless `plugin_data` backward compatibility.)*

#### Ask Antigravity to install directly

See [INSTALL_FOR_AGENT.md](INSTALL_FOR_AGENT.md) for the step-by-step agent auto-install and Language Server hot-refresh workflow.

</details>

> **Glama MCP Directory & Online Inspector:** Browse the live tool schemas, inspect the Tool Definition Quality Score (TDQS), and test tools online via [MCP Inspector](https://glama.ai/mcp/inspector) on the [agy-memory-harness Glama listing](https://glama.ai/mcp/servers/antigravity-plugins/agy-memory-harness).

### Verify Inside Antigravity

Run `node ~/.gemini/config/plugins/memory-harness/scripts/install.mjs doctor` in your terminal, or ask Antigravity to call `open_memory_harness({})` (or invoke `/memory-harness`) to open the workbench in the Auxiliary Pane.

---

## Architecture & Comparison

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/architecture-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/architecture-light.svg" />
    <img alt="agy-memory-harness session-following, 5-track memory, and trajectory architecture" src="assets/architecture-light.svg" width="100%" />
  </picture>
</p>

| Dimension | Stateless Session | Manual `/learn` & Repo Notes | **`agy-memory-harness` `v0.4.0`** |
| :--- | :--- | :--- | :--- |
| **Git Working Tree Hygiene** | Clean | Notes pollute repo & `git status` | **Stored in `${PLUGIN_DATA}` (0 Git noise; optional orphan branch sync)** |
| **Cross-Session Continuity** | Lost on new chat | Requires manual prompts | **Auto `Stop` journal (0 tokens) + `SessionStart` top-3 snapshot** |
| **Prompt Cache Preservation** | N/A | Repeated injections bust cache | **`PreInvocation` emits `{}` on zero delta; compact 1-line summaries** |
| **Rules & Skills Visibility** | Hidden across scopes | Manual file browsing | **Line-0 `24 KB / 20k` token meter + Project ⇄ Global Skill Studio** |
| **Transcript & Thinking Audit** | Truncated / English only | Manual JSONL inspection | **3-lane swimlanes, `transcript_full.jsonl` & built-in CN translation** |

---

## MCP Tool Catalog & Lifecycle Hooks

### Model-Visible Tools (`mcp_config.json`)

| Tool | Purpose | Key Parameters |
| :--- | :--- | :--- |
| **`open_memory_harness`** | Open or focus the 5-tab MCP App (`aux_pane` & `global` entrypoints). | `tab` (`trace \| skills \| memory \| todos \| settings`), `conversationId`, `workspacePath` |
| **`memory`** | Query, propose (quarantine), add, archive, or review 5-track memory entries. | `action` (`list \| propose \| add \| archive \| review_status`), `target`, `content`, `summary`, `branches`, `branch`, `limit` |
| **`skill_manage`** | List, read, propose new (quarantine), patch, or toggle Project/Global skills. | `action` (`list \| read \| create \| patch \| toggle`), `name`, `targetScope` (`project \| global`), `content`, `enabled` |
| **`dtodo`** | Manage 4-track cross-session todos with smart priority filtering. | `action` (`list \| add \| done \| update \| remove`), `target` (`project \| work \| life \| daily`), `quadrant` (`q1..q4`), `due`, `status`, `all` |

*(Additionally, 11 `visibility: ["app"]` tools power the UI workbench without inflating model tool schemas.)*

### Lifecycle Hooks (`hooks.json`)

- **`SessionStart`**: Injects `USER.md`, `MEMORY.md`, branch-filtered `KEY.md`, recent `PROJECT_LOG.md` summaries, and top active todos within `snapshotMaxBytes` (fallback `{}`).
- **`PreInvocation`**: Emits `{}` when memory hasn't changed since session start to preserve prompt cache prefixes; injects only new delta entries when approved mid-session.
- **`PostInvocation`**: Silent `{}` in default `"event"` mode (optional compact status badge when pending proposals exist).
- **`Stop`**: Always returns `{"decision":"allow"}` while automatically summarizing and logging completed turns into `PROJECT_LOG.md` and `daily/YYYY-MM-DD.md` (`0` model tokens).
- **Zero-Metacharacter Multi-Path Loader**: `hooks.json` probes both `memory-harness` and `agy-memory-harness` directories using pure `node -e` with zero shell metacharacters.

---

## CLI & Storage Reference

### Installer & Maintenance CLI (`scripts/install.mjs`)

```bash
# Install or update (preserves custom rules/AGENTS.local.md & cleans legacy folders)
node scripts/install.mjs install
node scripts/install.mjs update

# Diagnostics (bundle integrity + Antigravity Language Server RPC status)
node scripts/install.mjs doctor

# Print standalone MCP client configs or start stdio MCP server directly
node scripts/install.mjs mcp-config
node scripts/install.mjs mcp

# Uninstall cleanly
node scripts/install.mjs uninstall
```

### Development & Verification

```bash
npm install
npm run typecheck
npm run build
npm test
```

See [rules/AGENTS.md](rules/AGENTS.md) for always-on memory routing discipline and [skills/memory-harness/SKILL.md](skills/memory-harness/SKILL.md) for the `/memory-harness` skill runbook.

---

## Antigravity Plugins & Skills Suite

Explore the full **[Antigravity Plugins & Skills Suite](https://github.com/antigravity-plugins/antigravity-plugins)** — modular, zero-core-patch enhancements built for Google Antigravity:

| Plugin | Focus | Highlights |
| :--- | :--- | :--- |
| **[antigravity-plugins](https://github.com/antigravity-plugins/antigravity-plugins)** | Suite Hub & Matrix | Curated catalog, shared architecture conventions, and cross-plugin workflows |
| **[agy-memory-harness](https://github.com/antigravity-plugins/agy-memory-harness)** | Memory, Skills & Trace | 5-tab MCP App, session following, Line-0 `20k` rule meter, Project ⇄ Global skills, 5-track memory & `dtodo` |
| **[agy-context-monitor](https://github.com/antigravity-plugins/agy-context-monitor)** | Token & Cache Telemetry | Context window occupancy, cache hit rate, equivalent quota meter, `tok/s` & floating topbar capsule |
| **[agy-cua-desktop](https://github.com/antigravity-plugins/agy-cua-desktop)** | Background Computer Use | `<150 ms` COM introspection, 2-tier Cua Driver MCP bridge, logged-in `browser_*` & `Turbo` guardrails |
| **[agy-github](https://github.com/antigravity-plugins/agy-github)** | Zero-Plaintext GitHub | OS-keyring `gh` OAuth MCP bridge (46+ tools), sandbox-safe `github_api` & 4-tier `PreToolUse` guardrails |

## Contributing, Security & License

If `agy-memory-harness` helps keep your long agent sessions structured, please try the 30s live playground at [antigravity-plugins.github.io/#memory-harness](https://antigravity-plugins.github.io/#memory-harness) and ⭐ **Star the flagship suite hub at [antigravity-plugins/antigravity-plugins](https://github.com/antigravity-plugins/antigravity-plugins)**!

- [Contributing Guide](CONTRIBUTING.md) · [Code of Conduct](CODE_OF_CONDUCT.md) · [Security Policy](SECURITY.md) · [Changelog](CHANGELOG.md) · [MIT License](LICENSE)
