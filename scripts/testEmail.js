import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Email from '../src/utils/email.js';

// Load .env variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

console.log('Testing Email Configuration...\n');
console.log('Service:', process.env.SMTP_SERVICE);
console.log('User:', process.env.SMTP_USER);
console.log('From:', process.env.EMAIL_FROM);
console.log('--------------------------------------------\n');

const testUser = {
  name: 'Test Candidate',
  email: process.env.SMTP_USER, // Sending to yourself
};

const emailService = new Email(testUser, 'http://localhost:3000');

async function runTest() {
  try {
    console.log('1. Sending Welcome Email...');
    await emailService.sendWelcome();
    console.log('✅ Welcome email sent successfully!\n');

    console.log('2. Sending Login Alert Email...');
    await emailService.sendLoginAlert('127.0.0.1', 'Node.js Test Script / Windows');
    console.log('✅ Login alert email sent successfully!\n');

    console.log('🎉 All tests passed. Your email service is working properly!');
  } catch (err) {
    console.error('\n❌ Test failed. Please check your credentials.');
    console.error(err);
  }
}

runTest();
