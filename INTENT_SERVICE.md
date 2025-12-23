# Intent Service Documentation

## Overview

The Intent Service is an intelligent message routing system that uses OpenAI API to analyze user messages and route them to the appropriate service. It provides a structured, intent-driven approach to handling WhatsApp conversations.

### 🧠 Conversation Memory

The system maintains conversation history for each user, providing context to the Intent Service for better understanding:
- **Automatic Storage**: All user messages and assistant responses are saved
- **Context-Aware**: Last 10 messages are included when analyzing intent
- **Configurable**: Set `MAX_CONVERSATION_HISTORY` to control history size (default: 20)
- **Smart Truncation**: Older messages are automatically removed to manage memory

## Architecture

```
User Message → Greeting Check → Intent Service (OpenAI) → Action Router → Response
```

### Components

1. **Intent Service** (`src/services/intentService.js`)
   - Detects common greetings
   - Analyzes user intent using OpenAI API
   - Routes messages to appropriate handlers

2. **User Service** (`src/services/userService.js`)
   - Manages user existence and data
   - Tracks onboarding status
   - Stores user information (in-memory, can be upgraded to database)

3. **Onboarding Service** (`src/services/onboardingService.js`)
   - Manages step-by-step onboarding process
   - Handles Crew and Vendor onboarding flows
   - Collects required information progressively

## User Flow

### 1. Greeting Detection

When a user sends a greeting (hi, hello, hey, etc.):
- **Existing User**: Receives 3 options:
  - Invoice Submission
  - Sign Contracts
  - Other Inquiry

- **New User**: Receives 2 options:
  - Join as Crew
  - Join as Vendor

### 2. Intent Analysis

For non-greeting messages:
- Message is sent to OpenAI Intent Service
- Intent is classified into one of:
  - `invoice_submission`: User wants to submit an invoice
  - `sign_contract`: User wants to sign contracts
  - `join_crew`: User wants to join as crew
  - `join_vendor`: User wants to join as vendor
  - `onboarding`: User is in onboarding process
  - `general_inquiry`: General question
  - `other`: Anything else

### 3. Onboarding Flow

When user selects "Join as Crew" or "Join as Vendor":

**Crew Onboarding Steps:**
1. Full name
2. Email address
3. Phone number
4. Years of experience
5. Key skills
6. Availability (Full-time/Part-time)

**Vendor Onboarding Steps:**
1. Company name
2. Contact person name
3. Business email
4. Business phone
5. Services provided
6. Tax ID or registration number

## Configuration

### Environment Variables

Add to your `.env` file:

```bash
# OpenAI API Configuration
OPENAI_API_KEY=your-openai-api-key-here
OPENAI_MODEL=gpt-3.5-turbo  # Optional, defaults to gpt-3.5-turbo

# Conversation History Configuration
MAX_CONVERSATION_HISTORY=20  # Maximum messages to keep (default: 20)
```

### Getting OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Sign up or log in
3. Create a new API key
4. Copy and add to `.env` file

## API Endpoints

### POST `/api/whatsapp/message`

Receives messages from n8n and processes them.

**Request:**
```json
{
  "from": "919876543210",
  "message": "I want to submit an invoice"
}
```

**Response (Intent-based):**
```json
{
  "success": true,
  "reply": "I can help you submit an invoice. Please provide the invoice details.",
  "originalMessage": "I want to submit an invoice",
  "from": "919876543210",
  "intent": "invoice_submission",
  "action": "invoice_submission"
}
```

**Response (Onboarding started):**
```json
{
  "success": true,
  "reply": "Great! Let's get you onboarded as Crew. I'll collect some information from you.",
  "originalMessage": "join crew",
  "from": "919876543210",
  "intent": "join_crew",
  "onboarding": {
    "started": true,
    "role": "crew",
    "step": "name",
    "currentStep": 1,
    "totalSteps": 6
  }
}
```

### GET `/api/users/:phoneNumber`

Check user status, onboarding progress, and conversation history.

