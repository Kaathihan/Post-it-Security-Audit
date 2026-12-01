// Security regression tests for the Post-It API.
// Needs a MongoDB: MONGO_URI=mongodb://localhost:27017/postit-test npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const MONGO_URI = process.env.MONGO_URI;
const skip = !MONGO_URI && 'MONGO_URI not set';

let app;
const alice = { firstName: 'Alice', lastName: 'Liddell', userName: 'alice', email: 'alice@example.com', password: 'correct-horse-1' };
const bob = { firstName: 'Bob', lastName: 'Builder', userName: 'bob', email: 'bob@example.com', password: 'correct-horse-2' };
let aliceAgent, bobAgent, aliceId, bobId;

async function register(u) {
  const res = await request(app).post('/users').send(u);
  assert.equal(res.status, 201, res.text);
  return res.body._id;
}
async function login(u) {
  const agent = request.agent(app);
  const res = await agent.post('/login').send({ email: u.email, password: u.password });
  assert.equal(res.status, 200, res.text);
  return { agent, res };
}

before(async () => {
  if (skip) return;
  process.env.SESSION_SECRET = 'x'.repeat(40);
  process.env.API_RATE_LIMIT = '150';   // small budget so the limiter test stays fast
  await require('../database/database')(MONGO_URI);
  await mongoose.connection.db.dropDatabase();
  ({ buildApp: app } = require('../app'));
  app = app();
  aliceId = await register(alice);
  bobId = await register(bob);
  ({ agent: aliceAgent } = await login(alice));
  ({ agent: bobAgent } = await login(bob));
});

after(async () => {
  if (skip) return;
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
});

test('user listings never expose password hashes or emails', { skip }, async () => {
  const list = await request(app).get('/users');
  assert.equal(list.status, 200);
  for (const u of list.body) {
    assert.equal(u.password, undefined);
    assert.equal(u.email, undefined);
  }
  const other = await aliceAgent.get(`/users/${bobId}`);
  assert.equal(other.body[0].password, undefined);
  assert.equal(other.body[0].email, undefined);
  const self = await aliceAgent.get(`/users/${aliceId}`);
  assert.equal(self.body[0].email, alice.email, 'owner still sees their own email');
  assert.equal(self.body[0].password, undefined);
});

test('session cookie is HttpOnly and login errors do not reveal which field was wrong', { skip }, async () => {
  const { res } = await login(alice);
  const sid = res.headers['set-cookie'].find((c) => c.startsWith('postit.sid='));
  assert.match(sid, /HttpOnly/i);
  const wrongPw = await request(app).post('/login').send({ email: alice.email, password: 'nope-nope-nope' });
  const noUser = await request(app).post('/login').send({ email: 'ghost@example.com', password: 'nope-nope-nope' });
  assert.equal(wrongPw.status, 401);
  assert.equal(noUser.status, 401);
  assert.equal(wrongPw.body.error, noUser.body.error);
});

test('security headers are set', { skip }, async () => {
  const res = await request(app).get('/posts');
  assert.ok(res.headers['content-security-policy']);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['x-powered-by'], undefined);
});

test('anonymous users cannot create, delete or vote', { skip }, async () => {
  assert.equal((await request(app).post('/posts').send({ title: 't', body: 'b' })).status, 401);
  const post = await bobAgent.post('/posts').send({ title: 'Bob post', body: 'hello' });
  assert.equal((await request(app).delete(`/posts/${post.body._id}`)).status, 401);
  assert.equal((await request(app).post(`/posts/${post.body._id}`).send({ type: 'upVote' })).status, 401);
});

test('posts are owned by the session user, not whatever userid the body claims', { skip }, async () => {
  const res = await aliceAgent.post('/posts').send({ title: 'Spoof', body: 'pretending to be bob', userid: bobId, author: 'bob' });
  assert.equal(res.status, 201);
  assert.equal(String(res.body.userid), String(aliceId));
  assert.equal(res.body.author, 'alice');
});

test('users cannot delete other people\'s posts (IDOR)', { skip }, async () => {
  const bobPost = await bobAgent.post('/posts').send({ title: 'Mine', body: 'do not touch' });
  assert.equal((await aliceAgent.delete(`/posts/${bobPost.body._id}`)).status, 403);
  assert.equal((await bobAgent.delete(`/posts/${bobPost.body._id}`)).status, 200);
  assert.equal((await bobAgent.delete(`/posts/${bobPost.body._id}`)).status, 404);
});

