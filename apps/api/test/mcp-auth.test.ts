import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { loadMcpConfig } from "../src/config.ts";
import { listenMcp } from "../src/mcp/http.ts";
import { TEST_TOKEN, testDirectApi, testMcpConfig } from "./mcp-helpers.ts";

describe("mcp config", () => {
  it("refuses to start without MCP_AUTH_TOKEN", () => {
    assert.throws(
      () => loadMcpConfig({ MCP_PORT: "8787" }),
      /MCP_AUTH_TOKEN is required/,
    );
  });

  it("refuses a short token", () => {
    assert.throws(
      () => loadMcpConfig({ MCP_AUTH_TOKEN: "short" }),
      /at least 16 characters/,
    );
  });

  it("refuses public placeholder tokens", () => {
    assert.throws(
      () => loadMcpConfig({ MCP_AUTH_TOKEN: "replace-with-a-long-random-token" }),
      /public placeholder/,
    );
    assert.throws(
      () => loadMcpConfig({ MCP_AUTH_TOKEN: "replace-me" }),
      /public placeholder/,
    );
  });

  it("allows the local dev token only when MCP_ALLOW_DEV_TOKEN=1", () => {
    assert.throws(
      () => loadMcpConfig({ MCP_AUTH_TOKEN: "local-dev-token-not-for-nas" }),
      /MCP_ALLOW_DEV_TOKEN=1/,
    );
    assert.throws(
      () =>
        loadMcpConfig({
          MCP_AUTH_TOKEN: "local-dev-token-not-for-nas",
          MCP_ALLOW_DEV_TOKEN: "0",
        }),
      /MCP_ALLOW_DEV_TOKEN=1/,
    );
    const config = loadMcpConfig({
      MCP_AUTH_TOKEN: "local-dev-token-not-for-nas",
      MCP_ALLOW_DEV_TOKEN: "1",
    });
    assert.equal(config.authToken, "local-dev-token-not-for-nas");
  });
});

describe("mcp http auth", () => {
  let baseUrl = "";
  let close: () => Promise<void> = async () => {};

  before(async () => {
    const { server, url } = await listenMcp(testMcpConfig(), testDirectApi());
    baseUrl = url;
    close = () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
  });

  after(async () => {
    await close();
  });

  it("serves /health without a token", async () => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ok" });
  });

  it("rejects /mcp when the token is missing", async () => {
    const response = await fetch(`${baseUrl}/mcp`, { method: "POST" });
    assert.equal(response.status, 401);
    assert.equal(
      response.headers.get("www-authenticate"),
      'Bearer realm="cookbook-mcp"',
    );
    assert.deepEqual(await response.json(), { error: "unauthorized" });
  });

  it("rejects /mcp when the token is wrong", async () => {
    const response = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: { authorization: "Bearer totally-wrong-token" },
    });
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "unauthorized" });
  });

  it("rejects a non-Bearer scheme even with the right secret", async () => {
    const response = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: { authorization: `Basic ${TEST_TOKEN}` },
    });
    assert.equal(response.status, 401);
  });
});
