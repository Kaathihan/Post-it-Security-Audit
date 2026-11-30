const mongoose = require('mongoose');

// MONGO_URI is preferred; URI_KEY is the name the original .env used.
const connectDB = async (uri = process.env.MONGO_URI || process.env.URI_KEY) => {
  if (!uri) {
    console.error('Set MONGO_URI (see server/.env.example)');
    process.exit(1);
  }
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
};

module.exports = connectDB;
