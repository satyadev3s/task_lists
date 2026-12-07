export default async function handler(req, res) {
  try {
    const [appMod, mongooseMod] = await Promise.all([
      import('../src/app.js'),
      import('mongoose'),
    ]);
    const app = appMod.default;
    const mongoose = mongooseMod.default;

    if (mongoose.connection.readyState === 0) {
      const { connectDB } = await import('../src/config/db.js');
      await connectDB();
    }

    return app(req, res);
  } catch (error) {
    console.error('[TaskFlow API] Function crashed:', error);
    return res.status(500).json({
      success: false,
      stage: 'handler',
      message: String(error && error.message),
      name: String(error && error.name),
      stack: String(error && error.stack).split('\n').slice(0, 6),
    });
  }
}
