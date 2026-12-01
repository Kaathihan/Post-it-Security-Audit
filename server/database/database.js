const mongoose = require('mongoose');

// MONGO_URI is preferred; URI_KEY is the name the original .env used.
const connectDB = async (uri = process.env.MONGO_URI || process.env.URI_KEY) => {
  if (!uri) {
    console.error('Set MONGO_URI (see server/.env.example)');
    process.exit(1);
  }
  mongoose.set('strictQuery', true);
  // Strip query operators ($ne, $gt, $where...) from filter values that came
  // from user input, so {"email": {"$ne": null}} can't match every user.
  mongoose.set('sanitizeFilter', true);
  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;
