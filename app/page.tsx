/**
 * MCP Server Information Page
 *
 * Shows information about the MCP server and connection instructions.
 * This replaces the conversion form since we removed web API functionality.
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';

export default function Home() {
  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2">Figma-to-GitHub MCP Server</h1>
        <p className="text-lg text-muted-foreground">
          Model Context Protocol server for AI assistants
        </p>
        <div className="flex justify-center gap-2 mt-4">
          <Badge variant="secondary">MCP v1.19.1</Badge>
          <Badge variant="outline">Stdio Transport</Badge>
          <Badge variant="outline">9 Tools</Badge>
        </div>
      </div>

      {/* Server Status */}
      <Alert className="mb-6">
        <AlertDescription className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          <strong>Server Status:</strong> Ready for AI assistant connections via stdio transport.
        </AlertDescription>
      </Alert>

      {/* Available Tools */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Available MCP Tools</CardTitle>
          <CardDescription>
            These tools are available to AI assistants like Claude Desktop, Cursor, and Zed Editor
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            {/* Figma Tools */}
            <div className="space-y-2">
              <h3 className="font-semibold text-sm text-blue-600">Figma Tools (2)</h3>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <code className="bg-muted px-2 py-1 rounded text-xs">get_figma_design</code>
                  <span className="text-muted-foreground">Fetch design data</span>
                </div>
                <div className="flex justify-between">
                  <code className="bg-muted px-2 py-1 rounded text-xs">download_figma_assets</code>
                  <span className="text-muted-foreground">Download assets</span>
                </div>
              </div>
            </div>

            {/* GitHub Tools */}
            <div className="space-y-2">
              <h3 className="font-semibold text-sm text-green-600">GitHub Tools (6)</h3>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <code className="bg-muted px-2 py-1 rounded text-xs">check_auth</code>
                  <span className="text-muted-foreground">Check auth (both)</span>
                </div>
                <div className="flex justify-between">
                  <code className="bg-muted px-2 py-1 rounded text-xs">check_github_auth</code>
                  <span className="text-muted-foreground">Verify GitHub</span>
                </div>
                <div className="flex justify-between">
                  <code className="bg-muted px-2 py-1 rounded text-xs">
                    create_conventional_commits
                  </code>
                  <span className="text-muted-foreground">Auto-commit (CC)</span>
                </div>
                <div className="flex justify-between">
                  <code className="bg-muted px-2 py-1 rounded text-xs">create_github_pr</code>
                  <span className="text-muted-foreground">Create PRs</span>
                </div>
                <div className="flex justify-between">
                  <code className="bg-muted px-2 py-1 rounded text-xs">create_github_repo</code>
                  <span className="text-muted-foreground">Create repos</span>
                </div>
                <div className="flex justify-between">
                  <code className="bg-muted px-2 py-1 rounded text-xs">push_to_github_repo</code>
                  <span className="text-muted-foreground">Push files</span>
                </div>
              </div>
            </div>

            {/* Validation Tools */}
            <div className="space-y-2">
              <h3 className="font-semibold text-sm text-purple-600">Validation Tools (1)</h3>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <code className="bg-muted px-2 py-1 rounded text-xs">validate_typescript</code>
                  <span className="text-muted-foreground">Check syntax</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Setup */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Setup</CardTitle>
          <CardDescription>Connect Claude Desktop to this MCP server</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">1. Start MCP Server</h3>
            <code className="block bg-muted p-2 rounded text-sm">npm run mcp</code>
          </div>

          <div>
            <h3 className="font-semibold mb-2">2. Configure Claude Desktop</h3>
            <p className="text-sm text-muted-foreground mb-2">
              Edit: <code>%APPDATA%\Claude\claude_desktop_config.json</code>
            </p>
            <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">
              {JSON.stringify(
                {
                  mcpServers: {
                    'figma-to-github': {
                      command: 'npm',
                      args: ['run', 'mcp'],
                      cwd: 'C:/Users/soham/Videos/figma-to-github',
                      env: {
                        FIGMA_TOKEN: 'figd_your_token',
                        GITHUB_TOKEN: 'ghp_your_token',
                      },
                    },
                  },
                },
                null,
                2
              )}
            </pre>
          </div>

          <div>
            <h3 className="font-semibold mb-2">3. Test Connection</h3>
            <p className="text-sm text-muted-foreground">
              Ask Claude: &quot;Check my GitHub authentication status&quot;
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <div className="mt-8 text-center text-sm text-muted-foreground">
        <p>
          <strong>Transport:</strong> stdio (NOT HTTP/SSE) •<strong> Protocol:</strong> JSON-RPC •
          <strong> Version:</strong> MCP v1.19.1
        </p>
        <p className="mt-2">
          This server provides tools to AI assistants. The AI assistant handles all LLM
          interactions.
        </p>
      </div>
    </div>
  );
}
