require('dotenv').config();
const express = require('express');
const intentService = require('./services/intentService');
const userService = require('./services/userService');
const onboardingService = require('./services/onboardingService');

const app = express();

const PORT = process.env.PORT || 4000;

// Middleware to parse JSON bodies
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Webhook endpoint to receive messages from n8n
app.post('/api/whatsapp/message', async (req, res) => {
  try {
    const { from, message } = req.body;

    // Validate required fields
    if (!from || !message) {
      return res.status(400).json({
        error: 'Missing required fields: from and message are required'
      });
    }

    console.log(`Received message from ${from}: ${message}`);

    const messageText = message.trim();
    const messageLower = messageText.toLowerCase();

    // Save user message to conversation history
    userService.addMessageToHistory(from, 'user', messageText);

    // Check if user is in onboarding process
    const onboardingStatus = userService.getOnboardingStatus(from);
    if (onboardingStatus.status === 'in_progress') {
      // Process onboarding step
      const result = onboardingService.processStep(from, messageText);
      
      // Save assistant response to conversation history
      userService.addMessageToHistory(from, 'assistant', result.message);
      
      return res.json({
        success: true,
        reply: result.message,
        originalMessage: message,
        from: from,
        onboarding: {
          completed: result.completed || false,
          step: result.step,
          currentStep: result.currentStep,
          totalSteps: result.totalSteps
        }
      });
    }

    // Check if message is a greeting
    if (intentService.isGreeting(messageText)) {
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

      return res.json({
        success: true,
        reply: replyMessage,
        originalMessage: message,
        from: from,
        buttons: buttons
      });
    }

    // Handle button clicks
    if (messageLower === 'invoice_submission' || messageLower === 'sign_contract' || 
        messageLower === 'join_crew' || messageLower === 'join_vendor' || 
        messageLower === 'general_inquiry') {
      
      if (messageLower === 'join_crew') {
        // Start crew onboarding
        const result = onboardingService.startOnboarding(from, 'crew');
        const replyMsg = result.message;
        userService.addMessageToHistory(from, 'assistant', replyMsg);
        return res.json({
          success: true,
          reply: replyMsg,
          originalMessage: message,
          from: from,
          onboarding: {
            started: true,
            role: 'crew',
            step: result.step,
            currentStep: result.currentStep,
            totalSteps: result.totalSteps
          }
        });
      }

      if (messageLower === 'join_vendor') {
        // Start vendor onboarding
        const result = onboardingService.startOnboarding(from, 'vendor');
        const replyMsg = result.message;
        userService.addMessageToHistory(from, 'assistant', replyMsg);
        return res.json({
          success: true,
          reply: replyMsg,
          originalMessage: message,
          from: from,
          onboarding: {
            started: true,
            role: 'vendor',
            step: result.step,
            currentStep: result.currentStep,
            totalSteps: result.totalSteps
          }
        });
      }

      if (messageLower === 'invoice_submission') {
        const replyMsg = 'I can help you submit an invoice. Please provide the invoice details (invoice number, amount, date, description).';
        userService.addMessageToHistory(from, 'assistant', replyMsg);
        return res.json({
          success: true,
          reply: replyMsg,
          originalMessage: message,
          from: from
        });
      }

      if (messageLower === 'sign_contract') {
        const replyMsg = 'I can help you sign contracts via WhatsApp. Please provide the contract details or reference number.';
        userService.addMessageToHistory(from, 'assistant', replyMsg);
        return res.json({
          success: true,
          reply: replyMsg,
          originalMessage: message,
          from: from
        });
      }

      if (messageLower === 'general_inquiry') {
        const replyMsg = 'I\'m here to help! Please describe what you need assistance with.';
        userService.addMessageToHistory(from, 'assistant', replyMsg);
        return res.json({
          success: true,
          reply: replyMsg,
          originalMessage: message,
          from: from
        });
      }
    }

    // Not a greeting and not a button click - analyze intent using OpenAI
    const userExists = userService.userExists(from);
    const userContext = {
      userExists: userExists,
      phoneNumber: from
    };

    // Get conversation history for context
    const conversationHistory = userService.getFormattedHistory(from, 10);
    
    const intent = await intentService.analyzeIntent(messageText, userContext, conversationHistory);
    console.log(intent);
    
    const intentResponse = await intentService.getIntentResponse(intent, userExists, messageText, userContext, conversationHistory);

    // Handle intent-based actions
    if (intentResponse.action === 'start_onboarding') {
      const role = intentResponse.role;
      const result = onboardingService.startOnboarding(from, role);
      const replyMsg = result.message;
      
      // Save assistant response to conversation history
      userService.addMessageToHistory(from, 'assistant', replyMsg);
      
      return res.json({
        success: true,
        reply: replyMsg,
        originalMessage: message,
        from: from,
        intent: intent,
        onboarding: {
          started: true,
          role: role,
          step: result.step,
          currentStep: result.currentStep,
          totalSteps: result.totalSteps
        }
      });
    }

    // Return intent-based response
    const replyMsg = intentResponse.message;
    userService.addMessageToHistory(from, 'assistant', replyMsg);
    
    return res.json({
      success: true,
      reply: replyMsg,
      originalMessage: message,
      from: from,
      intent: intent,
      action: intentResponse.action
    });

  } catch (error) {
    console.error('Error processing message:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Debug endpoint to check user status
app.get('/api/users/:phoneNumber', (req, res) => {
  const { phoneNumber } = req.params;
  const user = userService.getUser(phoneNumber);
  const onboarding = userService.getOnboardingStatus(phoneNumber);
  const conversationHistory = userService.getConversationHistory(phoneNumber);
  
  res.json({
    user: user || null,
    exists: userService.userExists(phoneNumber),
    onboarding: onboarding,
    conversationHistory: conversationHistory,
    historyCount: conversationHistory.length
  });
});

// Endpoint to clear conversation history
app.delete('/api/users/:phoneNumber/history', (req, res) => {
  const { phoneNumber } = req.params;
  userService.clearConversationHistory(phoneNumber);
  res.json({
    success: true,
    message: 'Conversation history cleared'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Webhook endpoint: http://localhost:${PORT}/api/whatsapp/message`);
  console.log(`🤖 Intent Service: ${process.env.OPENAI_API_KEY ? 'Enabled' : 'Disabled (set OPENAI_API_KEY)'}`);
});
