const { Schema, model } = require('mongoose');
module.exports = model('DebateSession', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  topic: { type: String, required: true, maxlength: 200 },
  userStance: { type: String, enum: ['For', 'Against'], required: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  messages: [{ _id: false, role: { type: String }, content: String }],
  report: Object
}, { timestamps: true }));
