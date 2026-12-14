import crypto from 'crypto';
import { Subscriber } from '../models/Subscriber.model.js';
import { Notification } from '../models/Notification.model.js';
import StoreSettings from '../models/StoreSettings.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import {
  sendSubscriberWelcomeEmail,
  sendSubscriberBroadcastEmail,
  sendSubscriptionConfirmationEmail,
  getTransporter,
  sendTestEmail,
  verifyConnectionWithFallback
} from '../utils/emailService.js';

// @desc    Public subscription to Atelier Circle with Double Opt-In
// @route   POST /api/v1/subscribers
// @access  Public
export const subscribe = asyncHandler(async (req, res) => {
  const { email, name } = req.body;

  if (!email || !email.includes('@')) {
    throw new ApiError(400, 'Please provide a valid email address.');
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name && name.trim() ? name.trim() : 'Patron';

  let subscriber = await Subscriber.findOne({ email: cleanEmail }).select('+confirmationToken +confirmationTokenExpires');

  // Case 1: Already an active, verified subscriber -> Do NOT send email (Prevents flooding)
  if (subscriber && subscriber.isActive && subscriber.isVerified) {
    return res.status(200).json(
      new ApiResponse(200, { email: subscriber.email, isVerified: true }, 'You are already an active subscriber to the Sakshi Atelier Circle.')
    );
  }

  // Generate secure 32-byte confirmation token valid for 24 hours
  const confirmationToken = crypto.randomBytes(32).toString('hex');
  const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

  // Case 2: Existing subscriber pending re-verification or reactivated
  if (subscriber) {
    subscriber.confirmationToken = confirmationToken;
    subscriber.confirmationTokenExpires = tokenExpiry;
    if (cleanName !== 'Patron') subscriber.name = cleanName;
    await subscriber.save();

    // Dispatch double opt-in confirmation email
    sendSubscriptionConfirmationEmail(subscriber, confirmationToken).catch((err) => {
      console.warn('[Confirmation Email Notice] Could not send confirmation email:', err.message);
    });

    return res.status(200).json(
      new ApiResponse(200, { email: subscriber.email, isVerified: false }, 'A confirmation link has been sent to your email address. Please click it to complete your subscription.')
    );
  }

  // Case 3: Fresh subscriber creation
  subscriber = await Subscriber.create({
    name: cleanName,
    email: cleanEmail,
    source: req.body.source || 'Atelier Circle Footer',
    isActive: true,
    isVerified: false,
    confirmationToken,
    confirmationTokenExpires: tokenExpiry
  });

  // Dispatch double opt-in confirmation email
  sendSubscriptionConfirmationEmail(subscriber, confirmationToken).catch((err) => {
    console.warn('[Confirmation Email Notice] Could not send confirmation email:', err.message);
  });

  return res.status(201).json(
    new ApiResponse(201, { email: subscriber.email, isVerified: false }, 'A confirmation link has been sent to your email address. Please click it to activate your subscription.')
  );
});

// @desc    Confirm double opt-in subscription token
// @route   GET /api/v1/subscribers/confirm/:token
// @access  Public
export const confirmSubscription = asyncHandler(async (req, res) => {
  const { token } = req.params;

  if (!token || token.length < 16) {
    throw new ApiError(400, 'Invalid confirmation token.');
  }

  const subscriber = await Subscriber.findOne({
    confirmationToken: token,
    confirmationTokenExpires: { $gt: new Date() }
  }).select('+confirmationToken +confirmationTokenExpires');

  if (!subscriber) {
    throw new ApiError(400, 'Confirmation link is invalid or has expired. Please subscribe again to receive a fresh link.');
  }

  subscriber.isVerified = true;
  subscriber.isActive = true;
  subscriber.confirmationToken = undefined;
  subscriber.confirmationTokenExpires = undefined;
  await subscriber.save();

  // Send real welcome email upon successful double opt-in confirmation
  sendSubscriberWelcomeEmail(subscriber).catch((err) => {
    console.warn('[Welcome Email Notice] Could not send welcome email:', err.message);
  });

  // Return HTML or JSON
  if (req.headers.accept && req.headers.accept.includes('text/html')) {
    return res.status(200).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Subscription Confirmed — Sakshi Atelier Circle</title>
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { background: #12100e; color: #f5f2eb; font-family: -apple-system, system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
            .card { background: #1a1714; border: 1px solid #3d342a; border-radius: 20px; padding: 40px; max-width: 480px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
            h1 { font-size: 24px; color: #e5a93c; letter-spacing: 0.2em; margin-bottom: 12px; }
            p { color: #b8b0a5; line-height: 1.6; font-size: 15px; margin-bottom: 24px; }
            a { display: inline-block; background: #e5a93c; color: #12100e; padding: 12px 28px; border-radius: 10px; font-weight: 600; text-decoration: none; text-transform: uppercase; letter-spacing: 0.1em; font-size: 13px; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>CONFIRMED</h1>
            <p>Your subscription to the <strong>Sakshi Atelier Circle</strong> is confirmed. You will now receive private preview announcements and drops.</p>
            <a href="https://sakshiclothing.store/shop">Explore Atelier Collection &rarr;</a>
          </div>
        </body>
      </html>
    `);
  }

  return res.status(200).json(
    new ApiResponse(200, { email: subscriber.email, isVerified: true }, 'Your subscription has been successfully confirmed. Welcome to the Sakshi Atelier Circle.')
  );
});

// @desc    Get all subscribers with name & email
// @route   GET /api/v1/subscribers
// @access  Admin only
export const getSubscribers = asyncHandler(async (req, res) => {
  const subscribers = await Subscriber.find()
    .sort({ createdAt: -1 })
    .lean();

  return res.status(200).json(
    new ApiResponse(200, subscribers, 'Subscribers fetched successfully')
  );
});

// @desc    Delete/Remove subscriber
// @route   DELETE /api/v1/subscribers/:id
// @access  Admin only
export const deleteSubscriber = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const subscriber = await Subscriber.findByIdAndDelete(id);
  if (!subscriber) {
    throw new ApiError(404, 'Subscriber not found');
  }

  return res.status(200).json(
    new ApiResponse(200, null, 'Subscriber removed successfully')
  );
});

// @desc    Get current SMTP Gateway configuration status
// @route   GET /api/v1/subscribers/smtp
// @access  Admin only
export const getSmtpConfig = asyncHandler(async (req, res) => {
  let settings = await StoreSettings.findOne().lean();

  const envUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  const envPass = process.env.SMTP_PASSWORD || process.env.EMAIL_PASSWORD;

  const user = settings?.smtp?.user || envUser || 'sakshiclothing2025@gmail.com';
  const hasPassword = Boolean(settings?.smtp?.password || envPass);
  const provider = settings?.smtp?.provider || 'gmail';
  const host = settings?.smtp?.host || 'smtp.gmail.com';
  const port = settings?.smtp?.port || 465;
  const fromName = settings?.smtp?.fromName || 'Sakshi Clothing Atelier';
  const fromEmail = settings?.smtp?.fromEmail || user;
  const isConfigured = Boolean(hasPassword && user);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        isConfigured,
        provider,
        host,
        port,
        user,
        fromEmail,
        fromName,
        hasPassword,
        maskedPassword: hasPassword ? '••••••••••••••••' : ''
      },
      'SMTP configuration retrieved successfully.'
    )
  );
});

// @desc    Save SMTP Gateway configuration
// @route   POST /api/v1/subscribers/smtp
// @access  Admin only
export const saveSmtpConfig = asyncHandler(async (req, res) => {
  const { provider, host, port, user, password, fromEmail, fromName } = req.body;

  if (!user || !user.includes('@')) {
    throw new ApiError(400, 'A valid sender email address is required (e.g. sakshiclothing2025@gmail.com).');
  }

  let settings = await StoreSettings.findOne();
  if (!settings) {
    settings = new StoreSettings({
      storeName: 'Sakshi Clothing',
      email: user.trim(),
      phone: '+91 9316533660'
    });
  }

  const finalPassword = password && password.trim() ? password.trim().replace(/\s+/g, '') : settings?.smtp?.password;

  if (!finalPassword) {
    throw new ApiError(
      400,
      'A 16-character Google App Password (or SMTP Password) is required to enable live email dispatch.'
    );
  }

  const candidateConfig = {
    provider: provider || 'gmail',
    host: host || 'smtp.gmail.com',
    port: Number(port) || 465,
    user: user.trim(),
    password: finalPassword,
    fromEmail: fromEmail?.trim() || user.trim(),
    fromName: fromName?.trim() || 'Sakshi Clothing Atelier'
  };

  // Verify credentials with dual-port fallback & cloud relay
  let activePort = Number(port) || 465;
  try {
    const verified = await verifyConnectionWithFallback(candidateConfig);
    activePort = verified.activePort || 465;
  } catch (verifyErr) {
    console.error('[SMTP Verify Error]:', verifyErr);
    const isAuthError = verifyErr.message?.includes('535') || verifyErr.message?.toLowerCase().includes('badcredentials');
    if (isAuthError) {
      throw new ApiError(
        400,
        verifyErr.message || 'SMTP Authentication failed. Please verify your 16-character App Password.'
      );
    }
    console.warn('[SMTP Notice] Network timeout from cloud host, proceeding to save valid credentials:', verifyErr.message);
  }

  // Save to StoreSettings
  settings.smtp = {
    ...candidateConfig,
    port: activePort,
    isActive: true
  };
  await settings.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        isConfigured: true,
        user: candidateConfig.user,
        fromEmail: candidateConfig.fromEmail,
        fromName: candidateConfig.fromName,
        port: activePort
      },
      `SMTP credentials saved and activated successfully! Real emails will now be delivered.`
    )
  );
});

// @desc    Send a live test email to verify credentials
// @route   POST /api/v1/subscribers/test-email
// @access  Admin only
export const testSmtpConnection = asyncHandler(async (req, res) => {
  const { toEmail, password, user, provider, host, port, fromEmail, fromName } = req.body;

  let settings = await StoreSettings.findOne().lean();
  const effectiveUser = user?.trim() || settings?.smtp?.user || process.env.SMTP_USER || 'sakshiclothing2025@gmail.com';
  const effectivePassword = password?.trim()?.replace(/\s+/g, '') || settings?.smtp?.password || process.env.SMTP_PASSWORD;
  const targetRecipient = toEmail?.trim() || effectiveUser;

  if (!effectivePassword) {
    throw new ApiError(
      400,
      'No SMTP password found. Please enter your Gmail 16-character App Password first.'
    );
  }

  const testConfig = {
    provider: provider || settings?.smtp?.provider || 'gmail',
    host: host || settings?.smtp?.host || 'smtp.gmail.com',
    port: port || settings?.smtp?.port || 465,
    user: effectiveUser,
    password: effectivePassword,
    fromEmail: fromEmail?.trim() || settings?.smtp?.fromEmail || effectiveUser,
    fromName: fromName?.trim() || settings?.smtp?.fromName || 'Sakshi Clothing Atelier'
  };

  try {
    const result = await sendTestEmail({ toEmail: targetRecipient, config: testConfig });
    return res.status(200).json(
      new ApiResponse(
        200,
        { recipient: targetRecipient, port: result.activePort },
        `Test email dispatched to ${targetRecipient} (Port ${result.activePort})! Please check your inbox & spam folder.`
      )
    );
  } catch (err) {
    console.error('[Test Email Error]:', err);
    throw new ApiError(
      400,
      err.message || 'Failed to dispatch test email. Please check your credentials.'
    );
  }
});

// @desc    Broadcast announcement/update email to all active subscribers
// @route   POST /api/v1/subscribers/broadcast
// @access  Admin only
export const broadcastToSubscribers = asyncHandler(async (req, res) => {
  const { heading, description, ctaLink, ctaText } = req.body;

  if (!heading || !heading.trim()) {
    throw new ApiError(400, 'Broadcast heading is required.');
  }

  if (!description || !description.trim()) {
    throw new ApiError(400, 'Broadcast description is required.');
  }

  // 1. Verify SMTP Gateway is configured
  let settings = await StoreSettings.findOne().lean();
  const hasPass = Boolean(settings?.smtp?.password || process.env.SMTP_PASSWORD || process.env.EMAIL_PASSWORD);
  if (!hasPass) {
    throw new ApiError(
      400,
      'Live Email Gateway is NOT configured. Real emails cannot be delivered. Please configure your Gmail 16-character App Password in the Email Gateway Settings before broadcasting.'
    );
  }

  // 2. Fetch active subscribers
  const subscribers = await Subscriber.find({ isActive: true }).lean();

  if (!subscribers || subscribers.length === 0) {
    return res.status(200).json(
      new ApiResponse(200, { totalSubscribers: 0, sentCount: 0 }, 'No active subscribers found to broadcast to.')
    );
  }

  // 3. Dispatch real emails sequentially or with controlled batching to avoid Gmail rate limits
  let sentCount = 0;
  let failedCount = 0;
  const failureErrors = [];

  for (const sub of subscribers) {
    try {
      await sendSubscriberBroadcastEmail({
        to: sub.email,
        name: sub.name,
        heading: heading.trim(),
        description: description.trim(),
        ctaLink: ctaLink?.trim(),
        ctaText: ctaText?.trim()
      });
      sentCount++;
    } catch (err) {
      failedCount++;
      failureErrors.push(`${sub.email}: ${err.message}`);
      console.error(`[Broadcast Error] Failed to send to ${sub.email}:`, err.message);
    }
  }

  if (sentCount === 0 && subscribers.length > 0) {
    throw new ApiError(
      500,
      `Delivery failed for all subscribers. Reason: ${failureErrors[0] || 'Unknown error'}. Please verify your SMTP settings.`
    );
  }

  // 4. Log broadcast notification in database
  try {
    await Notification.create({
      title: `Broadcast: ${heading.trim()}`,
      message: `Atelier update was delivered to ${sentCount} subscribed patrons (Total active: ${subscribers.length}).`,
      type: 'system',
      isRead: false
    });
  } catch (e) {
    // Non-critical logging
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      { totalSubscribers: subscribers.length, sentCount, failedCount, failureErrors },
      `Update successfully dispatched to ${sentCount} out of ${subscribers.length} subscribed patrons.`
    )
  );
});

