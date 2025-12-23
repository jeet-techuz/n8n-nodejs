# Quick Start Guide - Intent Service

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in:

```bash
cp .env.example .env
```

**Required variables:**
- `OPENAI_API_KEY` - Get from https://platform.openai.com/api-keys
- `META_VERIFY_TOKEN` - Your WhatsApp webhook verify token
- `WABA_PHONE_NUMBER_ID` - WhatsApp Phone Number ID
- `WHATSAPP_TOKEN` - WhatsApp access token

### 3. Start the Server

```bash
npm run dev
```

## How It Works

### Flow Diagram

```
User sends message
    ↓
Is it a greeting?
    ├─ Yes → Show options (existing/new user)
    └─ No → Send to OpenAI Intent Service
                ↓
        Analyze intent
                ↓
        Route to appropriate handler
                ↓
        Return response
```

### Example Interactions

**1. New User sends "Hi":**
```
User: Hi
Bot: Hello! Welcome. How would you like to join us?
     [Join as Crew] [Join as Vendor]
```

**2. Existing User sends "Hi":**
```
User: Hi
Bot: Hello! Welcome back. How can I help you today?
     [Invoice Submission] [Sign Contracts] [Other Inquiry]
```

**3. User wants to join:**
```
User: I want to join as crew
Bot: Great! Let's get you onboarded as Crew. I'll collect some information from you.
     What is your full name?
User: John Doe
Bot: What is your email address?
User: john@example.com
... (continues through all steps)
```

**4. User submits invoice:**
```
User: I need to submit an invoice
Bot: I can help you submit an invoice. Please provide the invoice details 
     (invoice number, amount, date, description).
```

## Testing

### Test Locally

```bash
# Test greeting (new user)
curl -X POST http://localhost:4000/api/whatsapp/message \
  -H "Content-Type: application/json" \
  -d '{"from":"919876543210","message":"Hi"}'

# Test intent analysis
curl -X POST http://localhost:4000/api/whatsapp/message \
  -H "Content-Type: application/json" \
  -d '{"from":"919876543210","message":"I want to submit an invoice"}'

# Check user status
curl http://localhost:4000/api/users/919876543210
```

## Key Features

✅ **Greeting Detection** - Automatically detects common greetings  
✅ **Intent Classification** - Uses OpenAI to understand user intent  
✅ **User Management** - Tracks existing vs new users  
✅ **Onboarding Flow** - Step-by-step data collection  
✅ **Smart Routing** - Routes messages based on intent and user status  

## Next Steps

1. Set up your OpenAI API key
2. Configure WhatsApp credentials
3. Test the flow end-to-end
4. Customize onboarding steps if needed
5. Add database for persistent storage (optional)

For detailed documentation, see [INTENT_SERVICE.md](./INTENT_SERVICE.md)

