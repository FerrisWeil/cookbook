import {
  MESSAGES,
  type CookingSession,
  type QueryNode,
  type Recipe,
  type RecipeListItem,
} from "@cookbook/shared";

import { projectRecipe } from "../recipe-fields.js";
import { isRecipeError } from "../recipes/errors.js";
import type { RecipeStore } from "../recipes/types.js";
import { isSessionError } from "../sessions/error.js";
import { snapshotFromRecipe } from "../sessions/snapshot.js";
import type { SessionStore } from "../sessions/types.js";

export type ApiResult<T> =
  | { ok: true; value: T }
  | { ok: false; message: string };

export type ListResult = {
  recipes: RecipeListItem[];
  proteinChoices: string[];
};

export type CookbookApi = {
  read(id: string, fields?: string[]): Promise<ApiResult<Partial<Recipe>>>;
  list(query?: QueryNode | null): Promise<ApiResult<ListResult>>;
  save(input: Record<string, unknown>): Promise<ApiResult<Recipe>>;
  sessionResume(): Promise<ApiResult<CookingSession | null>>;
  sessionStart(input: {
    mutationId: string;
    recipeId: string;
  }): Promise<ApiResult<CookingSession>>;
  sessionFinish(input: {
    mutationId: string;
    sessionId: string;
  }): Promise<ApiResult<CookingSession>>;
  sessionShow(input: {
    mutationId: string;
    sessionId: string;
    step: number;
  }): Promise<ApiResult<CookingSession>>;
  sessionComplete(input: {
    mutationId: string;
    sessionId: string;
    step: number;
  }): Promise<ApiResult<CookingSession>>;
  sessionUndo(input: {
    mutationId: string;
    sessionId: string;
    step: number;
  }): Promise<ApiResult<CookingSession>>;
};

function stepsError(body: Record<string, unknown>): string | undefined {
  const steps = body.steps;
  if (!Array.isArray(steps) || steps.length === 0) {
    return MESSAGES.stepsRequired;
  }
  for (const step of steps) {
    if (typeof step !== "string" || step.trim() === "") {
      return MESSAGES.stepsRequired;
    }
  }
  return undefined;
}

function mapError(error: unknown, fallback: string = MESSAGES.apiUnavailable): ApiResult<never> {
  if (isRecipeError(error) || isSessionError(error)) {
    return { ok: false, message: error.message };
  }
  return { ok: false, message: fallback };
}

export function createDirectCookbookApi(deps: {
  recipes: RecipeStore;
  sessions: SessionStore;
}): CookbookApi {
  const { recipes, sessions } = deps;

  return {
    async read(id, fields) {
      try {
        const recipe = await recipes.read(id);
        const projected = projectRecipe(recipe, fields);
        if (!projected.ok) {
          return { ok: false, message: projected.message };
        }
        return { ok: true, value: projected.value };
      } catch (error) {
        return mapError(error, MESSAGES.notFound);
      }
    },

    async list(query) {
      try {
        const [items, proteinChoices] = await Promise.all([
          recipes.list(query),
          recipes.proteinChoices(),
        ]);
        return { ok: true, value: { recipes: items, proteinChoices } };
      } catch (error) {
        return mapError(error);
      }
    },

    async save(input) {
      const invalidSteps = stepsError(input);
      if (invalidSteps) {
        return { ok: false, message: invalidSteps };
      }
      try {
        const recipe = await recipes.save(input);
        return { ok: true, value: recipe };
      } catch (error) {
        return mapError(error);
      }
    },

    async sessionResume() {
      try {
        const session = await sessions.resume();
        if (!session) {
          return { ok: false, message: MESSAGES.sessionMissing };
        }
        return { ok: true, value: session };
      } catch (error) {
        return mapError(error, MESSAGES.sessionMissing);
      }
    },

    async sessionStart(input) {
      try {
        const session = await sessions.start({
          mutationId: input.mutationId,
          recipeId: input.recipeId,
          loadSnapshot: async () => snapshotFromRecipe(await recipes.read(input.recipeId)),
        });
        return { ok: true, value: session };
      } catch (error) {
        return mapError(error);
      }
    },

    async sessionFinish(input) {
      try {
        const session = await sessions.finish({
          mutationId: input.mutationId,
          sessionId: input.sessionId,
        });
        return { ok: true, value: session };
      } catch (error) {
        return mapError(error);
      }
    },

    async sessionShow(input) {
      try {
        const session = await sessions.display({
          mutationId: input.mutationId,
          sessionId: input.sessionId,
          step: input.step,
        });
        return { ok: true, value: session };
      } catch (error) {
        return mapError(error);
      }
    },

    async sessionComplete(input) {
      try {
        const session = await sessions.complete({
          mutationId: input.mutationId,
          sessionId: input.sessionId,
          step: input.step,
        });
        return { ok: true, value: session };
      } catch (error) {
        return mapError(error);
      }
    },

    async sessionUndo(input) {
      try {
        const session = await sessions.undo({
          mutationId: input.mutationId,
          sessionId: input.sessionId,
          step: input.step,
        });
        return { ok: true, value: session };
      } catch (error) {
        return mapError(error);
      }
    },
  };
}
