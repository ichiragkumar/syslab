import { useState } from "react";
import Editor, { loader } from "@monaco-editor/react";
import { api, useStored } from "./state";
import { Lightbulb, Check, X } from "lucide-react";

loader.config({ paths: { vs: "/vs" } });
type Result = { passed: boolean; tests: { name: string; passed: boolean }[] };
const starter =
  "function route(customerId: bigint, shardCount: number): number {\n  return 0;\n}";
const stages = [
  "Understand",
  "Predict",
  "Build",
  "Run",
  "Break",
  "Optimise",
  "Compare",
  "Master",
];
const prompts = [
  "A shard is a database that holds part of your data. Suppose customer 41 checks an order. The store looks up that customer on a single shard. Counting everyone’s orders means asking every shard.",
  "Suppose you split one database into two and send the same requests. Which will take longer to finish, looking up one customer or counting everyone’s orders? Explain why.",
  "Change the return value so customer IDs cycle through the shards. With four shards, customers 1, 2, 3 and 4 belong on shards 1, 2, 3 and 0. The same ID must always return the same shard for a given shard count.",
  "Use the Architecture tab. Start with one shard and a uniform workload. After the run finishes, choose Try two shards. The runner generates data from the same seed.",
  "Run two shards and stop one during measurement. Check the errors, shard distribution and recovery in the run log. Does losing one shard affect all customers? Repeat with global reads.",
  "Try table partitioning within each database, then enable the distributed cache. Repeat each change separately. Look for cases where coordinating extra services adds latency.",
  "Select the Compare tab. Check successful requests, p95, CPU and correctness together. A design that drops slow requests can have an excellent p95. Which trade-off would you accept?",
  "A global order count queries four shards. One times out. What should an API promising an exact total do?",
];
const hints = [
  "Think of database IDs as positions on a wheel. Customer 4 wraps to position 0 on four databases.",
  "Which arithmetic operator returns the remainder after division?",
  "Convert the shard count to bigint before the operation. Convert only the final small result to number.",
];
export function Guide({
  dark,
  navigate,
  router,
  apply,
  disabled,
}: {
  dark: boolean;
  navigate: (tab: string) => void;
  router?: string;
  apply: (s?: string) => void;
  disabled: boolean;
}) {
  const [stage, go] = useStored("stage", 0);
  const [prediction, predict] = useStored("prediction", "");
  const [count, reveal] = useStored("hint", 0);
  const [code, edit] = useStored("code", starter);
  const [answer, choose] = useStored("assessment", 0);
  const [result, grade] = useStored<Result | null>("result", null);
  const [pending, wait] = useState(false);
  const [error, report] = useState("");
  const [plain, toggle] = useState(false);
  async function submit() {
    wait(true);
    report("");
    try {
      const data = await api<Result>("/challenges/25/submissions", { code });
      grade(data);
      if (data.passed) apply(code);
    } catch (e) {
      report(String(e));
    } finally {
      wait(false);
    }
  }
  function change(value: string) {
    edit(value);
    grade(null);
    report("");
    if (router) apply();
  }
  return (
    <article className="guide">
      <div className="spread">
        <span>Step {stage + 1} of 8</span>
        <button
          className="quiet"
          onClick={() => {
            if (
              !window.confirm(
                "Clear your draft, hints and assessment? Saved experiments will stay in History.",
              )
            )
              return;
            go(0);
            predict("");
            reveal(0);
            choose(0);
            change(starter);
          }}
          disabled={disabled || pending}
        >
          Reset progress
        </button>
      </div>
      <select
        value={stage}
        aria-label="Learning stage"
        onChange={(e) => go(+e.target.value)}
      >
        {stages.map((t, i) => (
          <option key={t} value={i}>
            {i + 1}. {t}
          </option>
        ))}
      </select>
      <progress value={stage + 1} max={8} aria-label="Current learning step" />
      <h2>
        {
          [
            "How does the store find an order?",
            "Make a prediction",
            "Write a shard router",
            "Compare one database with two",
            "Take one shard offline",
            "Change one setting",
            "Read the results",
            "What should the API report?",
          ][stage]
        }
      </h2>
      <p>{prompts[stage]}</p>
      {stage === 1 && (
        <textarea
          aria-label="Prediction"
          placeholder="I expect…"
          value={prediction}
          onChange={(e) => predict(e.target.value)}
        />
      )}
      {stage === 2 && (
        <>
          <pre>{"route(5n, 4) → 1\nroute(8n, 4) → 0"}</pre>
          <p>
            Use a single return expression. The editor accepts arithmetic,
            parentheses, Number and BigInt.
          </p>
          <div className="spread">
            <span className="mono">route.ts</span>
            <button className="quiet" onClick={() => toggle(!plain)}>
              {plain ? "Monaco" : "Plain editor"}
            </button>
          </div>
          {plain ? (
            <textarea
              aria-label="Routing code"
              disabled={disabled || pending}
              value={code}
              onChange={(e) => change(e.target.value)}
            />
          ) : (
            <Editor
              height="200px"
              language="typescript"
              theme={dark ? "vs-dark" : "light"}
              value={code}
              onChange={(v) => change(v ?? "")}
              options={{
                readOnly: disabled || pending,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: "on",
                fontSize: 13,
                tabSize: 2,
              }}
            />
          )}
          <div className="actions">
            <button
              className="primary"
              disabled={pending || disabled}
              onClick={submit}
            >
              {pending ? "Checking…" : "Run tests"}
            </button>
            <button
              disabled={count >= hints.length}
              onClick={() => reveal(count + 1)}
            >
              <Lightbulb /> Hint {count}/3
            </button>
            {router && (
              <button disabled={disabled || pending} onClick={() => apply()}>
                Use built-in router
              </button>
            )}
          </div>
          {hints.slice(0, count).map((h) => (
            <p key={h}>{h}</p>
          ))}
          {error && <p role="alert">{error}</p>}
          {result && (
            <div role="status">
              {result.tests.map((t) => (
                <div className="actions" key={t.name}>
                  {t.passed ? (
                    <Check aria-label="Passed" />
                  ) : (
                    <X aria-label="Failed" />
                  )}
                  {t.name}
                </div>
              ))}
              <p>
                {result.passed
                  ? router === code
                    ? "Passed. Your router is selected for the next experiment."
                    : "Passed. Run tests to select this router again."
                  : "Keep going. Check the failing examples."}
              </p>
            </div>
          )}
        </>
      )}
      {stage === 6 && prediction && <p>Your prediction · {prediction}</p>}
      {((stage >= 3 && stage <= 6) || (stage === 2 && router === code)) && (
        <button
          onClick={() => navigate(stage === 6 ? "Compare" : "Architecture")}
        >
          {stage === 6 ? "Open comparison" : "Open experiment"}
        </button>
      )}
      {stage === 7 && (
        <>
          {[
            "Return the sum from three shards",
            "Report that the exact count is unavailable",
            "Multiply the partial count by 4/3",
          ].map((t, i) => (
            <button
              key={t}
              aria-pressed={answer === i + 1}
              onClick={() => choose(i + 1)}
            >
              {t}
            </button>
          ))}
          {answer !== 0 && (
            <p role="status">
              {answer === 2
                ? "Correct. A partial result violates the exact-count contract."
                : "A missing shard can contain any number of orders. Try again."}
            </p>
          )}
          <p>Routing exercise · {result?.passed ? "Passed" : "Incomplete"}</p>
        </>
      )}
      <div className="spread">
        <button disabled={!stage} onClick={() => go(stage - 1)}>
          Back
        </button>
        {stage < 7 && (
          <button onClick={() => go(stage + 1)}>
            Next · {stages[stage + 1]}
          </button>
        )}
      </div>
      <p className="guide-footer">
        Progress and drafts stay in this browser. Resetting progress clears the
        exercise and assessment. Saved runs remain in History.
      </p>
    </article>
  );
}
