import type { Config } from "../../packages/contracts/index";

export function mix(seed: number, i: number, stream: number) {
  let x = seed ^ Math.imul(i + 1, 0x9e3779b9) ^ Math.imul(stream, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}

export function request(c: Config, i: number) {
  const random = mix(c.seed, i, 1) % c.active;
  const customer =
    c.pattern === "uniform" || c.pattern === "burst"
      ? 1 + ((i + Math.abs(c.seed)) % c.active)
      : c.pattern === "hotspot" && mix(c.seed, i, 2) % 10 < 8
        ? 1
        : random + 1;
  return {
    customer,
    write: mix(c.seed, i, 3) % 100 >= c.reads,
    product: 1 + (mix(c.seed, i, 4) % c.products),
  };
}

export function order(c: Config, id: number) {
  const customer = 1 + (mix(c.seed, id, 5) % c.users);
  const product = 1 + (mix(c.seed, id, 6) % c.products);
  return { id, customer, product, day: mix(c.seed, id, 7) % 365 };
}
