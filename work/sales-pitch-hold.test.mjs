// Runs the real contact route with the database and email providers stubbed.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import test from "node:test";

registerHooks({
  resolve(specifier, context, next) {
    // "server-only" is a Next.js build marker with no package behind it here.
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    if (specifier === "next/server") return next("next/server.js", context);
    if (specifier.startsWith("@/")) {
      const url = new URL(`../${specifier.slice(2)}`, import.meta.url);
      return next(existsSync(url) ? url.href : `${url.href}.ts`, context);
    }
    return next(specifier, context);
  },
});
process.env.SUPABASE_URL = "https://db.invalid";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-only";
delete process.env.RESEND_API_KEY;

const { NextRequest } = await import("next/server.js");
const { POST } = await import("../app/api/contact/route.ts");
const HELD = "/rest/v1/ps_mirror_form_submissions";
const QUOTES = "/rest/v1/quote_requests";
let caller = 0;

async function submit(message, { heldStatus = 201 } = {}) {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const { hostname, pathname } = new URL(String(input));
    calls.push({ hostname, pathname, method: init.method || "GET", body: init.body && JSON.parse(init.body) });
    if (pathname === HELD) return new Response(null, { status: heldStatus });
    // An ignored duplicate insert, then its lookup: ends the route before after().
    return Response.json(init.method === "POST" ? [] : [{ id: "existing" }]);
  };
  try {
    const response = await POST(new NextRequest("https://3dilluminatedsigns.com.au/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": `203.0.113.${++caller}` },
      body: JSON.stringify({
        name: "Test Person", email: "person@example.org", phone: "0400000000",
        message, startedAt: Date.now() - 10_000,
      }),
    }));
    return { status: response.status, body: await response.json(), calls };
  } finally {
    globalThis.fetch = realFetch;
  }
}

for (const message of [
  "Hi, this is Kim from Example Sign, China factory for custom signage. OEM & ODM available. Hope we can cooperate.",
  "If you sell to other businesses, I will run 500 for you free.",
]) {
  test(`a sales pitch is kept for review and goes no further: ${message.slice(0, 40)}`, async () => {
    const { status, body, calls } = await submit(message);
    assert.equal(status, 422);
    assert.match(body.error, /describe what you need/);
    assert.deepEqual(calls.map(({ pathname }) => pathname), [HELD]);
    const row = calls[0].body;
    assert.equal(row.message, message);
    assert.equal(row.quarantined, true);
    assert.equal(row.email_sent, false);
    assert.equal(row.source_host, "3dilluminatedsigns.com.au");
    assert.deepEqual(row.spam_reasons, ["unsolicited_sales_pitch"]);
  });
}

test("a pitch that cannot be stored is reported, never silently dropped", async () => {
  const { status, calls } = await submit("If you sell to other businesses, I will run 500 for you free.", { heldStatus: 500 });
  assert.equal(status, 503);
  assert.deepEqual(calls.map(({ pathname }) => pathname), [HELD]);
});

for (const message of [
  "Please quote 3D illuminated letters for our shopfront in Botany, about 2400 x 400 mm.",
  "This is Tom from the ABC furniture factory. Hope we can collaborate on new signage for the building.",
]) {
  test(`a buyer still reaches the quote queue: ${message.slice(0, 40)}`, async () => {
    const { status, body, calls } = await submit(message);
    assert.equal(status, 200);
    assert.equal(body.ok, true);
    assert.equal(calls[0].pathname, QUOTES);
    assert.equal(calls[0].body.notes, message);
    assert.ok(calls.every(({ pathname }) => pathname !== HELD));
  });
}
