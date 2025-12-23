# Conversation Memory Feature

## Overview

The Conversation Memory feature maintains a history of all user interactions, providing context to the Intent Service for better understanding and more accurate responses.

## How It Works

### Automatic Storage

Every message in the conversation is automatically saved:

1. **User Messages**: Stored when received from WhatsApp
2. **Assistant Responses**: Stored when sent back to the user
3. **Metadata**: Each message includes:
   - `role`: 'user' or 'assistant'
   - `content`: The message text
   - `timestamp`: When the message was sent/received

### Context-Aware Intent Analysis

When analyzing user intent with OpenAI:

1. **Retrieves History**: Gets last 10 messages from conversation history
2. **Includes in Prompt**: Adds conversation context to OpenAI API call
3. **Better Understanding**: Helps understand:
   - Follow-up questions
   - References to previous messages
   - Conversation flow and context
   - User intent based on full conversation

### Example Flow

```
User: Hi
Bot: Hello! Welcome. How would you like to join us?
     [Join as Crew] [Join as Vendor]

User: I want to join as crew
Bot: Great! Let's get you onboarded as Crew. I'll collect some information from you.
     What is your full name?

User: John Doe
Bot: What is your email address?

User: What information do you need?
Bot: [Uses conversation history to understand this is about onboarding]
     I need your email address to continue the onboarding process.
```

## Configuration

### Environment Variable

```bash
# Maximum number of messages to keep in conversation history
MAX_CONVERSATION_HISTORY=20
```

**Default**: 20 messages  
**Purpose**: Limits memory usage by keeping only recent messages  
**Behavior**: Older messages are automatically removed when limit is reached

## API Endpoints

### Get Conversation History

```bash
GET /api/users/:phoneNumber
```

**Response includes:**
```json
{
  "conversationHistory": [
    {
      "role": "user",
      "content": "Hi",
      "timestamp": "2024-12-22T10:00:00.000Z"
    },
    {
      "role": "assistant",
      "content": "Hello! Welcome...",
      "timestamp": "2024-12-22T10:00:01.000Z"
    }
  ],
  "historyCount": 2
}
```

### Clear Conversation History

```bash
DELETE /api/users/:phoneNumber/history
```

**Response:**
```json
{
  "success": true,
  "message": "Conversation history cleared"
}
```

## Benefits

### 1. Better Intent Understanding

**Without Memory:**
```
User: What information do you need?
Bot: I'm here to help! How can I assist you today?
```

**With Memory:**
```
User: What information do you need?
Bot: [Sees previous context about onboarding]
     I need your email address to continue the onboarding process.
```

### 2. Contextual Responses

The system understands:
- Follow-up questions
- References to previous messages
- Conversation flow
- User's current state (onboarding, inquiry, etc.)

### 3. Improved User Experience

- More natural conversations
- Better understanding of user needs
- Context-aware responses
- Reduced need for repetition

## Implementation Details

### Storage

Currently uses **in-memory storage** (Map data structure):
- Fast access
- No database required
- Data lost on server restart

**For Production:**
- Replace with database (MongoDB, PostgreSQL, etc.)
- Persist conversation history
- Enable history across server restarts

### Memory Management

- **Automatic Truncation**: Keeps only last N messages
- **Configurable Limit**: Set via `MAX_CONVERSATION_HISTORY`
- **Efficient**: O(1) access, O(n) for history retrieval

### History Format

```javascript
{
  role: 'user' | 'assistant',
  content: 'Message text',
  timestamp: '2024-12-22T10:00:00.000Z'
}
```

## Usage in Code

### Adding Messages

```javascript
// User message
userService.addMessageToHistory(phoneNumber, 'user', messageText);

// Assistant response
userService.addMessageToHistory(phoneNumber, 'assistant', replyMessage);
```

### Retrieving History

```javascript
// Get all history
const history = userService.getConversationHistory(phoneNumber);

// Get formatted history for OpenAI
const formattedHistory = userService.getFormattedHistory(phoneNumber, 10);
```

### Using in Intent Analysis

```javascript
const conversationHistory = userService.getFormattedHistory(from, 10);
const intent = await intentService.analyzeIntent(
  messageText, 
  userContext, 
  conversationHistory
);
```

## Best Practices

1. **Set Appropriate Limits**: Balance between context and memory usage
   - 10-20 messages: Good for most use cases
   - 50+ messages: May increase API costs and latency

2. **Clear When Needed**: Allow users to clear history if needed
   - Privacy concerns
   - Starting fresh conversation
   - Testing purposes

3. **Monitor Usage**: Track conversation history size
   - Check memory usage
   - Monitor API costs (more context = more tokens)

4. **Database Migration**: Plan for production database
   - Design schema for conversation history
   - Implement pagination for large histories
   - Add indexing for fast retrieval

## Troubleshooting

### History Not Being Saved

- Check if `userService.addMessageToHistory()` is called
- Verify user exists in system
- Check for errors in console

### History Too Large

- Reduce `MAX_CONVERSATION_HISTORY` value
- Clear history periodically
- Implement database with pagination

### Context Not Working

- Verify history is being retrieved
- Check OpenAI API call includes history
- Review conversation history format

## Future Enhancements

- [ ] Database persistence
- [ ] Conversation summarization for long histories
- [ ] User-specific history limits
- [ ] History search and filtering
- [ ] Export conversation history
- [ ] Conversation analytics

