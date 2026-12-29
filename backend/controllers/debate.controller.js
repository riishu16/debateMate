const Session = require('../models/DebateSession');
const groq = require('../services/groq.service');
const opponent = require('../prompts/opponent');
const analysis = require('../prompts/analysis');

const find = async req => {
  const s = await Session.findOne({ _id: req.params.id, user: req.userId });
  if (!s) throw Object.assign(new Error('Debate not found'), { status: 404 });
  return s;
};

exports.create = async (req, res) => {
  const { topic, userStance, difficulty } = req.body || {};
  if (!topic || topic.length > 200 || !['For', 'Against'].includes(userStance))
    return res.status(400).json({ error: 'Enter a topic and choose a side' });
  const s = await Session.create({ user: req.userId, topic, userStance, difficulty });
  res.status(201).json({ id: s._id });
};

exports.message = async (req, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text || text.length > 1500) return res.status(400).json({ error: 'Your argument must be 1-1500 characters' });
  const s = await find(req);
  if (s.report) return res.status(400).json({ error: 'This debate has already ended' });
  const history = s.messages.slice(-12).map(m => ({ role: m.role, content: m.content }));
  const reply = await groq([{ role: 'system', content: opponent(s) }, ...history, { role: 'system', content: opponent.reminder(s) }, { role: 'user', content: text }], { temperature: 0.4 });
  s.messages.push({ role: 'user', content: text }, { role: 'assistant', content: reply });
  await s.save();
  res.json({ reply });
};

exports.end = async (req, res) => {
  const s = await find(req);
  if (!s.messages.length) return res.status(400).json({ error: 'Send at least one argument first' });
  if (!s.report) {
    const transcript = s.messages.map(m => `${m.role === 'user' ? 'USER' : 'AI'}: ${m.content}`).join('\n').slice(-12000);
    const raw = await groq(
      [{ role: 'system', content: analysis }, { role: 'user', content: `Topic: ${s.topic}\n${transcript}` }],
      { response_format: { type: 'json_object' } });
    s.report = JSON.parse(raw);
    await s.save();
  }
  res.json(s.report);
};

exports.get = async (req, res) => {
  const { _id, topic, userStance, messages, report } = await find(req);
  res.json({ id: _id, topic, userStance, messages, report });
};

exports.history = async (req, res) =>
  res.json(await Session.find({ user: req.userId }).select('topic report.overall createdAt').sort('-createdAt'));
