const userService = require('./userService');

class OnboardingService {
  constructor() {
    this.onboardingSteps = {
      crew: [
        { step: 'name', question: 'What is your full name?', field: 'name' },
        { step: 'email', question: 'What is your email address?', field: 'email' },
        { step: 'phone', question: 'What is your phone number?', field: 'phone' },
        { step: 'experience', question: 'How many years of experience do you have?', field: 'experience' },
        { step: 'skills', question: 'What are your key skills? (comma-separated)', field: 'skills' },
        { step: 'availability', question: 'What is your availability? (Full-time/Part-time)', field: 'availability' }
      ],
      vendor: [
        { step: 'company_name', question: 'What is your company name?', field: 'companyName' },
        { step: 'contact_person', question: 'What is the contact person\'s name?', field: 'contactPerson' },
        { step: 'email', question: 'What is your business email address?', field: 'email' },
        { step: 'phone', question: 'What is your business phone number?', field: 'phone' },
        { step: 'services', question: 'What services does your company provide?', field: 'services' },
        { step: 'tax_id', question: 'What is your tax ID or registration number?', field: 'taxId' }
      ]
    };
  }

  /**
   * Start onboarding process
   */
  startOnboarding(phoneNumber, role) {
    const steps = this.onboardingSteps[role];
    if (!steps) {
      throw new Error(`Invalid role: ${role}`);
    }

    userService.setOnboardingStatus(phoneNumber, 'in_progress', {
      currentStep: 0,
      role,
      data: {}
    });

    return {
      message: steps[0].question,
      step: steps[0].step,
      role,
      totalSteps: steps.length,
      currentStep: 1
    };
  }

  /**
   * Process onboarding step
   */
  processStep(phoneNumber, answer) {
    const onboarding = userService.getOnboardingStatus(phoneNumber);
    
    if (onboarding.status !== 'in_progress') {
      return {
        error: 'No onboarding in progress',
        message: 'Please start the onboarding process first.'
      };
    }

    const role = onboarding.role;
    const steps = this.onboardingSteps[role];
    const currentStepIndex = onboarding.currentStep || 0;
    const currentStep = steps[currentStepIndex];

    if (!currentStep) {
      return {
        error: 'Invalid step',
        message: 'Something went wrong. Please start over.'
      };
    }

    // Save answer
    const user = userService.getUser(phoneNumber);
    const onboardingData = user.onboarding.data || {};
    onboardingData[currentStep.field] = answer;

    // Move to next step
    const nextStepIndex = currentStepIndex + 1;

    if (nextStepIndex >= steps.length) {
      // Onboarding complete
      userService.setOnboardingStatus(phoneNumber, 'completed', {
        currentStep: null,
        role,
        data: onboardingData
      });

      // Update user with onboarding data
      userService.createOrUpdateUser(phoneNumber, {
        role,
        ...onboardingData,
        onboardedAt: new Date().toISOString()
      });

      return {
        message: `🎉 Onboarding complete! Thank you for providing your information. We'll review your details and get back to you soon.`,
        completed: true,
        role
      };
    }

    // Update to next step
    userService.setOnboardingStatus(phoneNumber, 'in_progress', {
      currentStep: nextStepIndex,
      role,
      data: onboardingData
    });

    return {
      message: steps[nextStepIndex].question,
      step: steps[nextStepIndex].step,
      role,
      totalSteps: steps.length,
      currentStep: nextStepIndex + 1
    };
  }

  /**
   * Get current onboarding question
   */
  getCurrentQuestion(phoneNumber) {
    const onboarding = userService.getOnboardingStatus(phoneNumber);
    
    if (onboarding.status !== 'in_progress') {
      return null;
    }

    const role = onboarding.role;
    const steps = this.onboardingSteps[role];
    const currentStepIndex = onboarding.currentStep || 0;
    const currentStep = steps[currentStepIndex];

    if (!currentStep) {
      return null;
    }

    return {
      message: currentStep.question,
      step: currentStep.step,
      role,
      totalSteps: steps.length,
      currentStep: currentStepIndex + 1
    };
  }
}

module.exports = new OnboardingService();

