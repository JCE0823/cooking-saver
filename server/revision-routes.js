import express from "express";

export function createRevisionRouter({ pool, repository, worker, configured }) {
  const router = express.Router();
  router.use((request, response, next) => {
    if (request.user.role !== "owner") {
      return response.status(403).json({ error: "owner_required" });
    }
    return next();
  });

  router.get("/", async (_request, response) => {
    const { rows } = await pool.query(`
      SELECT job.id, recipes.name, job.status, job.original, job.proposal, job.explanation
      FROM recipe_revisions AS job JOIN recipes ON recipes.id = job.recipe_id
      WHERE job.status IN ('queued', 'working', 'failed', 'ready', 'stale')
      AND job.source_version = recipes.updated_at ORDER BY job.id DESC
    `);
    response.json({ configured, jobs: rows });
  });

  router.post("/:id/:action", async (request, response) => {
    const { id, action } = request.params;
    if (!/^[1-9]\d{0,15}$/.test(id)) {
      return response.status(400).json({ error: "invalid_revision_id" });
    }
    if (action === "publish") {
      const recipe = await repository.publishRevision(id);
      if (recipe) return response.json(recipe);
    } else if (action === "discard" || action === "retry") {
      const status = action === "discard" ? "discarded" : "queued";
      const { rowCount } = await pool.query(`
        UPDATE recipe_revisions SET status = $2
        WHERE id = $1 AND status = $3
      `, [id, status, action === "discard" ? "ready" : "failed"]);
      if (rowCount) {
        if (action === "retry") void worker.wake();
        return response.status(204).end();
      }
    } else {
      return response.status(404).json({ error: "not_found" });
    }
    return response.status(409).json({ error: "revision_not_available" });
  });

  return router;
}
