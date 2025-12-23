// Server Entry Point
const app = require('./app');

const PORT = process.env.PORT || 4000;

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Webhook endpoint: http://localhost:${PORT}/api/whatsapp/message`);
  console.log(`👤 User endpoint: http://localhost:${PORT}/api/users/:phoneNumber`);
  console.log(`🤖 Intent Service: ${process.env.OPENAI_API_KEY ? 'Enabled' : 'Disabled (set OPENAI_API_KEY)'}`);
});
