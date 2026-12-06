import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { saveSettings } from "../src/core/fs-lock";
import {
  resolveProjectIdentity,
  switchProjectStorageMode,
} from "../src/core/git-utils";
import {
  addTrackEntry,
  buildSessionSnapshot,
  collectNewEntriesDelta,
  computeBigramJaccard,
  consumeSuggestion,
  listSuggestions,
  moveEntryBetweenTrackAndArchive,
  parseMemoryText,
  promoteOrDemoteMemoryEntry,
  proposeSuggestion,
  readTrackEntries,
  resolveTrackFilePath,
  updateTrackEntry,
} from "../src/core/memory-store";

function makeTempDirs() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "mh-mem-test-"));
  const dataDir = path.join(root, "data");
  const wsDir = path.join(root, "workspace");
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(wsDir, { recursive: true });
  return { root, dataDir, wsDir };
}

function initGitRepo(wsDir: string, branch = "main") {
  spawnSync("git", ["init", "-b", branch], { cwd: wsDir, windowsHide: true });
  spawnSync("git", ["config", "user.name", "Tester"], { cwd: wsDir, windowsHide: true });
  spawnSync("git", ["config", "user.email", "test@local"], { cwd: wsDir, windowsHide: true });
  fs.writeFileSync(path.join(wsDir, "README.md"), "# test\n", "utf8");
  spawnSync("git", ["add", "."], { cwd: wsDir, windowsHide: true });
  spawnSync("git", ["commit", "-m", "init"], { cwd: wsDir, windowsHide: true });
}

