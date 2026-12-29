const { Schema, model } = require('mongoose');
const schema = new Schema({
  email: { type: String, required: true },
  purpose: { type: String, enum: ['register', 'reset'], required: true },
  hash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  sentAt: Date,
  expiresAt: { type: Date, expires: 0 } // MongoDB deletes it automatically
});
schema.index({ email: 1, purpose: 1 }, { unique: true });
module.exports = model('Otp', schema);
