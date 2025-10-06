/**
 * MCP Server Entry Point
 * Exposes Figma-to-GitHub tools to AI assistants (Claude, Cursor, Copilot, etc.)
 * 
 * Usage:
 *   npm run mcp
 * 
 * AI assistants connect via stdio and can call:
 *   - get_figma_design: Fetch Figma component data
 *   - create_github_pr: Create PR with generated code
 *   - validate_typescript: Validate TypeScript syntax
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerFigmaTools } from './tools/figma-tools.js';
import { registerGitHubTools } from './tools/github-tools.js';
import { registerValidationTools } from './tools/validation-tools.js';

async function main() {
  // Create MCP server
  const server = new McpServer({
    name: 'figma-to-github-mcp',
    version: '1.0.0',
  });

  // Register all tools
  registerFigmaTools(server);
  registerGitHubTools(server);
  registerValidationTools(server);

  // Connect via stdio (for Claude Desktop, Cursor, etc.)
  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error('MCP Server running on stdio...');
  console.error('Tools registered successfully:');
  console.error('  - Figma: get_figma_design');
  console.error('  - GitHub: create_github_pr, check_github_auth, create_github_repo, push_to_github_repo');
  console.error('  - Validation: validate_typescript');
  console.error('Total: 9 tools available');
}

main().catch((error) => {
  console.error('MCP Server error:', error);
  process.exit(1);
});
