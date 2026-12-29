const router = require('express').Router();
const c = require('../controllers/debate.controller');
router.use(require('../middleware/auth'));
router.post('/', c.create);
router.get('/history', c.history);
router.get('/:id', c.get);
router.post('/:id/message', c.message);
router.post('/:id/end', c.end);
module.exports = router;
