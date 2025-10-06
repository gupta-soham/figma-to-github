/**
 * Validation MCP Tools
 * Provides code validation for AI assistants
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { validateTypeScriptCode } from '../../../lib/validation.js';

/**
 * Register validation-related tools
 */
export function registerValidationTools(server: McpServer) {
  /**
   * Tool: validate_typescript
   * Validates TypeScript React component code
   */
  server.tool(
    'validate_typescript',
    'Validate TypeScript React component syntax and compilation',
    {
      code: z.string().describe('TypeScript code to validate'),
    },
    async ({ code }) => {
      try {
        const validation = await validateTypeScriptCode(code);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  valid: validation.valid,
                  errors: validation.errors || [],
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
              text: `Validation error: ${error.message}`,
            },
          ],
          isError: true,
        };
      }
    }
  );
}
