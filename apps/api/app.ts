import {localStatus,localLookup} from "../../services/ecommerce/local-store";
import {status,lookup,maxUsers} from "../../services/ecommerce/dataset";
import Fastify from "fastify";
import { z } from "zod";
import catalogue from "../../packages/contracts/catalogue.json" with { type: "json" };
import { defaults, type Run } from "../../packages/contracts/index";
import { PLAYBOOK_LIBRARY } from "../../packages/contracts/playbooks/index";
import {
  schema,
  validate,
  dataset,
  compare,
} from "../../packages/lab-sdk/index";
import { csv } from "../../packages/telemetry/index";
import { assess } from "../workers/challenge";
import { preflight } from "../runner/live";
import { storage } from "./storage";
import { Engine, problem, terminal } from "./engine";

export async function createApp(
  options: { file?: string; url?: string; tick?: number } = {},
) {
  const api = Fastify({ bodyLimit: 8192, exposeHeadRoutes: false });
  const engine = new Engine(
    await storage(options.file ?? ":memory:", options.url),
    options.tick,
  );
  await engine.init();
  api.addHook("onClose", () => engine.close());
  api.addHook("onRequest", async (req) => {
    const local = /^((127\.0\.0\.1|localhost)(:3000|:4000)?)$/;
    if (
      !local.test(req.host) ||
      (req.headers.origin &&
        !/^http:\/\/(localhost|127\.0\.0\.1):(3000|4000)$/.test(
          req.headers.origin,
        ))
    )
      throw problem("Local access only", 403);
    if (
      req.method === "POST" &&
      !req.headers["content-type"]?.startsWith("application/json")
    )
      throw problem("JSON required", 415);
  });
  api.setErrorHandler((e, req, res) => {
    const error = e as Error & { statusCode?: number };
    const code = error.statusCode ?? (e instanceof z.ZodError ? 400 : 500);
    res
      .code(code)
      .send({ error: code >= 500 ? "Platform request failed" : error.message });
  });
  const base = "/v1/experiments";
  const paths: Record<string, Record<string, unknown>> = {};
  api.addHook("onRoute", (route) => {
    const path = route.url.replace(":id", "{id}");
    const method = String(route.method).toLowerCase();
    const body =
      method !== "post"
        ? undefined
        : [base, base + "/validate", "/v1/datasets"].includes(path)
          ? { $ref: "#/components/schemas/Config" }
          : path.endsWith("/faults")
            ? {
                type: "object",
                required: ["shard"],
                properties: { shard: { type: "integer", minimum: 0 } },
              }
            : path.endsWith("/submissions")
              ? {
                  type: "object",
                  required: ["code"],
                  properties: { code: { type: "string", maxLength: 2048 } },
                }
              : path.endsWith("/comparisons")
                ? {
                    type: "object",
                    required: ["ids"],
                    properties: {
                      ids: {
                        type: "array",
                        minItems: 2,
                        maxItems: 2,
                        items: { type: "string" },
                      },
                    },
                  }
                : { type: "object" };
    const operations = (paths[path] ??= {});
    operations[method] = {
      parameters: path.includes("{id}")
        ? [
            {
              in: "path",
              name: "id",
              required: true,
              schema: { type: "string" },
            },
          ]
        : [],
      requestBody: body
        ? { required: true, content: { "application/json": { schema: body } } }
        : undefined,
      responses: {
        200: {
          description: path.endsWith("/events")
            ? "SSE run snapshots"
            : "Success",
        },
        default: { description: "Error with message" },
      },
    };
  });
  api.get("/v1/openapi.json", async () => ({
    openapi: "3.1.0",
    info: { title: "SystemLab", version: "1.0.0" },
    paths,
    components: { schemas: { Config: z.toJSONSchema(schema) } },
  }));
  api.get("/v1/health", async () => {
    try {
      await preflight({ ...defaults, mode: "live" });
      return { live: true, reason: "" };
    } catch {
      return {
        live: false,
        reason:
          "Live runs require Docker Compose v2, a reachable daemon and 2 GiB of Docker memory.",
      };
    }
  });
  api.get("/v1/store",async(_,reply)=>{
    reply.header('Cache-Control','no-store')
    const postgres=await status()
    let sqlite
    try{sqlite=localStatus()}catch{sqlite={ready:false,users:0,orders:0,products:0,reason:'SQLite is busy. Check again after the seed finishes.'}}
    return {postgres,sqlite}
  })
  for(const backend of ['postgres','sqlite'] as const){
    api.get<{Params:{id:string}}>('/v1/store/'+backend+'/:id',async(req,reply)=>{
      reply.header('Cache-Control','no-store')
      if(!/^[1-9]\d{0,7}$/.test(req.params.id)||Number(req.params.id)>maxUsers) throw problem('Choose a valid customer ID')
      const customer=Number(req.params.id)
      try{return backend==='postgres'?await lookup(customer):localLookup(customer)}
      catch{throw problem('No matching customer. Refresh the database status and choose an ID within the verified range.',422)}
    })
  }
  api.get("/v1/labs", async () => catalogue);
  api.get<{ Params: { id: string } }>("/v1/labs/:id", async (req) => {
    const lab = catalogue.find((l) => String(l.id) === req.params.id);
    if (!lab) throw problem("Unknown lab", 404);
    return lab;
  });
  api.get("/v1/playbooks", async () => PLAYBOOK_LIBRARY);
  function config(body: unknown) {
    try {
      return validate(body);
    } catch (e) {
      throw problem((e as Error).message);
    }
  }
  api.post("/v1/datasets", async (req) => dataset(config(req.body)));
  api.post("/v1/challenges/25/submissions", async (req) => {
    const { code } = z
      .strictObject({ code: z.string().max(2048) })
      .parse(req.body);
    try {
      return await assess(code);
    } catch (e) {
      throw problem((e as Error).message);
    }
  });
  api.post(base + "/validate", async (req) => {
    const c = config(req.body);
    if (c.mode === "live")
      try {
        await preflight(c);
      } catch {
        throw problem("Live infrastructure preflight failed", 422);
      }
    return c;
  });
  api.post(base, async (req) => {
    try {
      return await engine.start(config(req.body));
    } catch (e) {
      if ((e as { statusCode?: number }).statusCode) throw e;
      throw problem((e as Error).message, 422);
    }
  });
  api.get(base, async () =>
    [...engine.runs.values()].sort((a, b) =>
      b.startedAt.localeCompare(a.startedAt),
    ),
  );
  type ById = { Params: { id: string } };
  api.get<ById>(base + "/:id", async (req) => engine.get(req.params.id));
  api.delete<ById>(base + "/:id", async (req) => {
    await engine.delete(req.params.id);
    return { deleted: true };
  });
  api.post<ById>(base + "/:id/faults", async (req) => {
    const { shard } = z
      .strictObject({ shard: z.number().int() })
      .parse(req.body);
    engine.action(req.params.id, shard);
    return { shard };
  });
  api.post<ById>(base + "/:id/cancel", async (req) => {
    engine.action(req.params.id);
    return { cancelled: true };
  });
  api.get<ById>(base + "/:id/events", (req, reply) => {
    const run = engine.get(req.params.id);
    reply.hijack();
    const stream = reply.raw;
    stream.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    });
    const heartbeat = setInterval(() => stream.write(": heartbeat\n\n"), 10000);
    const send = (snapshot: Run) => {
      if (!stream.writableNeedDrain || terminal(snapshot))
        stream.write("data: " + JSON.stringify(snapshot) + "\n\n");
      if (terminal(snapshot)) stream.end();
    };
    engine.events.on(run.id, send);
    stream.once("close", () => {
      clearInterval(heartbeat);
      engine.events.off(run.id, send);
    });
    send(run);
  });
  api.get<ById & { Querystring: { format?: string } }>(
    base + "/:id/export",
    async (req, reply) => {
      const run = engine.get(req.params.id);
      const format = z.enum(["csv", "json"]).parse(req.query.format ?? "json");
      reply.header(
        "Content-Disposition",
        'attachment; filename="systemlab-' + run.id + "." + format + '"',
      );
      if (format === "csv") return reply.type("text/csv").send(csv(run));
      return run;
    },
  );
  api.post("/v1/comparisons", async (req) => {
    const { ids } = z
      .strictObject({ ids: z.array(z.string()).length(2) })
      .parse(req.body);
    return compare(engine.get(ids[0]), engine.get(ids[1]));
  });
  return { api, engine };
}
