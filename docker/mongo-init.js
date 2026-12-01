// Runs once, when the MongoDB volume is first created.
// Least privilege: the app gets its own user that can only read/write the
// "postit" database. The root account is never used by the application.
const pwd = process.env.MONGO_APP_PASSWORD;
if (!pwd || pwd.length < 16) {
  throw new Error('MONGO_APP_PASSWORD must be set (16+ characters)');
}
db.getSiblingDB('postit').createUser({
  user: 'postit',
  pwd,
  roles: [{ role: 'readWrite', db: 'postit' }],
});
