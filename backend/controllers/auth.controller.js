const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Otp = require('../models/Otp');
const sendMail = require('../services/mail.service');

const sign = user => ({ token: jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' }) });
const clean = email => String(email || '').trim().toLowerCase();
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };

const checkOtp = async (email, purpose, otp) => {
  // counts the attempt first, so only 5 guesses are possible
  const record = await Otp.findOneAndUpdate(
    { email, purpose, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } },
    { $inc: { attempts: 1 } });
  if (!record) fail(400, 'OTP expired. Please request a new one.');
  if (!(await bcrypt.compare(String(otp || ''), record.hash))) fail(400, 'Incorrect OTP');
  await record.deleteOne();
};

exports.sendOtp = async (req, res) => {
  const email = clean(req.body?.email);
  const purpose = req.body?.purpose;
  if (!/^\S+@\S+\.\S+$/.test(email) || !['register', 'reset'].includes(purpose)) fail(400, 'Enter a valid email');

  const exists = await User.exists({ email });
  if (purpose === 'register' && exists) fail(409, 'Email already registered');
  if (purpose === 'reset' && !exists) fail(404, 'No account found with this email');

  const old = await Otp.findOne({ email, purpose });
  if (old && Date.now() - old.sentAt < 60000) fail(429, 'Please wait 1 minute before asking for another OTP');

  const otp = String(crypto.randomInt(100000, 1000000));
  await sendMail(email, 'Your DebateMate OTP', `Your OTP is ${otp}. It is valid for 10 minutes. Do not share it.`);
  await Otp.findOneAndUpdate(
    { email, purpose },
    { hash: await bcrypt.hash(otp, 10), attempts: 0, sentAt: new Date(), expiresAt: new Date(Date.now() + 600000) },
    { upsert: true });
  res.json({ message: 'OTP sent. Check your inbox and spam folder.' });
};

exports.register = async (req, res) => {
  const { name, password, otp } = req.body || {};
  const email = clean(req.body?.email);
  if (!name || typeof password !== 'string' || password.length < 6)
    fail(400, 'Enter your name, email and a password of at least 6 characters');
  if (await User.exists({ email })) fail(409, 'Email already registered');
  await checkOtp(email, 'register', otp);
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  console.log(`Registered: ${user.email}`);
  res.status(201).json(sign(user));
};

exports.resetPassword = async (req, res) => {
  const { password, otp } = req.body || {};
  const email = clean(req.body?.email);
  if (typeof password !== 'string' || password.length < 6) fail(400, 'New password must be at least 6 characters');
  await checkOtp(email, 'reset', otp);
  const user = await User.findOneAndUpdate({ email }, { password: await bcrypt.hash(password, 10) });
  if (!user) fail(404, 'No account found with this email');
  console.log(`Password reset: ${email}`);
  res.json(sign(user));
};

exports.login = async (req, res) => {
  const email = clean(req.body?.email);
  const user = await User.findOne({ email });
  if (!user) fail(401, 'No account found with this email. Please register first.');
  if (!(await bcrypt.compare(String(req.body?.password), user.password))) fail(401, 'Incorrect password');
  console.log(`Logged in: ${user.email}`);
  res.json(sign(user));
};
