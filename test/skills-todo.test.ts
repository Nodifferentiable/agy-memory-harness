import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { exportMemoryBundle, importMemoryBundle } from "../src/core/backup-transfer";
import {
  approvePendingSkill,
  createDirectSkill,
  createPendingSkill,
  deleteUserSkill,
  forkSkillToScope,
  forkSkillToProject,
  listAllSkills,
  listSkillFilesTree,
  manageSkillSubfile,
  migrateSkillScope,
  parseSkillFrontmatter,
  toggleSkillEnabled,
} from "../src/core/skill-manager";
import {
  addTodoItem,
  listSmartTodos,
  updateTodoById,
} from "../src/core/todo-store";

describe("Skills Lifecycle, 4-Track Todos, Backup Transfer & Brand Audit", () => {
  it("parses CRLF frontmatter, quarantines new skills, toggles, migrates project <-> global, and forks", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "mh-skill-test-"));
    const dataDir = path.join(root, "data");
    const wsDir = path.join(root, "ws");
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(wsDir, { recursive: true });

    try {
      const crlfSkill =
        "---\r\nname: release-check\r\ndescription: \"Verify build & tests before tagging\"\r\n---\r\n# Steps\r\n1. Run npm test\r\n";
      const parsed = parseSkillFrontmatter(crlfSkill);
      assert.ok(parsed);
      assert.equal(parsed.name, "release-check");

      const created = createPendingSkill(dataDir, {
        name: "release-check",
        content: crlfSkill,
        targetScope: "project",
        workspacePath: wsDir,
        reason: "Recurring release bug",
      });
      assert.equal(created.ok, true);

      let skills = listAllSkills(dataDir, wsDir);
      assert.equal(skills.some((s) => s.name === "release-check" && s.scope === "pending"), true);

      const approved = approvePendingSkill(dataDir, "release-check", "project", wsDir);
      assert.equal(approved.ok, true);
      assert.equal(
        fs.existsSync(path.join(wsDir, ".agents", "skills", "release-check", "SKILL.md")),
        true,
      );

      // Disable & re-enable project skill
      const dis = toggleSkillEnabled(dataDir, "release-check", "project", false, wsDir);
      assert.equal(dis.ok, true);
      skills = listAllSkills(dataDir, wsDir);
      assert.equal(
        skills.find((s) => s.name === "release-check" && s.scope === "project")?.enabled,
        false,
      );

      const en = toggleSkillEnabled(dataDir, "release-check", "project", true, wsDir);
      assert.equal(en.ok, true);

      // Promote project skill to global
      const mig = migrateSkillScope(dataDir, "release-check", "project", "global", wsDir, false);
      assert.equal(mig.ok, true);
      skills = listAllSkills(dataDir, wsDir);
      assert.equal(skills.some((s) => s.name === "release-check" && s.scope === "global"), true);

      // Fork a source skill directory into a second workspace's .agents/skills
      const ws2 = path.join(root, "ws2");
      fs.mkdirSync(ws2, { recursive: true });
      const forked = forkSkillToProject(
        dataDir,
        "release-check",
        path.join(wsDir, ".agents", "skills", "release-check"),
        ws2,
      );
      assert.equal(forked.ok, true);
      assert.equal(fs.existsSync(path.join(ws2, ".agents", "skills", "release-check", "SKILL.md")), true);

      // Direct skill creation + multi-file subfiles + fork_to_scope + delete + disabled plugin filter
      const direct = createDirectSkill(dataDir, {
        name: "api-retry-guide",
        description: "Retry transient 5xx responses safely",
        scope: "project",
        workspacePath: wsDir,
        extraFiles: [{ relPath: "scripts/retry.sh", content: "echo retry\n" }],
      });
      assert.equal(direct.ok, true);
      assert.deepEqual(listSkillFilesTree(direct.skillDir!), ["SKILL.md", "scripts/retry.sh"]);

      const subWrite = manageSkillSubfile(direct.skillDir!, "references/notes.md", "write", "# Notes\n");
      assert.equal(subWrite.ok, true);
      const subDel = manageSkillSubfile(direct.skillDir!, "references/notes.md", "delete");
      assert.equal(subDel.ok, true);

      const forkedGlobal = forkSkillToScope(dataDir, {
        name: "api-retry-guide",
        sourceDirPath: direct.skillDir!,
        targetScope: "global",
        workspacePath: wsDir,
      });
      assert.equal(forkedGlobal.ok, true);

      const delProj = deleteUserSkill(dataDir, {
        name: "api-retry-guide",
        scope: "project",
        workspacePath: wsDir,
      });
      assert.equal(delProj.ok, true);

      // Disabled plugin filtering via host ~/.gemini/config/config.json
      const geminiCfgDir = path.join(process.env.HOME || os.homedir(), ".gemini", "config");
      const disabledPlugDir = path.join(geminiCfgDir, "plugins", "disabled-plug", "skills", "hidden-skill");
      const enabledPlugDir = path.join(geminiCfgDir, "plugins", "enabled-plug", "skills", "visible-skill");
      fs.mkdirSync(disabledPlugDir, { recursive: true });
      fs.mkdirSync(enabledPlugDir, { recursive: true });
      fs.writeFileSync(
        path.join(disabledPlugDir, "SKILL.md"),
        "---\nname: hidden-skill\ndescription: Hidden\n---\n# Hidden\n",
        "utf8",
      );
      fs.writeFileSync(
        path.join(enabledPlugDir, "SKILL.md"),
        "---\nname: visible-skill\ndescription: Visible\n---\n# Visible\n",
        "utf8",
      );
      fs.writeFileSync(
        path.join(geminiCfgDir, "config.json"),
        JSON.stringify({ plugins: { "disabled-plug": { enabled: false }, "enabled-plug": { enabled: true } } }),
        "utf8",
      );

      skills = listAllSkills(dataDir, wsDir);
      assert.equal(skills.some((s) => s.name === "visible-skill" && s.scope === "plugin"), true);
      assert.equal(skills.some((s) => s.name === "hidden-skill"), false);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("manages 4-track todos and smart filtered views", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "mh-todo-test-"));
    const dataDir = path.join(root, "data");
    const wsDir = path.join(root, "ws");
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(wsDir, { recursive: true });

    try {
      const t1 = addTodoItem("project", dataDir, {
        text: "Fix memory sync race",
        quadrant: "q1",
        due: "2026-12-01",
        workspacePath: wsDir,
      });
      addTodoItem("work", dataDir, {
        text: "Low priority backlog",
        quadrant: "q4",
      });
      const smart = listSmartTodos(dataDir, { workspacePath: wsDir });
      assert.equal(smart.some((i) => i.id === t1.id), true);
      assert.equal(smart.some((i) => i.text === "Low priority backlog"), false);

      const upd = updateTodoById(dataDir, t1.id, { status: "done" }, { workspacePath: wsDir });
      assert.equal(upd.ok, true);
      assert.ok(upd.item?.doneAt);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("exports portable JSON backup and imports both JSON bundles and Markdown directories with dedup", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "mh-backup-test-"));
    const dataDir = path.join(root, "data");
    const dataDir2 = path.join(root, "data2");
    const mdDir = path.join(root, "md-export");
    const wsDir = path.join(root, "ws");
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(dataDir2, { recursive: true });
    fs.mkdirSync(mdDir, { recursive: true });
    fs.mkdirSync(wsDir, { recursive: true });

    try {
      fs.writeFileSync(
        path.join(mdDir, "MEMORY.md"),
        "[2026-11-24] Server 220 runs Ubuntu 22.04 with 125G RAM\n",
        "utf8",
      );
      fs.writeFileSync(
        path.join(mdDir, "USER.md"),
        "[2026-11-19] User prefers parallel execution and concise summaries\n",
        "utf8",
      );
      fs.writeFileSync(path.join(mdDir, "KEY.md"), "[2026-12-01] Dev server port 5173\n", "utf8");
      fs.writeFileSync(path.join(mdDir, "scratch.md"), "Temporary workspace note\n", "utf8");

      const rep1 = importMemoryBundle({ dataDir, sourcePath: mdDir, activeWorkspacePath: wsDir });
      assert.equal(rep1.ok, true);
      assert.equal(rep1.imported.memory, 1);
      assert.equal(rep1.imported.user, 1);
      assert.equal(rep1.imported.key, 1);

      const rep2 = importMemoryBundle({ dataDir, sourcePath: mdDir, activeWorkspacePath: wsDir });
      assert.equal(rep2.imported.memory, 0);
      assert.equal(rep2.skippedDuplicate, 3);

      const bundlePath = path.join(root, "backup.json");
      const exp = exportMemoryBundle(dataDir, { outputPath: bundlePath });
      assert.equal(exp.ok, true);
      assert.equal(fs.existsSync(bundlePath), true);

      const impBundle = importMemoryBundle({
        dataDir: dataDir2,
        sourcePath: bundlePath,
        activeWorkspacePath: wsDir,
      });
      assert.equal(impBundle.ok, true);
      assert.equal(impBundle.imported.memory, 1);
      assert.equal(impBundle.imported.user, 1);
      assert.equal(impBundle.imported.key, 1);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("contains zero legacy third-party brand tokens across source, docs, and skills", () => {
    const repoRoot = path.resolve(process.cwd());
    const legacyRe = new RegExp(
      `\\b${["d", "s", "h"].join("")}\\b|${["deep", "seek"].join("")}|${["d", "s", "h"].join("")}-only|${["d", "s", "h"].join("")}Only`,
      "i",
    );
    const scanDirs = ["src", "rules", "skills", "scripts", "test"];
    const rootFiles = ["README.md", "README.zh-CN.md", "plugin.json", "package.json"];
    const hits: string[] = [];

    const checkFile = (filePath: string) => {
      if (!fs.existsSync(filePath)) return;
      const rel = path.relative(repoRoot, filePath).replace(/\\/g, "/");
      if (rel.startsWith("src/ui/vendor/")) return;
      const content = fs.readFileSync(filePath, "utf8");
      if (legacyRe.test(content)) {
        hits.push(rel);
      }
    };

    const walk = (dir: string) => {
      if (!fs.existsSync(dir)) return;
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(full);
        else checkFile(full);
      }
    };

    for (const d of scanDirs) walk(path.join(repoRoot, d));
    for (const f of rootFiles) checkFile(path.join(repoRoot, f));

    assert.deepEqual(hits, [], `Unexpected brand references found in: ${hits.join(", ")}`);
  });
});
