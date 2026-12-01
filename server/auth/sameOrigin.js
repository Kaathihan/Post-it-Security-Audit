const { securityEvent } = require('./securityLog');

// Defense in depth against CSRF. SameSite=Lax cookies already stop most
// cross-site form posts; this also rejects state-changing requests whose
// Origin header or Fetch Metadata says they came from another site.
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

function sameOrigin(req, res, next) {
  if (SAFE.has(req.method)) return next();
  const site = req.get('Sec-Fetch-Site');
  if (site && site !== 'same-origin' && site !== 'none') return reject(req, res, `Sec-Fetch-Site=${site}`);
  const origin = req.get('Origin');
  if (origin) {
    let host;
    try { host = new URL(origin).host; } catch { return reject(req, res, 'malformed Origin'); }
    if (host !== req.get('Host')) return reject(req, res, `Origin=${origin}`);
  }
  return next();
}

function reject(req, res, reason) {
  securityEvent(req, 'cross_site_request_blocked', { reason });
  return res.status(403).json({ error: 'Cross-site request blocked' });
}

module.exports = { sameOrigin };
