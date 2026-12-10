import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
  define: { "import.meta.env.VITE_OPENAQ_API_KEY": JSON.stringify("offline-test-key") },
  appType: "custom",
});
after(() => server.close());
const { getUnifiedCityAirQuality } = await server.ssrLoadModule("/src/api/airlensApi.ts");

const forecast = () => Response.json({
  hourly: {
    time: [new Date().toISOString().slice(0, 13) + ":00"],
    pm2_5: [25],
    pm10: [42],
  },
});
const measurements = () => Response.json({
  results: [{ measurements: [{ parameter: "pm25", value: 17 }] }],
});
const outage = () => new Response(null, { status: 503 });

function mockSources(t, openMeteo, openAQ) {
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.startsWith("/api/open-meteo/")) return openMeteo();
    if (url.startsWith("/api/openaq/")) return openAQ();
    throw new Error(`Unexpected request: ${url}`);
  });
}

test("retains an available forecast when optional OpenAQ fails", async (t) => {
  mockSources(t, forecast, outage);
  const result = await getUnifiedCityAirQuality("Delhi");
  assert.equal(result.source, "forecast");
  assert.equal(result.city.pm25, 25);
});

test("uses available measurements when the forecast source fails", async (t) => {
  mockSources(t, outage, measurements);
  const result = await getUnifiedCityAirQuality("Delhi");
  assert.equal(result.source, "api");
  assert.equal(result.city.pm25, 17);
});

test("a location without measurements does not label forecast data as live", async (t) => {
  mockSources(t, forecast, () => Response.json({ results: [{ name: "Delhi" }] }));
  const result = await getUnifiedCityAirQuality("Delhi");
  assert.equal(result.source, "forecast");
});

test("still returns seed fallback when neither upstream is available", async (t) => {
  mockSources(t, outage, outage);
  const result = await getUnifiedCityAirQuality("Delhi");
  assert.equal(result.source, "fallback");
  assert.match(result.message, /Open-Meteo request failed/);
});
