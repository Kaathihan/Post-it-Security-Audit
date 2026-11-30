// Authorization is decided by the server-side session only. The readable
// "userid" cookie is a UI hint for the Vue client and is never trusted here.
function requireAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) return next();
  return res.status(401).json({ error: 'Log in first' });
}

// For routes like /profile/:id that only the account owner may see
function requireSelf(req, res, next) {
  if (String(req.user.userId) === String(req.params.id)) return next();
  return res.status(403).json({ error: 'Not your profile' });
}

module.exports = { requireAuth, requireSelf };
