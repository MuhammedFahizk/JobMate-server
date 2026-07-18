import mongoose from 'mongoose';
import logger from '../utils/logger.js';
import dns from 'dns';

dns.setServers(["8.8.8.8", "8.8.4.4"])
const connectDB = async () => {
  const options = {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  };

  try {
    console.log('MONGO_URI: ', process.env.MONGO_URI);

    const conn = await mongoose.connect(process.env.MONGO_URI, options);
    logger.info(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    logger.error(`MongoDB connection error: ${err.message}`);
    logger.info('Retrying MongoDB connection in 5 seconds...');
    setTimeout(connectDB, 5000);
  }
};

mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected. Attempting reconnect...');
});

mongoose.connection.on('reconnected', () => {
  logger.info('MongoDB reconnected.');
});

export default connectDB;
