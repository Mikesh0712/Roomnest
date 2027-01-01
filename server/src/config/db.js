import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/roomnest';
    const timeoutMs = process.env.ALLOW_INTRANET === 'true' ? 3000 : 8000;
    const conn = await mongoose.connect(mongoUri, {
      maxPoolSize: 25,
      minPoolSize: 5,
      maxIdleTimeMS: 30000,
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: timeoutMs
    });
    console.log(`[MongoDB Connected]: ${conn.connection.host}/${conn.connection.name} (Pool: 5-25)`);
  } catch (error) {
    console.error(`[MongoDB Connection Error]: ${error.message}`);
    // Handle gracefully during dev, offline intranet, or automated test runs
  }
};
