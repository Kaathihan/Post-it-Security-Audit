const express = require('express');
const path = require('path');
const session = require('express-session');
const passport = require('passport');
const helmet = require('helmet');
const mongoose = require('mongoose');
const MongoStore = require('connect-mongo');
const rateLimit = require('express-rate-limit');

const { getUsers, getUserById, createUser, loginUser, logoutUser } = require('./controllers/userController');
const { getPosts, createPost, getPostsByUser, deletePost, updatePost } = require('./controllers/postController');
const { requireAuth, requireSelf } = require('./auth/guards');
const { sameOrigin } = require('./auth/sameOrigin');
const { securityEvent } = require('./auth/securityLog');

const isProd = process.env.NODE_ENV === 'production';

function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (isProd) throw new Error('SESSION_SECRET must be set (32+ characters) in production');
  console.warn('SESSION_SECRET not set: using a random per-process secret (sessions reset on restart).');
  return require('crypto').randomBytes(32).toString('hex');
}

// Sessions live in MongoDB so they survive restarts and don't grow server
// memory without bound (express-session's default MemoryStore does both).
function defaultSessionStore() {
  if (mongoose.connection.readyState !== 1) return undefined; // e.g. client-only smoke runs
  return MongoStore.create({
    client: mongoose.connection.getClient(),
    collectionName: 'sessions',
    ttl: 60 * 60 * 24 * 7,  // match the cookie lifetime
    touchAfter: 60 * 60,     // rewrite unchanged sessions at most hourly
  });
}

function buildApp({ sessionStore = defaultSessionStore() } = {}) {
  const app = express();
  if (isProd) app.set('trust proxy', 1); // so secure cookies work behind a TLS-terminating proxy

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        // Everything is bundled except Google Fonts
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
        'img-src': ["'self'", 'data:'],
      },
    },
  }));
  app.use(express.json({ limit: '20kb' }));
  app.use(express.urlencoded({ extended: true, limit: '20kb' }));

  app.use(session({
    name: 'postit.sid',
    secret: sessionSecret(),
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 1000 * 60 * 60 * 24 * 7 },
  }));
  // Passport must be wired up before any route that logs users in or checks them
  app.use(passport.initialize());
  app.use(passport.session());
  require('./auth/passport-auth')(passport);

  app.use(sameOrigin);

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false,
    handler: (req, res, next, options) => {
      securityEvent(req, 'rate_limited');
      res.status(options.statusCode).json({ error: 'Too many attempts. Try again later.' });
    },
  });

  // General budget for every API route, on top of the stricter login/register
  // limiter: each request hits MongoDB, so unthrottled clients could exhaust it.
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.API_RATE_LIMIT) || 600,
    standardHeaders: 'draft-7', legacyHeaders: false,
    handler: (req, res, next, options) => {
      securityEvent(req, 'rate_limited', { scope: 'api' });
      res.status(options.statusCode).json({ error: 'Too many requests. Slow down.' });
    },
  });
  app.use(['/users', '/posts', '/login', '/logout', '/profile'], apiLimiter);

  app.get('/users', getUsers);
  app.get('/users/:id', getUserById);
  app.post('/users', authLimiter, createUser);
  app.post('/login', authLimiter, loginUser);
  app.get('/logout', logoutUser);

  app.get('/posts', getPosts);
  app.post('/posts', requireAuth, createPost);
  app.delete('/posts/:id', requireAuth, deletePost);
  app.post('/posts/:id', requireAuth, updatePost);
  app.get('/profile/:id', requireAuth, requireSelf, getPostsByUser);

  const dist = path.join(__dirname, '../client/dist');
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html'), (err) => {
    if (err) res.status(404).end('Client not built: run "npm run build" in client/');
  }));

  // Errors from async handlers: log the detail, return a generic message
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: err.expose ? err.message : 'Something went wrong' });
  });

  return app;
}

module.exports = { buildApp };
