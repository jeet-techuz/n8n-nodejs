// Response Formatter (Views) - Format API responses consistently
class ResponseFormatter {
  /**
   * Format success response
   */
  static success(data, message = 'Success') {
    return {
      success: true,
      message,
      ...data
    };
  }

  /**
   * Format error response
   */
  static error(message, statusCode = 400, errors = null) {
    const response = {
      success: false,
      error: message
    };
    
    if (errors) {
      response.errors = errors;
    }
    
    return { response, statusCode };
  }

  /**
   * Format WhatsApp message response
   */
  static whatsappMessage(reply, originalMessage, from, additionalData = {}) {
    return this.success({
      reply,
      originalMessage,
      from,
      ...additionalData
    });
  }

  /**
   * Format onboarding response
   */
  static onboardingResponse(reply, originalMessage, from, onboardingData) {
    return this.success({
      reply,
      originalMessage,
      from,
      onboarding: {
        started: onboardingData.started || false,
        completed: onboardingData.completed || false,
        role: onboardingData.role || null,
        step: onboardingData.step || null,
        currentStep: onboardingData.currentStep || null,
        totalSteps: onboardingData.totalSteps || null
      }
    });
  }

  /**
   * Format user data response
   */
  static userData(user, onboarding, conversationHistory) {
    return this.success({
      user: user || null,
      exists: !!user,
      onboarding: onboarding || { status: 'not_started' },
      conversationHistory: conversationHistory || [],
      historyCount: conversationHistory ? conversationHistory.length : 0
    });
  }
}

module.exports = ResponseFormatter;

