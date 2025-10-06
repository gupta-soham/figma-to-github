/**
 * Figma REST API v1 Client
 * Handles authentication, retry logic, and API requests to Figma.
 */

import {
  FigmaFile,
  FigmaNode,
  FigmaImageExport,
  FigmaImageExportOptions,
  FigmaUser,
  FigmaApiError,
} from './types';

/**
 * Custom error classes for Figma API errors
 */
export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class NetworkError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
    this.name = 'NetworkError';
  }
}

/**
 * Figma Client - Interacts with Figma REST API v1
 */
export class FigmaClient {
  private readonly baseUrl = 'https://api.figma.com/v1';
  private readonly token: string;
  private readonly maxRetries = 3;
  private readonly retryDelays = [1000, 2000, 4000]; // Exponential backoff: 1s, 2s, 4s

  constructor(token: string) {
    if (!token || token.trim() === '') {
      throw new Error('Figma token is required');
    }
    this.token = token;
  }

  /**
   * Get file metadata and node tree
   */
  async getFile(fileKey: string): Promise<FigmaFile> {
    const url = `${this.baseUrl}/files/${fileKey}`;
    const response = await this.fetchWithRetry(url);
    return response as FigmaFile;
  }

  /**
   * Get specific node by ID
   */
  async getNode(fileKey: string, nodeId: string): Promise<FigmaNode> {
    const nodes = await this.getNodes(fileKey, [nodeId]);
    return nodes[0];
  }

  /**
   * Get multiple nodes by IDs
   */
  async getNodes(fileKey: string, nodeIds: string[]): Promise<FigmaNode[]> {
    const url = `${this.baseUrl}/files/${fileKey}/nodes?ids=${nodeIds.join(',')}`;
    const response = await this.fetchWithRetry(url);

    // Parse nodes from response
    const nodesData = (response as any).nodes || {};
    return nodeIds.map((nodeId) => {
      const nodeData = nodesData[nodeId];
      if (!nodeData || !nodeData.document) {
        throw new NotFoundError(`Node ${nodeId} not found in file ${fileKey}`);
      }
      return nodeData.document;
    });
  }

  /**
   * Export node images
   */
  async exportImages(
    fileKey: string,
    nodeIds: string[],
    options: FigmaImageExportOptions = { format: 'png', scale: 2 }
  ): Promise<FigmaImageExport> {
    if (!nodeIds || nodeIds.length === 0) {
      throw new Error('At least one node ID required');
    }

    const format = options.format || 'png';
    const scale = options.scale || 2;
    const ids = nodeIds.join(',');
    const url = `${this.baseUrl}/images/${fileKey}?ids=${ids}&format=${format}&scale=${scale}`;

    const response = await this.fetchWithRetry(url);
    return (response as any).images || {};
  }

  /**
   * Download image from URL and return buffer
   */
  async downloadImage(imageUrl: string): Promise<Buffer> {
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new NetworkError(`Failed to download image: ${response.statusText}`, response.status);
      }
      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (error) {
      if (error instanceof NetworkError) {
        throw error;
      }
      throw new NetworkError(`Failed to download image: ${(error as Error).message}`);
    }
  }

  /**
   * Validate token by fetching user info
   */
  async validateToken(): Promise<FigmaUser> {
    const url = `${this.baseUrl}/me`;
    const response = await this.fetchWithRetry(url);
    return response as FigmaUser;
  }

  /**
   * Fetch with retry logic and exponential backoff
   */
  private async fetchWithRetry(url: string, attempt: number = 0): Promise<any> {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'X-Figma-Token': this.token,
        },
      });

      // Handle HTTP errors
      if (!response.ok) {
        // Check for non-retryable errors first
        const status = response.status;
        let errorData: FigmaApiError | undefined;

        try {
          errorData = await response.json();
        } catch {
          // Ignore JSON parse errors
        }

        // 403 Forbidden - Invalid token (no retry)
        if (status === 403) {
          throw new AuthenticationError('Invalid Figma token. Please check your credentials.');
        }

        // 404 Not Found - Resource doesn't exist (no retry)
        if (status === 404) {
          throw new NotFoundError('Figma file not found. Check the URL and ensure the file is accessible.');
        }

        // 503 Service Unavailable or 429 Too Many Requests - Retry with backoff
        if ((status === 503 || status === 429) && attempt < this.maxRetries - 1) {
          const delay = this.retryDelays[attempt];
          await this.sleep(delay);
          return this.fetchWithRetry(url, attempt + 1);
        }

        // Reached max retries or other error
        if (status === 503 || status === 429) {
          throw new NetworkError(
            `Figma API unavailable after ${this.maxRetries} attempts. Please try again later.`,
            status
          );
        }

        // Other errors
        throw new NetworkError(
          `Figma API error: ${errorData?.err || response.statusText}`,
          status
        );
      }

      return await response.json();
    } catch (error) {
      // Re-throw our custom errors
      if (error instanceof AuthenticationError ||
        error instanceof NotFoundError ||
        error instanceof NetworkError) {
        throw error;
      }

      // Handle network errors (fetch failed, not HTTP errors)
      if (attempt < this.maxRetries - 1) {
        const delay = this.retryDelays[attempt];
        await this.sleep(delay);
        return this.fetchWithRetry(url, attempt + 1);
      }
      throw new NetworkError(`Network request failed: ${(error as Error).message}`);
    }
  }

  /**
   * @deprecated Use fetchWithRetry directly
   */
  private async handleHttpError(response: Response, url: string, attempt: number): Promise<void> {
    // This method is no longer used but kept for compatibility
  }

  /**
   * Sleep utility for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
