import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { addTrackEntry, readTrackEntries } from "../src/core/memory-store";
import { inspectNativeRules, RULE_FILE_CAP_BYTES } from "../src/core/native-rules";
import { setMockFocusedWindowTitle } from "../src/core/session-follower";
import { createDirectSkill } from "../src/core/skill-manager";
import { MemoryHarnessServer } from "../src/server/mcp-server";

describe("Cross-Project Session Following & Native Rules Bridge", () => {
  it("switches active conversation, project memory, skills, and native rules when window title changes", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "mh-follow-test-"));
    const dataDir = path.join(root, "data");
    const wsPlugins = path.join(root, "plugins");
    const wsAcm = path.join(root, "ACM_MM");
    const dummyHtml = path.join(root, "app.html");
    const brainDir = path.join(
      process.env.HOME || os.homedir(),
      ".gemini",
      "antigravity",
      "brain",
    );
    const convA = "aaaa1111-2222-3333-4444-555566667777";
    const convB = "bbbb1111-2222-3333-4444-555566668888";

    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(path.join(wsPlugins, ".agents", "rules"), { recursive: true });
    fs.mkdirSync(path.join(wsAcm, ".agents", "rules"), { recursive: true });
    fs.writeFileSync(dummyHtml, "<html></html>", "utf8");

    try {
      // Seed distinct project KEY.md, skills, and rules per project
      addTrackEntry("key", dataDir, {
        content: "Plugins repo rule: never init git at root workspace.",
        summary: "Multi-plugin isolation",
        workspacePath: wsPlugins,
      });
      addTrackEntry("key", dataDir, {
        content: "ACM_MM repo uses CUDA 12.1 on server 220.",
        summary: "ACM GPU config",
        workspacePath: wsAcm,
      });

      createDirectSkill(dataDir, {
        name: "plugin-lint",
        description: "Lint plugins",
        scope: "project",
        workspacePath: wsPlugins,
      });
      createDirectSkill(dataDir, {
        name: "acm-eval",
        description: "Evaluate ACM_MM metrics",
        scope: "project",
        workspacePath: wsAcm,
      });

      fs.writeFileSync(
        path.join(wsPlugins, ".agents", "rules", "plugins-only.md"),
        "# Plugins Rule\nKeep plugins isolated.",
        "utf8",
      );
      fs.writeFileSync(
        path.join(wsAcm, ".agents", "rules", "acm-only.md"),
        "# ACM Rule\nLog experiment seeds.",
        "utf8",
      );

      // Seed top-level transcripts for two idle conversations in separate repos
      const tpA = path.join(brainDir, convA, ".system_generated", "logs", "transcript.jsonl");
      const tpB = path.join(brainDir, convB, ".system_generated", "logs", "transcript.jsonl");
      fs.mkdirSync(path.dirname(tpA), { recursive: true });
      fs.mkdirSync(path.dirname(tpB), { recursive: true });

      const titleA = "Fix Memory Hook";
      const titleB = "ACM_MM Transformer Attention Ablation Training Pipeline";

      fs.writeFileSync(
        tpA,
        JSON.stringify({
          step_index: 0,
          type: "USER_INPUT",
          created_at: "2026-12-05T09:00:00Z",
          content: `<USER_REQUEST>\n${titleA}\n</USER_REQUEST>\nWorkspace: ${wsPlugins}`,
        }) + "\n",
        "utf8",
      );
      fs.writeFileSync(
        tpB,
        JSON.stringify({
          step_index: 0,
          type: "USER_INPUT",
          created_at: "2026-12-05T10:00:00Z",
          content: `<USER_REQUEST>\n${titleB}\n</USER_REQUEST>\nWorkspace: ${wsAcm}`,
        }) + "\n",
        "utf8",
      );

      const server = new MemoryHarnessServer(dataDir, dummyHtml);
      server.setWorkspaceRoots([wsPlugins]);

      // 1. Focus window on exact short title of convA (plugins)
      setMockFocusedWindowTitle(`${titleA} - Antigravity`);
      const poll1 = await server.handleToolCall("app_poll_state", { followActive: true });
      const sc1 = poll1.structuredContent as Record<string, unknown>;
      assert.equal(sc1.activeConvId, convA);
      assert.equal(sc1.activeProjectName, "plugins");
      assert.equal(sc1.matchSource, "window_title");

      const boot1 = await server.handleToolCall("app_bootstrap", { followActive: true });
      const b1 = boot1.structuredContent as Record<string, any>;
      assert.equal(b1.activeConvId, convA);
      assert.equal(b1.memories.key.some((e: any) => e.body.includes("Plugins repo rule")), true);
      assert.equal(b1.skills.some((s: any) => s.name === "plugin-lint" && s.scope === "project"), true);
      assert.equal(
        b1.nativeRules.projectRules.some((r: any) => r.name === "plugins-only.md"),
        true,
      );

      // 2. Focus window on 25-char truncated title of convB (ACM_MM)
      const truncPrefix = titleB.slice(0, 25);
      setMockFocusedWindowTitle(`${truncPrefix}... - Antigravity`);
      const poll2 = await server.handleToolCall("app_poll_state", { followActive: true });
      const sc2 = poll2.structuredContent as Record<string, unknown>;
      assert.equal(sc2.activeConvId, convB);
      assert.equal(sc2.activeProjectName, "ACM_MM");
      assert.notEqual(sc2.stateDigest, sc1.stateDigest);

      const boot2 = await server.handleToolCall("app_bootstrap", { followActive: true });
      const b2 = boot2.structuredContent as Record<string, any>;
      assert.equal(b2.activeConvId, convB);
      assert.equal(b2.memories.key.some((e: any) => e.body.includes("CUDA 12.1")), true);
      assert.equal(b2.skills.some((s: any) => s.name === "acm-eval" && s.scope === "project"), true);
      assert.equal(
        b2.nativeRules.projectRules.some((r: any) => r.name === "acm-only.md"),
        true,
      );
      assert.equal(
        b2.nativeRules.projectRules.some((r: any) => r.name === "plugins-only.md"),
        false,
      );
    } finally {
      setMockFocusedWindowTitle(null);
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("inspects 20k native rule budget, edits, migrates, and bridges KEY.md <-> .agents/rules", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "mh-rules-test-"));
    const dataDir = path.join(root, "data");
    const wsDir = path.join(root, "ws");
    const dummyHtml = path.join(root, "app.html");
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(path.join(wsDir, ".agents", "rules"), { recursive: true });
    fs.writeFileSync(dummyHtml, "<html></html>", "utf8");

    try {
      // Create an oversized (>24KB) rule file to verify overFileCap alert & budget calculation
      fs.writeFileSync(
        path.join(wsDir, ".agents", "rules", "huge.md"),
        "A".repeat(RULE_FILE_CAP_BYTES + 200),
        "utf8",
      );
      const inspect1 = inspectNativeRules(wsDir);
      assert.equal(inspect1.projectRules.length, 1);
      assert.equal(inspect1.projectRules[0]?.overFileCap, true);
      assert.ok(inspect1.totalEstimatedTokens > 5000);

      // Export a KEY.md entry -> native .agents/rules/*.md -> migrate to global -> import back to KEY.md -> delete
      const added = addTrackEntry("key", dataDir, {
        content: "Always pass -Encoding UTF8 in PowerShell 5.1",
        summary: "PS Encoding Rule",
        workspacePath: wsDir,
      });

      const server = new MemoryHarnessServer(dataDir, dummyHtml);
      server.setWorkspaceRoots([wsDir]);

      const saveRes = await server.handleToolCall("app_rules_action", {
        action: "save_rule",
        scope: "project",
        fileName: "clean-code",
        content: "# Clean Code\nPrefer small pure helpers.",
        workspacePath: wsDir,
      });
      assert.equal(saveRes.isError ?? false, false);
      const cleanPath = path.join(wsDir, ".agents", "rules", "clean-code.md");
      assert.equal(fs.existsSync(cleanPath), true);

      const migRes = await server.handleToolCall("app_rules_action", {
        action: "migrate_rule",
        filePath: cleanPath,
        fromScope: "project",
        move: false,
        workspacePath: wsDir,
      });
      assert.equal(migRes.isError ?? false, false);
      const globalRulePath = path.join(
        process.env.HOME || os.homedir(),
        ".gemini",
        "config",
        "rules",
        "clean-code.md",
      );
      assert.equal(fs.existsSync(globalRulePath), true);

      const expRes = await server.handleToolCall("app_rules_action", {
        action: "export_memory_to_rule",
        track: "key",
        entryId: added.entry.id,
        targetScope: "project",
        ruleSlug: "ps-encoding",
        workspacePath: wsDir,
      });
      assert.equal(expRes.isError ?? false, false);
      const exportedPath = path.join(wsDir, ".agents", "rules", "ps-encoding.md");
      assert.equal(fs.existsSync(exportedPath), true);

      const impRes = await server.handleToolCall("app_rules_action", {
        action: "import_rule_to_memory",
        filePath: cleanPath,
        targetTrack: "key",
        removeRuleFile: false,
        workspacePath: wsDir,
      });
      assert.equal(impRes.isError ?? false, false);
      assert.equal(
        readTrackEntries("key", dataDir, { workspacePath: wsDir }).entries.some((e) =>
          e.body.includes("Prefer small pure helpers"),
        ),
        true,
      );

      const delRes = await server.handleToolCall("app_rules_action", {
        action: "delete_rule",
        scope: "project",
        filePath: cleanPath,
        workspacePath: wsDir,
      });
      assert.equal(delRes.isError ?? false, false);
      assert.equal(fs.existsSync(cleanPath), false);
    } finally {
      setMockFocusedWindowTitle(null);
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