describe("Memory Store, Branch Filtering, Quarantine & Cache Hygiene", () => {
  it("parses §-delimited entries, preserves metadata, and enforces Drift Guard", () => {
    const { root, dataDir, wsDir } = makeTempDirs();
    try {
      const added = addTrackEntry("memory", dataDir, {
        content: "Use strict TypeScript bundling with zero runtime deps",
        summary: "Zero-dep TS bundling",
      });
      assert.equal(added.ok, true);
      assert.equal(added.deduplicated, false);

      const dup = addTrackEntry("memory", dataDir, {
        content: "Use strict TypeScript bundling with zero runtime deps",
      });
      assert.equal(dup.deduplicated, true);

      const read = readTrackEntries("memory", dataDir);
      assert.equal(read.entries.length, 1);
      assert.equal(read.entries[0]?.summary, "Zero-dep TS bundling");

      // Drift guard test on unparseable content
      const memFile = resolveTrackFilePath("memory", dataDir);
      fs.writeFileSync(memFile, "<!-- unclosed html comment corrupting structure", "utf8");
      const res = updateTrackEntry("memory", dataDir, added.entry.id, { content: "x" });
      assert.equal(res.ok, false);

      // Clean storage check
      const proj = resolveProjectIdentity(wsDir, dataDir);
      assert.ok(proj);
      assert.equal(proj.storageMode, "central");
      addTrackEntry("key", dataDir, { content: "Port is 8080", projectMeta: proj });
      assert.equal(fs.existsSync(path.join(wsDir, ".agents", "memory", "KEY.md")), false);

      const switched = switchProjectStorageMode(proj.id, "workspace", dataDir);
      assert.equal(switched.ok, true);
      assert.equal(fs.existsSync(path.join(wsDir, ".agents", "memory", "KEY.md")), true);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("filters KEY.md by current git branch and preserves prompt cache via zero-delta PreInvocation", () => {
    const { root, dataDir, wsDir } = makeTempDirs();
    try {
      initGitRepo(wsDir, "main");
      addTrackEntry("user", dataDir, { content: "Prefers concise Chinese answers" });
      addTrackEntry("key", dataDir, {
        content: "Main branch uses production DB",
        branches: ["main"],
        workspacePath: wsDir,
      });
      addTrackEntry("key", dataDir, {
        content: "Feature-x uses experimental cache",
        branches: ["feature-x"],
        workspacePath: wsDir,
      });
      addTrackEntry("key", dataDir, {
        content: "All branches use port 9000",
        workspacePath: wsDir,
      });

      const snap = buildSessionSnapshot("conv-1", wsDir, dataDir);
      assert.match(snap.text, /Main branch uses production DB/);
      assert.match(snap.text, /All branches use port 9000/);
      assert.doesNotMatch(snap.text, /Feature-x uses experimental cache/);

      // Unchanged state -> zero delta (100% cache hit)
      const delta1 = collectNewEntriesDelta(snap.state, dataDir);
      assert.equal(delta1.deltaText, null);

      // Approve new global fact -> injected once via delta, then silent again
      const newlyAdded = addTrackEntry("memory", dataDir, { content: "Node 24 available locally" });
      const delta2 = collectNewEntriesDelta(delta1.updatedSession, dataDir);
      assert.ok(delta2.deltaText);
      assert.match(delta2.deltaText!, new RegExp(newlyAdded.entry.id));

      const delta3 = collectNewEntriesDelta(delta2.updatedSession, dataDir);
      assert.equal(delta3.deltaText, null);

      // Git branch switch -> emits delta with feature-x KEY memory
      spawnSync("git", ["checkout", "-b", "feature-x"], { cwd: wsDir, windowsHide: true });
      const delta4 = collectNewEntriesDelta(delta3.updatedSession, dataDir);
      assert.ok(delta4.deltaText);
      assert.match(delta4.deltaText!, /feature-x/);
      assert.match(delta4.deltaText!, /Feature-x uses experimental cache/);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("deduplicates quarantine suggestions via Bigram-Jaccard and supports archive roundtrip", () => {
    const { root, dataDir, wsDir } = makeTempDirs();
    try {
      saveSettings(dataDir, { reviewEnabled: false });
      assert.ok(computeBigramJaccard("这个项目的默认端口是8080", "这个项目的默认端口是8080!") > 0.72);

      const s1 = proposeSuggestion(dataDir, {
        kind: "memory",
        target: "key",
        content: "项目构建输出必须在 dist/ 目录且不提交 node_modules",
        workspacePath: wsDir,
      });
      const s2 = proposeSuggestion(dataDir, {
        kind: "memory",
        target: "key",
        content: "项目构建输出必须在 dist/ 目录且不提交 node_modules!",
        workspacePath: wsDir,
      });
      assert.equal(s1.item.id, s2.item.id);
      assert.equal(s2.item.count, 2);
      assert.equal(listSuggestions(dataDir).length, 1);

      const consumed = consumeSuggestion(dataDir, s1.item.id);
      assert.ok(consumed);
      const added = addTrackEntry("key", dataDir, {
        content: consumed!.content,
        workspacePath: wsDir,
      });
      const dailyAdded = addTrackEntry("daily", dataDir, {
        content: "Daily milestone logged",
        workspacePath: wsDir,
      });
      assert.ok(dailyAdded.entry.projectLabel);
      const arch = moveEntryBetweenTrackAndArchive("key", dataDir, added.entry.id, {
        workspacePath: wsDir,
      });
      assert.equal(arch.ok, true);
      assert.equal(readTrackEntries("key", dataDir, { workspacePath: wsDir }).entries.length, 0);
      assert.equal(readTrackEntries("key-archive", dataDir, { workspacePath: wsDir }).entries.length, 1);

      const back = moveEntryBetweenTrackAndArchive("key-archive", dataDir, added.entry.id, {
        workspacePath: wsDir,
      });
      assert.equal(back.ok, true);
      assert.equal(readTrackEntries("key", dataDir, { workspacePath: wsDir }).entries.length, 1);

      const parsed = parseMemoryText(
        "[id:deadbeef] [2026-12-04] [branch:main] [summary:Hi] Legacy body\n§\nSecond entry",
      );
      assert.equal(parsed.length, 2);
      assert.deepEqual(parsed[0]?.branches, ["main"]);
      assert.equal(parsed[0]?.summary, "Hi");

      // Promote project KEY entry to global MEMORY, then demote back to KEY
      const prom = promoteOrDemoteMemoryEntry(dataDir, {
        fromTrack: "key",
        entryId: added.entry.id,
        workspacePath: wsDir,
      });
      assert.equal(prom.ok, true);
      assert.equal(prom.toTrack, "memory");
      assert.equal(readTrackEntries("key", dataDir, { workspacePath: wsDir }).entries.length, 0);
      const memEntries = readTrackEntries("memory", dataDir).entries;
      assert.equal(memEntries.length, 1);

      const dem = promoteOrDemoteMemoryEntry(dataDir, {
        fromTrack: "memory",
        entryId: memEntries[0]!.id,
        workspacePath: wsDir,
      });
      assert.equal(dem.ok, true);
      assert.equal(dem.toTrack, "key");
      assert.equal(readTrackEntries("memory", dataDir).entries.length, 0);
      assert.equal(readTrackEntries("key", dataDir, { workspacePath: wsDir }).entries.length, 1);

      // Verify project suggestion isolation via projectId filter
      const wsOther = path.join(root, "workspace-other");
      fs.mkdirSync(wsOther, { recursive: true });
      const otherProj = resolveProjectIdentity(wsOther, dataDir);
      proposeSuggestion(dataDir, {
        kind: "memory",
        target: "key",
        content: "Other repo specific port 7777",
        workspacePath: wsOther,
      });
      const mainProj = resolveProjectIdentity(wsDir, dataDir);
      assert.ok(mainProj);
      assert.ok(otherProj);
      assert.equal(listSuggestions(dataDir, { projectId: mainProj.id }).length, 0);
      assert.equal(listSuggestions(dataDir, { projectId: otherProj.id }).length, 1);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
