import rateLimit from 'express-rate-limit';
import { ApiError } from '../utils/ApiError.js';

// IP-based limiter for email submission endpoints (5 requests per 15 minutes)
export const emailIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP address. Please try again in 15 minutes.'
  }
});

// Email-address-based limiter to prevent attacking a single victim inbox across multiple IPs (3 requests per 15 minutes)
export const emailAddressLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  keyGenerator: (req) => {
    const rawEmail = req.body?.email || req.query?.email || '';
    return `email_limit_${String(rawEmail).trim().toLowerCase()}`;
  },
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests for this email address. Please check your inbox or wait 15 minutes.'
  }
});

// Honeypot check middleware (traps automated bots filling hidden inputs)
export const honeypotCheck = (req, res, next) => {
  // Check common hidden honeypot fields
  const honeypotVal = req.body?.hp_field || req.body?.website || req.body?.fax;
  if (honeypotVal && String(honeypotVal).trim().length > 0) {
    // Silently succeed so bot thinks submission worked, but do not execute DB or email action
    return res.status(200).json({
      success: true,
      message: 'Subscription request accepted.'
    });
  }
  next();
};

// Optional Cloudflare Turnstile token verifier
export const verifyTurnstileToken = async (req, res, next) => {
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (!turnstileSecret) {
    // If not configured, pass through (graceful fallback)
    return next();
  }

  const token = req.body?.turnstileToken || req.headers['cf-turnstile-token'];
  if (!token) {
    return next(new ApiError(400, 'Security verification token (Turnstile) is required.'));
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', turnstileSecret);
    formData.append('response', token);
    formData.append('remoteip', req.ip);

    const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData
    });
    const data = await result.json();

    if (!data.success) {
      return next(new ApiError(403, 'Security challenge verification failed. Please refresh and try again.'));
    }
    next();
  } catch (err) {
    console.error('[Turnstile Verification Error]:', err.message);
    next();
  }
};
