# Security Policy: Post-It

## Reporting a vulnerability

Please **don't open a public issue** for security problems. Use GitHub's private reporting instead:
[**Report a vulnerability**](https://github.com/Kaathihan/Web-App-Development/security/advisories/new).
I'll acknowledge within 5 business days and keep you updated until it's fixed. Credit is given unless you prefer otherwise.

## Supported versions

Only the latest commit on `main` (v2, the security-hardened version) is supported. The original 2022 course version is kept in history for reference only.

## Threat model (summary)

| Asset | Threat | Control |
| --- | --- | --- |
| User accounts | Credential stuffing / brute force | 20 attempts per 15 min per IP on login and register (plus a 600-request general API budget); bcrypt (work factor 12); generic login errors |
| Sessions | Hijacking, fixation, forgery | Random 32+ char `SESSION_SECRET` (required in production); `HttpOnly`, `SameSite=Lax`, `Secure` in production; session ID regenerated on login; server-side store in MongoDB with 7-day TTL |
| Posts | Broken access control (IDOR), spoofing | Every write requires a session; delete checks ownership; author and owner come from the session, never the request body |
| User data | Excessive data exposure | Public fields only; password hashes never leave the server; email visible only to its owner |
| Requests | CSRF | `SameSite=Lax` cookies **plus** an `Origin` / `Sec-Fetch-Site` check on every state-changing request |
| Database | NoSQL operator injection | Type checks on all inputs; Mongoose `sanitizeFilter` turns `$ne`/`$gt`... in filters into literals |
| Availability | ReDoS, request floods | Linear-time validators with length caps (the old email regex was exponential); per-IP rate limits on every API route |
| Browser | XSS, clickjacking | Vue escapes output (no `v-html`); Helmet with a strict CSP (`script-src 'self'`), `frame-ancestors`, `nosniff`; no third-party scripts |
| Infrastructure | Lateral movement, data theft | Non-root container, read-only filesystem, all capabilities dropped, `no-new-privileges`; MongoDB auth on, no published port, app uses a `readWrite` user scoped to its own database |
| Supply chain | Vulnerable or tampered packages | Client build moved from the unmaintained Vue CLI/webpack 4 toolchain to Vite (19 tooling advisories gone, 900+ fewer packages); `npm audit` gates CI for the server and the whole client tree; base images pinned by digest; Actions pinned by commit SHA; Dependabot keeps all of them current |
| Detection | Attacks going unnoticed | Structured `type: security` log events for failed logins, rate limiting, blocked cross-site requests and forbidden access |

## Tests

`server/test/api.test.js` has 15 security regression tests (IDOR, data exposure, cookie flags, CSRF, NoSQL injection, ReDoS, rate limiting, session store...). They run against a real MongoDB in CI on every push, along with CodeQL (`security-extended`), the dependency audits, and a smoke test of the hardened Docker Compose stack.

## Deployment notes

- Run behind a TLS-terminating reverse proxy and set `NODE_ENV=production`; the app then requires `SESSION_SECRET` and marks cookies `Secure`.
- Generate secrets with `./scripts/make-env.sh`; never commit `.env`.
- Registering with an email that already exists returns a distinct error. That's a deliberate usability trade-off; the rate limit keeps enumeration slow.

## Automated checks on this repository

- Secret scanning with push protection, plus private vulnerability reporting
- Dependabot alerts, malware alerts and security update PRs for npm, Docker, Docker Compose and GitHub Actions
- CodeQL code scanning (JavaScript and workflow files), weekly and on every push
