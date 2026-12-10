import { useId } from "react";

function sourceLabel(source) {
  if (!source) return "Unknown";
  return source.charAt(0).toUpperCase() + source.slice(1);
}

function scopeLabel(scope) {
  if (!scope) return "Personal";
  return scope.charAt(0).toUpperCase() + scope.slice(1);
}

export function RecipeCard({ recipe, onCopy, copyStatus = "idle" }) {
  const id = useId();
  const ingredients = recipe.ingredients ?? [];
  const instructions = recipe.instructions ?? [];
  const viewCount = recipe.viewCount ?? 0;

  return (
    <article aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{recipe.name}</h2>

      <dl>
        <div>
          <dt>Preparation time</dt>
          <dd>{recipe.prepMinutes} minutes</dd>
        </div>
        <div>
          <dt>Cooking time</dt>
          <dd>{recipe.cookMinutes} minutes</dd>
        </div>
        <div>
          <dt>Servings</dt>
          <dd>{recipe.servings}</dd>
        </div>
      </dl>

      <section aria-labelledby={`${id}-ingredients`}>
        <h3 id={`${id}-ingredients`}>Ingredients</h3>
        <ul>
          {ingredients.map((ingredient, index) => (
            <li key={`${ingredient.name}-${index}`}>
              {ingredient.quantity} {ingredient.name}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby={`${id}-instructions`}>
        <h3 id={`${id}-instructions`}>Instructions</h3>
        <ol>
          {instructions.map((instruction, index) => (
            <li key={`${instruction}-${index}`}>{instruction}</li>
          ))}
        </ol>
      </section>

      {recipe.notes ? (
        <section aria-labelledby={`${id}-notes`}>
          <h3 id={`${id}-notes`}>Notes</h3>
          <p>{recipe.notes}</p>
        </section>
      ) : null}

      <p>Source: {sourceLabel(recipe.source)}</p>
      <p>Scope: {scopeLabel(recipe.scope)}</p>
      <p>Viewed {viewCount} time{viewCount === 1 ? "" : "s"}</p>
      {recipe.scope === "shared" && onCopy ? (
        <>
          <button
            type="button"
            onClick={() => onCopy(recipe.id)}
            disabled={copyStatus === "loading"}
          >
            {copyStatus === "loading" ? "Saving…" : "Save to My Recipes"}
          </button>
          {copyStatus === "saved" ? <p role="status">Saved to My Recipes.</p> : null}
          {copyStatus === "error" ? <p role="alert">Couldn&apos;t save this recipe. Please try again.</p> : null}
        </>
      ) : null}
    </article>
  );
}
