// WhatsApp Routes
const express = require('express');
const router = express.Router();
const whatsappController = require('../controllers/whatsappController');
const { validateWhatsAppMessage } = require('../middleware/validation');

// POST /api/whatsapp/message - Process incoming WhatsApp message
router.post('/message', validateWhatsAppMessage, (req, res, next) => {
  whatsappController.processMessage(req, res, next);
});

module.exports = router;

