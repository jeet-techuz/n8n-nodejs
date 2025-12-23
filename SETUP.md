# WhatsApp Cloud API ↔ n8n ↔ Node.js Setup Guide

This guide will walk you through setting up a complete end-to-end integration between Meta WhatsApp Cloud API, n8n, and a Node.js backend.

## Architecture Overview

```
WhatsApp User → Meta (WhatsApp Cloud API) → n8n → Node.js → n8n → Meta → WhatsApp User
```

**Flow:**
1. User sends "Hi" via WhatsApp
2. Meta sends webhook to n8n
3. n8n extracts message and forwards to Node.js backend
4. Node.js processes message and returns reply with 3 options
5. n8n sends reply back to Meta
6. Meta delivers message to WhatsApp user

---

## Part 1: Node.js Backend Setup

### Step 1.1: Install Dependencies

```bash
cd /home/jeet-techuz/Desktop/n8n-nodejs
npm install
```

### Step 1.2: Configure Environment

Create a `.env` file:

```bash
cp .env.example .env
```

Edit `.env` and set:
```
PORT=4000
BACKEND_URL=http://localhost:4000
```

### Step 1.3: Start the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:4000`

### Step 1.4: Test the Backend

Test the endpoint directly:

```bash
curl -X POST http://localhost:4000/api/whatsapp/message \
  -H "Content-Type: application/json" \
  -d '{"from":"919876543210","message":"Hi"}'
```

Expected response:
```json
{
  "success": true,
  "reply": "Hello! How can I help you today? Please choose an option:\n\n1️⃣ Option 1: Get Information\n2️⃣ Option 2: Request Support\n3️⃣ Option 3: Contact Us",
  "originalMessage": "Hi",
  "from": "919876543210"
}
```

---

## Part 2: Meta (WhatsApp Cloud API) Configuration

### Step 2.1: Prerequisites

