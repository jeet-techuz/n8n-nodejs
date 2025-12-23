# WhatsApp Cloud API ↔ n8n ↔ Node.js Integration

A complete end-to-end integration that receives WhatsApp messages from Meta (WhatsApp Cloud API), processes them through n8n, forwards to a Node.js backend, and sends replies back to users.

## 🎯 What This Does

When a user sends a message via WhatsApp:
1. **Meta** receives the message and sends a webhook to **n8n**
2. **n8n** extracts the message and forwards it to **Node.js**
3. **Node.js** processes the message:
   - **Greetings**: Shows appropriate options based on user status (existing/new)
   - **Other messages**: Uses OpenAI Intent Service to analyze intent and route accordingly
4. **Node.js** returns a reply (with interactive buttons or text)
5. **n8n** sends the reply back to **Meta**
6. **Meta** delivers the message to the **WhatsApp user**

### 🤖 Intent Service Features

- **Smart Greeting Detection**: Recognizes common greetings without API calls
- **OpenAI-Powered Intent Analysis**: Understands user intent from natural language
- **User Management**: Tracks existing vs new users
- **Onboarding Flow**: Step-by-step data collection for Crew and Vendor registration
- **Intelligent Routing**: Routes messages based on intent and user status

## 📁 Project Structure

```
n8n-nodejs/
├── src/
│   ├── server.js              # Node.js Express server
│   └── services/
│       ├── intentService.js    # OpenAI Intent Service
│       ├── userService.js      # User management
│       └── onboardingService.js # Onboarding flow
├── n8n/
│   └── whatsapp-workflow.json  # n8n workflow to import
├── package.json                # Node.js dependencies
├── .env.example                # Environment variables template
├── .gitignore                  # Git ignore file
├── SETUP.md                    # Detailed setup instructions
├── INTENT_SERVICE.md          # Intent Service documentation
├── QUICK_START.md             # Quick start guide
└── README.md                   # This file
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env and set PORT=4000
```

### 3. Start Node.js Server

```bash
npm run dev
```

Server will run on `http://localhost:4000`

### 4. Import n8n Workflow

1. Open n8n (Cloud or self-hosted)
2. Import `n8n/whatsapp-workflow.json`
3. Configure environment variables in n8n:
   - `META_VERIFY_TOKEN`: Your verify token
   - `WABA_PHONE_NUMBER_ID`: WhatsApp Phone Number ID
   - `WHATSAPP_TOKEN`: WhatsApp access token
   - `BACKEND_BASE_URL`: `http://localhost:4000` (or public URL)

### 5. Configure Meta Webhook

1. Go to Meta for Developers → Your App → WhatsApp → Configuration → Webhook
2. Set Callback URL to your n8n webhook URL (GET webhook)
3. Set Verify Token (same as `META_VERIFY_TOKEN` in n8n)
4. Subscribe to `messages` field

### 6. Test

Send "Hi" from WhatsApp to your business number. You should receive a reply with three options!

## 📖 Detailed Instructions

For complete step-by-step setup instructions, including:
- Meta (WhatsApp Cloud API) configuration
- n8n workflow setup
- Data flow explanations
- Troubleshooting guide

See **[SETUP.md](./SETUP.md)**

## 🔧 API Endpoints

### POST `/api/whatsapp/message`

Receives messages from n8n and returns replies.

**Request:**
```json
{
  "from": "919876543210",
  "message": "Hi"
}
```

**Response:**
```json
{
  "success": true,
  "reply": "Hello! How can I help you today? Please choose an option:\n\n1️⃣ Option 1: Get Information\n2️⃣ Option 2: Request Support\n3️⃣ Option 3: Contact Us",
  "originalMessage": "Hi",
  "from": "919876543210"
}
```

### GET `/health`

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "message": "Server is running"
}
```

## 🧪 Testing

### Test Backend Directly

```bash
curl -X POST http://localhost:4000/api/whatsapp/message \
  -H "Content-Type: application/json" \
  -d '{"from":"919876543210","message":"Hi"}'
```

### Test Health Endpoint

```bash
curl http://localhost:4000/health
```

## 📊 Message Flow

```
WhatsApp User
    ↓ (sends "Hi")
Meta WhatsApp Cloud API
    ↓ (webhook POST)
n8n Webhook Inbound
    ↓ (extracts from, message)
n8n Extract Message
    ↓ (forwards to backend)
Node.js /api/whatsapp/message
    ↓ (processes & returns reply)
n8n Call Backend
    ↓ (sends reply to Meta)
n8n Send WhatsApp
    ↓ (Graph API POST)
Meta WhatsApp Cloud API
    ↓ (delivers message)
WhatsApp User
    ↑ (receives reply with 3 options)
```

## 🔑 Required Credentials

1. **META_VERIFY_TOKEN**: Random secure string for webhook verification
2. **WABA_PHONE_NUMBER_ID**: WhatsApp Business Phone Number ID from Meta
3. **WHATSAPP_TOKEN**: WhatsApp access token from Meta (permanent token recommended)
4. **BACKEND_BASE_URL**: URL of your Node.js backend (e.g., `http://localhost:4000`)
5. **OPENAI_API_KEY**: OpenAI API key for Intent Service (get from https://platform.openai.com/api-keys)
6. **OPENAI_MODEL**: (Optional) OpenAI model to use (defaults to `gpt-3.5-turbo`)

## 🐛 Troubleshooting

### Webhook Verification Fails
- Verify token must match exactly (case-sensitive)
- Use GET webhook URL from n8n
- Ensure workflow is activated

### Messages Not Received
- Check Meta webhook is verified and subscribed to `messages`
- Verify workflow is active in n8n
- Check n8n execution logs

### Backend Not Receiving Requests
- Ensure Node.js server is running
- Check `BACKEND_BASE_URL` in n8n environment variables
- For n8n Cloud, use ngrok or public URL (localhost won't work)

### WhatsApp Messages Not Sending
- Verify `WHATSAPP_TOKEN` is valid
- Check `WABA_PHONE_NUMBER_ID` is correct
- Ensure phone number is registered in Meta

See **[SETUP.md](./SETUP.md)** for detailed troubleshooting.

## 📝 Next Steps

- ✅ Intent Service with OpenAI integration
- ✅ User management system
- ✅ Onboarding flow for Crew and Vendor
- ✅ Smart greeting detection
- 🔄 Add database persistence (currently in-memory)
- 🔄 Support media messages (images, documents)
- 🔄 Implement conversation state management
- 🔄 Add error handling and retries
- 🔄 Set up logging and monitoring

## 📚 Documentation

- **[SETUP.md](./SETUP.md)** - Complete setup instructions
- **[INTENT_SERVICE.md](./INTENT_SERVICE.md)** - Intent Service documentation
- **[QUICK_START.md](./QUICK_START.md)** - Quick start guide

## 📄 License

ISC
# n8n-nodejs