test('one vote per user, and votes can be switched', { skip }, async () => {
  const p = await bobAgent.post('/posts').send({ title: 'Vote', body: 'on me' });
  const id = p.body._id;
  assert.equal((await aliceAgent.post(`/posts/${id}`).send({ type: 'upVote' })).body.upvotes, 1);
  assert.equal((await aliceAgent.post(`/posts/${id}`).send({ type: 'upVote' })).status, 409);
  const switched = await aliceAgent.post(`/posts/${id}`).send({ type: 'downVote' });
  assert.deepEqual([switched.body.upvotes, switched.body.downvotes], [0, 1]);
  assert.equal((await aliceAgent.post(`/posts/${id}`).send({ type: 'superVote' })).status, 400);
  const listed = (await request(app).get('/posts')).body.find((x) => x._id === id);
  assert.equal(listed.upvoters, undefined, 'voter lists stay server-side');
});

test('profiles are only visible to their owner', { skip }, async () => {
  assert.equal((await aliceAgent.get(`/profile/${aliceId}`)).status, 200);
  assert.equal((await aliceAgent.get(`/profile/${bobId}`)).status, 403);
});

test('input validation rejects bad ids, oversized posts and duplicate emails', { skip }, async () => {
  assert.equal((await aliceAgent.delete('/posts/not-an-id')).status, 400);
  assert.equal((await aliceAgent.post('/posts').send({ title: 'x', body: 'y'.repeat(5001) })).status, 400);
  assert.equal((await request(app).post('/users').send(alice)).status, 409);
  assert.equal((await request(app).post('/users').send({ ...alice, email: 'new@example.com', password: 'short' })).status, 400);
});

test('logout ends the session', { skip }, async () => {
  const { agent } = await login(bob);
  assert.equal((await agent.post('/posts').send({ title: 'a', body: 'b' })).status, 201);
  await agent.get('/logout');
  assert.equal((await agent.post('/posts').send({ title: 'a', body: 'b' })).status, 401);
});

test('cross-site state-changing requests are rejected (CSRF defense in depth)', { skip }, async () => {
  const evil = await aliceAgent.post('/posts').set('Origin', 'https://evil.example').send({ title: 'csrf', body: 'x' });
  assert.equal(evil.status, 403);
  const fetchMeta = await aliceAgent.post('/posts').set('Sec-Fetch-Site', 'cross-site').send({ title: 'csrf', body: 'x' });
  assert.equal(fetchMeta.status, 403);
  const sameSite = await aliceAgent.post('/posts').set('Sec-Fetch-Site', 'same-origin').send({ title: 'ok', body: 'x' });
  assert.equal(sameSite.status, 201);
});

test('NoSQL operator injection in login is neutralised', { skip }, async () => {
  const res = await request(app).post('/login').send({ email: { $ne: null }, password: { $ne: null } });
  assert.equal(res.status, 401);
  // With sanitizeFilter the operator becomes a literal value: Mongoose either
  // refuses to cast it (CastError) or matches nothing. Matching users = injectable.
  let matched = 0;
  try {
    matched = (await mongoose.model('Users').find({ email: { $ne: null } })).length;
  } catch (err) {
    assert.equal(err.name, 'CastError', `unexpected error: ${err.message}`);
  }
  assert.equal(matched, 0, 'an operator in a filter value must not match every user');
});

test('sessions are stored server-side in MongoDB, not process memory', { skip }, async () => {
  const count = await mongoose.connection.db.collection('sessions').countDocuments();
  assert.ok(count >= 2, `expected persisted sessions, found ${count}`);
});

test('email validation runs in linear time (no ReDoS)', { skip }, async () => {
  const started = Date.now();
  const res = await request(app).post('/users').send({ ...alice, email: 'a'.repeat(60) + '!'.repeat(1), password: 'long-enough-pass' });
  assert.equal(res.status, 400);
  assert.ok(Date.now() - started < 1000, 'validation should be near-instant');
});

test('the general API budget throttles a single client (DoS protection)', { skip }, async () => {
  const agent = request.agent(app);
  let status = 200;
  for (let i = 0; i < 200 && status === 200; i++) status = (await agent.get('/posts')).status;
  assert.equal(status, 429);
});
