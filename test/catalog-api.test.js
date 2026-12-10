import request from "supertest";
import { expect, it } from "vitest";
import { createApp } from "../server/app.js";
import { migrateDatabase } from "../server/db.js";
import { createRecipeRepository } from "../server/recipe-repository.js";
import { hashSessionToken } from "../server/session-auth.js";
import { createTestPool } from "./postgres.js";
import { seedTestUser } from "./session-auth-fixture.js";

it("keeps bookmarks private, follows edits to the original, and only shares on creator action", async () => {
  const pool = createTestPool();
  try {
    await migrateDatabase(pool);
    await seedTestUser(pool, { id: 101, email: "catalog-first@example.com" });
    await pool.query(
      "INSERT INTO users (id, google_subject, email, display_name) VALUES (102, 'catalog-second', 'catalog-second@example.com', 'Second Cook')"
    );
    const repository = createRecipeRepository(pool);
    const input = {
      name: "Pasta", prepMinutes: 5, cookMinutes: 10, servings: 2, source: "manual",
      notes: "", ingredients: [{ name: "Pasta", quantity: "200 g" }], instructions: ["Boil pasta."]
    };
    const shared = await repository.createShared(input);
    const personal = await repository.createPersonal(101, { ...input, name: "Private soup" });
    const authRepository = {
      findActiveSession: async (hash) => {
        const i = ["one", "two"].findIndex((token) => hashSessionToken(token) === hash);
        return i < 0 ? null : { id: 101 + i, email: "unused@example.com" };
      }
    };
    const api = request(createApp({ repository, feedbackPool: pool, authRepository }));
    const first = "cooking_saver_session=one";
    const second = "cooking_saver_session=two";
    await api.get("/api/bookmarks").expect(401);
    await api.put(`/api/bookmarks/${personal.id}`).set("Cookie", first).expect(404);
    const sharePath = `/api/legacy-recipes/${personal.id}/share`;
    await api.post(sharePath).set("Cookie", second).expect(404);
    expect(await repository.listPersonal(101)).toHaveLength(1);
    for (let i = 0; i < 2; i++) {
      await api.put(`/api/bookmarks/${shared.id}`).set("Cookie", first).expect(204);
    }
    await repository.updateShared(shared.id, { ...input, name: "Improved pasta" });
    await api.get("/api/bookmarks").set("Cookie", first)
      .expect(200, [{ id: shared.id, name: "Improved pasta" }]);
    await api.get("/api/bookmarks").set("Cookie", second).expect(200, []);
    await api.delete(`/api/bookmarks/${shared.id}`).set("Cookie", first).expect(204);
    await api.get("/api/bookmarks").set("Cookie", first).expect(200, []);
    await api.post(sharePath).set("Cookie", first).expect(204);
    expect(await repository.listPersonal(101)).toHaveLength(0);
    expect((await repository.listShared()).map(({ id }) => id)).toContain(personal.id);
  } finally {
    await pool.end();
  }
});
