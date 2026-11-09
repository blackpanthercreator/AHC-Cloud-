/**
 * AHC Cloud Healthcare Security & Privacy Utilities
 * Implements HIPAA & ISO 27701 compliant data masking, XSS input sanitization, and password strength checks.
 */

/**
 * Checks whether client-side PII masking is currently enabled
 */
export function isPIIMaskingEnabled(): boolean {
  if (typeof localStorage === 'undefined') return true;
  return localStorage.getItem('ahc_security_mask_pii') !== 'false';
}

/**
 * Masks a Pakistani CNIC (National ID) string: e.g. "35201-1234567-1" -> "35201-*****67-1"
 */
export function maskCNIC(cnic?: string, force = false): string {
  if (!cnic) return '-';
  if (!force && !isPIIMaskingEnabled()) return cnic;

  const trimmed = cnic.trim();
  if (trimmed.length < 8) return '****';

  // Format 35201-1234567-1
  if (trimmed.includes('-')) {
    const parts = trimmed.split('-');
    if (parts.length === 3) {
      const middle = parts[1];
      const maskedMiddle = middle.length > 4 ? middle.substring(0, 2) + '***' + middle.substring(middle.length - 2) : '*****';
      return `${parts[0]}-${maskedMiddle}-${parts[2]}`;
    }
  }

  // Fallback string masking
  const start = trimmed.substring(0, 4);
  const end = trimmed.substring(trimmed.length - 2);
  return `${start}*****${end}`;
}

/**
 * Masks mobile phone numbers: e.g. "03001234567" -> "0300-***4567"
 */
export function maskPhone(phone?: string, force = false): string {
  if (!phone) return '-';
  if (!force && !isPIIMaskingEnabled()) return phone;

  const cleaned = phone.replace(/[^0-9+]/g, '');
  if (cleaned.length < 7) return '***-****';

  const prefix = cleaned.substring(0, 4);
  const suffix = cleaned.substring(cleaned.length - 4);
  return `${prefix}-***-${suffix}`;
}

/**
 * Sanitizes user input against Cross-Site Scripting (XSS)
 */
export function sanitizeInput(input: string): string {
  if (!input) return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/[<>]/g, '')
    .trim();
}

/**
 * Evaluates password strength to enforce strong credentials for hospital staff
 */
export function verifyPasswordStrength(password: string): {
  isStrong: boolean;
  score: number;
  feedback: string;
} {
  if (!password) {
    return { isStrong: false, score: 0, feedback: 'Password is required' };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 2) {
    return { isStrong: false, score, feedback: 'Weak: Add numbers, symbols, and length.' };
  }
  if (score <= 4) {
    return { isStrong: true, score, feedback: 'Moderate: Secure for general access.' };
  }
  return { isStrong: true, score: 5, feedback: 'Excellent: Military-grade passkey.' };
}
