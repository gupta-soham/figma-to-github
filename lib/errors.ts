/**
 * Centralized Error Types
 * Custom error classes for consistent API error responses
 */

/**
 * Base API Error
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 500,
    public readonly details?: string
  ) {
    super(message);
    this.name = this.constructor.name;
  }

  /**
   * Convert error to API response format
   */
  toResponse(): Response {
    const body = {
      error: this.name,
      message: this.message,
      code: this.code,
      ...(this.details && { details: this.details }),
    };

    return Response.json(body, { status: this.statusCode });
  }
}

/**
 * Validation Error (400)
 */
export class ValidationError extends ApiError {
  constructor(message: string, code: string = 'VALIDATION_ERROR', details?: string) {
    super(message, code, 400, details);
  }
}

/**
 * Authentication Error (401)
 */
export class AuthError extends ApiError {
  constructor(message: string, code: string = 'AUTH_ERROR', details?: string) {
    super(message, code, 401, details);
  }
}

/**
 * Figma Access Error (403)
 */
export class FigmaAccessError extends ApiError {
  constructor(message: string, code: string = 'FIGMA_ACCESS_DENIED', details?: string) {
    super(message, code, 403, details);
  }
}

/**
 * GitHub Access Error (403)
 */
export class GitHubAccessError extends ApiError {
  constructor(message: string, code: string = 'GITHUB_ACCESS_DENIED', details?: string) {
    super(message, code, 403, details);
  }
}

/**
 * Rate Limit Error (429)
 */
export class RateLimitError extends ApiError {
  constructor(
    message: string,
    public readonly retryAfter: number,
    code: string = 'RATE_LIMIT_EXCEEDED'
  ) {
    super(message, code, 429);
  }

  toResponse(): Response {
    const body = {
      error: this.name,
      message: this.message,
      code: this.code,
      retryAfter: this.retryAfter,
    };

    return Response.json(body, {
      status: this.statusCode,
      headers: {
        'Retry-After': this.retryAfter.toString(),
      },
    });
  }
}

/**
 * Internal Server Error (500)
 */
export class InternalError extends ApiError {
  constructor(message: string = 'An unexpected error occurred. Please try again or contact support.', details?: string) {
    super(message, 'INTERNAL_ERROR', 500, details);
  }
}

/**
 * Not Found Error (404)
 */
export class NotFoundError extends ApiError {
  constructor(message: string, code: string = 'NOT_FOUND') {
    super(message, code, 404);
  }
}

/**
 * Handle any error and return appropriate response
 */
export function handleError(error: unknown): Response {
  // Import metrics here to avoid circular dependency
  const { metrics } = require('./metrics');

  // Track error types for metrics
  if (error instanceof ValidationError) {
    metrics.increment('validation_errors_total');
  } else if (error instanceof RateLimitError) {
    metrics.increment('rate_limit_errors_total');
  } else if (error instanceof FigmaAccessError) {
    metrics.increment('figma_api_errors_total');
  } else if (error instanceof GitHubAccessError) {
    metrics.increment('github_api_errors_total');
  } else if (error instanceof ApiError) {
    // Other API errors (could be LLM or other)
    metrics.increment('internal_errors_total');
  } else {
    // Unknown errors
    metrics.increment('internal_errors_total');
  }

  // If it's already an ApiError, use its toResponse method
  if (error instanceof ApiError) {
    return error.toResponse();
  }

  // Handle standard errors
  if (error instanceof Error) {
    const internalError = new InternalError(
      'An unexpected error occurred. Please try again or contact support.',
      error.message
    );
    return internalError.toResponse();
  }

  // Unknown error type
  const unknownError = new InternalError();
  return unknownError.toResponse();
}
