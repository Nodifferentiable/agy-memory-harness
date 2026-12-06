# Changelog

All notable changes to **`agy-memory-harness`** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.4.0] - 2026-12-06

### Added
- **5-tab visual MCP App (`open_memory_harness` / `dist/app.html`)**: Interactive workbench for Antigravity's Auxiliary Pane (`aux_pane`) and Global sidebar featuring **Trace (`轨迹透视`)**, **Skills (`技能工坊`)**, **Memory & Rules (`记忆与规则`)**, **Todos (`跨会话待办`)**, and **Settings & Guide (`设置与指南`)**.
- **Automatic session & workspace following**: Multi-signal tracking (window caption matching, `active_session.json`, lifecycle hooks, and `visibilitychange`) that keeps trajectory, project logs, `KEY.md`, `.agents/skills`, `.agents/rules`, and project todos synchronized across active and idle historical chats, with manual topbar Pin override.
- **Line-0 active rules inspector & `20,000`-token budget meter**: Inspects hierarchical `AGENTS.md`, `.agents/rules/*.md`, `~/.gemini/config/rules/*.md`, and enabled plugin rules alongside `24 KB` file-cap warnings and `KEY.md` ⇄ `.agents/rules` bidirectional export/import.
- **3-lane trajectory parser & built-in Chinese translation**: Parses `transcript.jsonl` + untruncated `transcript_full.jsonl` into `In / Model / Tool` swimlanes with native timestamps, subagent jump links, bookmarks, and cached CN translation for `Thinking` blocks and system contexts.
- **Zero-pollution 5-track memory (`memory`) & 4-track todos (`dtodo`)**: Stores `USER.md`, `MEMORY.md`, branch-filtered `KEY.md`, `PROJECT_LOG.md`, and `daily/YYYY-MM-DD.md` cleanly in `${PLUGIN_DATA}`, with Bigram-Jaccard quarantine deduplication, Drift Guard backups, portable JSON/Markdown backup transfer, and optional orphaned Git branch sync.
- **Open-source suite standardization**: Added `agy-memory-harness` package metadata, cross-platform remote pipe installers (`install.ps1`, `install.sh`), dual-directory `hooks.json` loader (`memory-harness` & `agy-memory-harness`), adaptive dark/light SVG branding & bilingual architecture diagrams, governance documentation, GitHub Actions CI matrix, and automated privacy & integrity tests.
