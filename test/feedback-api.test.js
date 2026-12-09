import request from "supertest";
import { expect, it } from "vitest";
import { createApp } from "../server/app.js";
import { migrateDatabase, seedStarterRecipes } from "../server/db.js";
import { hashSessionToken } from "../server/session-auth.js";
import { createTestPool } from "./postgres.js";
import { seedTestUser } from "./session-auth-fixture.js";

it("keeps one editable review per account and shares only public feedback fields", async () => {
  const pool = createTestPool();
  try {
    await migrateDatabase(pool);
    await seedStarterRecipes(pool);
    await seedTestUser(pool, { id: 100, displayName: "First Cook" });
    await pool.query(
      "INSERT INTO users (id, google_subject, email, display_name) VALUES (101, 'second', 'second@example.com', 'Second Cook')"
    );
    const { rows: [shared] } = await pool.query("SELECT id FROM recipes ORDER BY id LIMIT 1");
    const { rows: [personal] } = await pool.query(`
      INSERT INTO recipes (name, prep_minutes, cook_minutes, servings, source, owner_user_id)
      VALUES ('Personal', 0, 0, 1, 'manual', 100) RETURNING id
    `);
    const authRepository = {
      findActiveSession: async (hash) => {
        const id = ["first", "second"].findIndex((token) => hashSessionToken(token) === hash);
        return id === -1 ? null : { id: 100 + id, email: "unused@example.com" };
      }
    };
    const api = request(createApp({ feedbackPool: pool, authRepository }));
    const path = `/api/shared-recipes/${shared.id}/feedback`;
    const first = "cooking_saver_session=first";
    const second = "cooking_saver_session=second";
    await api.get(path).expect(401);
    await api.put(path).send({ rating: 5 }).expect(401);
    await api.get(`/api/shared-recipes/${personal.id}/feedback`).set("Cookie", first).expect(404);
    await api.put(path).set("Cookie", first).send({ rating: 0 }).expect(400);
    await api.put(path).set("Cookie", first).send({ rating: 3, comment: "a".repeat(1001) }).expect(400);
    await api.put(path).set("Cookie", first).send({ rating: 5, comment: "Great!" }).expect(200);
    await api.put(path).set("Cookie", second).send({ rating: 1 }).expect(200);
    await api.put(path).set("Cookie", first).send({ rating: 3, comment: "Needs salt" }).expect(200);
    const { body } = await api.get(path).set("Cookie", second).expect(200);
    expect(body).toMatchObject({ count: 2, average: 2, mine: { rating: 1, comment: "" } });
    expect(body.comments).toEqual([{ author: "First Cook", text: "Needs salt", updatedAt: expect.any(String) }]);
    const removed = await api.delete(path).set("Cookie", second).expect(200);
    expect(removed.body).toMatchObject({ count: 1, average: 3, mine: null });
  } finally {
    await pool.end();
  }
});
