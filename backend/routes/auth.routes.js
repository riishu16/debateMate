const router = require('express').Router();
const c = require('../controllers/auth.controller');
router.post('/send-otp', c.sendOtp);
router.post('/register', c.register);
router.post('/reset-password', c.resetPassword);
router.post('/login', c.login);
module.exports = router;
