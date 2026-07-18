/**
 * Run once to create the first admin account.
 * Usage: node scripts/seedAdmin.js
 *
 * Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in your .env first.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../src/models/User.js';

const seed = async () => {
  try {
    console.log('MONGO_URI: ', process.env.MONGO_URI);
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB...');
    console.log('Connected to MongoDB...');

    const existing = await User.findOne({ email: process.env.ADMIN_SEED_EMAIL });
    if (existing) {
      console.log(`Admin already exists: ${process.env.ADMIN_SEED_EMAIL}`);
      process.exit(0);
    }

    await User.create({
      name: 'M Cube Admin',
      email: process.env.ADMIN_SEED_EMAIL,
      password: process.env.ADMIN_SEED_PASSWORD,
      role: 'admin',
    });

    console.log(`✓ Admin created: ${process.env.ADMIN_SEED_EMAIL}`);
    console.log('  Change the password immediately after first login!');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
};

seed();
