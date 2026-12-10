# Cooking Saver

Cooking Saver is a React and Express recipe application built for SI 212. It searches a
persistent recipe collection and begins with ten starter recipes.

## Round 1 · Community feedback

Open **Recipes** and select **Feedback** on a recipe to see its average rating,
rating count, and comments. Sign in to add, update, or remove your own review.

## Round 2 · AI recipe revisions

Shared recipes with at least 11 ratings and an average below 3 stars can generate a
proposal based on comments. As the owner, open **AI revision drafts** on **Recipes**
to compare the original and proposed recipes, read the explanation, and publish or discard.
See [DEPLOY.md](DEPLOY.md) for model configuration.

## Monthly owner feedback

On **Recipes**, open **Monthly feedback reports** to review pros and cons
for each shared recipe and the number of distinct users who mentioned each theme.
Reports cover the previous calendar month in Eastern time, based on the latest
saved comments at report time, and are available to the owner.

## Catalog and bookmarks

All signed-in users can browse the recipe catalog. **Save to My List** bookmarks the
shared recipe. Existing private recipes remain private until their creator explicitly shares them.

Run `npm ci`, `npm test`, and `npm run build` to verify the project.

## Local development

1. In an ignored `.env`, configure `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `OWNER_EMAIL`, and
   `FRONTEND_ORIGIN`, and set `NODE_ENV=development`. Then run `npm start` in one terminal.
2. Run `npm run dev` in a second terminal.
3. Open the Vite URL shown in the second terminal. Vite proxies `/api` requests to the Node
   service on `http://localhost:3000`, so no separate API base URL is needed.

Deployment settings, Neon database setup, Google OAuth origins, and Render rollback steps are
documented in [DEPLOY.md](DEPLOY.md).
