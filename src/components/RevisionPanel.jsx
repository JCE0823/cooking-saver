import { useState } from "react";
import { actOnRevision, listRevisions } from "../api.js";
import { RecipeCard } from "./RecipeCard.jsx";

export function RevisionPanel({ onPublished }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function refresh(job, action) {
    setBusy(true);
    setError("");
    try {
      if (job) {
        await actOnRevision(job.id, action);
        if (action === "publish") await onPublished();
      }
      setData(await listRevisions());
    } catch {
      setError("Couldn’t complete that request. Refresh to check the draft status.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="AI recipe drafts">
      <button type="button" aria-expanded={open} onClick={() => {
        setOpen(!open);
        if (!open && !busy) refresh();
      }}>AI revision drafts</button>
      {open && (
        <>
          <button type="button" disabled={busy} onClick={() => refresh()}>Refresh drafts</button>
          {busy && <p role="status">Checking drafts…</p>}
          {error && <p role="alert">{error}</p>}
          {data && !data.configured && <p>AI generation is unavailable until a model is configured.</p>}
          {data?.jobs.length === 0 && <p>No revision drafts yet.</p>}
          {data?.jobs.map((job) => (
            <section key={job.id} aria-label={`Revision for ${job.name}`}>
              <h2>{job.name}</h2>
              <p>Status: {job.status}</p>
              {job.status === "failed" && (
                <button type="button" disabled={busy || !data.configured}
                  onClick={() => refresh(job, "retry")}>Retry generation</button>
              )}
              {job.status === "ready" && (
                <>
                  <p>{job.explanation}</p>
                  <details><summary>Current recipe</summary><RecipeCard recipe={job.original} /></details>
                  <details><summary>Proposed recipe</summary><RecipeCard recipe={job.proposal} /></details>
                  <button type="button" disabled={busy} onClick={() => refresh(job, "publish")}>
                    Publish revision
                  </button>
                  <button type="button" disabled={busy} onClick={() => refresh(job, "discard")}>
                    Discard draft
                  </button>
                </>
              )}
            </section>
          ))}
        </>
      )}
    </section>
  );
}
