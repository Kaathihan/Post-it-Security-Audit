// Structured security events (OWASP A09: logging & monitoring failures).
// One JSON line per event so a log pipeline can alert on spikes. Never log
// passwords, session ids or full request bodies.
function securityEvent(req, event, details = {}) {
  console.warn(JSON.stringify({
    type: 'security',
    event,
    at: new Date().toISOString(),
    ip: req.ip,
    method: req.method,
    path: req.originalUrl,
    user: req.user ? String(req.user.userId) : undefined,
    ...details,
  }));
}

module.exports = { securityEvent };
