import express from "express";

export function createFeedbackRouter(pool, onChange) {
  const router = express.Router();

  router.param("recipeId", (request, response, next, value) => {
    const id = Number(value);
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(id)) {
      return response.status(400).json({ error: "invalid_recipe_id" });
    }
    request.feedbackRecipeId = id;
    return next();
  });

  async function sendFeedback(request, response) {
    const { rows } = await pool.query(
      `SELECT review.rating, review.comment, review.updated_at,
              review.user_id = $2 AS mine, users.display_name
       FROM recipes
       LEFT JOIN recipe_reviews AS review ON review.recipe_id = recipes.id
       LEFT JOIN users ON users.id = review.user_id
       WHERE recipes.id = $1 AND recipes.owner_user_id IS NULL
       ORDER BY review.updated_at DESC, review.user_id`,
      [request.feedbackRecipeId, request.user.id]
    );
    if (!rows.length) return response.status(404).json({ error: "recipe_not_found" });
    const reviews = rows.filter((row) => row.rating !== null);
    const own = reviews.find((row) => row.mine);
    return response.json({
      count: reviews.length,
      average: reviews.length
        ? reviews.reduce((sum, row) => sum + row.rating, 0) / reviews.length
        : null,
      mine: own ? { rating: own.rating, comment: own.comment } : null,
      comments: reviews.filter((row) => row.comment).map((row) => ({
        author: row.display_name,
        text: row.comment,
        updatedAt: row.updated_at
      }))
    });
  }

  router.get("/:recipeId/feedback", sendFeedback);
  router.put("/:recipeId/feedback", async (request, response) => {
    const { rating, comment = "" } = request.body ?? {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5
      || typeof comment !== "string" || comment.length > 1000 || comment.includes("\0")) {
      return response.status(400).json({ error: "invalid_feedback" });
    }
    await pool.query(
      `INSERT INTO recipe_reviews (recipe_id, user_id, rating, comment)
       SELECT id, $2::bigint, $3::integer, $4::text
       FROM recipes WHERE id = $1 AND owner_user_id IS NULL
       ON CONFLICT (recipe_id, user_id) DO UPDATE
       SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, updated_at = CURRENT_TIMESTAMP`,
      [request.feedbackRecipeId, request.user.id, rating, comment.trim()]
    );
    void onChange?.();
    return sendFeedback(request, response);
  });

  router.delete("/:recipeId/feedback", async (request, response) => {
    await pool.query(
      `DELETE FROM recipe_reviews WHERE recipe_id = $1 AND user_id = $2
       AND recipe_id IN (SELECT id FROM recipes WHERE id = $1 AND owner_user_id IS NULL)`,
      [request.feedbackRecipeId, request.user.id]
    );
    void onChange?.();
    return sendFeedback(request, response);
  });

  return router;
}
