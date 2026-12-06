#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const PLUGIN_DIR_NAME = "memory-harness";
const ALT_PLUGIN_DIR_NAME = "agy-memory-harness";
const MCP_SERVER_NAME = "memory-harness_harness";

const COPY_ITEMS = [
  "plugin.json",
  "mcp_config.json",
  "hooks.json",
  "rules",
  "skills",
  "assets",
  "dist",
  "scripts/install.mjs",
  "install.ps1",
  "install.sh",
  "INSTALL_FOR_AGENT.md",
  "README.md",
  "README.zh-CN.md",
  "CONTRIBUTING.md",
  "CHANGELOG.md",
  "SECURITY.md",
  "CODE_OF_CONDUCT.md",
  "LICENSE",
  "package.json",
];

const SKIP_COPY_RE = /^(?:\.DS_Store|Thumbs\.db|\.env.*|.*\.local\..*|.*\.bak|.*\.log)$/i;

function getHomeDir() {
  if (process.platform === "win32") {
    const driveHome =
      process.env.HOMEDRIVE && process.env.HOMEPATH
        ? `${process.env.HOMEDRIVE}${process.env.HOMEPATH}`
        : "";
    return process.env.USERPROFILE || driveHome || process.env.HOME || os.homedir();
  }
  return process.env.HOME || process.env.USERPROFILE || os.homedir();
}

function getConfigBaseDir() {
  const geminiHome = process.env.GEMINI_HOME?.trim();
  return geminiHome
    ? path.join(path.resolve(geminiHome), "config")
    : path.join(getHomeDir(), ".gemini", "config");
}

function getInstallDir(projectDir, targetDir) {
  if (targetDir) return path.resolve(targetDir);
  if (projectDir) {
    return path.join(path.resolve(projectDir), ".agents", "plugins", PLUGIN_DIR_NAME);
  }
  return path.join(getConfigBaseDir(), "plugins", PLUGIN_DIR_NAME);
}

function parseFlagValue(args, flags) {
  const list = Array.isArray(flags) ? flags : [flags];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    for (const flag of list) {
      if (a === flag && args[i + 1] && !args[i + 1].startsWith("-")) {
        return args[i + 1];
      }
      const eqPrefix = `${flag}=`;
      if (a.startsWith(eqPrefix)) {
        return a.slice(eqPrefix.length);
      }
    }
  }
  return "";
}

function saveLsEndpointHint() {
  const addr = process.env.ANTIGRAVITY_LS_ADDRESS?.trim();
  const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN?.trim();
  if (!addr) return;
  try {
    const dataDir = path.join(getHomeDir(), ".gemini", "antigravity", "plugin_data", PLUGIN_DIR_NAME);
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(
      path.join(dataDir, "ls_endpoint.json"),
      JSON.stringify({ lsAddress: addr, csrfToken: csrf || "", updatedAt: Date.now() }, null, 2) + "\n",
      "utf8",
    );
  } catch {
    // Ignore optional endpoint hint write errors
  }
}

function copyRecursive(src, dst) {
  const base = path.basename(src);
  if (base === "vendor" || SKIP_COPY_RE.test(base)) return;
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const ent of fs.readdirSync(src)) {
      if (ent === "vendor" || SKIP_COPY_RE.test(ent)) continue;
      copyRecursive(path.join(src, ent), path.join(dst, ent));
    }
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

