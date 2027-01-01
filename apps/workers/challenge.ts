import { fork } from "node:child_process";

type Arithmetic = number | bigint;
type Expr =
  | { kind: "customerId" | "shardCount" }
  | { kind: "literal"; value: Arithmetic }
  | { kind: "Number" | "BigInt" | "negate"; operand: Expr }
  | { kind: "binary"; op: string; left: Expr; right: Expr };
type Assessment = {
  passed: boolean;
  tests: { name: string; passed: boolean }[];
};
type Request = { code: string; count?: number; shards?: number };
type Reply = { assessment: Assessment; table?: number[] };

const maxBytes = 2048;
const maxTokens = 96;
const maxDepth = 16;
const syntax =
  "Use a single route function returning arithmetic on customerId and shardCount.";
const signature =
  /^\s*function\s+route\s*\(\s*customerId\s*:\s*bigint\s*,\s*shardCount\s*:\s*number\s*\)\s*:\s*number\s*\{\s*return\b([^;{}]*);?\s*\}\s*$/u;

// Parse only the exercise grammar. Neither the source nor its tokens become executable code.
function parse(code: string): Expr {
  const body = signature.exec(code)?.[1];
  if (!body || /^\s*[\r\n\u2028\u2029]/u.test(body) || /\+\+|--/u.test(body))
    throw Error(syntax);
  const lexer = /\s+|[a-zA-Z]+|(?:0|[1-9]\d{0,19})n?|[-+*/%()]/uy;
  const tokens: string[] = [];
  while (lexer.lastIndex < body.length) {
    const token = lexer.exec(body)?.[0];
    if (!token || tokens.length >= maxTokens) throw Error(syntax);
    if (token.trim()) tokens.push(token);
  }
  let index = 0;
  const take = (expected: string) => {
    if (tokens[index++] !== expected) throw Error(syntax);
  };
  function expression(depth: number, minimum = 0): Expr {
    if (depth > maxDepth) throw Error(syntax);
    const token = tokens[index++];
    let left: Expr;
    if (token === "customerId" || token === "shardCount") {
      left = { kind: token };
    } else if (token === "(" || token === "Number" || token === "BigInt") {
      if (token !== "(") take("(");
      const operand = expression(depth + 1);
      take(")");
      left = token === "(" ? operand : { kind: token, operand };
    } else if (token === "-") {
      left = { kind: "negate", operand: expression(depth + 1, 3) };
    } else if (token && /^\d+n?$/u.test(token)) {
      left = {
        kind: "literal",
        value: token.endsWith("n") ? BigInt(token.slice(0, -1)) : Number(token),
      };
    } else throw Error(syntax);

    while (index < tokens.length) {
      const op = tokens[index]!;
      const priority =
        op === "+" || op === "-" ? 1 : ["*", "/", "%"].includes(op) ? 2 : -1;
      if (priority < minimum) break;
      index++;
      left = {
        kind: "binary",
        op,
        left,
        right: expression(depth + 1, priority + 1),
      };
    }
    return left;
  }
  const root = expression(0);
  if (index !== tokens.length) throw Error(syntax);
  return root;
}

function evaluate(node: Expr, id: bigint, shards: number): Arithmetic {
  switch (node.kind) {
    case "customerId":
      return id;
    case "shardCount":
      return shards;
    case "literal":
      return node.value;
    case "Number":
      return Number(evaluate(node.operand, id, shards));
    case "BigInt":
      return BigInt(evaluate(node.operand, id, shards));
    case "negate":
      return -evaluate(node.operand, id, shards);
    case "binary": {
      const a = evaluate(node.left, id, shards);
      const b = evaluate(node.right, id, shards);
      let value: Arithmetic;
      if (typeof a === "bigint" && typeof b === "bigint") {
        switch (node.op) {
          case "+":
            value = a + b;
            break;
          case "-":
            value = a - b;
            break;
          case "*":
            value = a * b;
            break;
          case "/":
            value = a / b;
            break;
          case "%":
            value = a % b;
            break;
          default:
            throw Error(syntax);
        }
        if (value >= 2n ** 128n || value <= -(2n ** 128n))
          throw Error("Intermediate result exceeds 128 bits");
      } else if (typeof a === "number" && typeof b === "number") {
        switch (node.op) {
          case "+":
            value = a + b;
            break;
          case "-":
            value = a - b;
            break;
          case "*":
            value = a * b;
            break;
          case "/":
            value = a / b;
            break;
          case "%":
            value = a % b;
            break;
          default:
            throw Error(syntax);
        }
        if (!Number.isFinite(value)) throw Error("Non-finite result");
      } else throw Error("Mixed bigint and number arithmetic");
      return value;
    }
  }
}

