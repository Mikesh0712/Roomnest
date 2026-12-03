import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/roomnest';
    const timeoutMs = process.env.ALLOW_INTRANET === 'true' ? 3000 : 8000;
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: timeoutMs
    });
    console.log(`[MongoDB Connected]: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`[MongoDB Connection Error]: ${error.message}`);
    // In production we would exit, but for dev, offline intranet & tests we handle gracefully
  }
};
