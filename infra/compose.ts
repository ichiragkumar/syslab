import type { Config } from "../packages/contracts/index";

export const images = {
  shop: "node:24-alpine",
  database: "postgres:17-alpine",
  cache: "redis:7.2-alpine",
  load: "grafana/k6:1.4.2",
};
export const limits = {
  databaseMiB: 1024,
  databaseCPU: 1,
  connections: 12,
  shopMiB: 256,
  cacheMiB: 128,
  loadMiB: 256,
};

export function compose(c: Config, password: string, name: string) {
  const services: Record<string, unknown> = {};
  const common = {
    pids_limit: 128,
    labels: { "systemlab.trial": name },
    logging: {
      driver: "json-file",
      options: { "max-size": "5m", "max-file": "1" },
    },
  };
  const depends_on: Record<string, unknown> = {};
  for (let n = 0; n < c.shards; n++) {
    const key = "db" + n;
    services[key] = {
      ...common,
      image: images.database,
      container_name: name + "-" + key,
      environment: { POSTGRES_PASSWORD: password },
      command: [
        "postgres",
        "-c",
        "shared_buffers=" + 64 / c.shards + "MB",
        "-c",
        "max_connections=20",
      ],
      cpus: limits.databaseCPU / c.shards,
      mem_limit: limits.databaseMiB / c.shards + "m",
      healthcheck: {
        test: ["CMD", "pg_isready", "-h", "127.0.0.1", "-U", "postgres"],
        interval: "1s",
        timeout: "3s",
        retries: 60,
      },
    };
    depends_on[key] = { condition: "service_healthy" };
  }
  if (c.cache) {
    services.cache = {
      ...common,
      image: images.cache,
      container_name: name + "-cache",
      cpus: 0.25,
      mem_limit: limits.cacheMiB + "m",
      command: [
        "redis-server",
        "--save",
        "",
        "--maxmemory",
        "64mb",
        "--maxmemory-policy",
        "allkeys-lru",
      ],
      healthcheck: {
        test: ["CMD", "redis-cli", "ping"],
        interval: "1s",
        timeout: "3s",
        retries: 30,
      },
    };
    depends_on.cache = { condition: "service_healthy" };
  }
  const CONFIG = JSON.stringify({ ...c, router: undefined });
  services.shop = {
    ...common,
    image: images.shop,
    container_name: name + "-shop",
    cpus: 0.75,
    mem_limit: limits.shopMiB + "m",
    depends_on,
    environment: { CONFIG, DB_PASS: password },
    command: ["node", "/shop.cjs"],
    volumes: ["./shop.cjs:/shop.cjs:ro", "./routes.json:/routes.json:ro"],
    user: "node",
    read_only: true,
    cap_drop: ["ALL"],
    healthcheck: {
      test: [
        "CMD",
        "node",
        "-e",
        "fetch('http://127.0.0.1:8080/ready').then(r=>process.exit(r.ok?0:1))",
      ],
      interval: "5s",
      timeout: "3s",
      retries: 24,
    },
  };
  services.load = {
    ...common,
    image: images.load,
    profiles: ["load"],
    cpus: 0.5,
    mem_limit: limits.loadMiB + "m",
    environment: { CONFIG },
    volumes: ["./workload.js:/workload.js:ro"],
    read_only: true,
    cap_drop: ["ALL"],
    command: ["run", "--quiet", "--log-format", "raw", "/workload.js"],
  };
  return { services, networks: { default: { internal: true } } };
}
