require('dotenv').config();
const path = require('path');
const express = require('express');
const connectDB = require('./config/db');

const app = express();
app.use(express.json({ limit: '20kb' }));
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/debates', require('./routes/debate.routes'));
app.use(express.static(path.join(__dirname, '../frontend')));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Server error' });
});

const missing = ['MONGO_URI', 'JWT_SECRET', 'GROQ_API_KEY', 'GROQ_MODEL'].filter(k => !process.env[k]);
if (missing.length) {
  console.error(`❌ Missing in backend/.env: ${missing.join(', ')}`);
  process.exit(1);
}

console.log('⏳ Connecting to MongoDB...');
connectDB().then(() => {
  console.log('✅ MongoDB connected');
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`✅ Server running at http://localhost:${port}`));
}).catch(err => {
  console.error('❌ MongoDB NOT connected:', err.message);
  console.error('Check that MongoDB is running and MONGO_URI in .env is correct.');
  process.exit(1);
});