**Response:**
```json
{
  "user": {
    "phoneNumber": "919876543210",
    "role": "crew",
    "name": "John Doe",
    "email": "john@example.com",
    "onboardedAt": "2024-12-22T10:00:00.000Z"
  },
  "exists": true,
  "onboarding": {
    "status": "completed",
    "role": "crew",
    "data": {
      "name": "John Doe",
      "email": "john@example.com"
    }
  },
  "conversationHistory": [
    {
      "role": "user",
      "content": "Hi",
      "timestamp": "2024-12-22T10:00:00.000Z"
    },
    {
      "role": "assistant",
      "content": "Hello! Welcome. How would you like to join us?",
      "timestamp": "2024-12-22T10:00:01.000Z"
    }
  ],
  "historyCount": 2
}
```

### DELETE `/api/users/:phoneNumber/history`

Clear conversation history for a user.

**Response:**
```json
{
  "success": true,
  "message": "Conversation history cleared"
}
```

## Intent Classification

The OpenAI model is prompted to classify user messages into specific intents. The system includes conversation history for context-aware intent analysis.

### System Prompt

```
You are an intent classification system for a WhatsApp business service. 
Analyze the user's message and determine their intent. Return ONLY one of these intents:
- "invoice_submission": User wants to submit an invoice
- "sign_contract": User wants to sign contracts
- "join_crew": User wants to join as crew member
- "join_vendor": User wants to join as vendor
- "onboarding": User is in onboarding process
- "general_inquiry": General question or inquiry
- "other": Anything else

Context: {user context}
Previous conversation context (last N messages) is provided to help understand the conversation flow.
```

### Conversation History

The system automatically:
1. **Saves Messages**: Every user message and assistant response is stored
2. **Provides Context**: Last 10 messages are included in the OpenAI prompt
3. **Manages Memory**: Keeps only the most recent N messages (configurable)
4. **Improves Accuracy**: Context helps understand follow-up questions and references

**Example:**
```
User: I need help with invoices
Bot: I can help you submit an invoice. Please provide the invoice details.
User: What information do you need?
Bot: [Uses conversation history to understand this is a follow-up about invoices]
```

## Customization

### Adding New Intents

1. Update `intentService.js`:
   - Add new intent to `getIntentResponse()` method
   - Update system prompt in `analyzeIntent()`

2. Update `server.js`:
   - Add handler for new intent in the main route

### Modifying Onboarding Steps

Edit `onboardingService.js`:
- Modify `onboardingSteps.crew` array
- Modify `onboardingSteps.vendor` array
- Each step has: `step`, `question`, `field`

### Changing User Storage

Currently using in-memory storage. To use a database:

1. Replace `userService.js` implementation
2. Use your preferred database (MongoDB, PostgreSQL, etc.)
3. Maintain the same interface methods

## Error Handling

- If OpenAI API fails, system falls back to `general_inquiry` intent
- If invalid intent is returned, system defaults to `general_inquiry`
- Onboarding errors return helpful error messages

## Testing

### Test Greeting (New User)
```bash
curl -X POST http://localhost:4000/api/whatsapp/message \
  -H "Content-Type: application/json" \
  -d '{"from":"919876543210","message":"Hi"}'
```

### Test Intent Analysis
```bash
curl -X POST http://localhost:4000/api/whatsapp/message \
  -H "Content-Type: application/json" \
  -d '{"from":"919876543210","message":"I need to submit an invoice"}'
```

### Test Onboarding
```bash
# Start onboarding
curl -X POST http://localhost:4000/api/whatsapp/message \
  -H "Content-Type: application/json" \
  -d '{"from":"919876543210","message":"join_crew"}'

# Continue onboarding (after receiving question)
curl -X POST http://localhost:4000/api/whatsapp/message \
  -H "Content-Type: application/json" \
  -d '{"from":"919876543210","message":"John Doe"}'
```

## Production Considerations

1. **Database**: Replace in-memory storage with persistent database
2. **Error Logging**: Add proper logging service (Winston, Pino)
3. **Rate Limiting**: Add rate limiting for OpenAI API calls
4. **Caching**: Cache common intents to reduce API calls
5. **Validation**: Add input validation and sanitization
6. **Security**: Add authentication for admin endpoints
7. **Monitoring**: Add monitoring and alerting

## Troubleshooting

### OpenAI API Errors
- Check API key is set correctly
- Verify API key has sufficient credits
- Check network connectivity
- Review OpenAI API status

### Intent Not Recognized
- Intent falls back to `general_inquiry`
- Check system prompt in `intentService.js`
- Consider fine-tuning the prompt
- Review OpenAI model being used

### Onboarding Issues
- Check user exists in system
- Verify onboarding status
- Review step configuration
- Check for data validation errors

