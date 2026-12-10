import { useState } from "react";
import { listMonthlyFeedback } from "../api.js";

function ThemeList({ kind, themes }) {
  const items = themes.filter((theme) => theme.kind === kind);
  return (
    <>
      <h4>{kind === "pro" ? "Pros" : "Cons"}</h4>
      {items.length ? (
        <ul>{items.map(({ label, count }) => (
          <li key={label}>{label} · {count} {count === 1 ? "user" : "users"}</li>
        ))}</ul>
      ) : <p>No themes reported.</p>}
    </>
  );
}

export function MonthlyFeedbackPanel() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function refresh() {
    setBusy(true);
    setError("");
    try {
      setData(await listMonthlyFeedback());
    } catch {
      setError("Couldn’t load monthly reports. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Monthly feedback reports">
      <button type="button" aria-expanded={open} onClick={() => {
        setOpen(!open);
        if (!open && !busy) refresh();
      }}>Monthly feedback reports</button>
      {open && (
        <>
          <button type="button" disabled={busy} onClick={refresh}>Refresh reports</button>
          {busy && <p role="status">Loading reports…</p>}
          {error && <p role="alert">{error}</p>}
          {data && !data.configured && <p>Monthly summaries require an AI model to be configured.</p>}
          {data?.reports.length === 0 && <p>No monthly reports yet.</p>}
          {data?.reports.map(({ month, status, recipes }) => (
            <details key={month}>
              <summary>{month} · {status === "ready" ? "Ready" : status === "failed" ? "Waiting to retry" : "Generating"}</summary>
              {status === "ready" && (recipes.length ? recipes.map(({ recipe, commenters, themes }, index) => (
                <section key={index} aria-label={recipe}>
                  <h3>{recipe}</h3>
                  <p>{commenters} {commenters === 1 ? "commenter" : "commenters"}</p>
                  {commenters > 0 && <><ThemeList kind="pro" themes={themes} /><ThemeList kind="con" themes={themes} /></>}
                </section>
              )) : <p>No shared recipes.</p>)}
            </details>
          ))}
        </>
      )}
    </section>
  );
}
