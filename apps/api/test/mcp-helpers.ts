import type { McpConfig } from "../src/config.ts";
import { createDirectCookbookApi } from "../src/mcp/service.ts";
import { createMemoryRecipeStore } from "../src/recipes/index.ts";
import { createMemorySessionStore } from "../src/sessions/index.ts";

export const TEST_TOKEN = "test-token-not-for-production";

export function testMcpConfig(overrides: Partial<McpConfig> = {}): McpConfig {
  return {
    authToken: TEST_TOKEN,
    bindHost: "127.0.0.1",
    port: 0,
    hostname: "cookbook-mcp",
    allowedHosts: ["localhost", "127.0.0.1", "::1", "cookbook-mcp"],
    ...overrides,
  };
}

export function testDirectApi() {
  return createDirectCookbookApi({
    recipes: createMemoryRecipeStore(),
    sessions: createMemorySessionStore(),
  });
}
