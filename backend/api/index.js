// Vercel serverless entry point for the TaskFlow Express API.
import mongoose from 'mongoose';
import app from '../src/app.js';

let connectionPromise = null;

function ensureConnection() {
  if (!connectionPromise) {
    connectionPromise = (async () => {
      if (mongoose.connection.readyState === 0) {
        const { connectDB } = await import('../src/config/db.js');
        await connectDB();
      }
    })().catch((error) => {
      connectionPromise = null;
      throw error;
    });
  }
  return connectionPromise;
}

export default async function handler(req, res) {
  try {
    await ensureConnection();
  } catch (error) {
    console.error('[TaskFlow API] Database connection failed:', error.message);
    return res.status(500).json({
      success: false,
      message: 'The API could not reach its database. Check MONGO_URI.',
    });
  }
  return app(req, res);
}
