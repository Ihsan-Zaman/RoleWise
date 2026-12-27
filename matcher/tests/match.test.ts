import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "../api/match";

const call = (body: string) => POST(new Request("http://x/api/match", { method: "POST", body }));
const valid = JSON.stringify({ resume: "React", job: "React, TypeScript" });
const fakeGemini = (text: string, status = 200) => {
  globalThis.fetch = async () =>
    Response.json({ candidates: [{ content: { parts: [{ text }] } }] }, { status });
};
process.env.GEMINI_API_KEY = "test-key";

test("rejects invalid JSON and empty fields", async () => {
  assert.equal((await call("nope")).status, 400);
  assert.equal((await call("{}")).status, 400);
});

test("returns a result and limits the score to 100", async () => {
  fakeGemini(JSON.stringify({ score: 140, matchedKeywords: ["React"], missingKeywords: ["TypeScript"], suggestions: [] }));
  const response = await call(valid);
  assert.equal(response.status, 200);
  assert.equal(((await response.json()) as any).score, 100);
});

test("handles rate limits and bad AI output", async () => {
  fakeGemini("{}", 429);
  assert.equal((await call(valid)).status, 429);
  fakeGemini("not json");
  assert.equal((await call(valid)).status, 502);
});
