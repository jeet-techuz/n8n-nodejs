// In-memory user storage (replace with database in production)
const users = new Map();

class UserService {
  /**
   * Check if user exists
   */
  userExists(phoneNumber) {
    return users.has(phoneNumber);
  }

  /**
   * Get user by phone number
   */
  getUser(phoneNumber) {
    return users.get(phoneNumber) || null;
  }

  /**
   * Create or update user
   */
  createOrUpdateUser(phoneNumber, userData) {
    const existingUser = users.get(phoneNumber) || {};
    const updatedUser = {
      phoneNumber,
      createdAt: existingUser.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...existingUser,
      ...userData
    };
    users.set(phoneNumber, updatedUser);
    return updatedUser;
  }

  /**
   * Set user onboarding status
   */
  setOnboardingStatus(phoneNumber, status, data = {}) {
    const user = this.getUser(phoneNumber) || this.createOrUpdateUser(phoneNumber, {});
    user.onboarding = {
      status, // 'not_started', 'in_progress', 'completed'
      currentStep: data.currentStep || null,
      data: data.data || {},
      startedAt: data.startedAt || new Date().toISOString()
    };
    return this.createOrUpdateUser(phoneNumber, user);
  }

  /**
   * Get user onboarding status
   */
  getOnboardingStatus(phoneNumber) {
    const user = this.getUser(phoneNumber);
    return user?.onboarding || { status: 'not_started' };
  }

  /**
   * Get all users (for debugging)
   */
  getAllUsers() {
    return Array.from(users.values());
  }

  /**
   * Add message to conversation history
   */
  addMessageToHistory(phoneNumber, role, content) {
    const user = this.getUser(phoneNumber) || this.createOrUpdateUser(phoneNumber, {});
    
    if (!user.conversationHistory) {
      user.conversationHistory = [];
    }

    user.conversationHistory.push({
      role: role, // 'user' or 'assistant'
      content: content,
      timestamp: new Date().toISOString()
    });

    // Keep only last N messages (configurable, default 20)
    const maxHistory = parseInt(process.env.MAX_CONVERSATION_HISTORY || '20');
    if (user.conversationHistory.length > maxHistory) {
      user.conversationHistory = user.conversationHistory.slice(-maxHistory);
    }

    return this.createOrUpdateUser(phoneNumber, user);
  }

  /**
   * Get conversation history
   */
  getConversationHistory(phoneNumber, limit = null) {
    const user = this.getUser(phoneNumber);
    if (!user || !user.conversationHistory) {
      return [];
    }

    const history = user.conversationHistory;
    if (limit && limit > 0) {
      return history.slice(-limit);
    }
    return history;
  }

  /**
   * Clear conversation history
   */
  clearConversationHistory(phoneNumber) {
    const user = this.getUser(phoneNumber);
    if (user) {
      user.conversationHistory = [];
      return this.createOrUpdateUser(phoneNumber, user);
    }
    return null;
  }

  /**
   * Get formatted conversation history for OpenAI
   * Returns array of {role, content} objects
   */
  getFormattedHistory(phoneNumber, limit = 10) {
    const history = this.getConversationHistory(phoneNumber, limit);
    return history.map(msg => ({
      role: msg.role,
      content: msg.content
    }));
  }
}

module.exports = new UserService();

