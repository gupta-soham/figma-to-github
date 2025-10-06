/**
 * Health Check Endpoint
 * GET /api/health
 * 
 * Monitors service health and external dependency connectivity.
 */

import { NextRequest } from 'next/server';
import { FigmaClient } from '@/lib/clients/figma/client';
import { GitHubClient } from '@/lib/clients/github/client';

type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';
type DependencyStatus = 'ok' | 'error';

interface HealthCheckResponse {
  status: HealthStatus;
  timestamp: string;
  dependencies: {
    figma: DependencyStatus;
    github: DependencyStatus;
  };
  details?: {
    figma?: string;
    github?: string;
  };
}

export async function GET(request: NextRequest) {
  const timestamp = new Date().toISOString();
  const dependencies: HealthCheckResponse['dependencies'] = {
    figma: 'error',
    github: 'error',
  };
  const details: HealthCheckResponse['details'] = {};

  // Check Figma API connectivity
  try {
    const figmaToken = process.env.FIGMA_TOKEN;
    if (!figmaToken) {
      throw new Error('FIGMA_TOKEN not configured');
    }

    const figmaClient = new FigmaClient(figmaToken);
    await figmaClient.validateToken();
    dependencies.figma = 'ok';
  } catch (error) {
    dependencies.figma = 'error';
    details.figma = error instanceof Error ? error.message : 'Unknown error';
  }

  // Check GitHub API connectivity
  try {
    const githubToken = process.env.GITHUB_TOKEN;
    if (!githubToken) {
      throw new Error('GITHUB_TOKEN not configured');
    }

    const githubClient = new GitHubClient(githubToken);
    await githubClient.validateToken();
    dependencies.github = 'ok';
  } catch (error) {
    dependencies.github = 'error';
    details.github = error instanceof Error ? error.message : 'Unknown error';
  }



  // Determine overall health status
  const okCount = Object.values(dependencies).filter((s) => s === 'ok').length;
  const totalCount = Object.values(dependencies).length;

  let status: HealthStatus;
  if (okCount === totalCount) {
    status = 'healthy';
  } else if (okCount > 0) {
    status = 'degraded';
  } else {
    status = 'unhealthy';
  }

  // Build response
  const response: HealthCheckResponse = {
    status,
    timestamp,
    dependencies,
    ...(Object.keys(details).length > 0 && { details }),
  };

  // Return appropriate HTTP status
  const httpStatus = status === 'unhealthy' ? 503 : 200;

  return Response.json(response, { status: httpStatus });
}
