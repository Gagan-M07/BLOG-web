/**
 * Encrypts small secrets (authenticator keys) at rest with AES-256-GCM, so a
 * database leak alone does not reveal them. The key comes from
 * MFA_ENCRYPTION_KEY (64 hex characters) and never touches the database.
 */

const crypto = require('crypto');
const { getConfig } = require('../config/env');

const keyBuffer = () => {
  const { mfaEncryptionKey } = getConfig();
  if (!mfaEncryptionKey || !/^[a-f0-9]{64}$/i.test(mfaEncryptionKey)) return null;
  return Buffer.from(mfaEncryptionKey, 'hex');
};

const isConfigured = () => Boolean(keyBuffer());

const seal = (plaintext) => {
  const key = keyBuffer();
  if (!key) throw new Error('MFA_ENCRYPTION_KEY is not configured');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), data.toString('base64')].join('.');
};

const open = (sealed) => {
  const key = keyBuffer();
  if (!key) throw new Error('MFA_ENCRYPTION_KEY is not configured');
  const [version, iv, tag, data] = String(sealed).split('.');
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('Unsupported secret format');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
};

module.exports = { seal, open, isConfigured };
