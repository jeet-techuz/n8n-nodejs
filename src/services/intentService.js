const OpenAI = require('openai');

class IntentService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  /**
   * Check if message is a common greeting
   */
  isGreeting(message) {
    const greetings = ['hi', 'hello', 'hey', 'hey there', 'hi there', 'good morning', 'good afternoon', 'good evening', 'greetings', 'howdy'];
    const messageLower = message.trim().toLowerCase();
    return greetings.some(greeting => messageLower === greeting || messageLower.startsWith(greeting + ' '));
  }

  /**
   * Analyze user intent using OpenAI with conversation history
   */
  async analyzeIntent(message, userContext = {}, conversationHistory = []) {
    try {
      const systemPrompt = `You are an intent classification system for a WhatsApp business service. 
Analyze the user's message and determine their intent. Return ONLY one of these intents:
- "invoice_submission": User wants to submit an invoice
- "sign_contract": User wants to sign contracts
- "join_crew": User wants to join as crew member
- "join_vendor": User wants to join as vendor
- "onboarding": User is in onboarding process
- "general_inquiry": General question or inquiry
- "other": Anything else

Context: ${JSON.stringify(userContext)}

${conversationHistory.length > 0 ? `Previous conversation context (last ${conversationHistory.length} messages) is provided to help understand the conversation flow.` : ''}

Return ONLY the intent name, nothing else.`;

      // Build messages array with conversation history
      const messages = [
        { role: 'system', content: systemPrompt }
      ];

      // Add conversation history (excluding the current message)
      if (conversationHistory.length > 0) {
        // Add last N messages from history (excluding current)
        const historyToInclude = conversationHistory.slice(-10); // Last 10 messages for context
        messages.push(...historyToInclude);
      }

      // Add current user message
      messages.push({ role: 'user', content: message });

      const completion = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: messages,
        temperature: 0.3,
        max_tokens: 50
      });

      const intent = completion.choices[0].message.content.trim().toLowerCase();
      
      // Validate intent
      const validIntents = ['invoice_submission', 'sign_contract', 'join_crew', 'join_vendor', 'onboarding', 'general_inquiry', 'other'];
      if (validIntents.includes(intent)) {
        return intent;
      }
      
      // Fallback to general_inquiry if intent is not recognized
      return 'general_inquiry';
    } catch (error) {
      console.error('Error analyzing intent:', error);
      // Fallback to general_inquiry on error
      return 'general_inquiry';
    }
  }

  /**
   * Generate dynamic response from OpenAI for general inquiries
   */
  async generateDynamicResponse(message, userContext = {}, conversationHistory = []) {
    try {
      const systemPrompt = `You are a helpful assistant for a WhatsApp business service. 
You help users with:
- Invoice submissions
- Contract signing
- Onboarding as crew or vendor
- General inquiries and questions

Context: ${JSON.stringify(userContext)}

${conversationHistory.length > 0 ? `Previous conversation context (last ${conversationHistory.length} messages) is provided to help you understand the conversation flow.` : ''}

Provide a helpful, friendly, and concise response to the user's question. Be conversational and natural.`;

      // Build messages array with conversation history
      const messages = [
        { role: 'system', content: systemPrompt }
      ];

      // Add conversation history (excluding the current message)
      if (conversationHistory.length > 0) {
        // Add last N messages from history (excluding current)
        const historyToInclude = conversationHistory.slice(-10); // Last 10 messages for context
        messages.push(...historyToInclude);
      }

      // Add current user message
      messages.push({ role: 'user', content: message });

      const completion = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: messages,
        temperature: 0.7,
        max_tokens: 200
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      console.error('Error generating dynamic response:', error);
      // Fallback to a default message
      return 'I\'m here to help! How can I assist you today?';
    }
  }

  /**
   * Get response based on intent
   */
  async getIntentResponse(intent, userExists, message = '', userContext = {}, conversationHistory = []) {
    const responses = {
      invoice_submission: {
        message: 'I can help you submit an invoice. Please provide the invoice details.',
        action: 'invoice_submission'
      },
      sign_contract: {
        message: 'I can help you sign contracts via WhatsApp. Let me guide you through the process.',
        action: 'sign_contract'
      },
      join_crew: {
        message: 'Great! Let\'s get you onboarded as Crew. I\'ll collect some information from you.',
        action: 'start_onboarding',
        role: 'crew'
      },
      join_vendor: {
        message: 'Great! Let\'s get you onboarded as Vendor. I\'ll collect some information from you.',
        action: 'start_onboarding',
        role: 'vendor'
      }
    };

    // For general_inquiry and other, generate dynamic response from OpenAI
    if (intent === 'general_inquiry' || intent === 'other') {
      const dynamicMessage = await this.generateDynamicResponse(message, userContext, conversationHistory);
      return {
        message: dynamicMessage,
        action: 'show_options'
      };
    }

    return responses[intent] || {
      message: 'I\'m here to help! How can I assist you today?',
      action: 'show_options'
    };
  }
}

module.exports = new IntentService();

