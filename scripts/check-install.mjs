import {
  readdirSync,
  mkdtempSync,
  copyFileSync,
  rmSync,
  mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
const cwd = mkdtempSync(join(tmpdir(), "systemlab-ci-"));
try {
  mkdirSync(join(cwd, "scripts"));
  for (const path of ["apps", "packages", "services"])
    for (const name of readdirSync(path)) {
      const folder = join(path, name);
      mkdirSync(join(cwd, folder), { recursive: true });
      copyFileSync(
        join(folder, "package.json"),
        join(cwd, folder, "package.json"),
      );
    }
  for (const file of [
    "package.json",
    "package-lock.json",
    "scripts/assets.mjs",
  ])
    copyFileSync(file, join(cwd, file));
  execFileSync("npm", ["ci", "--no-audit", "--no-fund"], {
    cwd,
    stdio: "inherit",
  });
} finally {
  rmSync(cwd, { force: true, recursive: true });
}
