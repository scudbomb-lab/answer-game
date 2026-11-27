# Answer Game

A cute, playful question game with a bunny, a runaway No, editable questions, confetti and optional synthesized sounds. This is a lighthearted gag, not a real consent or voting tool. The exit and question editor always remain usable.

Open `index.html` in a modern browser, or run `python -m http.server 8000` here and visit http://localhost:8000. There is no build step, account or backend. Click **Your question** to edit the question and labels. Questions and sound preference save locally when browser storage is available.

The No is an intentionally unactivatable decoy: it dodges the pointer and touch, and keyboard activation cannot submit an answer. Press Yes for a celebration. Sound starts only after a user gesture and can be muted. Reduced-motion preferences shorten effects.

Share links encode the question and labels in the URL fragment. They work after these static files are published to a reachable web host. Local/file URLs cannot be shared with other devices; the game explains this instead of copying an unusable link. Link content is rendered as plain text. Do not put private information in a link.

Run `npm run check` for the JavaScript syntax check. Deploy only `index.html`, `styles.css`, and `app.js`; do not copy unrelated files from the original project folder.
