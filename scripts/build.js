const { spawnSync, spawn } = require("child_process");
const path = require("path");

const root = path.resolve(__dirname, "..");

function run(label, args) {
  const result = spawnSync("pnpm", args, { cwd: root, stdio: "inherit", shell: true });
  if (result.status !== 0) {
    process.stderr.write(`[${label}] failed with exit code ${result.status}\n`);
    process.exit(result.status);
  }
}

run("shared", ["--filter", "@app/shared", "build"]);
run("web", ["--filter", "@app/web", "build"]);
run("api", ["--filter", "@app/api", "build"]);
