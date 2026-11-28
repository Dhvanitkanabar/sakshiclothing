/**
 * Customer-Facing Friendly Error Translator for Sakshi Clothing
 * Sanitizes technical exceptions, route paths, stack traces, and database errors
 * into graceful, brand-aligned customer messages with unique reference codes.
 */

export interface FriendlyError {
  userMessage: string;
  referenceCode: string;
  canRetry: boolean;
}

export function mapErrorMessage(rawError: any): FriendlyError {
  const referenceCode = `SK-${Date.now().toString(36).toUpperCase().slice(-5)}`;
  
  // Extract error string
  let message = '';
  if (typeof rawError === 'string') {
    message = rawError;
  } else if (rawError && typeof rawError === 'object') {
    message = rawError.message || rawError.error || rawError.msg || '';
  }

  // Always log full technical detail for developer diagnostics
  console.error(`[ErrorMapper: ${referenceCode}] Technical detail:`, rawError);

  // 1. Route Not Found / API Drift Fallback
  if (/route not found|cannot post|cannot get|404/i.test(message)) {
    return {
      userMessage: 'Our payment service is currently synchronizing with the latest security protocols. Please tap Retry in a few seconds.',
      referenceCode,
      canRetry: true
    };
  }

  // 2. Geolocation / Location permission errors
  if (/geolocation|user denied|permission denied|position_unavailable|timeout/i.test(message)) {
    return {
      userMessage: 'Location access is turned off. You can enter your 6-digit PIN code manually for instant city & state auto-fill.',
      referenceCode,
      canRetry: false
    };
  }

  // 3. Payment Gateway initialization / Razorpay issues
  if (/razorpay|gateway|sdk|checkout/i.test(message)) {
    return {
      userMessage: 'We could not initiate the secure UPI payment session. Please tap Confirm & Pay again.',
      referenceCode,
      canRetry: true
    };
  }

  // 4. Authentication / Session errors
  if (/token|unauthorized|jwt|clerk|session|401/i.test(message)) {
    return {
      userMessage: 'Your shopping session has refreshed. Please sign in with your email to complete checkout.',
      referenceCode,
      canRetry: false
    };
  }

  // 5. Stock / Inventory / Cart conflicts
  if (/stock|inventory|insufficient|out of stock/i.test(message)) {
    return {
      userMessage: 'One or more items in your bag were just claimed by another patron. Please review your bag.',
      referenceCode,
      canRetry: false
    };
  }

  // 6. Network connectivity / Offline
  if (/network|fetch|offline|failed to fetch|econnrefused|timeout/i.test(message)) {
    return {
      userMessage: 'Unable to reach the boutique server. Please check your internet connection and tap Retry.',
      referenceCode,
      canRetry: true
    };
  }

  // Generic Polite Fallback
  return {
    userMessage: 'We encountered a momentary delay processing your request. Please tap Retry or contact our atelier concierge.',
    referenceCode,
    canRetry: true
  };
}
