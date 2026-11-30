const LocalStrategy = require('passport-local').Strategy
const bcrypt = require('bcryptjs')
const Users = require("../model/users");


module.exports = function(passport) {
  passport.use(
      new LocalStrategy({usernameField : 'email'}, (email, password, done) => {
              //match user
              Users.findOne({ email: String(email).toLowerCase() })
              .then((user)=>{
               if(!user) {
                   return done(null, false, {message : 'That email is not registered!'});
               }
               //match pass
               bcrypt.compare(String(password), user.password, (err, isMatch) => {
                   if(err) return done(err);

                   if(isMatch) {
                       return done(null, user);
                   } else {
                       return done(null, false, {message : 'Password incorrect'});
                   }
               })
              })
              .catch((err) => done(err))
      })
      
  )
  passport.serializeUser( function (user, done) {
      done(null, user.id);
  });
    
  passport.deserializeUser((id, cb) => {
    Users.findOne({ _id: id }, (err, user) => {
      if (err) return cb(err);
      if (!user) return cb(null, false); // account deleted: treat as logged out
      const userInformation = {
        userName: user.userName,
        userId: user._id,
        userFirstName: user.firstName,
        userLastName: user.lastName,
        userDateOfBirth: user.dateOfBirth,
        userEmail: user.email,
        userFollowers: user.followers,
        userPosts: user.posts
      };
      cb(err, userInformation);
    });
  });
/*   passport.deserializeUser( function (id, done) {
    console.log(id)
    Users.findById(id, function(err, user) {
      console.log(user)
      done(err, user);
    });
  });  */
}; 