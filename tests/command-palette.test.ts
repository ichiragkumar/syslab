import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSearchIndex,
  countMatchesByCategory,
  searchItems,
  type SearchCategory,
} from "../apps/web/app/search-index";

const index = buildSearchIndex();

test("buildSearchIndex indexes 100 cases, 20 playbooks, 100 labs, and 8 actions", () => {
  const cases = index.filter((i) => i.kind === "case");
  const playbooks = index.filter((i) => i.kind === "playbook");
  const labs = index.filter((i) => i.kind === "lab");
  const actions = index.filter((i) => i.kind === "action");

  assert.equal(cases.length, 100);
  assert.equal(playbooks.length, 20);
  assert.equal(labs.length, 100);
  assert.equal(actions.length, 8);
  assert.equal(index.length, 228);

  // Every case carries full CaseStudy + https sourceUrl + blogTitle
  for (const item of cases) {
    assert.ok(item.caseStudy, `Case ${item.id} should carry caseStudy`);
    assert.ok(
      item.sourceUrl?.startsWith("https://"),
      `Case ${item.id} should carry https sourceUrl`,
    );
    assert.ok(item.blogTitle && item.blogTitle.length > 0);
  }

  // Lab 25 is runnable and routes to #Playground; others route to #Catalogue
  const lab25 = labs.find((l) => l.labId === 25);
  assert.ok(lab25);
  assert.equal(lab25.runnable, true);
  assert.equal(lab25.href, "#Playground");

  const lab1 = labs.find((l) => l.labId === 1);
  assert.ok(lab1);
  assert.equal(lab1.runnable, false);
  assert.equal(lab1.href, "#Catalogue");
});

test("searching 'anthropic' ranks Anthropic case studies at the top", () => {
  const results = searchItems(index, "anthropic", "all", 10);
  assert.ok(results.length >= 4, "Expected at least 4 Anthropic matches");
  assert.equal(results[0].kind, "case");
  assert.equal(results[0].company, "Anthropic");
  assert.ok(
    results.slice(0, 4).every((r) => r.kind === "case" && r.company === "Anthropic"),
    "Top 4 results for 'anthropic' should be Anthropic case studies",
  );
});

test("searching 'airbnb' ranks Airbnb case studies at the top", () => {
  const results = searchItems(index, "airbnb", "all", 10);
  assert.ok(results.length >= 4, "Expected at least 4 Airbnb matches");
  assert.equal(results[0].kind, "case");
  assert.equal(results[0].company, "Airbnb");
  assert.ok(
    results.some((r) => r.caseStudy?.slug === "airbnb-mussel-derived-kv-store"),
    "Expected Airbnb Mussel case study in results",
  );
});

test("searching 'kv cache' and 'idempotency' finds frontier AI and payments cases", () => {
  const kvResults = searchItems(index, "kv cache", "all", 15);
  assert.ok(kvResults.length > 0, "Expected matches for 'kv cache'");
  assert.ok(
    kvResults.some(
      (r) =>
        r.kind === "case" &&
        r.domain === "Frontier AI & LLM Systems",
    ),
    "Expected Frontier AI & LLM Systems cases for 'kv cache'",
  );

  const idempotencyResults = searchItems(index, "idempotency", "all", 15);
  assert.ok(idempotencyResults.length > 0, "Expected matches for 'idempotency'");
  assert.ok(
    idempotencyResults.some(
      (r) =>
        r.kind === "case" &&
        r.domain === "Payments & Ledgers",
    ),
    "Expected Payments & Ledgers cases for 'idempotency'",
  );
  assert.ok(
    idempotencyResults.some((r) => r.caseStudy?.company === "Stripe"),
    "Expected Stripe idempotency case",
  );
});

test("searching '#25', 'lab 25', and 'sharding' finds Lab 25 and sharding playbooks", () => {
  const hash25 = searchItems(index, "#25", "all", 10);
  assert.ok(
    hash25.some((r) => r.kind === "lab" && r.labId === 25),
    "Expected Lab 25 when searching '#25'",
  );

  const lab25 = searchItems(index, "lab 25", "all", 5);
  assert.equal(lab25[0]?.kind, "lab");
  assert.equal(lab25[0]?.labId, 25);

  const sharding = searchItems(index, "sharding", "all", 25);
  assert.ok(
    sharding.some((r) => r.kind === "lab" && r.labId === 25),
    "Expected Lab 25 in 'sharding' results",
  );
  assert.ok(
    sharding.some(
      (r) =>
        r.kind === "playbook" &&
        r.playbookId === "postgres-horizontal-sharding",
    ),
    "Expected postgres-horizontal-sharding playbook in 'sharding' results",
  );
});

test("multi-term AND search combines company, region, and domain terms", () => {
  const anthropicCache = searchItems(index, "anthropic cache", "all", 10);
  assert.ok(anthropicCache.length > 0);
  assert.equal(
    anthropicCache[0].caseStudy?.slug,
    "anthropic-prompt-caching-prefix-reuse",
  );

  const indiaPayments = searchItems(index, "india payments", "all", 10);
  assert.ok(indiaPayments.length > 0);
  assert.ok(
    indiaPayments.every(
      (r) => r.region === "India" || r.secondaryText.toLowerCase().includes("india"),
    ),
  );
  assert.ok(
    indiaPayments.some((r) => r.company === "Razorpay"),
    "Expected Razorpay for 'india payments'",
  );
});

test("category filtering strictly filters results and counts match totals", () => {
  const categories: Exclude<SearchCategory, "all">[] = [
    "case",
    "playbook",
    "lab",
    "action",
  ];

  for (const cat of categories) {
    const filtered = searchItems(index, "sharding", cat, 50);
    assert.ok(
      filtered.every((item) => item.kind === cat),
      `Every result for category '${cat}' must have kind '${cat}'`,
    );
  }

  const counts = countMatchesByCategory(index, "cache");
  assert.equal(
    counts.all,
    counts.case + counts.playbook + counts.lab + counts.action,
  );
  assert.ok(counts.case > 0);
  assert.ok(counts.playbook > 0);

  const allCounts = countMatchesByCategory(index, "");
  assert.equal(allCounts.all, 228);
  assert.equal(allCounts.case, 100);
  assert.equal(allCounts.playbook, 20);
  assert.equal(allCounts.lab, 100);
  assert.equal(allCounts.action, 8);
});

test("empty query returns curated default items", () => {
  const defaults = searchItems(index, "", "all", 24);
  assert.ok(defaults.length >= 10, "Expected rich curated default set");

  const ids = new Set(defaults.map((i) => i.id));
  assert.ok(ids.has("case:anthropic-prompt-caching-prefix-reuse"));
  assert.ok(ids.has("case:airbnb-mussel-derived-kv-store"));
  assert.ok(ids.has("case:openai-scaling-postgresql-chatgpt-state-tier"));
  assert.ok(ids.has("case:deepseek-v3-mla-moe-dualpipe"));
  assert.ok(ids.has("case:stripe-idempotent-payment-apis"));
  assert.ok(ids.has("lab:25"));
  assert.ok(ids.has("action:toggle-theme"));
  assert.ok(ids.has("action:reset-lab-25"));
  assert.ok(defaults.some((i) => i.kind === "playbook"));
});
