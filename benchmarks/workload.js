// k6 runs on the lab's private network. It cannot take a target URL.
import http from "k6/http";
import exec from "k6/execution";

const cfg = JSON.parse(__ENV.CONFIG);
const warm = __ENV.WARM === "yes";
const seconds = warm ? cfg.warmup : cfg.duration;
const fixed = {
  executor: "constant-arrival-rate",
  rate: cfg.rps,
  duration: seconds + "s",
};
const burst = {
  executor: "ramping-arrival-rate",
  startRate: 0,
  stages: [
    { duration: seconds * 500 + "ms", target: cfg.rps * 2 },
    { duration: seconds * 500 + "ms", target: 0 },
  ],
};
export const options = {
  scenarios: {
    lab: {
      ...(!warm && cfg.pattern === "burst" ? burst : fixed),
      timeUnit: "1s",
      preAllocatedVUs: cfg.vus,
      maxVUs: cfg.vus,
      gracefulStop: "4s",
    },
  },
  maxRedirects: 0,
};

// The API derives the customer and operation from the scenario-wide index,
// keeping the recipe independent of the VU that receives an iteration.
export default function () {
  const index = exec.scenario.iterationInTest;
  const res = http.post(
    "http://shop:8080/request/" + (warm ? "warm" : "run") + "/" + index,
    null,
    { timeout: "3s" },
  );
  if (!warm)
    console.log(
      "SL:" +
        JSON.stringify({
          index,
          ok: res.status === 200,
          ms: res.timings.duration,
          cache: res.headers["X-Cache"] || "",
          at: Date.now(),
        }),
    );
}
export function handleSummary(data) {
  return {
    stdout:
      "SL:" +
      JSON.stringify({
        dropped: data.metrics.dropped_iterations?.values.count ?? 0,
      }) +
      "\n",
  };
}
