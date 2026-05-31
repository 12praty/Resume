const { spawn } = require("child_process");
const path = require("path");

const root = path.resolve(__dirname, "..");

function run(label, args) {
  const child = spawn("pnpm", args, { cwd: root, stdio: "inherit", shell: true });
  child.on("error", (err) => process.stderr.write(`[${label}] ${err.message}\n`));
  child.on("exit", (code) => {
    if (code !== null && code !== 0) {
      process.stderr.write(`[${label}] exited with code ${code}\n`);
    }
  });
  return child;
}

const web = run("web", ["--filter", "@app/web", "start"]);
const api = run("api", ["--filter", "@app/api", "start"]);

function shutdown() {
  web.kill();
  api.kill();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
