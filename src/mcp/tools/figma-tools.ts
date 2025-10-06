/**
 * Figma MCP Tools
 * Provides Figma design data to AI assistants
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { FigmaClient } from '../../../lib/clients/figma/client.js';
import { decryptToken } from '../../../lib/encryption.js';

/**
 * Register Figma-related tools
 */
export function registerFigmaTools(server: McpServer) {
  /**
   * Tool: get_figma_design
   * Fetches Figma component data and images
   */
  server.tool(
    'get_figma_design',
    'Fetch Figma component design data including frames, styles, and image exports',
    {
      fileKey: z.string().describe('Figma file key from URL'),
      nodeIds: z.array(z.string()).describe('Array of Figma node IDs to fetch'),
      figmaToken: z.string().describe('Figma personal access token'),
      exportImages: z.boolean().optional().default(true).describe('Export component images as PNG'),
    },
    async ({ fileKey, nodeIds, figmaToken, exportImages }) => {
      try {
        // Decrypt token if encrypted
        let token = figmaToken;
        if (figmaToken.includes(':')) {
          token = decryptToken(figmaToken);
        }

        // Initialize Figma client
        const client = new FigmaClient(token);

        // Fetch file metadata
        const file = await client.getFile(fileKey);

        // Fetch specific nodes
        const nodes = await client.getNodes(fileKey, nodeIds);

        // Export images if requested
        let imageUrls: Record<string, string | null> = {};
        if (exportImages) {
          imageUrls = await client.exportImages(fileKey, nodeIds, {
            format: 'png',
            scale: 2,
          });
        }

        // Return structured data for AI
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  file: {
                    name: file.name,
                    version: file.version,
                    lastModified: file.lastModified,
                  },
                  nodes: nodes.map((node) => ({
                    id: node.id,
                    name: node.name,
                    type: node.type,
                    absoluteBoundingBox: node.absoluteBoundingBox,
                    fills: node.fills,
                    strokes: node.strokes,
                    children: node.children,
                  })),
                  images: imageUrls,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: 'text',
              text: `Error fetching Figma design: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  /**
   * Tool: parse_figma_url
   * Extracts file ID and node IDs from Figma URL
   */
  server.tool(
    'parse_figma_url',
    'Extract file ID and node IDs from a Figma component selection URL',
    {
      url: z.string().describe('Figma URL to parse'),
    },
    async ({ url }) => {
      try {
        const { parseCompleteFigmaUrl } = await import('../../../lib/figma-url-parser.js');
        const parsed = parseCompleteFigmaUrl(url);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(parsed, null, 2),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: 'text',
              text: `Error parsing Figma URL: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  /**
   * Tool: download_figma_assets
   * Downloads Figma images/assets to local filesystem
   */
  server.tool(
    'download_figma_assets',
    'Download Figma images and assets to local filesystem as PNG or SVG files',
    {
      fileKey: z.string().describe('Figma file key from URL'),
      nodes: z
        .array(
          z.object({
            nodeId: z.string().describe('Figma node ID (e.g., "123:456")'),
            fileName: z
              .string()
              .regex(
                /^[a-zA-Z0-9_.-]+\.(png|svg)$/,
                'File names must contain only letters, numbers, underscores, dots, or hyphens, and end with .png or .svg'
              )
              .describe('Local filename to save the image with extension (e.g., "button.png")'),
          })
        )
        .describe('Array of nodes to download as images'),
      localPath: z
        .string()
        .describe(
          'Absolute path to directory where images will be saved. Directory will be created if it does not exist.'
        ),
      figmaToken: z.string().optional().describe('Figma personal access token (optional if set in env)'),
      format: z.enum(['png', 'svg']).optional().default('png').describe('Image export format'),
      scale: z.union([z.literal(1), z.literal(2), z.literal(4)]).optional().default(2).describe('Export scale for PNG images (1, 2, or 4)'),
    },
    async ({ fileKey, nodes, localPath, figmaToken, format = 'png', scale = 2 }) => {
      try {
        // Use token from parameter or environment variable
        const token = figmaToken || process.env.FIGMA_TOKEN;
        if (!token) {
          return {
            content: [
              {
                type: 'text',
                text: 'Error: Figma token required. Provide figmaToken parameter or set FIGMA_TOKEN environment variable.',
              },
            ],
            isError: true,
          };
        }

        // Decrypt token if encrypted
        let actualToken = token;
        if (token.includes(':')) {
          actualToken = decryptToken(token);
        }

        // Initialize Figma client
        const client = new FigmaClient(actualToken);

        // Import required modules
        const fs = await import('fs/promises');
        const path = await import('path');

        // Ensure local directory exists
        await fs.mkdir(localPath, { recursive: true });

        // Get all node IDs
        const nodeIds = nodes.map((n) => n.nodeId);

        // Export images from Figma API (gets URLs)
        const imageUrls = await client.exportImages(fileKey, nodeIds, { format, scale });

        // Download each image
        const downloadedFiles: Array<{
          nodeId: string;
          fileName: string;
          filePath: string;
          size: number;
        }> = [];

        for (const node of nodes) {
          const imageUrl = imageUrls[node.nodeId];
          if (!imageUrl) {
            throw new Error(`No image URL returned for node ${node.nodeId}`);
          }

          // Download image
          const imageBuffer = await client.downloadImage(imageUrl);

          // Save to file
          const filePath = path.join(localPath, node.fileName);
          await fs.writeFile(filePath, imageBuffer);

          downloadedFiles.push({
            nodeId: node.nodeId,
            fileName: node.fileName,
            filePath,
            size: imageBuffer.length,
          });
        }

        // Format success message
        const fileList = downloadedFiles
          .map((f) => `- ${f.fileName} (${(f.size / 1024).toFixed(2)} KB)`)
          .join('\\n');

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  success: true,
                  downloaded: downloadedFiles.length,
                  localPath,
                  files: downloadedFiles.map((f) => ({
                    fileName: f.fileName,
                    filePath: f.filePath,
                    size: f.size,
                  })),
                  summary: `Downloaded ${downloadedFiles.length} images to ${localPath}:\\n${fileList}`,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error: any) {
        return {
          content: [
            {
              type: 'text',
              text: `Error downloading Figma assets: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    }
  );
}
