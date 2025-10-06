/**
 * Token Encryption Utility
 * T057: AES-256-CBC encryption for API tokens
 * 
 * Encrypts and decrypts sensitive tokens before storing in cookies.
 */

import crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const ENCRYPTION_KEY = process.env.ENCRYPTION_SECRET || '';

if (!ENCRYPTION_KEY || ENCRYPTION_KEY.length !== 64) {
  throw new Error(
    'ENCRYPTION_SECRET must be set to a 64-character hex string. ' +
    'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
  );
}

// Convert hex string to Buffer (32 bytes for AES-256)
const KEY = Buffer.from(ENCRYPTION_KEY, 'hex');

/**
 * Encrypts a token using AES-256-CBC
 * 
 * @param token - Plain text token to encrypt
 * @returns Encrypted token in format: iv:encryptedData (hex)
 */
export function encryptToken(token: string): string {
  // Generate random initialization vector (16 bytes for AES)
  const iv = crypto.randomBytes(16);

  // Create cipher
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);

  // Encrypt token
  let encrypted = cipher.update(token, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  // Return IV + encrypted data (separated by colon)
  return `${iv.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts a token encrypted with encryptToken()
 * 
 * @param encryptedToken - Encrypted token in format: iv:encryptedData (hex)
 * @returns Decrypted plain text token
 */
export function decryptToken(encryptedToken: string): string {
  try {
    // Split IV and encrypted data
    const parts = encryptedToken.split(':');
    if (parts.length !== 2) {
      throw new Error('Invalid encrypted token format');
    }

    const iv = Buffer.from(parts[0], 'hex');
    const encryptedData = parts[1];

    // Create decipher
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);

    // Decrypt token
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (error) {
    throw new Error(
      'Failed to decrypt token: ' + (error instanceof Error ? error.message : 'Unknown error')
    );
  }
}
