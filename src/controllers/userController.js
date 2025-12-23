// User Controller - Handle user-related operations
const userService = require('../services/userService');
const ResponseFormatter = require('../utils/responseFormatter');

class UserController {
  /**
   * Get user information
   */
  getUser(req, res, next) {
    try {
      const { phoneNumber } = req.params;
      const user = userService.getUser(phoneNumber);
      const onboarding = userService.getOnboardingStatus(phoneNumber);
      const conversationHistory = userService.getConversationHistory(phoneNumber);
      
      const response = ResponseFormatter.userData(user, onboarding, conversationHistory);
      return res.json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Clear conversation history
   */
  clearHistory(req, res, next) {
    try {
      const { phoneNumber } = req.params;
      userService.clearConversationHistory(phoneNumber);
      
      const response = ResponseFormatter.success({
        message: 'Conversation history cleared'
      });
      
      return res.json(response);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();