async function callLsRpc(method, body) {
  const addr = process.env.ANTIGRAVITY_LS_ADDRESS?.trim() || "localhost:5387";
  const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN?.trim() || "";
  const url = `http://${addr}/exa.language_server_pb.LanguageServerService/${method}`;
  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Connect-Protocol-Version": "1",
      ...(csrf
        ? {
            "x-antigravity-csrf-token": csrf,
            "x-codeium-csrf-token": csrf,
          }
        : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(4000),
  });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} calling ${method}`);
  }
  return resp.json();
}

async function refreshAndCheckLs() {
  try {
    const pluginsRes = await callLsRpc("GetAllPlugins", {});
    const plugins = Array.isArray(pluginsRes?.plugins) ? pluginsRes.plugins : [];
    const found = plugins.find((p) => {
      const pPath = String(p?.path || "").replace(/\\/g, "/");
      return (
        p?.name === PLUGIN_DIR_NAME ||
        p?.name === ALT_PLUGIN_DIR_NAME ||
        pPath.endsWith(`/${PLUGIN_DIR_NAME}`) ||
        pPath.endsWith(`/${ALT_PLUGIN_DIR_NAME}`)
      );
    });
    await callLsRpc("RefreshMcpServers", { serverName: MCP_SERVER_NAME }).catch(() => null);
    await new Promise((r) => setTimeout(r, 800));
    const statesRes = await callLsRpc("GetMcpServerStates", {});
    const states = Array.isArray(statesRes?.states) ? statesRes.states : [];
    const mcpState = states.find((s) => s?.spec?.serverName === MCP_SERVER_NAME);
    return {
      reachable: true,
      pluginFound: Boolean(found),
      pluginDisabled: Boolean(found?.disabled),
      hooksActive: Boolean((found?.hooksJson || "").length > 0),
      mcpStatus: mcpState?.status || null,
      toolCount: Array.isArray(mcpState?.tools) ? mcpState.tools.length : 0,
      mcpState,
    };
  } catch (err) {
    return { reachable: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function printHelp() {
  console.log(
    [
      "agy-memory-harness CLI",
      "",
      "Usage:",
      "  agy-memory-harness <command> [options]",
      "",
      "Commands:",
      "  install [--project <dir>] [--target-dir <dir>] [--no-ls]",
      "      Install plugin files into ~/.gemini/config/plugins/memory-harness (or project/target).",
      "  update [--project <dir>] [--target-dir <dir>] [--no-ls]",
      "      Update plugin files while preserving rules/AGENTS.local.md.",
      "  uninstall [--project <dir>] [--target-dir <dir>]",
      "      Remove installed plugin directory.",
      "  doctor [--project <dir>] [--target-dir <dir>] [--no-ls]",
      "      Check installed files, dist bundle integrity, and Antigravity Language Server status.",
      "  mcp [...args]",
      "      Start the stdio MCP server directly (for standalone MCP clients).",
      "  mcp-config",
      "      Print standard mcpServers JSON snippets.",
    ].join("\n"),
  );
}

async function main() {
  const args = process.argv.slice(2);
  const first = args[0] || "install";
  const cmd = first.startsWith("-") && !["-h", "--help"].includes(first) ? "install" : first.toLowerCase();
  const flagArgs = cmd === first.toLowerCase() ? args.slice(1) : args;

  if (cmd === "-h" || cmd === "--help" || cmd === "help") {
    printHelp();
    return;
  }

  const projectDir = parseFlagValue(flagArgs, "--project");
  const targetDir = parseFlagValue(flagArgs, ["--target-dir", "--target"]);
  const installDir = getInstallDir(projectDir, targetDir);
  const isGlobal = !projectDir && !targetDir;
  const skipLs = flagArgs.includes("--no-ls");

  if (cmd === "mcp") {
    const serverScript = path.join(REPO_ROOT, "dist", "mcp-server.mjs");
    if (!fs.existsSync(serverScript)) {
      console.error(`Missing built MCP entrypoint: ${serverScript}. Run "npm run build" first.`);
      process.exit(1);
    }
    const child = spawn(process.execPath, [serverScript, ...flagArgs], {
      stdio: "inherit",
    });
    child.on("exit", (code) => {
      process.exit(code ?? 0);
    });
    return;
  }

  if (cmd === "mcp-config") {
    const serverScript = path.join(REPO_ROOT, "dist", "mcp-server.mjs").replace(/\\/g, "/");
    console.log(
      JSON.stringify(
        {
          npx: {
            mcpServers: {
              "memory-harness": {
                command: "npx",
                args: ["-y", "github:antigravity-plugins/agy-memory-harness", "mcp"],
              },
            },
          },
          localNode: {
            mcpServers: {
              "memory-harness": {
                command: "node",
                args: [serverScript],
              },
            },
          },
        },
        null,
        2,
      ),
    );
    return;
  }

  if (cmd === "install" || cmd === "update") {
    const requiredDist = [
      path.join(REPO_ROOT, "plugin.json"),
      path.join(REPO_ROOT, "mcp_config.json"),
      path.join(REPO_ROOT, "hooks.json"),
      path.join(REPO_ROOT, "dist", "mcp-server.mjs"),
      path.join(REPO_ROOT, "dist", "hook.mjs"),
      path.join(REPO_ROOT, "dist", "app.html"),
    ];
    for (const f of requiredDist) {
      if (!fs.existsSync(f)) {
        console.error(`Missing required artifact: ${f}. Run "npm run build" first.`);
        process.exit(1);
      }
    }

    const localRulePath = path.join(installDir, "rules", "AGENTS.local.md");
    const preservedLocalRule = fs.existsSync(localRulePath)
      ? fs.readFileSync(localRulePath, "utf8")
      : null;

    fs.mkdirSync(installDir, { recursive: true });
    for (const stale of [path.join(installDir, "agents"), path.join(installDir, "skills", "swarm-orchestrator")]) {
      if (fs.existsSync(stale)) {
        fs.rmSync(stale, { recursive: true, force: true });
      }
    }
    let copied = 0;
    for (const item of COPY_ITEMS) {
      const src = path.join(REPO_ROOT, item);
      if (fs.existsSync(src)) {
        copyRecursive(src, path.join(installDir, item));
        copied++;
      }
    }
    if (preservedLocalRule !== null) {
      fs.mkdirSync(path.dirname(localRulePath), { recursive: true });
      fs.writeFileSync(localRulePath, preservedLocalRule, "utf8");
    }
    if (isGlobal) {
      saveLsEndpointHint();
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          action: cmd,
          installDir,
          copiedItems: copied,
          preservedLocalRule: preservedLocalRule !== null,
        },
        null,
        2,
      ),
    );
    if (isGlobal && !skipLs) {
      const ls = await refreshAndCheckLs();
      console.log("Language Server status:", JSON.stringify(ls, null, 2));
    }
    return;
  }

  if (cmd === "uninstall") {
    if (fs.existsSync(installDir)) {
      fs.rmSync(installDir, { recursive: true, force: true });
      console.log(`Removed ${installDir}`);
    } else {
      console.log(`Not installed at ${installDir}`);
    }
    return;
  }

  if (cmd === "doctor") {
    const exists = fs.existsSync(path.join(installDir, "plugin.json"));
    const hasHooks = fs.existsSync(path.join(installDir, "hooks.json"));
    const hasMcpConfig = fs.existsSync(path.join(installDir, "mcp_config.json"));
    const hasDist =
      fs.existsSync(path.join(installDir, "dist", "mcp-server.mjs")) &&
      fs.existsSync(path.join(installDir, "dist", "hook.mjs")) &&
      fs.existsSync(path.join(installDir, "dist", "app.html"));
    const hasLocalRule = fs.existsSync(path.join(installDir, "rules", "AGENTS.local.md"));
    const ls = isGlobal && !skipLs ? await refreshAndCheckLs() : null;
    console.log(
      JSON.stringify(
        {
          nodeVersion: process.version,
          installDir,
          installed: exists,
          hooksInstalled: hasHooks,
          mcpConfigInstalled: hasMcpConfig,
          hasDist,
          hasLocalRule,
          ...(ls ? { ls } : {}),
        },
        null,
        2,
      ),
    );
    return;
  }

  console.error(`Unknown subcommand: ${cmd}. Use install | update | uninstall | doctor | mcp | mcp-config`);
  process.exit(1);
}

void main();
