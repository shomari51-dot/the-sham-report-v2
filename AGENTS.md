# The Sham Report: notes for agents

- Vercel publishes `main`. Work on a branch and wait for Sham's approval before merging.
- Story pages are `.html` files in the repo root. List each one in `js/concept3-data.js` (`stories`, newest first, next `seq`).
- For a story tied to an event, set `"expires": "YYYY-MM-DD"` (the event's last day). It leaves the homepage and the top of News after that date.
- The homepage lead is `#lead-hero` in `index.html`. Update its `data-expires` too.
- Upcoming tournaments go in `js/concept3-events.js` with `date`, `endDate` and `verifiedAt`. Use the room's official schedule. Never invent a score.
- After changing story data, run `node scripts/build-site.js` (article pages, sitemap, RSS), then `npm test`. Bump the `?v=` on any CSS or JS file you change.
