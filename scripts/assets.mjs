import { cpSync, mkdirSync } from "node:fs";
mkdirSync("apps/web/public", { recursive: true });
cpSync("node_modules/monaco-editor/min/vs", "apps/web/public/vs", {
  recursive: true,
});
