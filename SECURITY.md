# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :---: |
| `main` / `0.4.x` | :white_check_mark: |

## Security Architecture

`agy-memory-harness` is designed as a zero-runtime-dependency companion plugin for Google Antigravity that keeps workspace repositories clean and protects user memories, rules, and credentials:

- **Zero runtime dependencies in `dist/`**: Production bundles (`dist/mcp-server.mjs`, `dist/hook.mjs`, `dist/app.html`) are self-contained and require only Node.js `>=20`, eliminating transitive runtime `node_modules` supply-chain exposure.
- **Quarantine approval gates**: Agent proposals for durable knowledge (`USER.md`, `MEMORY.md`, `KEY.md`) and new skills (`skill_manage` `create`) are staged in quarantine queues by default until explicitly reviewed and approved in the workbench UI.
- **Path canonicalization & Drift Guard**: Storage helpers canonicalize workspace paths, prevent escaping skill directories when editing subfiles, and automatically snapshot externally modified Markdown memory files before rewriting (`backupDriftedFileSync`).
- **Zero-metacharacter hook runner**: `hooks.json` probes explicit candidate paths using pure Node.js (`node -e`) with zero shell metacharacters and safe JSON fallbacks (`{}` / `{"decision":"allow"}`).
- **Local-first telemetry & optional translation**: Transcript and rule analysis runs 100% locally. Translation network calls occur only when the user clicks translate in the UI (using either Google GTX or a user-configured endpoint).

## 2-Minute Independent Audit

1. **Inspect network & filesystem boundaries**:
   ```bash
   rg "fetch\(|https?://|execFileSync|spawn" src/ scripts/
   ```
   Confirm outbound HTTP requests occur only in `src/core/translator.ts` (user-triggered translation) and `scripts/install.mjs` (local `localhost` Antigravity Language Server RPC during install/doctor).
2. **Run full local verification suite**:
   ```bash
   npm test
   ```

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for suspected security vulnerabilities.

Report vulnerabilities privately via **GitHub Security Advisories**:

- https://github.com/antigravity-plugins/agy-memory-harness/security/advisories/new
