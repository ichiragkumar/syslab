// Run only after stopping the platform runner. Never trust Compose files left
// in temporary directories. Select resources by the runner's project ID.
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readdirSync, rmSync } from "node:fs";

const docker = (...args: string[]) =>
  execFileSync("docker", args, { encoding: "utf8" }).trim();
for (const name of readdirSync(tmpdir())) {
  if (!/^sltrial[a-f0-9]{32}$/.test(name)) continue;
  const filter = "label=com.docker.compose.project=" + name;
  const ids = docker(
    "ps",
    "-aq",
    "--filter",
    filter,
    "--filter",
    "label=systemlab.trial=" + name,
  );
  if (ids) docker("rm", "-fv", ...ids.split(/\s+/));
  const nets = docker("network", "ls", "-q", "--filter", filter);
  if (nets) docker("network", "rm", ...nets.split(/\s+/));
  rmSync(join(tmpdir(), name), { recursive: true, force: true });
  console.log("Removed trial", name);
}
