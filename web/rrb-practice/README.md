# RRB Practice 50

An English and Telugu practice site with three original sample questions, worked solutions, a preview gallery and a consent-based interest form. The form writes to a local database during development. No subscriber records, paid PDF, checkout or automated delivery are included.

## Local development

Use Node 24 and npm from this directory. Use a fresh local database. No hosted credentials are needed.

```sh
npm install
npm run db:local
npm run dev
```

Open the localhost URL printed by Vite. Use `npm run typecheck` and `npm run build` for verification. The app uses React, Vinext, Cloudflare Workers and D1. The placeholder database ID is for local development. Supply your own binding before deployment and keep local database files private.
