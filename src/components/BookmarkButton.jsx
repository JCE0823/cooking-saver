import { useState } from "react";
import { saveBookmark } from "../api.js";

export function BookmarkButton({ recipeId }) {
  const [status, setStatus] = useState("idle");
  async function save() {
    setStatus("saving");
    try {
      await saveBookmark(recipeId);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }
  return (
    <>
      <button type="button" disabled={status === "saving" || status === "saved"} onClick={save}>
        {status === "saved" ? "Saved to My List" : status === "saving" ? "Saving…" : "Save to My List"}
      </button>
      {status === "error" && <p role="alert">Couldn’t save the recipe. Try again.</p>}
    </>
  );
}
