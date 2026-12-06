import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { startNotificationScheduler } from './services/scheduler.service.js';

const PORT = process.env.PORT || 5000;

function validateEnv() {
  const required = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }
}

async function startServer() {
  try {
    validateEnv();
    await connectDB();
    console.log('Connected to MongoDB');
    startNotificationScheduler();
    app.listen(PORT, () => {
      console.log(`TaskFlow backend listening on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
