import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  atomicWriteJsonSync,
  canonicalizePath,
  readJsonSafeSync,
  withLockSync,
} from "./fs-lock";
import type { ProjectMeta, ProjectStorageMode } from "./types";

export function detectGitBranch(cwd: string | null | undefined, timeoutMs = 800): string | null {
  if (!cwd || !fs.existsSync(cwd)) return null;
  try {
    const res = spawnSync("git", ["branch", "--show-current"], {
      cwd,
      timeout: timeoutMs,
      encoding: "utf8",
      windowsHide: true,
    });
    if (res.status !== 0) return null;
    const branch = (res.stdout || "").trim();
    return branch || null;
  } catch {
    return null;
  }
}

export function listGitBranches(cwd: string | null | undefined, timeoutMs = 1000): string[] {
  if (!cwd || !fs.existsSync(cwd)) return [];
  try {
    const res = spawnSync("git", ["branch", "--format=%(refname:short)"], {
      cwd,
      timeout: timeoutMs,
      encoding: "utf8",
      windowsHide: true,
    });
    if (res.status !== 0) return [];
    const lines = (res.stdout || "")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    return Array.from(new Set(lines));
  } catch {
    return [];
  }
}

export function detectGitRoot(cwd: string | null | undefined, timeoutMs = 800): string | null {
  if (!cwd || !fs.existsSync(cwd)) return null;
  try {
    const res = spawnSync("git", ["rev-parse", "--show-toplevel"], {
      cwd,
      timeout: timeoutMs,
      encoding: "utf8",
      windowsHide: true,
    });
    if (res.status !== 0) return null;
    const out = (res.stdout || "").trim();
    return out ? canonicalizePath(out) : null;
  } catch {
    return null;
  }
}

export function computeProjectId(workspacePath: string): { id: string; name: string; canonicalPath: string } {
  const canonical = canonicalizePath(workspacePath);
  const hashInput = process.platform === "win32" ? canonical.toLowerCase() : canonical;
  const hash8 = crypto.createHash("sha256").update(hashInput).digest("hex").slice(0, 8);
  const base = path.basename(canonical) || "workspace";
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32) || "project";
  return {
    id: `${slug}-${hash8}`,
    name: base,
    canonicalPath: canonical,
  };
}

export function getProjectsIndexPath(dataDir: string): string {
  return path.join(dataDir, "projects_index.json");
}

export function listRegisteredProjects(dataDir: string): ProjectMeta[] {
  const raw = readJsonSafeSync<{ projects?: Record<string, ProjectMeta> }>(
    getProjectsIndexPath(dataDir),
    {},
  );
  const map = raw.projects || {};
  return Object.values(map).sort((a, b) =>
    (b.lastSeenAt || "").localeCompare(a.lastSeenAt || ""),
  );
}

export function resolveProjectIdentity(
  workspacePath: string | null | undefined,
  dataDir: string,
): ProjectMeta | null {
  if (!workspacePath || !workspacePath.trim()) return null;
  const { id, name, canonicalPath } = computeProjectId(workspacePath);
  const indexPath = getProjectsIndexPath(dataDir);

  return withLockSync(dataDir, () => {
    const index = readJsonSafeSync<{ projects?: Record<string, ProjectMeta> }>(indexPath, {});
    const projects = index.projects || {};
    const existing = projects[id];
    const now = new Date().toISOString();

    // Auto-detect if workspace already has .agents/memory/KEY.md or PROJECT_LOG.md
    const wsMemDir = path.join(canonicalPath, ".agents", "memory");
    const hasWorkspaceMem =
      fs.existsSync(path.join(wsMemDir, "KEY.md")) ||
      fs.existsSync(path.join(wsMemDir, "PROJECT_LOG.md"));

    const meta: ProjectMeta = existing
      ? {
          ...existing,
          name,
          path: canonicalPath,
          lastSeenAt: now,
        }
      : {
          id,
          name,
          path: canonicalPath,
          storageMode: hasWorkspaceMem ? "workspace" : "central",
          lastSeenAt: now,
        };

    projects[id] = meta;
    atomicWriteJsonSync(indexPath, { projects });
    return meta;
  });
}

export function getProjectMemoryDir(meta: ProjectMeta, dataDir: string): string {
  if (meta.storageMode === "workspace") {
    return path.join(meta.path, ".agents", "memory");
  }
  return path.join(dataDir, "projects", meta.id);
}

export function getProjectMetaById(projectId: string, dataDir: string): ProjectMeta | null {
  const raw = readJsonSafeSync<{ projects?: Record<string, ProjectMeta> }>(
    getProjectsIndexPath(dataDir),
    {},
  );
  return raw.projects?.[projectId] || null;
}

export function updateProjectMeta(
  projectId: string,
  dataDir: string,
  patch: Partial<ProjectMeta>,
): ProjectMeta | null {
  const indexPath = getProjectsIndexPath(dataDir);
  return withLockSync(dataDir, () => {
    const index = readJsonSafeSync<{ projects?: Record<string, ProjectMeta> }>(indexPath, {});
    const projects = index.projects || {};
    const existing = projects[projectId];
    if (!existing) return null;
    const updated = { ...existing, ...patch };
    projects[projectId] = updated;
    atomicWriteJsonSync(indexPath, { projects });
    return updated;
  });
}

export function switchProjectStorageMode(
  projectId: string,
  targetMode: ProjectStorageMode,
  dataDir: string,
): { ok: boolean; project: ProjectMeta | null; copiedFiles: string[]; message: string } {
  return withLockSync(dataDir, () => {
    const indexPath = getProjectsIndexPath(dataDir);
    const index = readJsonSafeSync<{ projects?: Record<string, ProjectMeta> }>(indexPath, {});
    const projects = index.projects || {};
    const meta = projects[projectId];
    if (!meta) {
      return { ok: false, project: null, copiedFiles: [], message: `Project not found: ${projectId}` };
    }
    if (meta.storageMode === targetMode) {
      return { ok: true, project: meta, copiedFiles: [], message: `Already in ${targetMode} mode` };
    }

    const fromDir = getProjectMemoryDir(meta, dataDir);
    const nextMeta: ProjectMeta = { ...meta, storageMode: targetMode };
    const toDir = getProjectMemoryDir(nextMeta, dataDir);
    const filesToMigrate = ["KEY.md", "KEY-archive.md", "PROJECT_LOG.md", "TODOS.md"];
    const copiedFiles: string[] = [];

    fs.mkdirSync(toDir, { recursive: true });
    for (const fname of filesToMigrate) {
      const src = path.join(fromDir, fname);
      const dst = path.join(toDir, fname);
      if (fs.existsSync(src)) {
        if (!fs.existsSync(dst)) {
          fs.copyFileSync(src, dst);
          copiedFiles.push(fname);
        } else {
          // Merge by keeping existing target intact unless empty
          const dstContent = fs.readFileSync(dst, "utf8").trim();
          const srcContent = fs.readFileSync(src, "utf8").trim();
          if (!dstContent && srcContent) {
            fs.copyFileSync(src, dst);
            copiedFiles.push(fname);
          }
        }
      }
    }

    projects[projectId] = nextMeta;
    atomicWriteJsonSync(indexPath, { projects });
    return {
      ok: true,
      project: nextMeta,
      copiedFiles,
      message: `Switched storage mode to ${targetMode} (${toDir})`,
    };
  });
}
