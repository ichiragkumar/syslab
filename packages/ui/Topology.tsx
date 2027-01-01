import { Fragment } from "react";
import { Stage } from "./stage/stage";
import type { Act } from "./stage/act";

export type Network = {
  shards: number;
  down: number | null;
  partition: boolean;
  cache: boolean;
  traffic?: number[];
  focus?: number;
  demo?: number;
};
export function Topology({
  shards,
  down,
  cache,
  partition,
  traffic,
  focus,
  demo,
}: Network) {
  const xs = Array.from(
    { length: shards },
    (_, i) => 300 + (i - (shards - 1) / 2) * Math.min(147, 590 / shards),
  );
  const w = shards > 4 ? 0.72 : 1;
  const router = cache ? 201 : 161,
    y = 310;
  return (
    <svg
      role="img"
      aria-label={`Client to API${cache ? " with Redis" : ""}, routing to ${shards} PostgreSQL nodes${partition ? " with partitions" : ""}. ${down === null ? "" : "Node " + down + " is down."}`}
      className="topology"
      viewBox="0 0 600 412"
    >
      <defs>
        <pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="10" cy="10" r="1.2" fill="var(--line)" />
        </pattern>
        <linearGradient id="tank">
          <stop stopColor="var(--deep)" />
          <stop offset=".3" stopColor="var(--raised)" />
          <stop offset="1" stopColor="var(--deep)" />
        </linearGradient>
      </defs>
      <rect width="600" height="412" fill="url(#dots)" />
      <g stroke="var(--accent)" strokeWidth="2" fill="none">
        <path d={`M300 80V${router}`} />
        {cache && <path d="M300 117H403" />}
      </g>
      <g textAnchor="middle">
        {[
          [300, 52, "Client"],
          [300, router, "Orders API"],
          ...(cache ? [[455, 117, "Redis"]] : []),
        ].map(([x, t, label]) => (
          <g key={label} transform={`translate(${x} ${t})`}>
            <rect
              x="-64"
              y="-20"
              width="128"
              height="47"
              rx="11"
              fill="var(--deep)"
              stroke="var(--line)"
              strokeWidth="2"
            />
            <rect
              x="-64"
              y="-25"
              width="128"
              height="46"
              rx="11"
              fill="var(--raised)"
              stroke={label === "Orders API" ? "var(--accent)" : "var(--muted)"}
            />
            <text y="4" fill="var(--ink)" fontWeight="600" fontSize="16">
              {label}
            </text>
          </g>
        ))}
        {xs.map((x, i) => {
          const broken = i === down;
          const active =
            focus !== undefined
              ? focus === i
              : demo === undefined || demo === 0 || i === (demo === 3 ? 2 : 1);
          const color = broken
            ? "var(--danger)"
            : active
              ? "var(--accent)"
              : "var(--muted)";
          const path = `M300 ${router + 27}V${router + 48} Q300 ${router + 60} ${300 + Math.sign(x - 300) * 12} ${router + 60} H${x - Math.sign(x - 300) * 12} Q${x} ${router + 60} ${x} ${router + 72} V${y - 28}`;
          return (
            <Fragment key={i}>
              <path
                d={path}
                stroke={color}
                strokeWidth={active ? 2.5 : 1}
                strokeDasharray={broken ? "5 5" : undefined}
                fill="none"
              />
              {demo !== undefined && active && demo > 0 && (
                <circle r="5" fill={color}>
                  <animateMotion
                    dur="1.65s"
                    path={path}
                    repeatCount="indefinite"
                  />
                </circle>
              )}
              <g
                transform={`translate(${x} ${y}) scale(${w})`}
                stroke={color}
                strokeWidth="1.7"
              >
                {[28, 9, -10].map((t, j) => (
                  <g key={j} transform={`translate(0 ${t})`}>
                    <path
                      d="M-43 -17v18a43 14 0 0 0 86 0v-18"
                      fill="url(#tank)"
                    />
                    {partition && <path d="M0 -14v28" strokeDasharray="4 2" />}
                  </g>
                ))}
                <ellipse cy="-27" rx="43" ry="14" fill="var(--raised)" />
                <ellipse cy="-27" rx="43" ry="14" opacity=".18" fill={color} />
              </g>
              <text
                x={x}
                y="378"
                fill={broken ? color : "var(--ink)"}
                fontSize={shards > 4 ? 14 : 16}
                fontWeight="600"
              >
                {shards === 1 ? "PostgreSQL" : "Shard " + i}
              </text>
              <text x={x} y="400" fontSize="14" fill={color}>
                {broken
                  ? "Down"
                  : traffic?.[i] !== undefined
                    ? (shards > 4
                        ? traffic[i].toLocaleString("en", {
                            notation: "compact",
                          })
                        : traffic[i].toLocaleString("en")) + " req"
                    : demo === 4 && i === 1
                      ? "Restored"
                      : partition
                        ? "Partitioned"
                        : ""}
              </text>
            </Fragment>
          );
        })}
      </g>
    </svg>
  );
}
const start = { step: 0 };
async function script(a: Act<typeof start>) {
  for (let step = 1; step <= 4; step++) {
    await a.wait(step === 1 ? 750 : 2700);
    a.put({ step });
  }
}
export function Walkthrough({ dark }: { dark: boolean }) {
  return (
    <Stage
      width={600}
      height={472}
      compact={{ below: 460, width: 358, height: 322 }}
      play="once"
      script={script}
      initial={start}
      poster={{ step: 4 }}
      theme={dark ? "dark" : "light"}
    >
      {({ step }) => (
        <div className="scene">
          <Topology
            shards={4}
            cache={false}
            partition={false}
            down={step === 2 || step === 3 ? 1 : null}
            demo={step}
          />
          <div className="caption">
            {
              [
                "A store with four shards",
                "Customer 41 routes to shard 1",
                "Shard 1 fails. Customer 41 cannot read orders.",
                "Customer 42 can still reach shard 2",
                "Shard 1 returns. Customer 41 can read again.",
              ][step]
            }
          </div>
        </div>
      )}
    </Stage>
  );
}
