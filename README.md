# My 2026, Unwrapped

Six prompts turn your highlights, little victories and soundtrack into a swipeable 2026 story and downloadable image.

## Run locally

Use Node 24 and current Netlify CLI (tested with 27.22.0). In one terminal:

```sh
npm ci
npm run build
netlify dev --offline
```

In a second terminal, run `netlify database migrations apply`. Open the URL printed by Netlify Dev. Rebuild after front-end edits. Offline mode uses the handcrafted fallback and local Netlify Database. The AI path runs on Netlify after a production deploy, with the project’s injected Gateway credentials; never put keys into frontend code.

`npm run check` runs typecheck, unit tests and build. With the site running, pass its URL to `node scripts/smoke.mjs <url>` to exercise validation, generation, publishing, wall listing, view counts and removal. Add `--require-ai` when checking production Gateway inference.

## Publishing and limits

Answers are sent to the Gateway when generating an AI story. The app stores only stories you publish; even unlisted stories can be opened by anyone with the URL. The wall is opt-in. The browser that published a recap retains its removal key locally; clearing browser storage loses that key. Netlify Database also tracks daily limits keyed by hashed IP (six AI attempts and five publishes per IP per day, with 200 AI attempts per site per day).

## Netlify Unwrapped submission

- **App name:** My 2026, Unwrapped
- **Track:** Track 2
- **Theme:** Year in review
- **Featured primitive:** Netlify AI Gateway (also uses Netlify Database)
- **Live URL:** https://year-wrapped.netlify.app/
- **Netlify team slug:** sandinegera62
- **Teammates:** None (solo)
- **Description:** My 2026, Unwrapped turns six quick prompts into a swipeable personal yearbook. Netlify AI Gateway writes a year persona, a one-line poem, and a 2027 intention from your own memories. Download a recap card, or publish a link and optionally add it to the community wall. Netlify Database powers the share links, wall, view counts, and daily usage limits. No sign-in is required; “Try an example” opens a full recap in one click.
