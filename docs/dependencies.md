# Direct package licences

Source: locally cached npm registry metadata. Review resolved transitives and image licences before redistribution.

- next 16.3.5 — MIT
- react 19.3.0 — MIT
- react-dom 19.3.0 — MIT
- @tanstack/react-query 5.90.11 — MIT
- lucide-react 0.577.0 — ISC
- motion 12.42.2 — MIT
- recharts 3.7.0 — MIT
- geist 1.7.2 — SIL OPEN FONT LICENSE
- @monaco-editor/react 4.7.0 — MIT
- monaco-editor 0.57.0 — MIT
- react-resizable-panels 4.24.1 — MIT
- tailwindcss 4.1.18 — MIT
- @tailwindcss/postcss 4.1.18 — MIT
- fastify 5.12.3 — MIT
- pg 8.16.3 — MIT
- ioredis 5.8.2 — MIT
- drizzle-orm 0.45.2 — Apache-2.0
- zod 4.3.6 — MIT
- typescript 5.9.3 — Apache-2.0
- @types/node 26.4.0 — MIT
- @types/pg 8.15.6 — MIT
- @types/react 19.2.10 — MIT
- @types/react-dom 19.2.3 — MIT
- tsx 4.21.0 — MIT
- esbuild 0.27.2 — MIT
- @playwright/test 1.62.1 — Apache-2.0
- eslint 9.39.2 — MIT
- typescript-eslint 8.53.0 — MIT
- prettier 3.7.4 — MIT
- turbo 2.10.12 — MIT

## Distribution
The landing walkthrough uses the installed stageshow 1.1.1 playback subset. Its MIT licence and notices are in packages/ui/stage. No third-party product marks are required. The payments reference is discussed in ADR 003. No Go service code was imported.

Live infrastructure references external Node 24 Alpine, PostgreSQL 17 Alpine, Redis 7.2 Alpine and grafana/k6 1.4.2 images. Images are pulled locally and identified by Docker image ID in live records. They are not included here. Image contents and redistribution obligations remain to be checked before packaging a deployment. The npm lockfile captures resolved package metadata. ESLint 9.39.2 is deprecated. The current offline environment provides this lint toolchain.
