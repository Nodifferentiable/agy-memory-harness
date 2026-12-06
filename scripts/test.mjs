import { build } from "esbuild";
import { spawnSync } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const testDir = path.join(rootDir, "test");
const tmpOutDir = path.join(rootDir, ".tmp", "tests");

const entries = (await fs.readdir(testDir))
  .filter((f) => f.endsWith(".test.ts"))
  .sort();

if (entries.length === 0) {
  console.error("No test files found in test/");
  process.exit(1);
}

const DROPPED_ENV =
  /^(?:HOME|USERPROFILE|HOMEDRIVE|HOMEPATH|XDG_CONFIG_HOME|GEMINI_HOME|PLUGIN_ROOT|PLUGIN_DATA|ANTIGRAVITY_.*|MEMORY_HARNESS_DATA_DIR)$/i;

let testHome = "";
let status = 1;
try {
  await fs.rm(tmpOutDir, { recursive: true, force: true });
  await fs.mkdir(tmpOutDir, { recursive: true });

  const outFiles = [];
  for (const file of entries) {
    const outFile = path.join(tmpOutDir, file.replace(/\.ts$/, ".mjs"));
    await build({
      entryPoints: [path.join(testDir, file)],
      outfile: outFile,
      bundle: true,
      platform: "node",
      target: "node20",
      format: "esm",
      sourcemap: "inline",
    });
    outFiles.push(outFile);
  }

  testHome = await fs.mkdtemp(path.join(os.tmpdir(), "mh-test-home-"));
  await fs.writeFile(path.join(testHome, ".gitconfig"), "[safe]\n\tdirectory = *\n", "utf8");
  const testEnv = { ...process.env };
  for (const key of Object.keys(testEnv)) {
    if (DROPPED_ENV.test(key)) delete testEnv[key];
  }
  testEnv.HOME = testHome;
  testEnv.USERPROFILE = testHome;
  testEnv.GIT_CONFIG_NOSYSTEM = "1";
  if (process.platform === "win32") {
    const drive = path.parse(testHome).root.replace(/[\\/]+$/, "");
    testEnv.HOMEDRIVE = drive;
    testEnv.HOMEPATH = testHome.slice(drive.length);
  }

  const res = spawnSync(process.execPath, ["--test", "--test-concurrency=1", ...outFiles], {
    cwd: rootDir,
    env: testEnv,
    stdio: "inherit",
  });
  status = res.status ?? 1;
} finally {
  await fs.rm(path.join(rootDir, ".tmp"), { recursive: true, force: true }).catch(() => {});
  if (testHome) {
    await fs.rm(testHome, { recursive: true, force: true }).catch(() => {});
  }
}

process.exit(status);
