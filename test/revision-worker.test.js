import { expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../server/app.js";
import { runRevisionCycle } from "../server/revision-worker.js";
import { createSessionAuthFixture } from "./session-auth-fixture.js";

const recipe = {
  name: "Pasta", prepMinutes: 5, cookMinutes: 10, servings: 2, source: "manual",
  notes: "", ingredients: [{ name: "Pasta", quantity: "200 g" }],
  instructions: ["Boil the pasta."]
};

function fixture(eligible = true) {
  const pool = { query: vi.fn()
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{ id: 3, recipe_id: 4 }] })
    .mockResolvedValueOnce({ rows: [{ eligible }] })
    .mockResolvedValueOnce({ rows: [{ comment: "Needs salt" }] })
    .mockResolvedValue({ rows: [] }) };
  return { pool, repository: { getSharedRevisionSource: vi.fn().mockResolvedValue(recipe) } };
}

it("uses comment text and stores a validated draft under the active lease", async () => {
  const { pool, repository } = fixture();
  const generate = vi.fn().mockResolvedValue({ recipe, explanation: "Clarify seasoning." });
  await runRevisionCycle(pool, repository, generate);
  expect(generate).toHaveBeenCalledWith(recipe, ["Needs salt"]);
  expect(pool.query).toHaveBeenLastCalledWith(expect.stringContaining("lease_token = $2"),
    [3, expect.any(String), "ready", recipe, { ...recipe, source: "ai" }, "Clarify seasoning."]);
});

it("fails closed on invalid model output and skips ineligible recipes", async () => {
  const invalid = fixture();
  const generate = vi.fn().mockResolvedValue({ recipe: {} });
  await runRevisionCycle(invalid.pool, invalid.repository, generate);
  expect(invalid.pool.query).toHaveBeenLastCalledWith(expect.any(String),
    [3, expect.any(String), "failed", null, null, null]);
  const ineligible = fixture(false);
  generate.mockClear();
  await runRevisionCycle(ineligible.pool, ineligible.repository, generate);
  expect(generate).not.toHaveBeenCalled();
});

it("rejects non-owners and reports a stale publish conflict to the owner", async () => {
  const { authRepository, cookie, user } = createSessionAuthFixture();
  const repository = { publishRevision: vi.fn().mockResolvedValue(null) };
  const options = { repository, authRepository, feedbackPool: {}, revisionWorker: { wake() {} } };
  await request(createApp(options)).get("/api/recipe-revisions").set("Cookie", cookie).expect(403);
  await request(createApp({ ...options, ownerEmail: user.email }))
    .post("/api/recipe-revisions/3/publish").set("Cookie", cookie).expect(409);
  expect(repository.publishRevision).toHaveBeenCalledExactlyOnceWith("3");
});
