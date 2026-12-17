/**
 * Minimal structured (JSON) logger.
 *
 * Render collects stdout/stderr, so one JSON object per line is easy to search.
 * Never pass passwords, tokens, cookies or authorization headers to this logger.
 */

const SENSITIVE_KEYS = /pass(word)?|token|secret|authorization|cookie|jwt|api[_-]?key/i;

const scrub = (meta = {}) =>
  Object.fromEntries(
    Object.entries(meta).map(([key, value]) => [key, SENSITIVE_KEYS.test(key) ? '[redacted]' : value])
  );

const write = (level, message, meta) => {
  if (process.env.NODE_ENV === 'test' && level !== 'error') return;
  const line = JSON.stringify({ time: new Date().toISOString(), level, message, ...scrub(meta) });
  if (level === 'error' || level === 'warn') {
    process.stderr.write(`${line}\n`);
  } else {
    process.stdout.write(`${line}\n`);
  }
};

module.exports = {
  info: (message, meta) => write('info', message, meta),
  warn: (message, meta) => write('warn', message, meta),
  error: (message, meta) => write('error', message, meta)
};
