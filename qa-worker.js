const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");

async function run() {
  const source = await fs.readFile(path.join(__dirname, "dlsite-worker.js"));
  const { default:worker } = await import("data:text/javascript;base64," + source.toString("base64"));
  const request = (query = "", method = "GET") => worker.fetch(new Request("https://worker.example/?" + query, { method }));
  const originalFetch = globalThis.fetch;
  try {
    assert.equal((await request("", "OPTIONS")).status, 204);
    assert.equal((await request("", "POST")).status, 405);
    assert.equal((await request()).status, 400);

    for (const endpoint of ["product", "translatable", "dlwatcher"]) {
      const query = "workno=RJ123&endpoint=" + endpoint;
      globalThis.fetch = async () => new Response("<script>throw 1</script>", {
        headers:{ "Content-Type":"text/html" }
      });
      const invalid = await request(query);
      assert.equal(invalid.status, 502);
      assert.equal(invalid.headers.get("Cache-Control"), "no-store");
      assert.equal((await invalid.json()).status, 502);

      globalThis.fetch = async () => new Response('[{"workno":"RJ123"}]', {
        headers:{ "Content-Type":"text/plain" }
      });
      const valid = await request(query);
      assert.equal(valid.status, 200);
      assert.equal(valid.headers.get("Content-Type"), "application/json; charset=utf-8");
      assert.equal(valid.headers.get("X-Content-Type-Options"), "nosniff");
      assert.equal(valid.headers.get("Access-Control-Allow-Origin"), "*");
      assert.deepEqual(await valid.json(), [{ workno:"RJ123" }]);
    }

    globalThis.fetch = async () => new Response(null, { status:304 });
    assert.equal((await request("workno=RJ123")).status, 502);
    globalThis.fetch = async () => new Response("[]");
    assert.equal((await request("workno=RJ123")).status, 404);
    assert.equal((await request("workno=RJ123&endpoint=translatable")).status, 200);

    const sites = [];
    globalThis.fetch = async url => {
      sites.push(new URL(url).pathname.split("/")[1]);
      return new Response(sites.length === 1 ? "[]" : '[{"workno":"BJ123"}]');
    };
    assert.equal((await request("workno=BJ123")).status, 200);
    assert.deepEqual(sites, ["girls", "comic"]);
    console.log("[qa-worker] OK: CORS, methods, invalid upstream data, BJ fallback and JSON response headers");
  } finally {
    globalThis.fetch = originalFetch;
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
