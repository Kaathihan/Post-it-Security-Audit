require('dotenv').config();
const connectDB = require('./database/database');
const { buildApp } = require('./app');

const port = process.env.PORT || 3000;

connectDB().then(() => {
  buildApp().listen(port, () => console.log(`Listening for requests on port ${port}.`));
});
