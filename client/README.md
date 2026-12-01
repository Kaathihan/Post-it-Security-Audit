# Post-It client

Vue 3 front end, built with [Vite](https://vite.dev).

```bash
npm ci
npm run dev       # dev server; API calls are proxied to the Express server on :3000
npm run build     # production build into dist/ (served by ../server)
```

Set `VITE_API_URL` only if the API is on a different origin than the client (it normally isn't).
See the [main README](../README.md) for the full stack and [SECURITY.md](../SECURITY.md) for how it's secured.
