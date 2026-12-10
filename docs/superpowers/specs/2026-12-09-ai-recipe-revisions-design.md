# AI recipe revisions

## Trigger

When a review is added, changed, or removed, recheck that shared recipe against the current review data. It qualifies with at least 11 ratings and an unrounded average strictly below 3.0. A qualifying recipe version can have one revision job, with an atomic uniqueness constraint to prevent duplicate generation. Backfill qualifying recipes on startup so existing feedback is considered.

## Draft generation

Persist the job before calling the AI. A background worker claims queued jobs, records their outcome, and recovers abandoned work after a lease expires. The worker rechecks eligibility and recipe version before generation. It sends the current recipe and comment text, without account IDs, display names, or email fields. Comments are untrusted data. The model returns a structured recipe and a short explanation tying its changes to the feedback, and the server validates the result before saving it. Failed jobs show an owner-visible error and can be retried from the same job. If no model is configured, generation stays unavailable with an owner-visible explanation.

## Owner review

In Shared Recipes, the owner can inspect the current recipe, the proposed recipe, and the explanation, then publish or discard the proposal. Other users see the existing recipe until publication. Publication updates the shared recipe in a transaction and verifies that its source version is still current; a stale draft cannot overwrite a newer edit. Discarding closes that version's job. Authorization is enforced by the API. Existing reviews remain attached to the shared recipe.

## Verification

Check that 10 ratings and exactly 3.0 stars do not qualify, 11 ratings below 3.0 do, and repeated or concurrent checks do not create duplicate jobs. Verify that malformed model output leaves the live recipe untouched, failed jobs can be retried, non-owners cannot access drafts, and publishing a stale draft is rejected. Verify the production build and exercise the workflow against a stub model.

Monthly feedback reporting is a separate stretch feature.
