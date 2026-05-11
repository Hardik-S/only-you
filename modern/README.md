# Modern surface: `modern/`

## Legacy path preserved
- Original repo: `Hardik-S/only-you` (legacy static Bumble-lite web app).
- Core preserved behaviors:
  - Two fixed users with password checks (`hardik / iloveananya`, `ananya / ilovehardik`).
  - Session persistence through local storage.
  - Right-swipe like + up-swipe super-like gesture model.
  - Photo loading from GitHub repository contents + local fallback.
  - Photo upload path to GitHub API when token configured; local browser fallback when not.
  - Repo owner/repo/token settings surface.

## Extension added in `modern/`
- Added dashboard metrics:
  - Deck progress, seen count, likes, super-likes, and upload count.
- Added activity log with recent actions and one-click export of a session snapshot.
- Added local/GitHub note stream for partner context.
- Added explicit keyboard controls and clearer gesture cues.
- Added cleaner, glassmorphism-style UI with stronger contrast and split-content layout.

## File map
- `modern/index.html` - new UI shell and control bindings.
- `modern/styles.css` - new visual system (modern typography, gradients, motion).
- `modern/app.js` - modernized app logic built from legacy behavior.
- `modern/README.md` - this note.

## Rejected alternatives
- Rewriting entire app stack (kept existing plain JS/DOM to avoid breakage).
- Creating a React/Vite rewrite (rejected to preserve existing static deployment simplicity and reduce migration risk).

## Verified behavior
- Existing legacy behavior remains available in root files.
- New surface uses only additive path and does not alter historical route files.

## Run metadata (this automation run)
- Branch: `legacy-rebuild/only-you-20260511-024130`
- Path: `modern/`
