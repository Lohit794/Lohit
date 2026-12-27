# Wavehop

A one-to-one WebRTC video chat prototype for adults. Includes random matching, invitation rooms, text chat, language selection, blocking and reporting. See [lib/match.ts](lib/match.ts) for signalling and [lib/call.ts](lib/call.ts) for the browser connection. Test with consenting adults on localhost. Age confirmation is self-reported. Reports have no staffed review queue in this source distribution. Some networks will need a TURN relay.

## Local development

Use Node 24 and npm from this directory. Use a fresh local database. No hosted credentials are needed.

```sh
npm install
npm run db:local
npm run dev
```

Open the localhost URL printed by Vite. Use `npm run typecheck` and `npm run build` for verification. The app uses React, Vinext, Cloudflare Workers and D1. The placeholder database ID is for local development. Supply your own binding before deployment and keep local database files private.
