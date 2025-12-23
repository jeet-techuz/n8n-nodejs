// Validation Middleware
const ResponseFormatter = require('../utils/responseFormatter');

/**
 * Validate WhatsApp message request
 */
const validateWhatsAppMessage = (req, res, next) => {
  const { from, message } = req.body;

  if (!from || !message) {
    const { response, statusCode } = ResponseFormatter.error(
      'Missing required fields: from and message are required',
      400
    );
    return res.status(statusCode).json(response);
  }

  // Trim and validate message
  if (typeof message !== 'string' || message.trim().length === 0) {
    const { response, statusCode } = ResponseFormatter.error(
      'Message must be a non-empty string',
      400
    );
    return res.status(statusCode).json(response);
  }

  // Validate phone number format (basic validation)
  if (typeof from !== 'string' || from.trim().length === 0) {
    const { response, statusCode } = ResponseFormatter.error(
      'Invalid phone number format',
      400
    );
    return res.status(statusCode).json(response);
  }

  next();
};

/**
 * Validate phone number parameter
 */
const validatePhoneNumber = (req, res, next) => {
  const { phoneNumber } = req.params;

  if (!phoneNumber || phoneNumber.trim().length === 0) {
    const { response, statusCode } = ResponseFormatter.error(
      'Phone number is required',
      400
    );
    return res.status(statusCode).json(response);
  }

  next();
};

module.exports = {
  validateWhatsAppMessage,
  validatePhoneNumber
};

