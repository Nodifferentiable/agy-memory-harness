import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { saveSettings } from "../src/core/fs-lock";
import { listSuggestions, readTrackEntries } from "../src/core/memory-store";
import { handleHookPayload } from "../src/hooks/hook";
import { MemoryHarnessServer } from "../src/server/mcp-server";
import {
  getFullStepPayload,
  listConversationsForUI,
  parseTrajectoryFromFile,
} from "../src/trace/trajectory";

describe("Trajectory Parser, Lifecycle Hooks & MCP Server", () => {
  it("parses 3-lane swimlanes, thinking blocks, subagent links, and untruncated full steps", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "mh-trace-test-"));
    const dataDir = path.join(root, "data");
    const brainDir = path.join(
      process.env.HOME || os.homedir(),
      ".gemini",
      "antigravity",
      "brain",
    );
    const convId = "11111111-2222-3333-4444-555555555555";
    const subId = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
    const logsDir = path.join(brainDir, convId, ".system_generated", "logs");
    fs.mkdirSync(logsDir, { recursive: true });
    fs.mkdirSync(path.join(brainDir, subId), { recursive: true });

    try {
      const tp = path.join(logsDir, "transcript.jsonl");
      const fullTp = path.join(logsDir, "transcript_full.jsonl");
      const rows = [
        {
          step_index: 0,
          type: "USER_INPUT",
          created_at: "2026-12-04T10:00:00Z",
          content: "<USER_REQUEST>\nAnalyze module A\n</USER_REQUEST>",
        },
        {
          step_index: 1,
          type: "PLANNER_RESPONSE",
          created_at: "2026-12-04T10:00:01Z",
          model: "gemini-4",
          input_tokens: 1000,
          cache_read_tokens: 9000,
          output_tokens: 120,
          thinking: "Let me delegate research to a subagent.",
          tool_calls: [{ name: "invoke_subagent", args: { Role: "Scout" } }],
        },
        {
          step_index: 2,
          type: "GENERIC",
          created_at: "2026-12-04T10:00:03Z",
          status: "DONE",
          content: `Created At: 2026-12-04T10:00:01.000Z\nCompleted At: 2026-12-04T10:00:02.400Z\nSpawned subagent conversationId: ${subId}`,
          truncated_fields: ["content"],
        },
      ];
      fs.writeFileSync(tp, rows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");
      const fullRows: Array<Record<string, unknown>> = [...rows];
      fullRows[2] = {
        ...rows[2]!,
        content: `FULL UNTRUNCATED OUTPUT: conversationId: ${subId} with full diagnostics.`,
        truncated_fields: [],
      };
      fs.writeFileSync(fullTp, fullRows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");

      const traj = parseTrajectoryFromFile(convId, tp, dataDir);
      assert.equal(traj.turnCount, 1);
      assert.equal(traj.modelCallCount, 1);
      assert.equal(traj.toolCallCount, 1);
      assert.equal(traj.avgCacheHitRate, 90);
      assert.equal(traj.swimlanes.length, 3);
      assert.equal(traj.turns[0]?.plannerSteps[0]?.tools[0]?.subagentConvId, subId);
      assert.equal(traj.turns[0]?.plannerSteps[0]?.tools[0]?.timingSource, "native_ts");
      assert.equal(traj.turns[0]?.plannerSteps[0]?.tools[0]?.durationMs, 1400);
      assert.deepEqual(traj.initialContextSnapshot.distinctTools, ["invoke_subagent"]);

      const fullStep = await getFullStepPayload(convId, 2);
      assert.equal(fullStep.found, true);
      assert.match(String(fullStep.row?.content || ""), /FULL UNTRUNCATED OUTPUT/);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("executes the 4 lifecycle hooks, auto-journals turns, and injects recent project logs", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "mh-hook-test-"));
    const dataDir = path.join(root, "data");
    const wsDir = path.join(root, "ws");
    const tp = path.join(root, "transcript.jsonl");
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(wsDir, { recursive: true });

    try {
      const rows = [
        {
          step_index: 0,
          type: "USER_INPUT",
          created_at: "2026-12-04T10:00:00Z",
          content: "<USER_REQUEST>\nFix auth bug\n</USER_REQUEST>",
        },
        {
          step_index: 1,
          type: "PLANNER_RESPONSE",
          created_at: "2026-12-04T10:00:01Z",
          model: "gemini-4",
          input_tokens: 500,
          cache_read_tokens: 1000,
          output_tokens: 80,
          content: "Fixed token expiry check in auth.ts.",
        },
      ];
      fs.writeFileSync(tp, rows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");

      const ssOut = await handleHookPayload(
        { hookEventName: "SessionStart", conversationId: "c1", workspacePaths: [wsDir] },
        dataDir,
      );
      assert.ok(Array.isArray(ssOut.injectSteps));

      // PreInvocation with unchanged memory should emit {} (0 token delta)
      const preOut = await handleHookPayload(
        { hookEventName: "PreInvocation", conversationId: "c1", workspacePaths: [wsDir], transcriptPath: tp },
        dataDir,
      );
      assert.deepEqual(preOut, {});

      // PostInvocation in "event" mode with 0 pending should stay quiet ({})
      const postOut = await handleHookPayload(
        { hookEventName: "PostInvocation", conversationId: "c1", workspacePaths: [wsDir], transcriptPath: tp },
        dataDir,
      );
      assert.deepEqual(postOut, {});

      // Stop auto-journals to project & daily logs
      const stopOut = await handleHookPayload(
        {
          hookEventName: "Stop",
          conversationId: "c1",
          workspacePaths: [wsDir],
          transcriptPath: tp,
          terminationReason: "NO_TOOL_CALL",
        },
        dataDir,
      );
      assert.equal(stopOut.decision, "allow");

      // Legacy PreToolUse / PostToolUse compatibility for in-flight cached sessions
      const legacyPreTool = await handleHookPayload(
        { hookEventName: "PreToolUse", conversationId: "c1", workspacePaths: [wsDir] },
        dataDir,
      );
      assert.deepEqual(legacyPreTool, { decision: "allow" });

      const legacyPostTool = await handleHookPayload(
        { hookEventName: "PostToolUse", conversationId: "c1", workspacePaths: [wsDir] },
        dataDir,
      );
      assert.deepEqual(legacyPostTool, {});

      const hookDistPath = path.resolve(process.cwd(), "dist", "hook.mjs");
      const cliPreRes = spawnSync(process.execPath, [hookDistPath], {
        input: JSON.stringify({ hookEventName: "PreToolUse", conversationId: "c1" }),
        encoding: "utf8",
      });
      assert.equal(cliPreRes.status, 0);
      assert.deepEqual(JSON.parse(cliPreRes.stdout.trim()), { decision: "allow" });

      const cliBrokenPreRes = spawnSync(process.execPath, [hookDistPath], {
        input: '{"hookEventName":"PreToolUse","broken":',
        encoding: "utf8",
      });
      assert.equal(cliBrokenPreRes.status, 0);
      assert.deepEqual(JSON.parse(cliBrokenPreRes.stdout.trim()), { decision: "allow" });

      const projectLogs = readTrackEntries("project", dataDir, { workspacePath: wsDir }).entries;
      assert.ok(projectLogs.length >= 1);
      assert.match(projectLogs[projectLogs.length - 1]!.body, /Fix auth bug/);

      // Second session SessionStart should include [Recent Project Log] when injectRecentProjectLog=true
      saveSettings(dataDir, { injectRecentProjectLog: true });
      const ss2 = await handleHookPayload(
        { hookEventName: "SessionStart", conversationId: "c2", workspacePaths: [wsDir] },
        dataDir,
      );
      const injectText = JSON.stringify(ss2.injectSteps || []);
      assert.match(injectText, /Recent Project Progress/);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("handles MCP JSON-RPC initialize, tools/list, resources/read, and tool calls", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "mh-mcp-test-"));
    const dataDir = path.join(root, "data");
    const wsDir = path.join(root, "ws");
    const dummyHtml = path.join(root, "app.html");
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(wsDir, { recursive: true });
    fs.writeFileSync(dummyHtml, "<!doctype html><html></html>", "utf8");

    try {
      const server = new MemoryHarnessServer(dataDir, dummyHtml);
      server.setWorkspaceRoots([wsDir]);

      const initResp = await server.handleJsonRpcMessage({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: "2025-03-26" },
      });
      assert.equal((initResp?.result as { serverInfo: { name: string } }).serverInfo.name, "memory-harness");

      const listResp = await server.handleJsonRpcMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" });
      const tools = (listResp?.result as { tools: Array<{ name: string }> }).tools.map((t) => t.name);
      assert.equal(tools.includes("open_memory_harness"), true);
      assert.equal(tools.includes("memory"), true);
      assert.equal(tools.includes("skill_manage"), true);
      assert.equal(tools.includes("dtodo"), true);
      assert.equal(tools.includes("app_poll_state"), true);
      assert.equal(tools.includes("app_rules_action"), true);
      assert.equal(tools.includes("harness_prompts"), false);
      assert.equal(tools.includes("harness_search_files"), false);

      const propResp = await server.handleJsonRpcMessage({
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: {
          name: "memory",
          arguments: { action: "propose", target: "key", content: "Always verify builds", workspacePath: wsDir },
        },
      });
      assert.equal((propResp?.result as { isError?: boolean }).isError ?? false, false);
      assert.equal(listSuggestions(dataDir).length, 1);

      // Test cached translation response without hitting network
      const crypto = await import("node:crypto");
      const sampleSrc = "Always verify builds after editing";
      const hashKey = crypto.createHash("sha256").update(`builtin::zh-CN::${sampleSrc}`).digest("hex").slice(0, 24);
      fs.writeFileSync(
        path.join(dataDir, "translations_cache.json"),
        JSON.stringify({ entries: { [hashKey]: { text: "每次编辑后务必验证构建", updatedAt: Date.now() } } }),
        "utf8",
      );
      const transResp = await server.handleJsonRpcMessage({
        jsonrpc: "2.0",
        id: 5,
        method: "tools/call",
        params: { name: "app_translate_text", arguments: { text: sampleSrc, targetLang: "zh-CN" } },
      });
      assert.equal((transResp?.result as { structuredContent: { translated: string } }).structuredContent.translated, "每次编辑后务必验证构建");

      const resResp = await server.handleJsonRpcMessage({
        jsonrpc: "2.0",
        id: 6,
        method: "resources/read",
        params: { uri: "ui://memory-harness/app.html" },
      });
      assert.match(
        (resResp?.result as { contents: Array<{ text: string }> }).contents[0]!.text,
        /<!doctype html>/,
      );
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("deduplicates duplicate step_index USER_INPUT rows, preserves chronological events, and excludes subagents", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "mh-dedup-test-"));
    const dataDir = path.join(root, "data");
    const brainDir = path.join(
      process.env.HOME || os.homedir(),
      ".gemini",
      "antigravity",
      "brain",
    );
    const mainId = "22222222-3333-4444-5555-666666666666";
    const subId = "77777777-8888-9999-aaaa-bbbbbbbbbbbb";
    const mainTp = path.join(brainDir, mainId, ".system_generated", "logs", "transcript.jsonl");
    const subTp = path.join(brainDir, subId, ".system_generated", "logs", "transcript.jsonl");
    fs.mkdirSync(path.dirname(mainTp), { recursive: true });
    fs.mkdirSync(path.dirname(subTp), { recursive: true });

    try {
      // Simulate Antigravity writing step_index: 0 twice when media metadata arrives
      const rows = [
        {
          step_index: 0,
          type: "USER_INPUT",
          created_at: "2026-12-04T11:00:00Z",
          content: "<USER_REQUEST>\nInspect screenshot\n</USER_REQUEST>",
        },
        {
          step_index: 0,
          type: "USER_INPUT",
          created_at: "2026-12-04T11:00:00Z",
          content: "<USER_REQUEST>\nInspect screenshot\n</USER_REQUEST>",
          media: [{ mimeType: "image/png" }],
        },
        {
          step_index: 1,
          type: "PLANNER_RESPONSE",
          created_at: "2026-12-04T11:00:02Z",
          model: "gemini-4",
          input_tokens: 100,
          cache_read_tokens: 900,
          output_tokens: 40,
          tool_calls: [{ name: "read_file", args: { Path: "src/app.ts", StartLine: 1, EndLine: 20 } }],
        },
        {
          step_index: 2,
          type: "GENERIC",
          created_at: "2026-12-04T11:00:03Z",
          status: "DONE",
          content: "ok",
        },
        {
          step_index: 3,
          type: "SYSTEM_MESSAGE",
          created_at: "2026-12-04T11:00:04Z",
          content: "Plan mode is off: transition notice",
        },
        {
          step_index: 4,
          type: "PLANNER_RESPONSE",
          created_at: "2026-12-04T11:00:06Z",
          model: "gemini-4",
          input_tokens: 120,
          cache_read_tokens: 950,
          output_tokens: 55,
          content: "All checked.",
        },
      ];
      fs.writeFileSync(mainTp, rows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");
      // Subagent transcript has USER_INPUT without <USER_REQUEST>
      fs.writeFileSync(
        subTp,
        JSON.stringify({
          step_index: 0,
          type: "USER_INPUT",
          content: "You are Scout worker. Inspect files.",
        }) + "\n",
        "utf8",
      );

      const traj = parseTrajectoryFromFile(mainId, mainTp, dataDir);
      assert.equal(traj.turnCount, 1);
      assert.equal(traj.turns[0]?.mediaCount, 1);
      assert.deepEqual(
        traj.turns[0]?.events.map((e) => e.kind),
        ["model", "tool", "context", "model"],
      );

      const convs = listConversationsForUI(dataDir, null, 20);
      assert.equal(convs.some((c) => c.conversationId === mainId), true);
      assert.equal(convs.some((c) => c.conversationId === subId), false);

      // Verify multi-hour idle break between turns is excluded from active totalDurationMs & compressed in timelineSpanMs
      const gapTp = path.join(root, "gap-transcript.jsonl");
      const gapRows = [
        { step_index: 0, type: "USER_INPUT", created_at: "2026-12-04T10:00:00Z", content: "<USER_REQUEST>\nT1\n</USER_REQUEST>" },
        { step_index: 1, type: "PLANNER_RESPONSE", created_at: "2026-12-04T10:00:02Z", model: "g", output_tokens: 10 },
        { step_index: 2, type: "USER_INPUT", created_at: "2026-12-04T12:30:00Z", content: "<USER_REQUEST>\nT2\n</USER_REQUEST>" },
        { step_index: 3, type: "PLANNER_RESPONSE", created_at: "2026-12-04T12:30:01Z", model: "g", output_tokens: 10 },
      ];
      fs.writeFileSync(gapTp, gapRows.map((r) => JSON.stringify(r)).join("\n") + "\n", "utf8");
      const gapTraj = parseTrajectoryFromFile("gap-conv", gapTp, dataDir);
      assert.ok(gapTraj.totalDurationMs < 60_000);
      assert.ok(gapTraj.timelineSpanMs < 20_000);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
