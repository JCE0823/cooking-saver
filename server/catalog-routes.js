import express from "express";

export function createCatalogRouter(pool) {
  const router = express.Router();
  router.param("recipeId", (request, response, next, value) => {
    const id = Number(value);
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id)) {
      return response.status(400).json({ error: "invalid_recipe_id" });
    }
    request.catalogRecipeId = id;
    return next();
  });

  router.get("/bookmarks", async (request, response) => {
    const { rows } = await pool.query(`
      SELECT recipes.id, recipes.name FROM recipe_bookmarks
      JOIN recipes ON recipes.id = recipe_bookmarks.recipe_id
      WHERE recipe_bookmarks.user_id = $1 AND recipes.owner_user_id IS NULL
      ORDER BY recipes.name, recipes.id
    `, [request.user.id]);
    response.json(rows.map(({ id, name }) => ({ id: Number(id), name })));
  });

  router.put("/bookmarks/:recipeId", async (request, response) => {
    const id = request.catalogRecipeId;
    const { rows } = await pool.query(`
      INSERT INTO recipe_bookmarks (user_id, recipe_id)
      SELECT $1::bigint, recipes.id FROM recipes WHERE id = $2 AND owner_user_id IS NULL
      ON CONFLICT (user_id, recipe_id) DO NOTHING RETURNING recipe_id
    `, [request.user.id, id]);
    if (!rows.length) {
      const bookmark = await pool.query(
        "SELECT 1 FROM recipe_bookmarks WHERE user_id = $1 AND recipe_id = $2",
        [request.user.id, id]
      );
      if (!bookmark.rows.length) return response.status(404).json({ error: "recipe_not_found" });
    }
    return response.status(204).end();
  });

  router.delete("/bookmarks/:recipeId", async (request, response) => {
    await pool.query("DELETE FROM recipe_bookmarks WHERE user_id = $1 AND recipe_id = $2",
      [request.user.id, request.catalogRecipeId]);
    return response.status(204).end();
  });

  router.post("/legacy-recipes/:recipeId/share", async (request, response) => {
    const { rows } = await pool.query(`
      UPDATE recipes SET owner_user_id = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND owner_user_id = $2 RETURNING id
    `, [request.catalogRecipeId, request.user.id]);
    if (!rows.length) return response.status(404).json({ error: "recipe_not_found" });
    return response.status(204).end();
  });
  return router;
}
