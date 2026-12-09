# Community Feedback Implementation Plan

**Goal:** Let signed-in users rate and comment on shared recipes.

**Architecture:** PostgreSQL enforces one review per user and recipe. A session-protected Express router exposes feedback, and a React panel loads it on demand on Shared Recipes.

**Tech Stack:** PostgreSQL, Express, React, Vitest.

**Spec:** docs/superpowers/specs/2026-12-09-community-feedback-design.md

## Tasks

- [ ] Add migration 004 for recipe reviews with cascading foreign keys, a composite primary key, and rating and comment constraints.
- [ ] Mount GET, PUT, and DELETE under /api/shared-recipes/:id/feedback after session authentication. Check recipe visibility in SQL, use the session user as the review key, and return average, count, viewer review, and comments with display names only. Upsert using ON CONFLICT and return 404 for non-shared recipes.
- [ ] Add API client methods and a lazy-loaded Feedback panel to each shared recipe. Show rating and comment form, load and retry states, summary, and remove control. Preserve input on write failure.
- [ ] Verify review lifecycle, authorization, visibility, and validation with tests. Run the build and existing suite and identify baseline failures separately.
- [ ] Update the README with where to find feedback, then commit the implementation after this plan.