You need:
- A Meta Developer account (https://developers.facebook.com/)
- A WhatsApp Business Account
- A Meta App with WhatsApp product enabled

### Step 2.2: Get Required Credentials

1. **Go to Meta for Developers:**
   - Visit https://developers.facebook.com/apps
   - Select your app

2. **Get Phone Number ID:**
   - Navigate to: **WhatsApp → API Setup**
   - Copy the **Phone number ID** (e.g., `123456789012345`)
   - This is your `WABA_PHONE_NUMBER_ID`

3. **Get Access Token:**
   - In the same **API Setup** page
   - Copy the **Temporary access token** (for testing)
   - For production, generate a **Permanent access token**:
     - Go to **WhatsApp → API Setup → Access Tokens**
     - Click **"Generate Token"** or use an existing permanent token
   - This is your `WHATSAPP_TOKEN`

4. **Create a Verify Token:**
   - Create a secure random string (e.g., `my-secure-verify-token-2024`)
   - This will be your `META_VERIFY_TOKEN`
   - **Important:** Save this token - you'll need it in both Meta and n8n

### Step 2.3: Understand Meta Webhook Payload

When a user sends a message, Meta sends a POST request to your webhook with this structure:

```json
{
  "object": "whatsapp_business_account",
  "entry": [
    {
      "id": "WHATSAPP_BUSINESS_ACCOUNT_ID",
      "changes": [
        {
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "15550555555",
              "phone_number_id": "123456789012345"
            },
            "contacts": [
              {
                "profile": {
                  "name": "John Doe"
                },
                "wa_id": "919876543210"
              }
            ],
            "messages": [
              {
                "from": "919876543210",
                "id": "wamid.xxx",
                "timestamp": "1234567890",
                "text": {
                  "body": "Hi"
                },
                "type": "text"
              }
            ]
          },
          "field": "messages"
        }
      ]
    }
  ]
}
```

**Key fields extracted by n8n:**
- `from`: User's WhatsApp number (e.g., "919876543210")
- `message`: The text message content (e.g., "Hi")
- `messageId`: Unique message ID

---

## Part 3: n8n Workflow Setup

### Step 3.1: Import the Workflow

1. **Open n8n:**
   - If using n8n Cloud: https://app.n8n.cloud
   - If using self-hosted: http://localhost:5678

2. **Import workflow:**
   - Click **"Workflows"** → **"Import from File"**
   - Select `n8n/whatsapp-workflow.json`
   - The workflow will be imported with all nodes

### Step 3.2: Configure Environment Variables

1. **Go to Settings → Environment Variables**

2. **Add these variables:**

   | Variable Name | Value | Description |
   |--------------|-------|-------------|
   | `META_VERIFY_TOKEN` | `my-secure-verify-token-2024` | Same token you'll use in Meta webhook config |
   | `WABA_PHONE_NUMBER_ID` | `123456789012345` | Your WhatsApp Phone Number ID from Meta |
   | `WHATSAPP_TOKEN` | `your-access-token-here` | Your WhatsApp access token from Meta |
   | `BACKEND_BASE_URL` | `http://localhost:4000` | Your Node.js backend URL |

   **Note:** For n8n Cloud, if your backend is on localhost, you'll need to:
   - Use a service like ngrok to expose your local server
   - Or deploy your Node.js backend to a public URL

### Step 3.3: Configure HTTP Header Auth for WhatsApp API

1. **In the "Send WhatsApp" node:**
   - Click on the node
   - Under **Authentication**, select **"Header Auth"**
   - Click **"Create New Credential"**
   - **Name:** `Authorization`
   - **Value:** `Bearer {{ $env.WHATSAPP_TOKEN }}`
   - Or use: **"Generic Credential Type"** → **"HTTP Header Auth"**
     - **Name:** `Authorization`
     - **Value:** `Bearer YOUR_TOKEN_HERE` (replace with actual token)

2. **Alternative (simpler):** Update the node to use the token directly:
   - In the "Send WhatsApp" node, add a header:
     - **Name:** `Authorization`
     - **Value:** `Bearer {{ $env.WHATSAPP_TOKEN }}`

### Step 3.4: Get Webhook URLs

1. **Activate the workflow:**
   - Toggle the workflow switch to **"Active"** (top right)

2. **Get the GET webhook URL (for verification):**
   - Click on **"Webhook Verify"** node
   - Copy the **Production URL** (e.g., `https://your-instance.app.n8n.cloud/webhook/whatsapp`)
   - **Important:** This is the URL you'll use in Meta for webhook verification

3. **Note the POST webhook URL:**
   - Click on **"Webhook Inbound"** node
   - The URL should be the same path but will receive POST requests
   - Meta will send messages to this endpoint

### Step 3.5: Workflow Node Explanation

**Webhook Verify (GET):**
- Receives Meta's verification request
- Checks if `hub.verify_token` matches `META_VERIFY_TOKEN`
- Returns `hub.challenge` if valid, 403 if invalid

**Webhook Inbound (POST):**
- Receives incoming messages from Meta
- Extracts `from` and `message` from the payload

**Extract Message:**
- Code node that parses Meta's webhook payload
- Extracts: `from`, `message`, `messageId`

**Call Backend:**
- Sends POST request to Node.js backend
- Sends: `{ "from": "...", "message": "..." }`
- Receives: `{ "reply": "...", "success": true }`

**Send WhatsApp:**
- Sends reply back to Meta using Graph API
- Endpoint: `https://graph.facebook.com/v18.0/{PHONE_NUMBER_ID}/messages`
- Uses access token for authentication

**Respond OK:**
- Returns 200 OK to Meta to acknowledge receipt

---

## Part 4: Connect Meta to n8n

### Step 4.1: Configure Webhook in Meta

1. **Go to Meta for Developers:**
   - https://developers.facebook.com/apps
   - Select your app

2. **Navigate to Webhook Configuration:**
   - Go to: **WhatsApp → Configuration → Webhook**
   - Click **"Edit"** or **"Add Callback URL"**

3. **Enter Webhook Details:**
   - **Callback URL:** Paste your n8n GET webhook URL from Step 3.4
     - Example: `https://your-instance.app.n8n.cloud/webhook/whatsapp`
   - **Verify Token:** Enter the EXACT same value as `META_VERIFY_TOKEN` in n8n
     - Example: `my-secure-verify-token-2024`
   - Click **"Verify and Save"**

4. **Subscribe to Webhook Fields:**
   - Under **"Webhook fields"**, check: **`messages`**
   - Make sure it's subscribed (green checkmark)

### Step 4.2: Verify Webhook Connection

After clicking "Verify and Save":
- Meta will send a GET request to your webhook with:
  - `hub.mode=subscribe`
  - `hub.verify_token=your-token`
  - `hub.challenge=random-string`

- Your n8n workflow should:
  1. Receive the GET request
  2. Check if token matches
  3. Return the challenge string

- Meta should show: **"Verified"** status ✅

**If verification fails:**
- Check that the verify token matches exactly (case-sensitive)
- Ensure the workflow is activated in n8n
- Check n8n execution logs to see what was received

---

## Part 5: Testing the Complete Flow

### Step 5.1: Ensure All Services Are Running

1. **Node.js backend:** `npm run dev` (should show "Server running on http://localhost:4000")
2. **n8n workflow:** Activated and showing as "Active"
3. **Meta webhook:** Verified and subscribed to `messages`

### Step 5.2: Send a Test Message

1. **Send "Hi" from WhatsApp:**
   - Open WhatsApp on your phone
   - Send a message to your WhatsApp Business number
   - Message: `Hi`

### Step 5.3: Monitor the Flow

**In n8n:**
1. Go to **"Executions"** tab
2. You should see a new execution for the incoming message
3. Click on it to see the flow through each node:
   - Webhook Inbound (received message)
   - Extract Message (parsed data)
   - Call Backend (sent to Node.js, received reply)
   - Send WhatsApp (sent reply to Meta)
   - Respond OK (acknowledged)

**In Node.js console:**
- You should see: `Received message from 919876543210: Hi`

**In WhatsApp:**
- You should receive a reply with three options:
  ```
  Hello! How can I help you today? Please choose an option:

  1️⃣ Option 1: Get Information
  2️⃣ Option 2: Request Support
  3️⃣ Option 3: Contact Us
  ```

### Step 5.4: Test Option Selection

Send `1`, `2`, or `3` from WhatsApp and verify you get the appropriate response.

---

## Part 6: Data Flow Details

### What Meta Sends to n8n

**Webhook Verification (GET):**
```
GET /webhook/whatsapp?hub.mode=subscribe&hub.verify_token=YOUR_TOKEN&hub.challenge=RANDOM_STRING
```

**Incoming Message (POST):**
```json
{
  "object": "whatsapp_business_account",
  "entry": [{
    "changes": [{
      "value": {
        "messages": [{
          "from": "919876543210",
          "text": { "body": "Hi" }
        }]
      }
    }]
  }]
}
```

### How n8n Processes the Message

1. **Webhook Inbound** receives POST from Meta
2. **Extract Message** code node parses the JSON:
   ```javascript
   from = "919876543210"
   message = "Hi"
   ```
3. **Call Backend** sends to Node.js:
   ```json
   {
     "from": "919876543210",
     "message": "Hi"
   }
   ```

### How Node.js Sends the Response

Node.js receives the request and returns:
```json
{
  "success": true,
  "reply": "Hello! How can I help you today?...",
  "originalMessage": "Hi",
  "from": "919876543210"
}
```

### How n8n Sends Back to WhatsApp

**Send WhatsApp** node makes POST request to Meta Graph API:
```
POST https://graph.facebook.com/v18.0/{PHONE_NUMBER_ID}/messages
Headers:
  Authorization: Bearer {WHATSAPP_TOKEN}
  Content-Type: application/json
Body:
{
  "messaging_product": "whatsapp",
  "to": "919876543210",
  "type": "text",
  "text": {
    "body": "Hello! How can I help you today?..."
  }
}
```

---

## Troubleshooting

### Issue: Webhook Verification Fails

**Symptoms:** Meta shows "The callback URL or verify token couldn't be validated"

**Solutions:**
1. ✅ Verify token must match exactly (case-sensitive, no spaces)
2. ✅ Use the GET webhook URL (from "Webhook Verify" node)
3. ✅ Ensure workflow is activated in n8n
4. ✅ Check n8n execution logs to see what Meta sent
5. ✅ For n8n Cloud, ensure you're using Production URL, not test URL

### Issue: Messages Not Received in n8n

**Symptoms:** No executions appear when sending WhatsApp messages

**Solutions:**
1. ✅ Check Meta webhook is verified and subscribed to `messages`
2. ✅ Ensure workflow is activated
3. ✅ Check Meta app is in correct mode (Development/Live)
4. ✅ Verify phone number is registered and can receive messages

### Issue: Backend Not Receiving Requests

**Symptoms:** n8n shows error in "Call Backend" node

**Solutions:**
1. ✅ Ensure Node.js server is running (`npm run dev`)
2. ✅ Check `BACKEND_BASE_URL` in n8n environment variables
3. ✅ For n8n Cloud, use ngrok or public URL (localhost won't work)
4. ✅ Test backend directly with curl (see Step 1.4)

### Issue: WhatsApp Messages Not Sending

**Symptoms:** Backend responds but user doesn't receive message

**Solutions:**
1. ✅ Verify `WHATSAPP_TOKEN` is valid and has send permissions
2. ✅ Check `WABA_PHONE_NUMBER_ID` is correct
3. ✅ Ensure phone number is registered in Meta
4. ✅ Check n8n execution logs for Graph API errors
5. ✅ Verify recipient number format (with country code, no +)

### Issue: 401 Unauthorized from Graph API

**Solutions:**
1. ✅ Regenerate access token in Meta
2. ✅ Ensure token has `whatsapp_business_messaging` permission
3. ✅ Check token hasn't expired (use permanent token for production)

---

## Next Steps

- Add message persistence (database)
- Implement conversation state management
- Add support for media messages (images, documents)
- Implement user authentication/authorization
- Add error handling and retry logic
- Set up logging and monitoring

---

## Support

For issues:
1. Check n8n execution logs
2. Check Node.js console output
3. Verify all environment variables
4. Test each component independently (backend, n8n, Meta)

