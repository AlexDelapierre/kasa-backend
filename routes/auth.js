const express = require('express');
const router = express.Router();

const dbReady = require('../middlewares/dbReady');
const { requireAuth } = require('../middlewares/auth');
const { doRegister, doLogin, doBecomeOwner, doRequestReset, doResetPassword } = require('../controllers/authController');

// Ensure DB is ready for all auth routes
router.use(dbReady);

// Auth endpoints
router.post('/register', doRegister);
router.post('/login', doLogin);
router.post('/become-owner', requireAuth, doBecomeOwner);
router.post('/request-reset', doRequestReset);
router.post('/reset-password', doResetPassword);

module.exports = router;
