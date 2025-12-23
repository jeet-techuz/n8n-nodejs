// User Routes
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { validatePhoneNumber } = require('../middleware/validation');

// GET /api/users/:phoneNumber - Get user information
router.get('/:phoneNumber', validatePhoneNumber, (req, res, next) => {
  userController.getUser(req, res, next);
});

// DELETE /api/users/:phoneNumber/history - Clear conversation history
router.delete('/:phoneNumber/history', validatePhoneNumber, (req, res, next) => {
  userController.clearHistory(req, res, next);
});

module.exports = router;

