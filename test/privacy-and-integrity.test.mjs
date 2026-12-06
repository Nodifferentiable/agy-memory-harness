import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === ".tmp") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function globMatchesAny(pattern) {
  const normalized = pattern.replace(/\\/g, "/");
  if (!normalized.includes("*")) {
    return fs.existsSync(path.join(ROOT, normalized));
  }
  const dirPart = normalized.slice(0, normalized.lastIndexOf("/"));
  const extPart = normalized.slice(normalized.lastIndexOf("*"));
  const targetDir = path.join(ROOT, dirPart);
  if (!fs.existsSync(targetDir)) return false;
  return fs.readdirSync(targetDir).some((f) => f.endsWith(extPart.slice(1)));
}

test("1. Repository contains zero personal emails, secret tokens, private keys, personal paths, or forbidden literals", () => {
  const files = walkFiles(ROOT);
  const emailRe = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  const mailtoRe = new RegExp(["mail", "to:"].join(""), "i");
  const ghPatPrefix = ["github", "pat", ""].join("_");
  const tokenRe = new RegExp(
    `\\b(?:gh[pousr]_[A-Za-z0-9_]{6,}|${ghPatPrefix}[A-Za-z0-9_]{6,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{8,})\\b`
  );
  const pemHeader = ["-----BEGIN ", "PRIVATE KEY-----"].join("");
  const rsaHeader = ["-----BEGIN RSA ", "PRIVATE KEY-----"].join("");
  const sshHeader = ["-----BEGIN OPENSSH ", "PRIVATE KEY-----"].join("");
  const winUserRe = /[A-Za-z]:\\Users\\([A-Za-z0-9_.-]+)/gi;
  const posixUserRe = /(?:^|[\s"'`])\/(?:Users|home)\/([A-Za-z0-9_.-]+)/g;
  const allowedPlaceholders = new Set(["alice", "public", "default", "runner", "ubuntu", "user"]);

  const bannedCaseInsensitive = [
    ["c", "wh"].join(""),
    ["qq", "com"].join("."),
    ["doun", "ment"].join(""),
    ["compile", "app"].join(""),
    ["npm", "mirror"].join(""),
    ["C:", "Users"].join("\\"),
    ["f:", ["doun", "ment"].join("")].join("\\"),
    ["e:", ["compile", "app"].join("")].join("\\"),
    ["agy", "fast"].join("-"),
  ];
  const bannedCaseSensitive = [
    ["ghp", "_"].join(""),
    ["gho", "_"].join(""),
    [ghPatPrefix.slice(0, -1), ""].join("_"),
  ];
  const bundledEmailRegexAllowlist = [
    "nU=/^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]+\\.)+[A-Za-z]{2,}$/",
    "Vm=/^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]+\\.)+[A-Za-z]{2,}$/",
  ];

  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    const content = fs.readFileSync(file, "utf8");
    const lower = content.toLowerCase();

    let emailScanContent = content;
    if (rel === "dist/app.html" || rel === "src/ui/vendor/ext-apps.js") {
      for (const allowedSnippet of bundledEmailRegexAllowlist) {
        emailScanContent = emailScanContent.replaceAll(allowedSnippet, "");
      }
    }

    const emailMatches = [...emailScanContent.matchAll(emailRe)].map((m) => m[0]);
    assert.deepEqual(emailMatches, [], `Found email address in ${rel}: ${emailMatches.join(", ")}`);
    assert.equal(mailtoRe.test(content), false, `Found mail-to link in ${rel}`);
    assert.equal(tokenRe.test(content), false, `Found secret token literal in ${rel}`);
    assert.equal(content.includes(pemHeader), false, `Found private key header in ${rel}`);
    assert.equal(content.includes(rsaHeader), false, `Found RSA private key header in ${rel}`);
    assert.equal(content.includes(sshHeader), false, `Found OpenSSH private key header in ${rel}`);

    for (const term of bannedCaseInsensitive) {
      assert.equal(
        lower.includes(term.toLowerCase()),
        false,
        `Found forbidden string '${term}' in ${rel}`
      );
    }
    for (const term of bannedCaseSensitive) {
      assert.equal(
        content.includes(term),
        false,
        `Found forbidden token prefix '${term}' in ${rel}`
      );
    }

    for (const m of content.matchAll(winUserRe)) {
      assert.ok(
        allowedPlaceholders.has(m[1].toLowerCase()),
        `Found non-placeholder Windows user path '${m[0]}' in ${rel}`
      );
    }
    for (const m of content.matchAll(posixUserRe)) {
      assert.ok(
        allowedPlaceholders.has(m[1].toLowerCase()),
        `Found non-placeholder POSIX user path '${m[0]}' in ${rel}`
      );
    }
  }
});

test("2. Manifests, MCP config, hooks.json dual-path loader, skills, SVGs, LF scripts, and Markdown links pass strict checks", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.name, "agy-memory-harness");
  assert.equal(pkg.version, "0.4.0");
  assert.equal(pkg.license, "MIT");
  assert.ok(!pkg.dependencies || Object.keys(pkg.dependencies).length === 0);
  assert.equal(pkg.author?.name, "Nodifferentiable");
  assert.equal(pkg.author?.url, "https://github.com/Nodifferentiable");
  assert.equal(JSON.stringify(pkg.author).includes("@"), false);
  assert.ok(Array.isArray(pkg.contributors) && pkg.contributors.length >= 2);
  assert.equal(JSON.stringify(pkg.contributors).includes("@"), false);
  assert.match(String(pkg.repository?.url || ""), /antigravity-plugins\/agy-memory-harness/);
  assert.match(String(pkg.homepage || ""), /antigravity-plugins\/agy-memory-harness/);
  assert.match(String(pkg.bugs?.url || ""), /antigravity-plugins\/agy-memory-harness/);
  assert.ok(Array.isArray(pkg.keywords) && pkg.keywords.length >= 15);
  assert.ok(pkg.bin?.["agy-memory-harness"] && fs.existsSync(path.join(ROOT, pkg.bin["agy-memory-harness"])));
  assert.ok(pkg.bin?.["agy-memory-harness-mcp"] && fs.existsSync(path.join(ROOT, pkg.bin["agy-memory-harness-mcp"])));
  for (const fileEntry of pkg.files || []) {
    assert.ok(globMatchesAny(fileEntry), `package.json files pattern matches nothing: ${fileEntry}`);
  }

  const lock = JSON.parse(fs.readFileSync(path.join(ROOT, "package-lock.json"), "utf8"));
  assert.equal(lock.name, "agy-memory-harness");
  assert.equal(lock.version, "0.4.0");
  assert.equal(lock.packages?.[""]?.name, "agy-memory-harness");

  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, "plugin.json"), "utf8"));
  const allowedPluginKeys = new Set([
    "$schema",
    "name",
    "displayName",
    "version",
    "description",
    "logo",
    "suggestedPrompts",
    "author",
    "homepage",
    "repository",
    "license",
    "keywords",
    "disabled",
  ]);
  for (const k of Object.keys(plugin)) {
    assert.ok(allowedPluginKeys.has(k), `Unexpected plugin.json top-level key '${k}'`);
  }
  assert.equal(plugin.name, "memory-harness");
  assert.equal(plugin.version, "0.4.0");
  assert.equal(plugin.license, "MIT");
  assert.ok(plugin.$schema && plugin.displayName && plugin.description);
  assert.equal(JSON.stringify(plugin.author).includes("@"), false);
  assert.ok(Array.isArray(plugin.suggestedPrompts) && plugin.suggestedPrompts.length === 3);

  const logoPath = path.join(ROOT, plugin.logo);
  assert.ok(fs.existsSync(logoPath), `Missing logo: ${plugin.logo}`);
  assert.match(fs.readFileSync(logoPath, "utf8"), /viewBox="0 0 128 128"/);

  const mcp = JSON.parse(fs.readFileSync(path.join(ROOT, "mcp_config.json"), "utf8"));
  const srv = mcp.mcpServers?.harness;
  assert.ok(srv && srv.command === "node" && Array.isArray(srv.args));
  const entryRel = srv.args[0].replace(/^\$\{PLUGIN_ROOT\}\//, "");
  assert.ok(fs.existsSync(path.join(ROOT, entryRel)), `Missing MCP entrypoint: ${entryRel}`);

  const hooks = JSON.parse(fs.readFileSync(path.join(ROOT, "hooks.json"), "utf8"));
  const lifecycle = hooks["memory-harness-lifecycle"];
  assert.ok(lifecycle, "Missing memory-harness-lifecycle in hooks.json");
  for (const eventName of ["SessionStart", "PreInvocation", "PostInvocation", "Stop"]) {
    const cmd = lifecycle[eventName]?.[0]?.command;
    assert.ok(typeof cmd === "string" && cmd.length > 0, `Missing hooks.json command for ${eventName}`);
    assert.doesNotMatch(cmd, /[$%!<>|&`\\]/, `Shell metacharacter found in hooks.json ${eventName}`);
    assert.ok(cmd.includes("'memory-harness'"), `${eventName} must probe 'memory-harness'`);
    assert.ok(cmd.includes("'agy-memory-harness'"), `${eventName} must probe 'agy-memory-harness'`);
    if (eventName === "Stop") {
      assert.ok(cmd.includes("decision:'allow'"), "Stop fallback must return decision allow");
    } else {
      assert.ok(cmd.includes("process.stdout.write('{}')"), `${eventName} fallback must emit {}`);
    }
  }

  // Execute SessionStart and Stop hook commands in an isolated empty directory to verify exact fallback JSON
  const emptyCwd = fs.mkdtempSync(path.join(os.tmpdir(), "mh-hook-fallback-"));
  try {
    const cleanEnv = { ...process.env, HOME: emptyCwd, USERPROFILE: emptyCwd };
    delete cleanEnv.PLUGIN_ROOT;
    delete cleanEnv.AGY_PLUGIN_ROOT;
    delete cleanEnv.GEMINI_HOME;
    for (const [ev, expected] of [
      ["SessionStart", "{}"],
      ["Stop", '{"decision":"allow"}'],
    ]) {
      const cmd = lifecycle[ev][0].command;
      const code = cmd.replace(/^node\s+-e\s+"/, "").replace(/"$/, "").replace(/\\"/g, '"');
      const res = spawnSync(process.execPath, ["-e", code], {
        cwd: emptyCwd,
        env: cleanEnv,
        encoding: "utf8",
      });
      assert.equal(res.status, 0, `${ev} fallback exited with ${res.status}: ${res.stderr}`);
      assert.equal(res.stdout.trim(), expected, `${ev} fallback stdout mismatch`);
    }
  } finally {
    fs.rmSync(emptyCwd, { recursive: true, force: true });
  }

  const skillPath = path.join(ROOT, "skills", "memory-harness", "SKILL.md");
  assert.ok(fs.existsSync(skillPath));
  assert.match(fs.readFileSync(skillPath, "utf8"), /^---\r?\nname:\s*memory-harness\r?\ndescription:/);

  for (const requiredFile of [
    "rules/AGENTS.md",
    "CONTRIBUTING.md",
    "CODE_OF_CONDUCT.md",
    "LICENSE",
    "SECURITY.md",
    "CHANGELOG.md",
    "INSTALL_FOR_AGENT.md",
    "README.md",
    "README.zh-CN.md",
    ".gitattributes",
    ".github/workflows/ci.yml",
    ".github/PULL_REQUEST_TEMPLATE.md",
    ".github/ISSUE_TEMPLATE/bug_report.yml",
    ".github/ISSUE_TEMPLATE/feature_request.yml",
    ".github/ISSUE_TEMPLATE/config.yml",
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, requiredFile)), `Missing required file: ${requiredFile}`);
  }

  const expectedSvgs = [
    "logo.svg",
    "logo-dark.svg",
    "logo-light.svg",
    "architecture-dark.svg",
    "architecture-light.svg",
    "architecture-zh-dark.svg",
    "architecture-zh-light.svg",
  ];
  for (const sf of expectedSvgs) {
    const svgPath = path.join(ROOT, "assets", sf);
    assert.ok(fs.existsSync(svgPath), `Missing SVG asset: assets/${sf}`);
    const rawSvg = fs.readFileSync(svgPath, "utf8").trim();
    assert.ok(rawSvg.startsWith("<svg"), `${sf} must start with <svg`);
    assert.ok(rawSvg.endsWith("</svg>"), `${sf} must end with </svg>`);
  }

  // Verify LF-only line endings in all *.sh files and dist/ bundle artifacts
  for (const file of walkFiles(ROOT)) {
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    if (rel.endsWith(".sh") || rel.startsWith("dist/")) {
      const raw = fs.readFileSync(file, "utf8");
      assert.equal(raw.includes("\r\n"), false, `${rel} must use LF line endings only (found CRLF)`);
    }
  }

  // Verify all relative Markdown links resolve to real files
  const skipProtoRe = new RegExp(`^(?:https?:|${["mail", "to:"].join("")}|file:|customization:|#)`, "i");
  for (const docName of [
    "README.md",
    "README.zh-CN.md",
    "INSTALL_FOR_AGENT.md",
    "CONTRIBUTING.md",
    "SECURITY.md",
    "CODE_OF_CONDUCT.md",
    "CHANGELOG.md",
  ]) {
    const docText = fs.readFileSync(path.join(ROOT, docName), "utf8");
    for (const m of docText.matchAll(/(?:\]\(|src="|srcset=")([^)"#\s]+)(?:[#"][^)"\s]*)?[)"]/g)) {
      const target = m[1];
      if (skipProtoRe.test(target)) continue;
      assert.ok(fs.existsSync(path.join(ROOT, target)), `${docName} broken relative reference: ${target}`);
    }
  }
});

test("3. scripts/install.mjs supports isolated --target-dir install, update preserving AGENTS.local.md, doctor, and uninstall", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "mh-install-cli-"));
  const targetDir = path.join(tmpDir, "plugin-target");
  const installer = path.join(ROOT, "scripts", "install.mjs");

  try {
    const installRes = spawnSync(
      process.execPath,
      [installer, "install", "--target-dir", targetDir, "--no-ls"],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.equal(installRes.status, 0, installRes.stderr);
    const installJson = JSON.parse(installRes.stdout.trim());
    assert.equal(installJson.ok, true);
    assert.equal(installJson.installDir, targetDir);
    assert.ok(fs.existsSync(path.join(targetDir, "dist", "mcp-server.mjs")));
    assert.ok(fs.existsSync(path.join(targetDir, "dist", "hook.mjs")));
    assert.ok(fs.existsSync(path.join(targetDir, "dist", "app.html")));

    // Write custom local rule and ensure update preserves it while removing legacy stale folders
    const localRulePath = path.join(targetDir, "rules", "AGENTS.local.md");
    fs.writeFileSync(localRulePath, "# Local custom rule\n", "utf8");
    fs.mkdirSync(path.join(targetDir, "agents"), { recursive: true });
    fs.writeFileSync(path.join(targetDir, "agents", "stale.md"), "stale", "utf8");

    const updateRes = spawnSync(
      process.execPath,
      [installer, "update", "--target-dir", targetDir, "--no-ls"],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.equal(updateRes.status, 0, updateRes.stderr);
    const updateJson = JSON.parse(updateRes.stdout.trim());
    assert.equal(updateJson.preservedLocalRule, true);
    assert.equal(fs.readFileSync(localRulePath, "utf8"), "# Local custom rule\n");
    assert.equal(fs.existsSync(path.join(targetDir, "agents")), false);

    const docRes = spawnSync(
      process.execPath,
      [installer, "doctor", "--target-dir", targetDir, "--no-ls"],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.equal(docRes.status, 0, docRes.stderr);
    const docJson = JSON.parse(docRes.stdout.trim());
    assert.equal(docJson.installed, true);
    assert.equal(docJson.hasDist, true);
    assert.equal(docJson.hasLocalRule, true);

    const unRes = spawnSync(
      process.execPath,
      [installer, "uninstall", "--target-dir", targetDir],
      { cwd: ROOT, encoding: "utf8" }
    );
    assert.equal(unRes.status, 0, unRes.stderr);
    assert.equal(fs.existsSync(targetDir), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
