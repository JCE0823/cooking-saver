# AI Recipe Revisions Implementation Plan

**Goal:** Draft improvements for poorly rated shared recipes and let the owner decide what goes live.

**Architecture:** A PostgreSQL job stores the source recipe version and a leased generation attempt. A background poller finds qualifying recipes. An owner-only route exposes jobs and publishes through the same transaction as the recipe update.

**Tech Stack:** PostgreSQL, Express, React, OpenAI-compatible API, Vitest.

**Spec:** docs/superpowers/specs/2026-12-09-ai-recipe-revisions-design.md

- [ ] Add migration 005 with one job per recipe and version, state, lease token, lease expiration, draft, and explanation. Update database test fixtures.
- [ ] Implement eligibility as COUNT >= 11 and SUM(rating) < 3 * COUNT. Insert with ON CONFLICT DO NOTHING and claim with a guarded update. Recheck source version and eligibility on claim. Recover expired leases and only persist results from the active lease.
- [ ] Use the existing UMGPT client conventions and validate the returned recipe with recipeInputSchema. Keep model credentials server-side, constrain request size and time, and treat comments as data.
- [ ] Add owner-only list, retry, discard, and publish operations. Publish under a row lock and check the source version in the same transaction as updating the recipe and closing the job.
- [ ] Add the owner draft panel to Shared Recipes with current recipe, proposed recipe, explanation, and action states. Document configuration and verify build, eligibility, failure, and approval.
