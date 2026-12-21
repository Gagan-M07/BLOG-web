/** Creates private configuration once; never overwrites or prints secrets. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const file = path.resolve(__dirname, '../.env');
if (fs.existsSync(file)) {
  console.log('Existing .env kept untouched. Compare it with .env.example; use only the local portfolio database and TRUST_PROXY=0.');
  process.exit(0);
}
const example = fs.readFileSync(path.resolve(__dirname, '../.env.example'), 'utf8');
const content = example
  .replace(/^JWT_SECRET=.*$/m, 'JWT_SECRET=' + crypto.randomBytes(48).toString('hex'))
  .replace(/^MFA_ENCRYPTION_KEY=.*$/m, 'MFA_ENCRYPTION_KEY=' + crypto.randomBytes(32).toString('hex'));
fs.writeFileSync(file, content, { flag: 'wx', mode: 0o600 });
console.log('Private .env created. Start local MongoDB, then npm run seed:travel and npm run dev.');
