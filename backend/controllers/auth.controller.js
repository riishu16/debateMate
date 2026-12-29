const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const sign = user => ({ token: jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' }) });

exports.register = async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || typeof email !== 'string' || typeof password !== 'string' || password.length < 6)
    return res.status(400).json({ error: 'Enter your name, email and a password of at least 6 characters' });
  if (await User.findOne({ email: email.toLowerCase() }))
    return res.status(409).json({ error: 'Email already registered' });
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  console.log(`Registered: ${user.email}`);
  res.status(201).json(sign(user));
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  const user = typeof email === 'string' && await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    console.log(`Login failed, email not found: ${email}`);
    return res.status(401).json({ error: 'No account found with this email. Please register first.' });
  }
  if (!(await bcrypt.compare(String(password), user.password))) {
    console.log(`Login failed, wrong password: ${user.email}`);
    return res.status(401).json({ error: 'Incorrect password' });
  }
  console.log(`Logged in: ${user.email}`);
  res.json(sign(user));
};