const vectors: [string, bigint, number][] = [
  ["One shard", 1n, 1],
  ["First customer", 1n, 4],
  ["Shard boundary", 8n, 4],
  ["Non-power-of-two shard count", 17n, 3],
  ["Large customer ID beyond safe Number precision", 9007199254740993n, 7],
  ["Largest signed 64-bit ID", 9223372036854775807n, 8],
];

function check({ code, count, shards }: Request): Reply {
  let root: Expr;
  try {
    root = parse(code);
  } catch {
    return {
      assessment: { passed: false, tests: [{ name: syntax, passed: false }] },
    };
  }
  const tests = vectors.map(([name, id, n]) => {
    try {
      return { name, passed: evaluate(root, id, n) === Number(id % BigInt(n)) };
    } catch {
      return { name, passed: false };
    }
  });
  const assessment = { passed: tests.every((t) => t.passed), tests };
  if (!assessment.passed || count === undefined || shards === undefined)
    return { assessment };
  const table: number[] = [];
  for (let id = 1; id <= count; id++) {
    const value = evaluate(root, BigInt(id), shards);
    if (value !== id % shards)
      throw Error("Incorrect route for a dataset customer");
    table.push(value);
  }
  return { assessment, table };
}

const workerFlag = "--systemlab-route-check";
if (process.argv[2] === workerFlag && process.send) {
  process.once("message", (request: Request) => {
    let reply: Reply;
    try {
      reply = check(request);
    } catch {
      reply = {
        assessment: {
          passed: false,
          tests: [{ name: "Dataset routing", passed: false }],
        },
      };
    }
    process.send!(reply, () => process.disconnect?.());
  });
}

let running = 0;
async function submit(request: Request): Promise<Reply> {
  if (
    typeof request.code !== "string" ||
    Buffer.byteLength(request.code) > maxBytes
  )
    throw Error("Route must be at most 2048 bytes");
  if (running >= 2) throw Error("Routing workers busy. Try again shortly.");
  running++;
  try {
    return await new Promise<Reply>((resolve, reject) => {
      // Native Node TypeScript stripping only loads this trusted module. No app
      // loaders, database credentials or learner-provided arguments are inherited.
      const child = fork(new URL(import.meta.url), [workerFlag], {
        env: { NODE_ENV: "production" },
        execArgv: ["--max-old-space-size=48"],
        stdio: ["ignore", "ignore", "ignore", "ipc"],
      });
      let reply: Reply | undefined;
      let failure: Error | undefined;
      const timeout = setTimeout(() => {
        failure = Error("Routing worker timed out");
        child.kill("SIGKILL");
      }, 3000);
      child.once("message", (result: Reply) => {
        reply = result;
      });
      child.once("error", () => {
        failure = Error("Routing worker unavailable");
      });
      child.once("close", (status) => {
        clearTimeout(timeout);
        if (failure || status !== 0 || !reply)
          reject(failure ?? Error("Routing worker failed"));
        else resolve(reply);
      });
      child.send(request, (error) => {
        if (error) {
          failure = Error("Unable to send routing exercise");
          child.kill("SIGKILL");
        }
      });
    });
  } finally {
    running--;
  }
}

export async function assess(code: string): Promise<Assessment> {
  return (await submit({ code })).assessment;
}

// Entry 0 belongs to customer 1. Never accept a partial or unchecked table.
export async function routingTable(
  code: string,
  count: number,
  shards: number,
): Promise<number[]> {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 100000 ||
    !Number.isInteger(shards) ||
    shards < 1 ||
    shards > 8
  )
    throw Error("Use 1–100000 customers and 1–8 shards");
  const { assessment, table } = await submit({ code, count, shards });
  if (!assessment.passed || table?.length !== count)
    throw Error("Routing exercise did not pass for this dataset");
  return table;
}
