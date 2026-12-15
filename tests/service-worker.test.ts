import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

test("service worker caches all pages and serves pages and assets offline", async () => {
  const handlers: Record<string, (event: unknown) => void> = {};
  const stored = new Map<string, Response>();
  const origin = "https://daymark.example";
  let online = true;
  const path = (input: string | Request) => new URL(typeof input === "string" ? input : input.url, origin).pathname;
  const network = async (input: string | Request) => {
    if (!online) throw new TypeError("Network unavailable");
    const url = path(input);
    return new Response(url.startsWith("/_next/") ? "script" : `<script src="/_next/static/${url.slice(1) || "home"}.js"></script>`);
  };
  const cache = {
    async addAll(inputs: string[]) {
      for (const input of inputs) stored.set(path(input), await network(input));
    },
    async put(input: string | Request, response: Response) { stored.set(path(input), response); },
    async match(input: string | Request) { return stored.get(path(input))?.clone(); },
  };
  const self = {
    location: { origin },
    addEventListener(type: string, handler: (event: unknown) => void) { handlers[type] = handler; },
    async skipWaiting() {},
    clients: { async claim() {} },
  };
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    self, URL, Response, fetch: network,
    caches: { async open() { return cache; }, async keys() { return []; } },
  });

  let work: Promise<unknown> | undefined;
  handlers.install({ waitUntil(promise: Promise<unknown>) { work = promise; } });
  await work;
  for (const url of ["/", "/daily", "/weekly", "/expenses", "/history", "/statistics", "/settings", "/_next/static/settings.js", "/icons/icon-192.png"]) {
    assert.ok(stored.has(url), `${url} should be cached during installation`);
  }

  online = false;
  const offlineFetch = (url: string, mode: string) => new Promise<Response>((resolve, reject) => {
    handlers.fetch({
      request: { method: "GET", mode, url: `${origin}${url}` },
      respondWith(promise: Promise<Response>) { promise.then(resolve, reject); },
      waitUntil() {},
    });
  });
  const history = await offlineFetch("/history?source=installed", "navigate");
  assert.equal(history.status, 200);
  assert.match(await history.text(), /_next\/static\/history.js/);

  const script = await offlineFetch("/_next/static/settings.js", "no-cors");
  assert.equal(await script.text(), "script");
});
