# Figma-to-GitHub MCP Server

Model Context Protocol server that exposes Figma design extraction and GitHub PR creation tools to AI assistants (Claude, Cursor, GitHub Copilot, etc.).

## Architecture

This is an **MCP server**, NOT a web application with LLM integration.

### What This Server Does ✅

- **Exposes tools TO AI assistants** (Claude Desktop, Cursor, etc.)
- Fetches Figma design data when AI requests it
- Creates GitHub PRs with code that **the AI generates**
- Validates TypeScript code syntax

### What This Server Does NOT Do ❌

- ~~Call LLMs directly~~ (AI assistants ARE the LLM)
- ~~Generate React code~~ (AI assistants generate the code)
- ~~Provide a web UI~~ (AI assistants are the interface)

## Tools Provided

### 1. `get_figma_design`

Fetches Figma component design data.

**Inputs:**

- `fileKey`: Figma file ID
- `nodeIds`: Array of node IDs (colon format: `"1032:95"`)
- `figmaToken`: Figma personal access token
- `exportImages`: Whether to export PNG images (default: true)

**Returns:** JSON with file metadata, node data, and image URLs

### 2. `parse_figma_url`

Extracts file ID and node IDs from Figma URL.

**Inputs:**

- `url`: Figma component selection URL

**Returns:** `{ fileId, fileUrl, nodeIds }`

### 3. `create_github_pr`

Creates a GitHub pull request with generated code.

**Inputs:**

- `owner`: GitHub repo owner
- `repo`: Repository name
- `componentName`: Component name (PascalCase)
- `componentCode`: TypeScript React component
- `cssCode`: Optional CSS (optional)
- `githubToken`: GitHub PAT
- `baseBranch`: Base branch (default: "main")

**Returns:** PR number, URL, branch name

### 4. `check_github_auth`

Validates GitHub token.

**Inputs:**

- `githubToken`: GitHub PAT

**Returns:** User info if valid

### 5. `validate_typescript`

Validates TypeScript syntax.

**Inputs:**

- `code`: TypeScript code to validate

**Returns:** `{ valid, errors }`

## Usage

### Running the Server

```bash
# Start MCP server (stdio transport)
npm run mcp

# Development mode with auto-reload
npm run mcp:dev
```

### Connecting from Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "figma-to-github": {
      "command": "node",
      "args": ["--loader", "ts-node/esm", "/path/to/figma-to-github/src/mcp/index.ts"],
      "env": {
        "NODE_ENV": "production"
      }
    }
  }
}
```

### Connecting from Cursor

Add to Cursor settings (MCP section):

```json
{
  "mcp.servers": {
    "figma-to-github": {
      "command": "npm",
      "args": ["run", "mcp"],
      "cwd": "/path/to/figma-to-github"
    }
  }
}
```

## Example Workflow

When an AI assistant (Claude, Cursor, etc.) wants to convert a Figma design:

1. **User**: "Convert this Figma component to React: https://figma.com/design/ABC123?node-id=1032-95"

2. **AI calls** `parse_figma_url`:

   ```json
   { "url": "https://figma.com/design/ABC123?node-id=1032-95" }
   ```

   Returns: `{ "fileId": "ABC123", "nodeIds": ["1032:95"] }`

3. **AI calls** `get_figma_design`:

   ```json
   {
     "fileKey": "ABC123",
     "nodeIds": ["1032:95"],
     "figmaToken": "<user-token>"
   }
   ```

   Returns: Full design data (frames, styles, images)

4. **AI generates React code** based on design data (this happens in the AI, not our server!)

5. **AI calls** `validate_typescript`:

   ```json
   { "code": "<generated-component>" }
   ```

   Returns: Validation result

6. **AI calls** `create_github_pr`:
   ```json
   {
     "owner": "user",
     "repo": "my-app",
     "componentName": "LoginButton",
     "componentCode": "<validated-code>",
     "githubToken": "<user-token>"
   }
   ```
   Returns: PR URL

## Token Management

Tokens can be:

- **Plain text**: `"figd_1234567890abcdef"`
- **Encrypted**: `"iv:encryptedData"` (from settings page)

The server automatically detects and decrypts encrypted tokens.

## Dependencies

- `@modelcontextprotocol/sdk`: MCP protocol implementation
- `@octokit/rest`: GitHub API client
- `zod`: Schema validation
- TypeScript 5+

## Development

```bash
# Install dependencies
npm install

# Type check
npm run typecheck

# Run tests
npm test

# Lint
npm run lint
```

## Architecture Comparison

| Feature         | Old (Web App)     | New (MCP Server)             |
| --------------- | ----------------- | ---------------------------- |
| LLM Integration | Direct Gemini SDK | AI assistants call our tools |
| Code Generation | Server generates  | AI generates                 |
| UI              | Next.js web app   | AI assistant UI              |
| Endpoints       | REST API          | MCP stdio/HTTP               |
| User Flow       | Browser form      | Chat with AI                 |

## Related Files

- `lib/clients/figma/` - Figma API client
- `lib/clients/github/` - GitHub API client
- `lib/orchestrator/validator.ts` - TypeScript validator
- `lib/encryption.ts` - Token encryption
- `app/mcp/settings/` - Token configuration UI (still needed for setup)

---

**MCP Server** = Tools for AI assistants, not a replacement for them!
