import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { RECOMMENDED_PROTEINS } from "@cookbook/shared";
import { verifies } from "@cookbook/test";

import { createMemoryRecipeStore } from "../src/recipes/memory.ts";
import { createPgRecipeStore } from "../src/recipes/pg.ts";
import type { RecipeStore } from "../src/recipes/types.ts";
import { createTestDb, type TestDb } from "./pglite.ts";
import {
  CATEGORY_NESTED_QUERY,
  FULL_LIBRARY_ORDER,
  INGREDIENT_PHRASE_QUERY,
  MULTI_INGREDIENT_QUERY,
  PROTEIN_FISH_QUERY,
  SPACED_QUERY,
  TIME_QUERY,
  TITLE_QUERY,
  WILDCARD_QUERY,
  listedIds,
  seedQueryLibrary,
} from "./query-fixtures.ts";

describe("library query matching", () => {
  let db: TestDb | undefined;
  let memory: RecipeStore;
  let postgres: RecipeStore;

  before(async () => {
    memory = createMemoryRecipeStore();
    await seedQueryLibrary(memory);

    db = await createTestDb();
    postgres = createPgRecipeStore(db.checkout);
    await seedQueryLibrary(postgres);
  });

  after(async () => {
    await db?.close();
  });

  async function onBoth(
    fn: (store: RecipeStore, label: string) => Promise<void>,
  ): Promise<void> {
    await fn(memory, "memory");
    await fn(postgres, "postgres");
  }

  it(
    "matches a title phrase in the title and not in ingredients",
    verifies("218", "73f27bce6d821103", async () => {
    await onBoth(async (store, label) => {
      const ids = await listedIds(store, TITLE_QUERY);
      assert.deepEqual(ids, ["title-hit"], label);
      assert.equal(ids.includes("split-trap"), false, label);
    });
    }),
  );

  it(
    "keeps an ingredient phrase inside one ingredient name",
    verifies("219", "9eb55c873c616b1e", async () => {
    await onBoth(async (store, label) => {
      const ids = await listedIds(store, INGREDIENT_PHRASE_QUERY);
      assert.deepEqual(ids, ["ingredient-hit"], label);
      assert.equal(ids.includes("title-hit"), false, label);
      assert.equal(ids.includes("split-trap"), false, label);
    });
    }),
  );

  it(
    "requires every ingredient entry and allows extra ingredients",
    verifies("220", "5b431cc8f1563945", async () => {
    await onBoth(async (store, label) => {
      const ids = await listedIds(store, MULTI_INGREDIENT_QUERY);
      assert.deepEqual(ids, ["both-ings"], label);
    });
    }),
  );

  it(
    "ORs within a category and ANDs nested mixed groups",
    verifies("221", "037ae391081d9d1a", async () => {
    await onBoth(async (store, label) => {
      const ids = await listedIds(store, CATEGORY_NESTED_QUERY);
      assert.deepEqual(ids, ["lunch-bowl"], label);
      assert.equal(ids.includes("dinner-bowl"), false, label);
      assert.equal(ids.includes("lunch-stew"), false, label);
    });
    }),
  );

  it(
    "includes 30 minutes and excludes unknown totals when the time filter is active",
    verifies("222", "8acf370eb4264293", async () => {
    await onBoth(async (store, label) => {
      const ids = await listedIds(store, TIME_QUERY);
      assert.deepEqual(ids, ["fast-30"], label);
      assert.equal(ids.includes("slow-31"), false, label);
      assert.equal(ids.includes("unknown-time"), false, label);
      const all = await listedIds(store, null);
      assert.ok(all.includes("unknown-time"), label);
      assert.ok(all.includes("no-facts"), label);
    });
    }),
  );

  it(
    "returns the full visible library in saved order when the query is empty",
    verifies("223", "1a97901675348180", async () => {
    await onBoth(async (store, label) => {
      assert.deepEqual(await listedIds(store, null), FULL_LIBRARY_ORDER, label);
      assert.equal((await listedIds(store, null)).includes("hidden-query"), false, label);
    });
    }),
  );

  it(
    "applies the same whitespace collapse on stored titles",
    verifies("224", "13bf081deb973b7a", async () => {
    await onBoth(async (store, label) => {
      assert.deepEqual(await listedIds(store, SPACED_QUERY), ["spaced-title"], label);
    });
    }),
  );

  it(
    "treats percent, underscore, and backslash as literals in Postgres and memory",
    verifies("225", "cc7290e3d2eca51e", async () => {
    await onBoth(async (store, label) => {
      assert.deepEqual(await listedIds(store, WILDCARD_QUERY), ["wildcard-title"], label);
    });
    }),
  );

  it(
    "matches a selected protein by whole terms, not a substring of another term",
    verifies("237", "68f294c5344ec854", async () => {
    await onBoth(async (store, label) => {
      const ids = await listedIds(store, PROTEIN_FISH_QUERY);
      assert.deepEqual(ids, ["protein-fish", "protein-white-fish"], label);
      assert.equal(ids.includes("protein-shellfish"), false, label);
    });
    }),
  );

  it(
    "builds protein choices from the full library plus recommendations",
    verifies("230", "e5e631eab715e1f6", async () => {
    await onBoth(async (store, label) => {
      const filtered = await store.list(TITLE_QUERY);
      assert.deepEqual(
        filtered.map((item) => item.id),
        ["title-hit"],
        label,
      );
      const choices = await store.proteinChoices();
      for (const recommended of RECOMMENDED_PROTEINS) {
        assert.ok(choices.includes(recommended), `${label} ${recommended}`);
      }
      assert.ok(choices.includes("seitan"), label);
      assert.ok(choices.indexOf("chicken") < choices.indexOf("seitan"), label);
    });
    }),
  );
});
