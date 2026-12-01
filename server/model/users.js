const mongoose = require('mongoose');
const { ServerApiVersion, ObjectId, Promise } = require('mongodb');
const Schema = mongoose.Schema;
const bcrypt = require("bcryptjs");
const { isName, isEmail } = require('../validation');

//user Schema that contains username and passwords
const userSchema = Schema({
    firstName: {
        required: true,
        type: String,
        validate: { validator: isName, message: 'Please provide a valid first name.' }
    },
    lastName: {
        required: true,
        type: String,
        validate: { validator: isName, message: 'Please provide a valid last name.' }
    },
    dateOfBirth: {
        required: false,
        type: String
    },
    userName: {
        required: false,
        type: String
    },
    email: {
        required: true,
        type: String,
        unique: true,
        validate: { validator: isEmail, message: 'Please provide a valid email address.' }
    },
    password: {
        required: true,
        type: String,
        minlength: [8, 'Minimun password length must be 8 characters']
    },
    posts: [
        {
            postid: ObjectId,
        }
    ],
    followers: {
      type: Number
    }
},{
    collection: 'Users'
});

userSchema.pre("save", async function (next) {
  // only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) {
    return next();
  }
  try {
    const salt = await bcrypt.genSalt(12); // work factor 12: ~250 ms per hash, slows offline cracking
    const hash = await bcrypt.hash(this.password, salt);
    this.password = hash;
    next();
  } catch (err) {
    next(err); // don't save an unhashed password if hashing fails
  }
});


//Link the Database with our objects
module.exports = mongoose.model('Users', userSchema);