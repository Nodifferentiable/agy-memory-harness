#!/usr/bin/env sh
set -eu

# agy-memory-harness one-command installer for macOS / Linux
# Local usage:
#   ./install.sh
#   ./install.sh update
#   ./install.sh --project /path/to/repo
#   ./install.sh --target-dir /custom/dir
#   ./install.sh doctor
#   ./install.sh uninstall
# Remote usage:
#   curl -fsSL https://raw.githubusercontent.com/antigravity-plugins/agy-memory-harness/main/install.sh | sh

DEFAULT_REPO="https://github.com/antigravity-plugins/agy-memory-harness.git"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js >= 20 is required. Install Node.js first: https://nodejs.org/" >&2
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "${NODE_MAJOR}" -lt 20 ]; then
  echo "Error: Node.js >= 20 is required (found $(node -v))." >&2
  exit 1
fi

HAS_SUBCMD=0
case "${1:-}" in
  install|update|uninstall|doctor|mcp|mcp-config|help|-h|--help)
    HAS_SUBCMD=1
    ;;
esac

ensure_prebuilt_dist() {
  root_dir="$1"
  if [ -f "${root_dir}/dist/mcp-server.mjs" ] && [ -f "${root_dir}/dist/hook.mjs" ] && [ -f "${root_dir}/dist/app.html" ]; then
    return 0
  fi
  if ! command -v npm >/dev/null 2>&1; then
    echo "Error: Prebuilt dist/ artifacts are missing and npm is not installed." >&2
    exit 1
  fi
  (
    cd "${root_dir}"
    if [ ! -d "node_modules" ]; then
      npm install --no-audit --no-fund
    fi
    npm run build
  )
}

SCRIPT_DIR=""
case "$0" in
  */*|*.sh)
    if [ -f "$0" ]; then
      case "$0" in
        */*) script_parent=${0%/*} ;;
        *)   script_parent=. ;;
      esac
      SCRIPT_DIR="$(CDPATH= cd -P "${script_parent:-/}" 2>/dev/null && pwd -P)" || SCRIPT_DIR=""
    fi
    ;;
esac

if [ -n "$SCRIPT_DIR" ] &&
   [ -f "${SCRIPT_DIR}/plugin.json" ] &&
   [ -f "${SCRIPT_DIR}/scripts/install.mjs" ] &&
   node -e 'const fs = require("node:fs"); try { const n = JSON.parse(fs.readFileSync(process.argv[1], "utf8")).name; if (n !== "memory-harness" && n !== "agy-memory-harness") process.exit(1); } catch { process.exit(1); }' "${SCRIPT_DIR}/plugin.json"; then
  if [ "${HAS_SUBCMD}" -eq 0 ] || [ "${1:-}" = "install" ] || [ "${1:-}" = "update" ]; then
    ensure_prebuilt_dist "${SCRIPT_DIR}"
  fi
  if [ "${HAS_SUBCMD}" -eq 1 ]; then
    exec node "${SCRIPT_DIR}/scripts/install.mjs" "$@"
  else
    exec node "${SCRIPT_DIR}/scripts/install.mjs" install "$@"
  fi
fi

if [ "${HAS_SUBCMD}" -eq 1 ] && [ "${1:-}" != "install" ] && [ -n "${HOME:-}" ]; then
  for dir_name in memory-harness agy-memory-harness; do
    cand="${HOME}/.gemini/config/plugins/${dir_name}/scripts/install.mjs"
    if [ -f "${cand}" ]; then
      exec node "${cand}" "$@"
    fi
  done
fi

REPO_URL="${AGY_MEMORY_HARNESS_REPO:-${DEFAULT_REPO}}"
case "$REPO_URL" in
  -*)
    echo "Error: Invalid AGY_MEMORY_HARNESS_REPO value: repository URL must not start with '-'." >&2
    exit 1
    ;;
esac

if ! command -v git >/dev/null 2>&1; then
  echo "Error: git is required for remote installation." >&2
  exit 1
fi

TMP_CLONE="$(mktemp -d "${TMPDIR:-/tmp}/agy-memory-harness-install.XXXXXX")"
cleanup() {
  rm -rf "${TMP_CLONE}"
}
trap cleanup EXIT INT TERM

echo "Cloning agy-memory-harness from ${REPO_URL}..."
git clone --depth 1 -- "${REPO_URL}" "${TMP_CLONE}"

if [ "${HAS_SUBCMD}" -eq 0 ] || [ "${1:-}" = "install" ] || [ "${1:-}" = "update" ]; then
  ensure_prebuilt_dist "${TMP_CLONE}"
fi

if [ "${HAS_SUBCMD}" -eq 1 ]; then
  node "${TMP_CLONE}/scripts/install.mjs" "$@"
else
  node "${TMP_CLONE}/scripts/install.mjs" install "$@"
fi
