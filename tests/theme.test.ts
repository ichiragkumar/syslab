import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
const css = readFileSync("apps/web/app/styles.css", "utf8");
function luminance(hex: string) {
  const [r, g, b] = hex
    .match(/../g)!
    .map((c) => parseInt(c, 16) / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
for (const selector of [".shell {", '.shell[data-theme="light"] {']) {
  test("text contrast on panel surfaces " + selector, () => {
    const tokens = Object.fromEntries(
      [
        ...css
          .split(selector)[1]
          .split("}")[0]
          .matchAll(/--([\w-]+): #([0-9a-f]{6})/g),
      ].map((m) => [m[1], luminance(m[2])]),
    );
    for (const surface of ["bg", "deep", "raised"])
      for (const foreground of ["ink", "muted", "accent", "danger"]) {
        const pair = [tokens[surface], tokens[foreground]];
        assert.ok(
          (Math.max(...pair) + 0.05) / (Math.min(...pair) + 0.05) >= 4.5,
          foreground + " on " + surface,
        );
      }
  });
}
