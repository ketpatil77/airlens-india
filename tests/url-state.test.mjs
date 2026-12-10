import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
});
after(() => server.close());
const { readURLState, urlWithState } = await server.ssrLoadModule("/src/lib/url-state.ts");

test("city and pollutant values are restored case-insensitively", () => {
  assert.equal(readURLState("?city=MuMbai", "city", "delhi", ["delhi", "mumbai"]), "mumbai");
  assert.equal(readURLState("?pollutant=pm2.5", "pollutant", "AQI", ["AQI", "PM2.5"]), "PM2.5");
});

test("unsupported and empty selections fall back to the default", () => {
  for (const search of ["", "?city=", "?city=Pune"]) {
    assert.equal(readURLState(search, "city", "delhi", ["delhi", "mumbai"]), "delhi");
  }
});

test("tab changes retain other filters, subpaths, and section anchors", () => {
  const current = new URL("https://example.com/airlens/?pollutant=PM10&city=mumbai#cities");
  assert.equal(urlWithState(current, "city", "delhi", "delhi"), "/airlens/?pollutant=PM10#cities");
  assert.equal(urlWithState(current, "city", "chennai", "delhi"), "/airlens/?pollutant=PM10&city=chennai#cities");
  assert.equal(current.href, "https://example.com/airlens/?pollutant=PM10&city=mumbai#cities");
});
