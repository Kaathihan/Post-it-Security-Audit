// Input patterns shared by the controllers and the Mongoose schema.
//
// Every pattern is anchored and avoids nested quantifiers like (\w+([.-]?\w+)*),
// which backtrack exponentially on crafted input (ReDoS) and can freeze the
// single-threaded Node event loop. Length is checked before any regex runs.
const NAME = /^[A-Za-z][A-Za-z' -]{0,49}$/;          // [A-Za-z], not [A-z]: that range also matches [ \ ] ^ _ `
const EMAIL = /^[^\s@]{1,64}@[^\s@.]{1,63}(?:\.[^\s@.]{1,63}){0,8}\.[A-Za-z]{2,24}$/;
const EMAIL_MAX = 254;                                // RFC 5321 path limit

const isName = (v) => typeof v === 'string' && v.length <= 50 && NAME.test(v);
const isEmail = (v) => typeof v === 'string' && v.length <= EMAIL_MAX && EMAIL.test(v);

module.exports = { NAME, EMAIL, isName, isEmail };
