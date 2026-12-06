import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { getProjectMemoryDir, updateProjectMeta } from "./git-utils";
import { parseMemoryText, serializeMemoryEntries } from "./memory-store";
import type { ProjectMeta } from "./types";

export interface GitSyncStatus {
  configured: boolean;
  branchName: string;
  remoteUrl: string;
  dirtyCount: number;
  lastSyncAt?: string;
  message: string;
}

function runGit(cwd: string, args: string[], timeoutMs = 8000): { ok: boolean; stdout: string; stderr: string } {
  const res = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    timeout: timeoutMs,
    windowsHide: true,
  });
  return {
    ok: res.status === 0,
    stdout: (res.stdout || "").trim(),
    stderr: (res.stderr || "").trim(),
  };
}

function resolveRemoteUrl(meta: ProjectMeta): string {
  if (meta.sharedRemoteUrl && meta.sharedRemoteUrl.trim()) {
    return meta.sharedRemoteUrl.trim();
  }
  if (fs.existsSync(path.join(meta.path, ".git"))) {
    const res = runGit(meta.path, ["remote", "get-url", "origin"], 2000);
    if (res.ok && res.stdout) return res.stdout;
  }
  return "";
}

export function getGitSyncStatus(meta: ProjectMeta | null, dataDir: string): GitSyncStatus {
  if (!meta) {
    return { configured: false, branchName: "", remoteUrl: "", dirtyCount: 0, message: "No active project" };
  }
  const branchName = `memory-harness/${meta.id}`;
  const remoteUrl = resolveRemoteUrl(meta);
  const stageDir = path.join(dataDir, "sync-staging", meta.id);
  const memDir = getProjectMemoryDir(meta, dataDir);
  const tracked = ["KEY.md", "KEY-archive.md", "PROJECT_LOG.md", "TODOS.md"];
  let dirtyCount = 0;
  for (const f of tracked) {
    if (fs.existsSync(path.join(memDir, f))) dirtyCount++;
  }
  return {
    configured: Boolean(remoteUrl),
    branchName,
    remoteUrl,
    dirtyCount,
    message: remoteUrl
      ? fs.existsSync(path.join(stageDir, ".git"))
        ? `Ready on isolated branch ${branchName}`
        : `Remote ready (${branchName}); click Sync to initialize isolated staging`
      : "No git remote detected; specify a shared private memory repo URL or configure git origin",
  };
}

export function syncProjectMemoryWithGit(
  meta: ProjectMeta,
  dataDir: string,
  opts: { push?: boolean; remoteUrl?: string } = {},
): { ok: boolean; mergedEntries: number; message: string } {
  if (opts.remoteUrl !== undefined) {
    updateProjectMeta(meta.id, dataDir, {
      sharedRemoteUrl: opts.remoteUrl.trim() || undefined,
      gitSyncEnabled: true,
    });
    meta = { ...meta, sharedRemoteUrl: opts.remoteUrl.trim() || undefined };
  }

  const remoteUrl = resolveRemoteUrl(meta);
  if (!remoteUrl) {
    return {
      ok: false,
      mergedEntries: 0,
      message: "No git remote URL available (configure git origin or enter a shared memory repo URL).",
    };
  }

  const branchName = `memory-harness/${meta.id}`;
  const stageDir = path.join(dataDir, "sync-staging", meta.id);
  const memDir = getProjectMemoryDir(meta, dataDir);
  fs.mkdirSync(stageDir, { recursive: true });
  fs.mkdirSync(memDir, { recursive: true });

  if (!fs.existsSync(path.join(stageDir, ".git"))) {
    const init = runGit(stageDir, ["init"]);
    if (!init.ok) return { ok: false, mergedEntries: 0, message: `git init failed: ${init.stderr}` };
    runGit(stageDir, ["config", "user.name", "Memory Harness"]);
    runGit(stageDir, ["config", "user.email", "memory-harness@local"]);
    runGit(stageDir, ["remote", "add", "origin", remoteUrl]);
  } else {
    runGit(stageDir, ["remote", "set-url", "origin", remoteUrl]);
  }

  // Fetch remote memory branch if present
  const fetchRes = runGit(stageDir, ["fetch", "origin", branchName]);
  let mergedEntries = 0;

  if (fetchRes.ok) {
    const checkoutRes = runGit(stageDir, ["checkout", "-B", branchName, "FETCH_HEAD"]);
    if (!checkoutRes.ok) {
      runGit(stageDir, ["checkout", "--orphan", branchName]);
    }
  } else {
    const hasHead = runGit(stageDir, ["rev-parse", "--verify", branchName]).ok;
    if (hasHead) runGit(stageDir, ["checkout", branchName]);
    else runGit(stageDir, ["checkout", "--orphan", branchName]);
  }

  // Merge §-delimited memory tracks by entry ID (union merge, zero conflict markers on disk)
  for (const fname of ["KEY.md", "KEY-archive.md", "PROJECT_LOG.md"]) {
    const localFile = path.join(memDir, fname);
    const stageFile = path.join(stageDir, fname);
    const localEntries = fs.existsSync(localFile)
      ? parseMemoryText(fs.readFileSync(localFile, "utf8"))
      : [];
    const remoteEntries = fs.existsSync(stageFile)
      ? parseMemoryText(fs.readFileSync(stageFile, "utf8"))
      : [];

    const byId = new Map<string, (typeof localEntries)[number]>();
    for (const e of remoteEntries) byId.set(e.id, e);
    for (const e of localEntries) {
      if (!byId.has(e.id)) {
        byId.set(e.id, e);
      } else {
        // Local wins on edit
        byId.set(e.id, e);
      }
    }
    const remoteNewCount = remoteEntries.filter(
      (re) => !localEntries.some((le) => le.id === re.id),
    ).length;
    mergedEntries += remoteNewCount;

    const mergedList = Array.from(byId.values());
    if (mergedList.length > 0) {
      const text = serializeMemoryEntries(mergedList, true);
      fs.writeFileSync(localFile, text, "utf8");
      fs.writeFileSync(stageFile, text, "utf8");
    }
  }

  // Copy TODOS.md if present locally
  const localTodo = path.join(memDir, "TODOS.md");
  const stageTodo = path.join(stageDir, "TODOS.md");
  if (fs.existsSync(localTodo)) {
    fs.copyFileSync(localTodo, stageTodo);
  } else if (fs.existsSync(stageTodo)) {
    fs.copyFileSync(stageTodo, localTodo);
  }

  runGit(stageDir, ["add", "-A"]);
  const status = runGit(stageDir, ["status", "--porcelain"]);
  if (status.stdout) {
    const commit = runGit(stageDir, [
      "commit",
      "-m",
      `chore(memory-harness): sync ${meta.name} (${new Date().toISOString()})`,
    ]);
    if (!commit.ok) {
      return { ok: false, mergedEntries, message: `git commit failed: ${commit.stderr}` };
    }
  }

  if (opts.push) {
    const push = runGit(stageDir, ["push", "-u", "origin", branchName], 15000);
    if (!push.ok) {
      return {
        ok: false,
        mergedEntries,
        message: `Local merge succeeded (${mergedEntries} remote entries), but push failed: ${push.stderr}`,
      };
    }
    return {
      ok: true,
      mergedEntries,
      message: `Synced & pushed to ${branchName} (+${mergedEntries} remote entries merged)`,
    };
  }

  return {
    ok: true,
    mergedEntries,
    message: `Fetched & committed locally on ${branchName} (+${mergedEntries} remote entries merged; push skipped)`,
  };
}
