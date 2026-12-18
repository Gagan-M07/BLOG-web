/* eslint-disable no-console */
/**
 * Grants (or revokes) the admin role for an existing account.
 *   npm run make-admin -- someone@example.com
 *   npm run make-admin -- someone@example.com --revoke
 * There is intentionally no HTTP endpoint that lets a user make themselves admin.
 */
require('dotenv').config();

const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');

const run = async () => {
  const email = String(process.argv[2] || '').trim().toLowerCase();
  const role = process.argv.includes('--revoke') ? 'user' : 'admin';
  if (!email) throw new Error('Usage: npm run make-admin -- <email> [--revoke]');
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');

  await connectDB(process.env.MONGO_URI);
  const user = await User.findOneAndUpdate({ email }, { $set: { role }, $inc: { tokenVersion: 1 } }, { returnDocument: 'after' });
  if (!user) throw new Error(`No account found for ${email}`);
  console.log(`${user.email} is now: ${user.role}`);
  await disconnectDB();
};

run()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error(error.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  });
