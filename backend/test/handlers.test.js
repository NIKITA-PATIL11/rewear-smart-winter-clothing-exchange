import test from "node:test";
import assert from "node:assert/strict";
import { handler } from "../src/handlers.js";

test("unknown routes return 404 JSON", async () => {
  const result = await handler({
    requestContext: { http: { method: "GET" } },
    rawPath: "/missing"
  });
  assert.equal(result.statusCode, 404);
  assert.equal(JSON.parse(result.body).error, "Route not found");
});

test("malformed item JSON returns 400", async () => {
  const result = await handler({
    requestContext: { http: { method: "POST" } },
    rawPath: "/items",
    body: "{bad json"
  });
  assert.equal(result.statusCode, 400);
  assert.equal(JSON.parse(result.body).error, "Invalid JSON body");
});

test("create item validates required fields", async () => {
  const result = await handler({
    requestContext: { http: { method: "POST" } },
    rawPath: "/items",
    body: JSON.stringify({})
  });
  assert.equal(result.statusCode, 400);
  assert.match(JSON.parse(result.body).error, /required/i);
});
