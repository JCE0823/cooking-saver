import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRecipe, listBookmarks, removeBookmark } from "../api.js";
import { RecipeCard } from "../components/RecipeCard.jsx";

function SavedRecipe({ entry, onRemoved }) {
  const [recipe, setRecipe] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function act(remove) {
    setBusy(true);
    setError("");
    try {
      if (remove) {
        await removeBookmark(entry.id);
        onRemoved(entry.id);
      } else {
        setRecipe(await getRecipe(entry.id));
      }
    } catch {
      setError("Couldn’t complete that request. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <li>
      <h2>{entry.name}</h2>
      <button type="button" disabled={busy} onClick={() => recipe ? setRecipe(null) : act(false)}>
        {recipe ? "Hide recipe" : "View recipe"}
      </button>
      <button type="button" disabled={busy} onClick={() => act(true)}>Remove from My List</button>
      {error && <p role="alert">{error}</p>}
      {recipe && <RecipeCard recipe={recipe} />}
    </li>
  );
}

export function SavedRecipesPage() {
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setError(false);
    listBookmarks()
      .then((rows) => { if (active) setEntries(rows); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [retry]);

  return (
    <section aria-labelledby="saved-recipes-heading">
      <h1 id="saved-recipes-heading">My List</h1>
      <p>Your saved recipes are private to your account.</p>
      {error && <div role="alert">Couldn’t load your list. <button type="button" onClick={() => setRetry(retry + 1)}>Retry</button></div>}
      {!error && !entries && <p role="status">Loading your list…</p>}
      {entries?.length === 0 && <p>No saved recipes yet. <Link to="/">Browse recipes</Link></p>}
      {!!entries?.length && <ul>{entries.map((entry) => (
        <SavedRecipe key={entry.id} entry={entry}
          onRemoved={(id) => setEntries((list) => list.filter((item) => item.id !== id))} />
      ))}</ul>}
      <Link to="/private-recipes">Previously created private recipes</Link>
    </section>
  );
}
