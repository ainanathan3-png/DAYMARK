import { strict as assert } from "node:assert";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { themeScript } from "../lib/theme.ts";
import { newData, parseSaved } from "../lib/tracker.ts";

function appliesDark(saved: string | null, systemDark: boolean): boolean {
  let dark = false;
  runInNewContext(themeScript, {
    localStorage: { getItem: () => saved },
    matchMedia: () => ({ matches: systemDark }),
    document: { documentElement: { classList: { toggle: (_: string, on: boolean) => { dark = on; } } } },
  });
  return dark;
}

const savedTheme = (theme: string) => JSON.stringify({ settings: { theme } });

test("pre-paint script applies the saved theme over the system preference", () => {
  assert.equal(appliesDark(savedTheme("dark"), false), true);
  assert.equal(appliesDark(savedTheme("light"), true), false);
  assert.equal(appliesDark(savedTheme("system"), true), true);
});

test("pre-paint script follows the system when nothing readable is saved", () => {
  assert.equal(appliesDark(null, true), true);
  assert.equal(appliesDark("{not json", false), false);
});

test("parseSaved accepts valid data and rejects anything else", () => {
  assert.deepEqual(parseSaved(JSON.stringify(newData())), newData());
  assert.equal(parseSaved("{not json"), null);
  assert.equal(parseSaved('{"version":2}'), null);
});
