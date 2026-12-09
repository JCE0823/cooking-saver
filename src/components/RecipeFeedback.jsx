import { useState } from "react";
import { getFeedback, removeFeedback, saveFeedback } from "../api.js";

export function RecipeFeedback({ recipeId }) {
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [rating, setRating] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action, failureMessage) {
    setBusy(true);
    setError("");
    try {
      const result = await action();
      setFeedback(result);
      setRating(result.mine?.rating ?? "");
      setComment(result.mine?.comment ?? "");
    } catch {
      setError(failureMessage);
    } finally {
      setBusy(false);
    }
  }

  function load() {
    return run(() => getFeedback(recipeId), "Couldn’t load feedback. Please try again.");
  }

  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => {
        setOpen(!open);
        if (!open && !feedback && !busy) load();
      }}>Feedback</button>
      {open && (
        <div>
          {error && <p role="alert">{error}</p>}
          {!feedback && busy && <p role="status">Loading feedback…</p>}
          {!feedback && error && <button type="button" onClick={load}>Retry feedback</button>}
          {feedback && (
            <>
              <p role="status">{feedback.count
                ? `${feedback.average.toFixed(1)} out of 5 · ${feedback.count} ${feedback.count === 1 ? "rating" : "ratings"}`
                : "No ratings yet."}</p>
              {feedback.comments.length > 0 && (
                <ul aria-label="Recipe comments">
                  {feedback.comments.map(({ author, text, updatedAt }, index) => (
                    <li key={`${updatedAt}-${index}`}><strong>{author}</strong><p>{text}</p></li>
                  ))}
                </ul>
              )}
              <form onSubmit={(event) => {
                event.preventDefault();
                run(() => saveFeedback(recipeId, { rating: Number(rating), comment }),
                  "Couldn’t save your review. Please try again.");
              }}>
                <fieldset disabled={busy}>
                  <legend>Your review</legend>
                  <label>Stars
                    <select required value={rating} onChange={(event) => setRating(event.target.value)}>
                      <option value="">Choose a rating</option>
                      {[1, 2, 3, 4, 5].map((stars) => <option key={stars} value={stars}>{stars}</option>)}
                    </select>
                  </label>
                  <label>Comment (optional)
                    <textarea maxLength={1000} value={comment} onChange={(event) => setComment(event.target.value)} />
                  </label>
                  <p>Signed-in users can see your comment and display name.</p>
                  <button type="submit">Save review</button>
                  {feedback.mine && (
                    <button type="button" onClick={() => run(() => removeFeedback(recipeId),
                      "Couldn’t remove your review. Please try again.")}>Remove my review</button>
                  )}
                </fieldset>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
