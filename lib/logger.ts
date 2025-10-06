/**
 * Structured Logging Utility
 * Provides consistent JSON-formatted logging across the application.
 * 
 * Features:
 * - Structured JSON output with timestamp, level, message, context
 * - Never logs sensitive data (tokens, API keys)
 * - Singleton pattern for consistent logging
 */

export type LogLevel = 'info' | 'warn' | 'error';

export interface LogContext {
  jobId?: string;
  traceId?: string;
  platform?: string;
  [key: string]: unknown;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
}

/**
 * Structured Logger
 * Outputs JSON-formatted logs to console
 */
export class Logger {
  private static instance: Logger;

  private constructor() { }

  /**
   * Get singleton logger instance
   */
  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  /**
   * Log info message
   */
  info(message: string, context?: LogContext): void {
    this.log('info', message, context);
  }

  /**
   * Log warning message
   */
  warn(message: string, context?: LogContext): void {
    this.log('warn', message, context);
  }

  /**
   * Log error message
   */
  error(message: string, context?: LogContext): void {
    this.log('error', message, context);
  }

  /**
   * Internal log method
   */
  private log(level: LogLevel, message: string, context?: LogContext): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      ...(context && { context: this.sanitizeContext(context) }),
    };

    // Output to console as JSON
    const output = JSON.stringify(entry);

    switch (level) {
      case 'info':
        console.log(output);
        break;
      case 'warn':
        console.warn(output);
        break;
      case 'error':
        console.error(output);
        break;
    }
  }

  /**
   * Sanitize context to remove sensitive data
   * Removes any fields containing: token, key, secret, password
   */
  private sanitizeContext(context: LogContext): LogContext {
    const sanitized: LogContext = {};

    for (const [key, value] of Object.entries(context)) {
      // Skip sensitive fields
      if (this.isSensitiveField(key)) {
        sanitized[key] = '[REDACTED]';
        continue;
      }

      // Recursively sanitize nested objects
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        sanitized[key] = this.sanitizeContext(value as LogContext);
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  /**
   * Check if field name indicates sensitive data
   */
  private isSensitiveField(fieldName: string): boolean {
    const lowerField = fieldName.toLowerCase();
    const sensitivePatterns = ['token', 'key', 'secret', 'password', 'auth', 'credential'];
    return sensitivePatterns.some((pattern) => lowerField.includes(pattern));
  }
}

// Export singleton instance
export const logger = Logger.getInstance();
