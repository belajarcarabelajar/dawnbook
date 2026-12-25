import { describe, expect, mock, test } from "bun:test";
import { onRequest } from "../../functions/_middleware";
import { createMockEnv } from "../helpers/mocks";

async function visit(path: string) {
  const next = mock(async () => new Response('{"answer_index":1}', { headers: { "Content-Type": "application/json" } }));
  // A plain object: new Request() would resolve dot segments before the middleware sees them.
  const request = { url: "https://example.com" + path, headers: new Headers({ Accept: "text/html" }), method: "GET" };
  const res = await onRequest({ request, env: createMockEnv(), next } as any);
  return { status: res.status, body: await res.text(), served: next.mock.calls.length };
}

describe("the answer keys under /quiz-keys/ never leave the edge", () => {
  for (const path of [
    "/quiz-keys/human-capital-theory.json",
    "/quiz-keys",
    "/quiz-keys/",
    "//quiz-keys/human-capital-theory.json",
    "/%71uiz-keys/human-capital-theory.json",
    "/quiz-keys%2Fhuman-capital-theory.json",
    "/%2571uiz-keys/human-capital-theory.json",
    "/quiz-keys%5Chuman-capital-theory.json",
    "/QUIZ-KEYS/human-capital-theory.json",
  ]) {
    test(`${path} answers 404 without reaching the file`, async () => {
      const { status, body, served } = await visit(path);
      expect(status).toBe(404);
      expect(served).toBe(0);
      expect(body).not.toContain("answer_index");
    });
  }

  test("a path that only looks similar is served as before", async () => {
    expect((await visit("/quiz-keys-info.txt")).served).toBe(1);
  });
});
