/**
 * Distributed Tracing Utility
 * Provides trace ID generation and propagation across the conversion workflow.
 * 
 * Features:
 * - Unique trace ID generation using crypto.randomUUID()
 * - Operation timing and logging
 * - Context propagation through job workflow
 */

import { randomUUID } from 'crypto';
import { logger } from './logger';

export interface TraceContext {
  traceId: string;
  jobId?: string;
  platform?: string;
  [key: string]: unknown;
}

/**
 * Generate a unique trace ID
 * Uses crypto.randomUUID() for cryptographically secure unique IDs
 */
export function generateTraceId(): string {
  return randomUUID();
}

/**
 * Wrap an operation with distributed tracing
 * Logs operation start, end, duration, and propagates trace ID
 * 
 * @param operation - Name of the operation being traced
 * @param fn - Async function to execute
 * @param context - Trace context (must include traceId)
 * @returns Result of the wrapped function
 */
export async function withTrace<T>(
  operation: string,
  fn: () => Promise<T>,
  context: TraceContext
): Promise<T> {
  const startTime = Date.now();

  // Log operation start
  logger.info(`${operation} - started`, {
    traceId: context.traceId,
    jobId: context.jobId,
    platform: context.platform,
    operation,
  });

  try {
    // Execute operation
    const result = await fn();

    // Calculate duration
    const duration = Date.now() - startTime;

    // Log operation success
    logger.info(`${operation} - completed`, {
      traceId: context.traceId,
      jobId: context.jobId,
      platform: context.platform,
      operation,
      duration_ms: duration,
      status: 'success',
    });

    return result;
  } catch (error) {
    // Calculate duration
    const duration = Date.now() - startTime;

    // Log operation failure
    logger.error(`${operation} - failed`, {
      traceId: context.traceId,
      jobId: context.jobId,
      platform: context.platform,
      operation,
      duration_ms: duration,
      status: 'error',
      error: error instanceof Error ? error.message : String(error),
    });

    // Re-throw error
    throw error;
  }
}

/**
 * Create a new trace context
 * Generates a new trace ID and merges with provided context
 */
export function createTraceContext(
  context?: Partial<TraceContext>
): TraceContext {
  return {
    traceId: generateTraceId(),
    ...context,
  };
}

/**
 * Extract trace ID from various sources
 * Useful for propagating trace IDs from HTTP headers, job objects, etc.
 */
export function extractTraceId(
  source: { traceId?: string } | string | undefined
): string {
  if (!source) {
    return generateTraceId();
  }

  if (typeof source === 'string') {
    return source;
  }

  return source.traceId || generateTraceId();
}
