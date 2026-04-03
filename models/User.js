const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  phone: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  age: { type: Number, required: true },
  profileImage: { type: String, default: "/default-profile.png" },
  username: { type: String, required: true },
  password: { type: String, required: true },
  uploads: [{ type: String }],
  likedVideos: [{ type: String }],
  dislikedVideos: [{ type: String }],
  comments: [{
    video: { type: String },
    comment: { type: String }
  }]
});

module.exports = mongoose.model('User', UserSchema);