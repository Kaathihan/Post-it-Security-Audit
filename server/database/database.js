const mongoose = require('mongoose')

mongoose.Promise = global.Promise;
const connectDB = async () => {
    try {
      const conn = await mongoose.connect('***REMOVED***')
      console.log(`MongoDB Connected: ${conn.connection.host}`)
    } catch (error) {
      console.log(error)
    }
};

module.exports = connectDB