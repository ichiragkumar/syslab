import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../apps/api/app";
import { defaults } from "../packages/contracts/index";
import {
  PLAYBOOKS,
  CASE_STUDIES,
  PLAYBOOK_LIBRARY,
  type PlaybookLibrary,
} from "../packages/contracts/playbooks/index";
import { validate } from "../packages/lab-sdk/index";

const headers = { host: "127.0.0.1:4000" };

test("20 playbooks with unique IDs", () => {
  assert.equal(PLAYBOOKS.length, 20);
  const ids = new Set(PLAYBOOKS.map((p) => p.id));
  assert.equal(ids.size, 20);
});

test("100 case studies with sequential IDs 1..100 and unique slugs", () => {
  assert.equal(CASE_STUDIES.length, 100);
  const slugs = new Set<string>();
  for (const [index, item] of CASE_STUDIES.entries()) {
    assert.equal(
      item.id,
      index + 1,
      `Expected sequential id ${index + 1}, got ${item.id}`,
    );
    assert.ok(item.slug.length > 0, `Case ${item.id} must have a non-empty slug`);
    assert.ok(!slugs.has(item.slug), `Duplicate slug: ${item.slug}`);
    slugs.add(item.slug);
  }
  assert.equal(slugs.size, 100);
});

test("every case references a valid playbookId and every playbook has at least 1 case study", () => {
  const playbookIds = new Set(PLAYBOOKS.map((p) => p.id));
  const counts = new Map<string, number>();
  for (const id of playbookIds) counts.set(id, 0);

  for (const item of CASE_STUDIES) {
    assert.ok(
      playbookIds.has(item.playbookId),
      `Case ${item.id} (${item.slug}) references unknown playbookId: ${item.playbookId}`,
    );
    counts.set(item.playbookId, (counts.get(item.playbookId) ?? 0) + 1);
  }

  for (const [id, count] of counts.entries()) {
    assert.ok(count >= 1, `Playbook ${id} must have at least 1 case study`);
  }
});

test("key global engineering companies are represented", () => {
  const required = [
    "Anthropic",
    "Airbnb",
    "OpenAI",
    "DeepSeek",
    "Stripe",
    "Netflix",
    "Discord",
  ];
  for (const company of required) {
    const needle = company.toLowerCase();
    assert.ok(
      CASE_STUDIES.some((item) => item.company.toLowerCase().includes(needle)),
      `Expected case study for ${company}`,
    );
  }
});

test("every case study preset passes lab-sdk validation and has a valid https sourceUrl", () => {
  for (const item of CASE_STUDIES) {
    assert.ok(
      item.sourceUrl.startsWith("https://"),
      `Case ${item.id} (${item.slug}) sourceUrl must start with https://, got ${item.sourceUrl}`,
    );
    assert.doesNotThrow(
      () => validate({ ...defaults, ...item.preset }),
      `Case ${item.id} (${item.slug}) preset failed validation`,
    );
  }
});

test("GET /v1/playbooks serves HTTP 200 with 20 playbooks and 100 cases", async (t) => {
  const app = await createApp();
  t.after(() => app.api.close());

  const res = await app.api.inject({
    url: "/v1/playbooks",
    method: "GET",
    headers,
  });

  assert.equal(res.statusCode, 200);
  const body = res.json() as PlaybookLibrary;
  assert.equal(body.playbooks.length, 20);
  assert.equal(body.cases.length, 100);
  assert.deepEqual(body, PLAYBOOK_LIBRARY);
});
