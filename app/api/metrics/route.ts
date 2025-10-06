/**
 * Metrics Endpoint
 * GET /api/metrics
 * 
 * Exposes application metrics for monitoring and observability.
 * Returns all collected metrics in JSON format.
 */

import { NextRequest } from 'next/server';
import { metrics } from '@/lib/metrics';

export interface MetricsResponse {
  timestamp: string;
  metrics: {
    [key: string]: {
      value: number;
      type: 'counter' | 'gauge';
      lastUpdated: string;
    };
  };
  summary?: {
    totalConversions: number;
    successRate: number;
    activeJobs: number;
    errorBreakdown: {
      validationErrors: number;
      rateLimitErrors: number;
      figmaApiErrors: number;
      githubApiErrors: number;
      llmApiErrors: number;
      codeValidationErrors: number;
      internalErrors: number;
      totalErrors: number;
    };
  };
}

export async function GET(request: NextRequest) {
  // Get all metrics from the metrics singleton
  const metricsSnapshot = metrics.getAll();

  // Calculate summary statistics
  const totalRequests = metrics.getCounter('conversion_requests_total');
  const totalSuccess = metrics.getCounter('conversion_success_total');
  const totalFailure = metrics.getCounter('conversion_failure_total');
  const activeJobs = metrics.getGauge('active_jobs');

  const totalConversions = totalSuccess + totalFailure;
  const successRate = totalConversions > 0
    ? (totalSuccess / totalConversions) * 100
    : 0;

  // Calculate error breakdown
  const validationErrors = metrics.getCounter('validation_errors_total');
  const rateLimitErrors = metrics.getCounter('rate_limit_errors_total');
  const figmaApiErrors = metrics.getCounter('figma_api_errors_total');
  const githubApiErrors = metrics.getCounter('github_api_errors_total');
  const llmApiErrors = metrics.getCounter('llm_api_errors_total');
  const codeValidationErrors = metrics.getCounter('code_validation_errors_total');
  const internalErrors = metrics.getCounter('internal_errors_total');
  const totalErrors = validationErrors + rateLimitErrors + figmaApiErrors +
    githubApiErrors + llmApiErrors + codeValidationErrors + internalErrors;

  // Build enhanced response with summary
  const response: MetricsResponse = {
    ...metricsSnapshot,
    summary: {
      totalConversions,
      successRate: Math.round(successRate * 100) / 100, // Round to 2 decimal places
      activeJobs,
      errorBreakdown: {
        validationErrors,
        rateLimitErrors,
        figmaApiErrors,
        githubApiErrors,
        llmApiErrors,
        codeValidationErrors,
        internalErrors,
        totalErrors,
      },
    },
  };

  return Response.json(response, {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      // Allow CORS for monitoring tools
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      // Cache for 10 seconds to reduce load
      'Cache-Control': 'public, max-age=10',
    },
  });
}

// Optional: Add OPTIONS handler for CORS preflight
export async function OPTIONS(request: NextRequest) {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
