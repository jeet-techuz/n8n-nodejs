// User Model - Data structure and validation
class User {
  constructor(data = {}) {
    this.phoneNumber = data.phoneNumber || null;
    this.role = data.role || null;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
    this.onboarding = data.onboarding || { status: 'not_started' };
    this.conversationHistory = data.conversationHistory || [];
    
    // Onboarding data fields
    this.name = data.name || null;
    this.email = data.email || null;
    this.phone = data.phone || null;
    this.experience = data.experience || null;
    this.skills = data.skills || null;
    this.availability = data.availability || null;
    this.companyName = data.companyName || null;
    this.contactPerson = data.contactPerson || null;
    this.services = data.services || null;
    this.taxId = data.taxId || null;
    this.onboardedAt = data.onboardedAt || null;
  }

  /**
   * Validate user data
   */
  validate() {
    if (!this.phoneNumber) {
      throw new Error('Phone number is required');
    }
    return true;
  }

  /**
   * Convert to JSON
   */
  toJSON() {
    return {
      phoneNumber: this.phoneNumber,
      role: this.role,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      onboarding: this.onboarding,
      conversationHistory: this.conversationHistory,
      name: this.name,
      email: this.email,
      phone: this.phone,
      experience: this.experience,
      skills: this.skills,
      availability: this.availability,
      companyName: this.companyName,
      contactPerson: this.contactPerson,
      services: this.services,
      taxId: this.taxId,
      onboardedAt: this.onboardedAt
    };
  }

  /**
   * Update user data
   */
  update(data) {
    Object.keys(data).forEach(key => {
      if (this.hasOwnProperty(key)) {
        this[key] = data[key];
      }
    });
    this.updatedAt = new Date().toISOString();
    return this;
  }
}

module.exports = User;

