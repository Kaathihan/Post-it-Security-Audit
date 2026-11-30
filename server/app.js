const express = require('express');
const path = require('path');
const session = require('express-session');
const passport = require('passport');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { getUsers, getUserById, createUser, loginUser, logoutUser } = require('./controllers/userController');
const { getPosts, createPost, getPostsByUser, deletePost, updatePost } = require('./controllers/postController');
const { requireAuth, requireSelf } = require('./auth/guards');

const isProd = process.env.NODE_ENV === 'production';

function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (isProd) throw new Error('SESSION_SECRET must be set (32+ characters) in production');
  console.warn('SESSION_SECRET not set: using a random per-process secret (sessions reset on restart).');
  return require('crypto').randomBytes(32).toString('hex');
}

function buildApp({ sessionStore } = {}) {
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

  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });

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
