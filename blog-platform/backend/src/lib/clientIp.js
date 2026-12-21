/**
 * Works out which visitor a request belongs to, for rate limits and logs.
 *
 * Topology: Browser -> Vercel (rewrite) -> Render load balancer -> Express.
 * Render can also be reached directly, so a forwarded IP is only believed when the
 * request proves it came through our Vercel rewrite by carrying the shared
 * GATEWAY_SECRET in the x-ww-gateway header (added by a vercel.json route transform).
 *
 *  - Gateway verified: the visitor IP Vercel wrote (x-vercel-forwarded-for / x-real-ip).
 *    Vercel overwrites these headers, so the browser cannot choose them.
 *  - Anything else: req.ip with "trust proxy" = 1, the address that connected to
 *    Render's load balancer. A direct caller cannot spoof it by sending X-Forwarded-For.
 */

const crypto = require('crypto');
const net = require('net');
const { getConfig } = require('../config/env');

const GATEWAY_HEADER = 'x-ww-gateway';

const sameSecret = (given, expected) => {
  if (typeof given !== 'string' || !expected) return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
};

// Vercel documents a single client address; take the first entry and require a valid IP.
const firstIp = (value) => {
  const candidate = String(value || '').split(',')[0].trim();
  return net.isIP(candidate) ? candidate : null;
};

const resolveClientIp = (req) => {
  const { gatewaySecret } = getConfig();
  if (sameSecret(req.headers[GATEWAY_HEADER], gatewaySecret)) {
    const ip = firstIp(req.headers['x-vercel-forwarded-for']) || firstIp(req.headers['x-real-ip']);
    if (ip) return { ip, via: 'gateway' };
    return { ip: req.ip, via: 'gateway-without-ip' };
  }
  return { ip: req.ip, via: 'direct' };
};

/** Sets req.clientIp / req.clientIpSource and removes the secret so it never reaches logs or handlers. */
const clientIpMiddleware = (req, res, next) => {
  const { ip, via } = resolveClientIp(req);
  req.clientIp = ip || 'unknown';
  req.clientIpSource = via;
  delete req.headers[GATEWAY_HEADER];
  next();
};

module.exports = { clientIpMiddleware, resolveClientIp, GATEWAY_HEADER };
