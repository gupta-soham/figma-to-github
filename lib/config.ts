/**
 * Environment Configuration
 * Validates and exports all environment variables with type safety.
 */

interface Config {
  // Environment
  nodeEnv: 'development' | 'production' | 'test';

  // API Keys (optional - can be passed via MCP tool parameters)
  geminiApiKey: string | null;
  figmaAccessToken: string | null;
  githubToken: string | null;

  // Encryption (optional - used for token encryption)
  encryptionSecret: string;

  // Rate Limiting
  geminiRateLimit: number; // requests per minute

  // Storage
  maxStorageMb: number;
  storageWarningThresholdPercent: number;
}

/**
 * Validates environment variables.
 * Tokens are optional (can be passed via MCP tool parameters).
 */
function validateConfig(): Config {
  const nodeEnv = (process.env.NODE_ENV || 'development') as Config['nodeEnv'];

  // Encryption secret (optional - for token encryption)
  const encryptionSecret = process.env.ENCRYPTION_SECRET || '';

  // API Keys (optional - can be passed via tool parameters)
  let geminiApiKey: string | null = process.env.GEMINI_API_KEY || null;
  let figmaAccessToken: string | null = process.env.FIGMA_ACCESS_TOKEN || null;
  let githubToken: string | null = process.env.GITHUB_TOKEN || null;

  // Parse numeric configs with defaults
  const geminiRateLimit = parseInt(
    process.env.GEMINI_RATE_LIMIT || '60',
    10
  );
  const maxStorageMb = parseInt(
    process.env.MAX_STORAGE_MB || '500',
    10
  );
  const storageWarningThresholdPercent = parseInt(
    process.env.STORAGE_WARNING_THRESHOLD_PERCENT || '95',
    10
  );

  // Validate numeric ranges
  if (geminiRateLimit < 1 || geminiRateLimit > 1000) {
    throw new Error('GEMINI_RATE_LIMIT must be between 1 and 1000');
  }
  if (maxStorageMb < 100 || maxStorageMb > 10000) {
    throw new Error('MAX_STORAGE_MB must be between 100 and 10000');
  }
  if (storageWarningThresholdPercent < 50 || storageWarningThresholdPercent > 99) {
    throw new Error('STORAGE_WARNING_THRESHOLD_PERCENT must be between 50 and 99');
  }

  return {
    nodeEnv,
    geminiApiKey,
    figmaAccessToken,
    githubToken,
    encryptionSecret,
    geminiRateLimit,
    maxStorageMb,
    storageWarningThresholdPercent,
  };
}

// Export validated configuration
export const config = validateConfig();

// Export types for external use
export type { Config };
