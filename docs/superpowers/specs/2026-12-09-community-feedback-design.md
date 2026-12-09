# Community feedback for Shared Recipes

## What changes

On Shared Recipes, each recipe has a Feedback control. Signed-in users can see the average star rating, rating count, and comments with the authors' display names. A recipe with zero ratings shows “No ratings yet.” The signed-in user can add, update, or remove their own review. A review requires an integer rating from 1 to 5 and accepts an optional plain-text comment up to 1,000 characters.

## Data and access

Store one review per recipe and user in PostgreSQL, enforced by a composite primary key. Store the rating, comment, and timestamps. Deleting a user or recipe removes associated reviews. The existing session middleware supplies the reviewer identity. The server restricts reads and writes to shared recipes, derives author names from users' profiles, and never returns email addresses or account IDs to other reviewers. Render comments as plain text.

## Interaction

Load feedback when a user opens it. After a successful update or removal, refresh the summary and comments directly from the server. Keep form values available on failure and show a retryable message. A comment is optional, and a rating without a comment still contributes to the average.

## Verification

Check that two users can submit separate reviews, one user can update their review without increasing the count, and deleting their review updates the average. Check that signed-out users cannot read or write reviews, personal recipes reject feedback access, invalid ratings and oversized comments are rejected, and API responses omit email addresses. Verify the Shared Recipes page and production build. Track existing CI failures separately from this round.

AI revision drafts and monthly reporting are separate features. This round supplies the reviews they can use later.
