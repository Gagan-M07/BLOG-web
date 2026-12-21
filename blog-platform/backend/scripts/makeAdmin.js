/* eslint-disable no-console */
/**
 * Grants (or revokes) the admin role for an existing account.
 *   npm run make-admin -- someone@example.com
 *   npm run make-admin -- someone@example.com --revoke
 *   npm run make-admin -- someone@example.com --reset-mfa   (lost authenticator: turns two-step sign-in off)
 * There is intentionally no HTTP endpoint that lets a user make themselves admin.
 */
require('dotenv').config();
const { assertLocalDatabase } = require('../src/config/localPortfolio');

const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');

const run = async () => {
  assertLocalDatabase();
  const email = String(process.argv[2] || '').trim().toLowerCase();
  const role = process.argv.includes('--revoke') ? 'user' : 'admin';
  if (!email) throw new Error('Usage: npm run make-admin -- <email> [--revoke]');
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');

  await connectDB(process.env.MONGO_URI);
  if (process.argv.includes('--reset-mfa')) {
    const reset = await User.findOneAndUpdate(
      { email },
      { $set: { mfaEnabled: false }, $unset: { mfaSecret: 1, mfaPendingSecret: 1, mfaLastStep: 1, mfaRecoveryCodes: 1 }, $inc: { tokenVersion: 1 } },
      { returnDocument: 'after' }
    );
    if (!reset) throw new Error(`No account found for ${email}`);
    console.log(`Two-step sign-in reset for ${reset.email}. They must set it up again before using the admin area.`);
    await disconnectDB();
    return;
  }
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
