const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const passport = require('passport');
const cookie = require('cookie');
const Users = require('../model/users.js');
const { securityEvent } = require('../auth/securityLog');

const NAME = /^[A-Za-z][A-Za-z' -]{0,49}$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[A-Za-z]{2,}$/;

// Public fields only: never send password hashes or emails to other users
const PUBLIC_FIELDS = 'firstName lastName userName posts followers';

const getUsers = asyncHandler(async (req, res) => {
  res.status(200).json(await Users.find({}, PUBLIC_FIELDS));
});

const getUserById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid user id' });
  const own = req.user && String(req.user.userId) === String(req.params.id);
  // The owner also gets their own email and date of birth for the profile page
  const fields = own ? `${PUBLIC_FIELDS} email dateOfBirth` : PUBLIC_FIELDS;
  const user = await Users.find({ _id: req.params.id }, fields);
  res.status(200).json(user);
});

const createUser = asyncHandler(async (req, res) => {
  const { firstName, lastName, userName, dateOfBirth, email, password } = req.body;
  if (typeof firstName !== 'string' || !NAME.test(firstName)) return res.status(400).json({ error: 'Invalid First Name' });
  if (typeof lastName !== 'string' || !NAME.test(lastName)) return res.status(400).json({ error: 'Invalid Last Name' });
  if (typeof email !== 'string' || !EMAIL.test(email)) return res.status(400).json({ error: 'Invalid email' });
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be 8 to 128 characters' });
  }
  if (await Users.exists({ email: email.toLowerCase() })) {
    return res.status(409).json({ error: 'That email is already registered' });
  }
  const user = await Users.create({
    firstName, lastName,
    userName: typeof userName === 'string' ? userName.slice(0, 50) : undefined,
    dateOfBirth: typeof dateOfBirth === 'string' ? dateOfBirth.slice(0, 20) : undefined,
    email: email.toLowerCase(),
    password,
    posts: [],
    followers: 0,
  });
  res.status(201).json({ _id: user._id, firstName: user.firstName, lastName: user.lastName });
});

const loginUser = (req, res, next) => {
  passport.authenticate('local', (err, user) => {
    if (err) return next(err);
    // Same message for unknown email and wrong password, so accounts can't be enumerated
    if (!user) {
      securityEvent(req, 'login_failed'); // no email logged: avoids storing personal data in logs
      return res.status(401).json({ error: 'Email or password is incorrect' });
    }
    req.session.regenerate((regenErr) => { // new session id on login: no session fixation
      if (regenErr) return next(regenErr);
      req.login(user, (loginErr) => {
        if (loginErr) return next(loginErr);
        securityEvent(req, 'login_succeeded');
        // Readable hint so the Vue client knows who is logged in; not used for authorization
        res.setHeader('Set-Cookie', cookie.serialize('userid', String(user._id), {
          sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 7,
        }));
        res.status(200).send(String(user._id));
      });
    });
  })(req, res, next);
};

const logoutUser = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie('postit.sid');
      res.setHeader('Set-Cookie', cookie.serialize('userid', '', { path: '/', maxAge: 0 }));
      res.redirect('/login');
    });
  });
};

module.exports = { getUsers, getUserById, createUser, loginUser, logoutUser };
