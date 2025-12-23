// WhatsApp Controller - Handle WhatsApp message processing
const intentService = require('../services/intentService');
const userService = require('../services/userService');
const onboardingService = require('../services/onboardingService');
const ResponseFormatter = require('../utils/responseFormatter');

class WhatsAppController {
  /**
   * Process incoming WhatsApp message
   */
  async processMessage(req, res, next) {
    try {
      const { from, message } = req.body;
      const messageText = message.trim();
      const messageLower = messageText.toLowerCase();

      console.log(`Received message from ${from}: ${messageText}`);

      // Save user message to conversation history
      userService.addMessageToHistory(from, 'user', messageText);

      // Check if user is in onboarding process
      const onboardingStatus = userService.getOnboardingStatus(from);
      if (onboardingStatus.status === 'in_progress') {
        return this.handleOnboardingStep(req, res, from, messageText);
      }

      // Check if message is a greeting
      if (intentService.isGreeting(messageText)) {
        return this.handleGreeting(req, res, from);
      }

      // Handle button clicks
      if (this.isButtonClick(messageLower)) {
        return this.handleButtonClick(req, res, from, messageLower);
      }

      // Analyze intent and process message
      return await this.handleIntentBasedMessage(req, res, from, messageText);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handle greeting messages
   */
  handleGreeting(req, res, from) {
    const userExists = userService.userExists(from);
    
    let replyMessage = '';
    let buttons = [];

    if (userExists) {
      // Existing user - show 3 options
      replyMessage = 'Hello! Welcome back. How can I help you today?';
      buttons = [
        { id: 'invoice_submission', title: 'Invoice Submission' },
        { id: 'sign_contract', title: 'Sign Contracts' },
        { id: 'general_inquiry', title: 'Other Inquiry' }
      ];
    } else {
      // New user - show 2 options
      replyMessage = 'Hello! Welcome. How would you like to join us?';
      buttons = [
        { id: 'join_crew', title: 'Join as Crew' },
        { id: 'join_vendor', title: 'Join as Vendor' }
      ];
    }

    // Save assistant response to conversation history
    userService.addMessageToHistory(from, 'assistant', replyMessage);

    const response = ResponseFormatter.whatsappMessage(
      replyMessage,
      req.body.message,
      from,
      { buttons }
    );

    return res.json(response);
  }

  /**
   * Handle button clicks
   */
  handleButtonClick(req, res, from, messageLower) {
    if (messageLower === 'join_crew') {
      return this.startOnboarding(req, res, from, 'crew');
    }

    if (messageLower === 'join_vendor') {
      return this.startOnboarding(req, res, from, 'vendor');
    }

    if (messageLower === 'invoice_submission') {
      const replyMsg = 'I can help you submit an invoice. Please provide the invoice details (invoice number, amount, date, description).';
      userService.addMessageToHistory(from, 'assistant', replyMsg);
      
      const response = ResponseFormatter.whatsappMessage(
        replyMsg,
        req.body.message,
        from
      );
      
      return res.json(response);
    }

    if (messageLower === 'sign_contract') {
      const replyMsg = 'I can help you sign contracts via WhatsApp. Please provide the contract details or reference number.';
      userService.addMessageToHistory(from, 'assistant', replyMsg);
      
      const response = ResponseFormatter.whatsappMessage(
        replyMsg,
        req.body.message,
        from
      );
      
      return res.json(response);
    }

    if (messageLower === 'general_inquiry') {
      const replyMsg = 'I\'m here to help! Please describe what you need assistance with.';
      userService.addMessageToHistory(from, 'assistant', replyMsg);
      
      const response = ResponseFormatter.whatsappMessage(
        replyMsg,
        req.body.message,
        from
      );
      
      return res.json(response);
    }
  }

  /**
   * Handle onboarding step processing
   */
  handleOnboardingStep(req, res, from, messageText) {
    const result = onboardingService.processStep(from, messageText);
    
    // Save assistant response to conversation history
    userService.addMessageToHistory(from, 'assistant', result.message);
    
    const response = ResponseFormatter.onboardingResponse(
      result.message,
      req.body.message,
      from,
      {
        completed: result.completed || false,
        step: result.step,
        currentStep: result.currentStep,
        totalSteps: result.totalSteps,
        role: result.role
      }
    );

    return res.json(response);
  }

  /**
   * Handle intent-based messages
   */
  async handleIntentBasedMessage(req, res, from, messageText) {
    const userExists = userService.userExists(from);
    const userContext = {
      userExists: userExists,
      phoneNumber: from
    };

    // Get conversation history for context
    const conversationHistory = userService.getFormattedHistory(from, 10);
    
    const intent = await intentService.analyzeIntent(messageText, userContext, conversationHistory);
    console.log('Detected intent:', intent);
    
    const intentResponse = await intentService.getIntentResponse(
      intent,
      userExists,
      messageText,
      userContext,
      conversationHistory
    );

    // Handle intent-based actions
    if (intentResponse.action === 'start_onboarding') {
      const role = intentResponse.role;
      const result = onboardingService.startOnboarding(from, role);
      const replyMsg = result.message;
      
      // Save assistant response to conversation history
      userService.addMessageToHistory(from, 'assistant', replyMsg);
      
      const response = ResponseFormatter.onboardingResponse(
        replyMsg,
        req.body.message,
        from,
        {
          started: true,
          role: role,
          step: result.step,
          currentStep: result.currentStep,
          totalSteps: result.totalSteps
        }
      );

      return res.json({
        ...response,
        intent: intent
      });
    }

    // Return intent-based response
    const replyMsg = intentResponse.message;
    userService.addMessageToHistory(from, 'assistant', replyMsg);
    
    const response = ResponseFormatter.whatsappMessage(
      replyMsg,
      req.body.message,
      from,
      {
        intent: intent,
        action: intentResponse.action
      }
    );

    return res.json(response);
  }

  /**
   * Start onboarding process
   */
  startOnboarding(req, res, from, role) {
    const result = onboardingService.startOnboarding(from, role);
    const replyMsg = result.message;
    
    userService.addMessageToHistory(from, 'assistant', replyMsg);
    
    const response = ResponseFormatter.onboardingResponse(
      replyMsg,
      req.body.message,
      from,
      {
        started: true,
        role: role,
        step: result.step,
        currentStep: result.currentStep,
        totalSteps: result.totalSteps
      }
    );

    return res.json(response);
  }

  /**
   * Check if message is a button click
   */
  isButtonClick(messageLower) {
    const buttonActions = [
      'invoice_submission',
      'sign_contract',
      'join_crew',
      'join_vendor',
      'general_inquiry'
    ];
    return buttonActions.includes(messageLower);
  }
}

module.exports = new WhatsAppController();

