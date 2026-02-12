const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true, unique: true, minlength: 3 },
  firstname: { type: String, required: true, trim: true },
  lastname: { type: String, required: true, trim: true },
  password: { type: String, required: true, minlength: 4 },
  createdOn: { type: Date, default: Date.now }
});



module.exports = mongoose.model("User", userSchema);
