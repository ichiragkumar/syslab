import { spawn } from "node:child_process";
const tasks = [
  ["--import", "tsx", "apps/api/main.ts"],
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "apps/web",
    "--webpack",
    "-H",
    "127.0.0.1",
    "-p",
    "3000",
  ],
];
const children = tasks.map((args) =>
  spawn(process.execPath, args, { stdio: "inherit" }),
);
function stop() {
  for (const child of children)
    if (child.exitCode === null) child.kill("SIGTERM");
}
for (const child of children)
  child.on("exit", (code) => {
    if (code) process.exitCode = code;
    stop();
  });
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
